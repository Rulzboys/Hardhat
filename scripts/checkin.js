const hre = require("hardhat");

async function main() {
  const rewardAddress = "0xEDEaEBEc242CC94A45b1Eb753006e80EF8785281"; // alamat Reward STTISSReward
  const reward = await hre.ethers.getContractAt("STTISSReward", rewardAddress);

  const [user] = await hre.ethers.getSigners();
  console.log("Check-in as:", user.address);

  const tx = await reward.checkIn();
  await tx.wait();

  console.log("Berhasil absen dan mendapatkan reward!");
}

main();
