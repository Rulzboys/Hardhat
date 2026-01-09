require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

module.exports = {
  solidity: "0.8.20",
  networks: {
    stc: {
      url: process.env.STC_RPC,
      chainId: 9911,
      accounts: [process.env.PRIVATE_KEY],
    },
  },
};
