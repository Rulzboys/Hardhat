const { buildModule } = require("@nomicfoundation/hardhat-ignition/modules");

module.exports = buildModule("AMMModule", (m) => {
  const factory = m.contract("AMMFactory");
  const router = m.contract("AMMRouter", [factory]);

  return { factory, router };
});
