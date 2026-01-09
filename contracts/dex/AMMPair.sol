// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./AMMLibrary.sol";

interface IERC20Like {
    function balanceOf(address) external view returns (uint);
    function transfer(address to, uint amount) external returns (bool);
    function transferFrom(address from, address to, uint amount) external returns (bool);
}

contract AMMPair {
    using AMMLibrary for uint;

    // --- LP Token metadata ---
    string public constant name = "AMM LP Token";
    string public constant symbol = "AMM-LP";
    uint8  public constant decimals = 18;

    // --- LP token state ---
    uint public totalSupply;
    mapping(address => uint) public balanceOf;
    mapping(address => mapping(address => uint)) public allowance;

    event Approval(address indexed owner, address indexed spender, uint value);
    event Transfer(address indexed from, address indexed to, uint value);

    // --- AMM state ---
    address public token0;
    address public token1;

    uint112 private reserve0;
    uint112 private reserve1;

    uint private unlocked = 1;
    modifier lock() {
        require(unlocked == 1, "LOCKED");
        unlocked = 0;
        _;
        unlocked = 1;
    }

    event Mint(address indexed sender, uint amount0, uint amount1, uint liquidity);
    event Burn(address indexed sender, uint amount0, uint amount1, address indexed to);
    event Swap(
        address indexed sender,
        uint amountIn0,
        uint amountIn1,
        uint amountOut0,
        uint amountOut1,
        address indexed to
    );
    event Sync(uint112 reserve0, uint112 reserve1);

    function getReserves() external view returns (uint112, uint112) {
        return (reserve0, reserve1);
    }

    // called once by factory
    function initialize(address _token0, address _token1) external {
        require(token0 == address(0) && token1 == address(0), "ALREADY_INIT");
        require(_token0 != _token1, "SAME_TOKEN");
        token0 = _token0;
        token1 = _token1;
    }

    // --- LP token helpers ---
    function approve(address spender, uint value) external returns (bool) {
        allowance[msg.sender][spender] = value;
        emit Approval(msg.sender, spender, value);
        return true;
    }

    function transfer(address to, uint value) external returns (bool) {
        _transfer(msg.sender, to, value);
        return true;
    }

    function transferFrom(address from, address to, uint value) external returns (bool) {
        uint allowed = allowance[from][msg.sender];
        require(allowed >= value, "ALLOWANCE");
        if (allowed != type(uint).max) allowance[from][msg.sender] = allowed - value;
        _transfer(from, to, value);
        return true;
    }

    function _transfer(address from, address to, uint value) internal {
        require(to != address(0), "INVALID_TO");
        require(balanceOf[from] >= value, "LP_BALANCE");
        balanceOf[from] -= value;
        balanceOf[to] += value;
        emit Transfer(from, to, value);
    }

    function _mint(address to, uint value) internal {
        totalSupply += value;
        balanceOf[to] += value;
        emit Transfer(address(0), to, value);
    }

    function _burn(address from, uint value) internal {
        require(balanceOf[from] >= value, "LP_BALANCE");
        balanceOf[from] -= value;
        totalSupply -= value;
        emit Transfer(from, address(0), value);
    }

    function _safeTransfer(address token, address to, uint value) internal {
        require(IERC20Like(token).transfer(to, value), "TRANSFER_FAILED");
    }

    function _update(uint balance0, uint balance1) private {
        require(balance0 <= type(uint112).max && balance1 <= type(uint112).max, "OVERFLOW");
        reserve0 = uint112(balance0);
        reserve1 = uint112(balance1);
        emit Sync(reserve0, reserve1);
    }

    // --- core AMM: mint/burn/swap ---
    function mint(address to) external lock returns (uint liquidity) {
        (uint112 _r0, uint112 _r1) = (reserve0, reserve1);
        uint b0 = IERC20Like(token0).balanceOf(address(this));
        uint b1 = IERC20Like(token1).balanceOf(address(this));
        uint amount0 = b0 - _r0;
        uint amount1 = b1 - _r1;

        if (totalSupply == 0) {
            liquidity = AMMLibrary.sqrt(amount0 * amount1);
            require(liquidity > 0, "INSUFFICIENT_LIQ");
        } else {
            liquidity = AMMLibrary.min(
                amount0 * totalSupply / _r0,
                amount1 * totalSupply / _r1
            );
            require(liquidity > 0, "INSUFFICIENT_LIQ");
        }

        _mint(to, liquidity);
        _update(b0, b1);

        emit Mint(msg.sender, amount0, amount1, liquidity);
    }

    function burn(address to) external lock returns (uint amount0, uint amount1) {
        uint liquidity = balanceOf[address(this)];
        require(liquidity > 0, "NO_LP");

        uint b0 = IERC20Like(token0).balanceOf(address(this));
        uint b1 = IERC20Like(token1).balanceOf(address(this));

        amount0 = liquidity * b0 / totalSupply;
        amount1 = liquidity * b1 / totalSupply;

        require(amount0 > 0 && amount1 > 0, "INSUFFICIENT_BURN");

        _burn(address(this), liquidity);

        _safeTransfer(token0, to, amount0);
        _safeTransfer(token1, to, amount1);

        b0 = IERC20Like(token0).balanceOf(address(this));
        b1 = IERC20Like(token1).balanceOf(address(this));
        _update(b0, b1);

        emit Burn(msg.sender, amount0, amount1, to);
    }

    // swap with 0.3% fee: amountInWithFee = amountIn*997/1000
    function swap(uint amount0Out, uint amount1Out, address to) external lock {
        require(amount0Out > 0 || amount1Out > 0, "INSUFFICIENT_OUT");
        require(to != address(0), "INVALID_TO");

        (uint112 _r0, uint112 _r1) = (reserve0, reserve1);
        require(amount0Out < _r0 && amount1Out < _r1, "INSUFFICIENT_LIQ");

        if (amount0Out > 0) _safeTransfer(token0, to, amount0Out);
        if (amount1Out > 0) _safeTransfer(token1, to, amount1Out);

        uint b0 = IERC20Like(token0).balanceOf(address(this));
        uint b1 = IERC20Like(token1).balanceOf(address(this));

        uint amount0In = b0 > (_r0 - amount0Out) ? b0 - (_r0 - amount0Out) : 0;
        uint amount1In = b1 > (_r1 - amount1Out) ? b1 - (_r1 - amount1Out) : 0;
        require(amount0In > 0 || amount1In > 0, "INSUFFICIENT_IN");

        // fee check (k invariant)
        uint b0Adj = b0 * 1000 - amount0In * 3;
        uint b1Adj = b1 * 1000 - amount1In * 3;
        require(uint(b0Adj) * uint(b1Adj) >= uint(_r0) * uint(_r1) * 1000 * 1000, "K");

        _update(b0, b1);

        emit Swap(msg.sender, amount0In, amount1In, amount0Out, amount1Out, to);
    }
}
