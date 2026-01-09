const hre = require("hardhat");

async function main() {
  const chainAddress = "0x765C2A97A9a28F2541970dDBE7079A32c00CD7b0"; // ← masukkan hasil deploy STTISSChain
  const chain = await hre.ethers.getContractAt("STTISSChain", chainAddress);

  const token = await chain.token();
  const reward = await chain.reward();

  console.log("Token Address:", token);
  console.log("Reward Address:", reward);
}

main();
