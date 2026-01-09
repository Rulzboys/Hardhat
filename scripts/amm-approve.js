require("dotenv").config();
const hre = require("hardhat");
const { ethers } = hre;

const SCT = "0x90971A1ABD38B4275933f1DccFCBD8b1A0292EF7";
const SUSD = "0x033E8419570D5D417C3AFe6E972BEe27FCDa0120";
const ROUTER = "0xb2ef0a849a43C39019Dbc7bA841b2aB2f3c95855";

async function main() {
  const wallet = new ethers.Wallet(process.env.PRIVATE_KEY, ethers.provider);
  console.log("Wallet:", wallet.address);

  const erc20Abi = [
    "function approve(address spender,uint256 amount) external returns (bool)",
  ];

  const sct = new ethers.Contract(SCT, erc20Abi, wallet);
  const susd = new ethers.Contract(SUSD, erc20Abi, wallet);

  const max = ethers.MaxUint256;

  console.log("Approving SCT...");
  await (await sct.approve(ROUTER, max)).wait();

  console.log("Approving sUSD...");
  await (await susd.approve(ROUTER, max)).wait();

  console.log("Approve selesai ✅");
}

main().catch(console.error);
