const hre = require("hardhat");

async function main() {
  const tokenAddress = "0xd3f34418B7899636A201c9a5cb70aEc3f1d37f4E";
  const token = await hre.ethers.getContractAt("STTISSToken", tokenAddress);

  const [user] = await hre.ethers.getSigners();

  const bal = await token.balanceOf(user.address);
  console.log("Saldo:", hre.ethers.formatEther(bal), "STC");
}

main();
