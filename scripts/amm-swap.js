require("dotenv").config();
const hre = require("hardhat");
const { ethers } = hre;

const SCT = "0x90971A1ABD38B4275933f1DccFCBD8b1A0292EF7";
const SUSD = "0x033E8419570D5D417C3AFe6E972BEe27FCDa0120";
const ROUTER = "0xb2ef0a849a43C39019Dbc7bA841b2aB2f3c95855";

async function main() {
  const wallet = new ethers.Wallet(process.env.PRIVATE_KEY, ethers.provider);

  const routerAbi = [
    "function swapExactTokensForTokens(address,address,uint256,uint256,address) external returns (uint256)",
  ];

  const erc20Abi = ["function balanceOf(address) view returns (uint256)"];

  const router = new ethers.Contract(ROUTER, routerAbi, wallet);
  const sct = new ethers.Contract(SCT, erc20Abi, wallet);
  const susd = new ethers.Contract(SUSD, erc20Abi, wallet);

  console.log("Balance sebelum:");
  console.log("SCT :", ethers.formatEther(await sct.balanceOf(wallet.address)));
  console.log(
    "sUSD:",
    ethers.formatEther(await susd.balanceOf(wallet.address))
  );

  const amountIn = ethers.parseEther("10");

  console.log("Swap 10 sUSD -> SCT...");
  await (
    await router.swapExactTokensForTokens(
      SUSD,
      SCT,
      amountIn,
      0,
      wallet.address
    )
  ).wait();

  console.log("Balance sesudah:");
  console.log("SCT :", ethers.formatEther(await sct.balanceOf(wallet.address)));
  console.log(
    "sUSD:",
    ethers.formatEther(await susd.balanceOf(wallet.address))
  );
}

main().catch(console.error);
