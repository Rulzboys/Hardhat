const { buildModule } = require("@nomicfoundation/hardhat-ignition/modules");

module.exports = buildModule("STTISSChainModule", (m) => {
  const contract = m.contract("STTISSChain");
  return { contract };
});
