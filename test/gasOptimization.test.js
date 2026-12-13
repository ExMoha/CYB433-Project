const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture } = require("@nomicfoundation/hardhat-toolbox/network-helpers");

describe("CredentialRegistry - Gas optimization (Member 5)", function () {
  async function fixture() {
    const [, issuer] = await ethers.getSigners();
    const registry = await ethers.deployContract("CredentialRegistry");
    await registry.waitForDeployment();
    await (await registry.addIssuer(issuer.address)).wait();
    return { registry, issuer };
  }

  it("preserves single credential data and the full expiry range", async function () {
    const { registry, issuer } = await loadFixture(fixture);
    const hash = ethers.id("gas-test-single");
    const expiry = ethers.MaxUint256;
    const tx = await registry.connect(issuer).issueCredential(hash, expiry);
    const receipt = await tx.wait();
    const block = await ethers.provider.getBlock(receipt.blockNumber);
    const credential = await registry.credentials(hash);
    expect(credential.issuer).to.equal(issuer.address);
    expect(credential.issuedAt).to.equal(BigInt(block.timestamp));
    expect(credential.expiresAt).to.equal(expiry);
    expect(credential.status).to.equal(1n);
    expect(credential.revokeReason).to.equal(0n);
  });

  it("preserves the issuer, timestamp, expiry and status for every batch item", async function () {
    const { registry, issuer } = await loadFixture(fixture);
    const hashes = [ethers.id("gas-test-batch-1"), ethers.id("gas-test-batch-2")];
    const expiry = BigInt((await ethers.provider.getBlock("latest")).timestamp) + 3600n;
    const receipt = await (await registry.connect(issuer).issueCredentials(hashes, expiry)).wait();
    const block = await ethers.provider.getBlock(receipt.blockNumber);
    for (const hash of hashes) {
      const credential = await registry.credentials(hash);
      expect(credential.issuer).to.equal(issuer.address);
      expect(credential.issuedAt).to.equal(BigInt(block.timestamp));
      expect(credential.expiresAt).to.equal(expiry);
      expect(credential.status).to.equal(1n);
      expect(credential.revokeReason).to.equal(0n);
    }
  });
});
