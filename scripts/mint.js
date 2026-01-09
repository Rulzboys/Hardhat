require("dotenv").config();
const hre = require("hardhat");

async function main() {
  const wallet = new hre.ethers.Wallet(
    process.env.PRIVATE_KEY,
    hre.ethers.provider
  );

  console.log("Mint dari:", wallet.address);

  const tokenAddress = "0xF1500ab1FE92C8A2d21149167D8487d874beCA3b";

  const tokenAbi = [
    "function mint(address to, uint256 amount) external",
    "function balanceOf(address) view returns (uint256)",
  ];

  const token = await hre.ethers.getContractAt(tokenAbi, tokenAddress, wallet);

  // Jumlah yang mau di-mint
  const amount = hre.ethers.parseEther("100000"); // 100000 SCT

  console.log("Minting 100000 SCT ke:", wallet.address);

  const tx = await token.mint(wallet.address, amount);
  await tx.wait();

  const bal = await token.balanceOf(wallet.address);
  console.log("Mint sukses! Balance baru:", hre.ethers.formatEther(bal), "SCT");
}

main().catch(console.error);
