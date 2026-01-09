require("dotenv").config();
const hre = require("hardhat");
const { ethers } = hre;

const SYSTEM = "0xC4D7EF9829BA48FB95eC0298e290d8cf64626d7B";

async function main() {
  const wallet = new ethers.Wallet(process.env.PRIVATE_KEY, ethers.provider);

  const abi = [
    "function mintSCT(address,uint256)",
    "function mintSUSD(address,uint256)",
  ];

  const system = new ethers.Contract(SYSTEM, abi, wallet);

  console.log("Mint dari SYSTEM, owner:", wallet.address);

  await (
    await system.mintSCT(wallet.address, ethers.parseEther("100000"))
  ).wait();

  await (
    await system.mintSUSD(wallet.address, ethers.parseEther("10000"))
  ).wait();

  console.log("✅ Mint SCT & sUSD sukses");
}

main().catch(console.error);
