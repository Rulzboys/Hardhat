require("dotenv").config();
const hre = require("hardhat");

async function main() {
  const wallet = new hre.ethers.Wallet(
    process.env.PRIVATE_KEY,
    hre.ethers.provider
  );

  console.log("Mint dari:", wallet.address);

  // Address sUSD (STCDollar) kamu
  const sUSDAddress = "0xa7450Da408d0470c06045f9B79ffb85344445F52";

  const sUSDApi = [
    "function mint(address to, uint256 amount) external",
    "function balanceOf(address) view returns (uint256)",
  ];

  const sUSD = await hre.ethers.getContractAt(sUSDApi, sUSDAddress, wallet);

  // Jumlah yang mau di-mint
  const amount = hre.ethers.parseEther("10000"); // 10.000 sUSD

  console.log("Minting 10.000 sUSD ke:", wallet.address);

  const tx = await sUSD.mint(wallet.address, amount);
  await tx.wait();

  const bal = await sUSD.balanceOf(wallet.address);
  console.log(
    "Mint sUSD sukses! Balance baru:",
    hre.ethers.formatEther(bal),
    "sUSD"
  );
}

main().catch(console.error);
