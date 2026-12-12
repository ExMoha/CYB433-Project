const hre = require("hardhat");
const { computeCredentialHash } = require("./hashCredential");

// Three synthetic credentials. Personal data and salts stay off-chain.
async function interact(registry, signer, log = console.log) {
  const address = await signer.getAddress();
  const connected = registry.connect(signer);
  const issuerRole = await registry.ISSUER_ROLE();

  if (await registry.paused()) throw new Error("The registry is paused.");
  if (await registry.suspended(address)) throw new Error("The signer is suspended.");

  if (!(await registry.hasRole(issuerRole, address))) {
    const adminRole = await registry.DEFAULT_ADMIN_ROLE();
    if (!(await registry.hasRole(adminRole, address))) {
      throw new Error("The signer needs issuer access from the admin.");
    }
    const transaction = await connected.addIssuer(address);
    log(`Add issuer transaction: ${transaction.hash}`);
    await transaction.wait();
  }

  const results = [];
  for (let index = 1; index <= 3; index += 1) {
    const credential = {
      studentId: `demo-student-${index}`,
      degree: "Demo Cybersecurity Degree",
      issuedAt: new Date().toISOString().slice(0, 10),
    };
    const salt = hre.ethers.hexlify(hre.ethers.randomBytes(32));
    const hash = computeCredentialHash(credential, salt);
    log(JSON.stringify({ credential, salt, hash }));

    const transaction = await connected.issueCredential(hash, 0);
    log(`Issue transaction: ${transaction.hash}`);
    const receipt = await transaction.wait();
    if (!receipt || receipt.status !== 1) {
      throw new Error(`Issuance failed: ${transaction.hash}`);
    }
    if (!(await registry.verifyCredential(hash))) {
      throw new Error(`Verification failed: ${hash}`);
    }
    log(`Verified credential: ${hash}`);
    results.push({ credential, salt, hash, transactionHash: transaction.hash });
  }
  return results;
}

async function main() {
  const address = process.env.CONTRACT_ADDRESS;
  if (!address || !hre.ethers.isAddress(address)) {
    throw new Error("Set CONTRACT_ADDRESS in .env to the deployed registry address.");
  }
  const network = await hre.ethers.provider.getNetwork();
  if (![11155111n, 31337n].includes(network.chainId)) {
    throw new Error("Use Sepolia or the local Hardhat network.");
  }
  if ((await hre.ethers.provider.getCode(address)) === "0x") {
    throw new Error("No deployed contract exists at CONTRACT_ADDRESS on this network.");
  }
  const [signer] = await hre.ethers.getSigners();
  if (!signer) throw new Error("No signer configured for this network.");
  const registry = await hre.ethers.getContractAt("CredentialRegistry", address);
  await interact(registry, signer);
}

module.exports = { interact };

if (require.main === module) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
