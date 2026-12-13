const { loadFixture, time } = require("@nomicfoundation/hardhat-toolbox/network-helpers");
const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("CredentialRegistry - Batch Issuance (Member 8)", function () {
  const hash1 = ethers.id("batch-credential-1");
  const hash2 = ethers.id("batch-credential-2");
  const hash3 = ethers.id("batch-credential-3");

  async function deployWithIssuerFixture() {
    const [admin, issuer, otherAccount] = await ethers.getSigners();

    const registry = await ethers.deployContract("CredentialRegistry");
    await registry.addIssuer(issuer.address);

    return { registry, admin, issuer, otherAccount };
  }

  it("Should issue a batch of credentials and emit events for each", async function () {
    const { registry, issuer } = await loadFixture(deployWithIssuerFixture);
    const batch = [hash1, hash2, hash3];

    await expect(registry.connect(issuer).issueCredentials(batch, 0))
      .to.emit(registry, "CredentialIssued")
      .withArgs(hash1, issuer.address)
      .and.to.emit(registry, "CredentialIssued")
      .withArgs(hash2, issuer.address)
      .and.to.emit(registry, "CredentialIssued")
      .withArgs(hash3, issuer.address);

    expect(await registry.verifyCredential(hash1)).to.be.true;
    expect(await registry.verifyCredential(hash2)).to.be.true;
    expect(await registry.verifyCredential(hash3)).to.be.true;
  });

  it("Should revert the entire batch if one hash is invalid or already exists (atomicity)", async function () {
    const { registry, issuer } = await loadFixture(deployWithIssuerFixture);

    // Issue hash2 beforehand so it becomes a duplicate inside the batch
    await registry.connect(issuer).issueCredential(hash2, 0);

    await expect(registry.connect(issuer).issueCredentials([hash1, hash2, hash3], 0))
      .to.be.revertedWithCustomError(registry, "CredentialAlreadyExists")
      .withArgs(hash2);

    // Ensure hash1 was NOT saved because the whole transaction reverted
    expect(await registry.verifyCredential(hash1)).to.be.false;

    // Reject duplicated hash in a batch
    await expect(registry.connect(issuer).issueCredentials([hash1, hash1], 0))
      .to.be.revertedWithCustomError(registry, "CredentialAlreadyExists")
      .withArgs(hash1);
    
    // Also reject if any element in the batch is ZeroHash
    await expect(registry.connect(issuer).issueCredentials([hash1, ethers.ZeroHash], 0))
      .to.be.revertedWithCustomError(registry, "ZeroHash");
  });

  it("Should block batch issuance when issuer is suspended, contract is paused, or caller is not an issuer", async function () {
    const { registry, admin, issuer, otherAccount } = await loadFixture(deployWithIssuerFixture);
    const batch = [hash1, hash2];

    // Non-issuer blocked
    await expect(registry.connect(otherAccount).issueCredentials(batch, 0))
      .to.be.revertedWithCustomError(registry, "NotAnIssuer");

    // Suspended issuer blocked
    await registry.connect(admin).suspendIssuer(issuer.address);
    await expect(registry.connect(issuer).issueCredentials(batch, 0))
      .to.be.revertedWithCustomError(registry, "IssuerIsSuspended");

    // Reinstate issuer, then pause contract
    await registry.connect(admin).reinstateIssuer(issuer.address);
    await registry.connect(admin).pause();
    await expect(registry.connect(issuer).issueCredentials(batch, 0))
      .to.be.revertedWithCustomError(registry, "EnforcedPause");
  });

  it("Should reject an empty batch or an expiry in the past", async function () {
    const { registry, issuer } = await loadFixture(deployWithIssuerFixture);

    await expect(registry.connect(issuer).issueCredentials([], 0))
      .to.be.revertedWithCustomError(registry, "EmptyBatch");

    const past = (await time.latest()) - 1;
    await expect(registry.connect(issuer).issueCredentials([hash1, hash2], past))
      .to.be.revertedWithCustomError(registry, "InvalidExpiry");
  });
});