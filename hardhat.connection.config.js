const { extendProvider } = require("hardhat/config");
const { HttpProvider } = require("hardhat/internal/core/providers/http");
const { Pool } = require("undici");
const baseConfig = require("./hardhat.config");

// Hardhat 2.x applies its account-signing wrappers after this extender.
// Use the IPv4 connection settings tested on this Windows machine.
extendProvider((provider, config, networkName) => {
  if (networkName !== "sepolia") return provider;

  const network = config.networks.sepolia;
  const client = new Pool(new URL(network.url).origin, {
    connect: { family: 4, timeout: 30000 },
  });

  return new HttpProvider(
    network.url,
    networkName,
    network.httpHeaders,
    network.timeout,
    client
  );
});

module.exports = {
  ...baseConfig,
  networks: {
    ...baseConfig.networks,
    sepolia: {
      ...baseConfig.networks.sepolia,
      chainId: 11155111,
      timeout: 60000,
    },
  },
};
