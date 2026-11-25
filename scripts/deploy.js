const hre = require("hardhat");

async function main() {
  const registry = await hre.ethers.deployContract("CredentialRegistry");
  await registry.waitForDeployment();

  console.log(`Deployed to ${registry.target}`);
  console.log(`Transaction hash: ${registry.deploymentTransaction().hash}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
