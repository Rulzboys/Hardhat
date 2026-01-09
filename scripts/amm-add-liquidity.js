require("dotenv").config();
const hre = require("hardhat");
const { ethers } = hre;

const SCT  = "0x90971A1ABD38B4275933f1DccFCBD8b1A0292EF7";
const SUSD = "0x033E8419570D5D417C3AFe6E972BEe27FCDa0120";
const ROUTER = "0xb2ef0a849a43C39019Dbc7bA841b2aB2f3c95855";

async function main() {
  const wallet = new ethers.Wallet(process.env.PRIVATE_KEY, ethers.provider);

  const routerAbi = [
    "function addLiquidity(address,address,uint256,uint256) external returns (address,uint256)",
  ];

  const router = new ethers.Contract(ROUTER, routerAbi, wallet);

  const amountSCT = ethers.parseEther("10000");
  const amountSUSD = ethers.parseEther("1000");

  console.log("Add liquidity SCT/sUSD...");
  const tx = await router.addLiquidity(SCT, SUSD, amountSCT, amountSUSD);
  await tx.wait();

  console.log("Liquidity berhasil ditambahkan ✅");
}

main().catch(console.error);
