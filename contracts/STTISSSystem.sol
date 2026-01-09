// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

// IMPORT CONTRACT
import "./tokens/SCT.sol";
import "./tokens/sUSD.sol";
import "./reward/Reward.sol";

contract STTISSSystem {
    SCT public sct;
    sUSD public susd;
    Reward public reward;

    address public owner;

    modifier onlyOwner() {
        require(msg.sender == owner, "NOT_OWNER");
        _;
    }

    constructor() {
        owner = msg.sender;

        sct = new SCT();
        susd = new sUSD();
        reward = new Reward(address(sct));
    }

    // ===== MINT VIA SYSTEM (WAJIB) =====
    function mintSCT(address to, uint256 amount) external onlyOwner {
        sct.mint(to, amount);
    }

    function mintSUSD(address to, uint256 amount) external onlyOwner {
        susd.mint(to, amount);
    }
}
