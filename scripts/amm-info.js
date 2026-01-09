require("dotenv").config();
const hre = require("hardhat");
const { ethers } = hre;

const SCT  = "0x90971A1ABD38B4275933f1DccFCBD8b1A0292EF7";
const SUSD = "0x033E8419570D5D417C3AFe6E972BEe27FCDa0120";
const FACTORY = "0x21055A350a04eB20b0947114fD23A27400B5288f";

async function main() {
  const wallet = new ethers.Wallet(process.env.PRIVATE_KEY, ethers.provider);

  const factoryAbi = [
    "function getPair(address,address) view returns (address)",
  ];

  const pairAbi = [
    "function getReserves() view returns (uint112,uint112)",
    "function token0() view returns (address)",
    "function token1() view returns (address)",
  ];

  const factory = new ethers.Contract(FACTORY, factoryAbi, wallet);
  const pairAddr = await factory.getPair(SCT, SUSD);

  console.log("Pair:", pairAddr);

  const pair = new ethers.Contract(pairAddr, pairAbi, wallet);
  const [r0, r1] = await pair.getReserves();

  console.log("Reserve0:", ethers.formatEther(r0));
  console.log("Reserve1:", ethers.formatEther(r1));
}

main().catch(console.error);
