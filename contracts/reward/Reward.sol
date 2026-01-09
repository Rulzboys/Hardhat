// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface ISCT {
    function mint(address to, uint256 amount) external;
}

contract Reward {
    ISCT public token;
    address public owner;

    uint256 public constant DAILY_REWARD = 10e18;

    mapping(address => uint256) public lastClaimDay;

    event RewardClaimed(address indexed user, uint256 amount);

    modifier onlyOwner() {
        require(msg.sender == owner, "NOT_OWNER");
        _;
    }

    constructor(address tokenAddress) {
        owner = msg.sender;
        token = ISCT(tokenAddress);
    }

    function claimDaily() external {
        uint256 today = block.timestamp / 1 days;
        require(lastClaimDay[msg.sender] < today, "ALREADY_CLAIMED");

        lastClaimDay[msg.sender] = today;
        token.mint(msg.sender, DAILY_REWARD);

        emit RewardClaimed(msg.sender, DAILY_REWARD);
    }

    function updateToken(address newToken) external onlyOwner {
        token = ISCT(newToken);
    }
}
