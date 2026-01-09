// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./AMMFactory.sol";
import "./AMMPair.sol";
import "./AMMLibrary.sol";

interface IERC20Like2 {
    function transferFrom(address from, address to, uint amount) external returns (bool);
    function balanceOf(address) external view returns (uint);
    function approve(address spender, uint amount) external returns (bool);
}

contract AMMRouter {
    using AMMLibrary for uint;

    address public immutable factory;

    constructor(address _factory) {
        require(_factory != address(0), "INVALID_FACTORY");
        factory = _factory;
    }

    function pairFor(address tokenA, address tokenB) public view returns (address) {
        return AMMFactory(factory).getPair(tokenA, tokenB);
    }

    function createPairIfNeeded(address tokenA, address tokenB) public returns (address pair) {
        pair = pairFor(tokenA, tokenB);
        if (pair == address(0)) {
            pair = AMMFactory(factory).createPair(tokenA, tokenB);
        }
    }

    function addLiquidity(
        address tokenA,
        address tokenB,
        uint amountA,
        uint amountB
    ) external returns (address pair, uint liquidity) {
        pair = createPairIfNeeded(tokenA, tokenB);

        // transfer tokens into pair
        require(IERC20Like2(tokenA).transferFrom(msg.sender, pair, amountA), "TA_FAIL");
        require(IERC20Like2(tokenB).transferFrom(msg.sender, pair, amountB), "TB_FAIL");

        liquidity = AMMPair(pair).mint(msg.sender);
    }

    // swap exact input for output (single pair)
    function swapExactTokensForTokens(
        address tokenIn,
        address tokenOut,
        uint amountIn,
        uint minAmountOut,
        address to
    ) external returns (uint amountOut) {
        address pair = pairFor(tokenIn, tokenOut);
        require(pair != address(0), "PAIR_NOT_FOUND");

        // move input to pair
        require(IERC20Like2(tokenIn).transferFrom(msg.sender, pair, amountIn), "TF_FAIL");

        // compute output using reserves
        (uint112 r0, uint112 r1) = AMMPair(pair).getReserves();
        (address t0, ) = tokenIn < tokenOut ? (tokenIn, tokenOut) : (tokenOut, tokenIn);

        (uint reserveIn, uint reserveOut) = tokenIn == t0 ? (uint(r0), uint(r1)) : (uint(r1), uint(r0));

        // Uniswap v2 formula with 0.3% fee
        uint amountInWithFee = amountIn * 997;
        amountOut = (amountInWithFee * reserveOut) / (reserveIn * 1000 + amountInWithFee);
        require(amountOut >= minAmountOut, "SLIPPAGE");

        // perform swap
        (uint amount0Out, uint amount1Out) = tokenIn == t0 ? (uint(0), amountOut) : (amountOut, uint(0));
        AMMPair(pair).swap(amount0Out, amount1Out, to);
    }

    function removeLiquidity(address tokenA, address tokenB, uint lpAmount, address to)
        external returns (uint amountA, uint amountB)
    {
        address pair = pairFor(tokenA, tokenB);
        require(pair != address(0), "PAIR_NOT_FOUND");

        // user must transfer LP token to pair first
        require(AMMPair(pair).transferFrom(msg.sender, pair, lpAmount), "LP_TF_FAIL");
        (uint amount0, uint amount1) = AMMPair(pair).burn(to);

        (address t0, ) = tokenA < tokenB ? (tokenA, tokenB) : (tokenB, tokenA);
        (amountA, amountB) = tokenA == t0 ? (amount0, amount1) : (amount1, amount0);
    }
}
