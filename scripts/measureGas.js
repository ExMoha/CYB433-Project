const { ethers, network } = require("hardhat");

async function gasUsed(transaction) {
  const receipt = await (await transaction).wait();
  return receipt.gasUsed;
}

async function main() {
  if (network.name !== "hardhat") {
    throw new Error("Run this measurement on the local Hardhat network only.");
  }

  const [, issuer] = await ethers.getSigners();
  const registry = await ethers.deployContract("CredentialRegistry");
  await registry.waitForDeployment();
  const deployment = await registry.deploymentTransaction().wait();
  const results = {};
  results["Deployment"] = deployment.gasUsed;
  results["addIssuer"] = await gasUsed(registry.addIssuer(issuer.address));

  const singleHash = ethers.id("gas-single");
  results["issueCredential (no expiry)"] = await gasUsed(
    registry.connect(issuer).issueCredential(singleHash, 0)
  );
  results["verifyCredential (estimate only)"] = await registry.verifyCredential.estimateGas(singleHash);

  const future = (await ethers.provider.getBlock("latest")).timestamp + 3600;
  results["issueCredential (with expiry)"] = await gasUsed(
    registry.connect(issuer).issueCredential(ethers.id("gas-single-expiry"), future)
  );

  // Use the same class size and nonzero expiry for both transaction patterns.
  const size = 10;
  const block = await ethers.provider.getBlock("latest");
  const expiry = block.timestamp + 3600;
  const batchHashes = Array.from({ length: size }, (_, i) => ethers.id(`gas-batch-${i}`));
  const singleHashes = Array.from({ length: size }, (_, i) => ethers.id(`gas-separate-${i}`));

  results["issueCredentials (10 hashes)"] = await gasUsed(
    registry.connect(issuer)["issueCredentials(bytes32[],uint256)"](batchHashes, expiry)
  );

  let separateTotal = 0n;
  for (const hash of singleHashes) {
    separateTotal += await gasUsed(registry.connect(issuer).issueCredential(hash, expiry));
  }
  results["10 separate issueCredential calls"] = separateTotal;
  results["suspendIssuer"] = await gasUsed(registry.suspendIssuer(issuer.address));
  results["reinstateIssuer"] = await gasUsed(registry.reinstateIssuer(issuer.address));
  results["pause"] = await gasUsed(registry.pause());
  results["unpause"] = await gasUsed(registry.unpause());

  console.log("\nGas measurement (gas units):");
  for (const [name, value] of Object.entries(results)) {
    console.log(`${name}: ${value}`);
  }
  const batchGas = results["issueCredentials (10 hashes)"];
  const saving = separateTotal - batchGas;
  const percent = Number(saving * 10000n / separateTotal) / 100;
  console.log(`Batch saving vs 10 separate transactions: ${saving} gas (${percent.toFixed(2)}%)`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
