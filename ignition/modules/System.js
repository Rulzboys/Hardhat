const { buildModule } = require("@nomicfoundation/hardhat-ignition/modules");

module.exports = buildModule("STTISSSystemModule", (m) => {
  const system = m.contract("STTISSSystem");
  return { system };
});
