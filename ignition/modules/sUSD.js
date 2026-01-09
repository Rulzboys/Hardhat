const { buildModule } = require("@nomicfoundation/hardhat-ignition/modules");

module.exports = buildModule("sUSDModule", (m) => {
  const sUSD = m.contract("STCDollar");
  return { sUSD };
});
