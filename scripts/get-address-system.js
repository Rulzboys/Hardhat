require("dotenv").config();
const hre = require("hardhat");
const { ethers } = hre;

async function main() {
  const systemAddress = "0xC4D7EF9829BA48FB95eC0298e290d8cf64626d7B";

  const systemAbi = [
    "function sct() view returns (address)",
    "function susd() view returns (address)",
    "function reward() view returns (address)",
  ];

  const provider = ethers.provider;
  const system = new ethers.Contract(systemAddress, systemAbi, provider);

  const sct = await system.sct();
  const susd = await system.susd();
  const reward = await system.reward();

  console.log("SCT (NEW)   :", sct);
  console.log("sUSD (NEW)  :", susd);
  console.log("Reward (NEW):", reward);
}

main().catch(console.error);
