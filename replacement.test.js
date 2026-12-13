const { loadFixture } = require("@nomicfoundation/hardhat-toolbox/network-helpers");
const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("CredentialRegistry - Replacement (Member 7)", function () {
  const oldHash = ethers.id("member7-old-credential");
  const newHash = ethers.id("member7-corrected-credential");

  async function deployWithIssuerFixture() {
    const [admin, issuer, otherAccount] = await ethers.getSigners();
    const registry = await ethers.deployContract("CredentialRegistry");
    await registry.addIssuer(issuer.address);
    await registry.connect(issuer).issueCredential(oldHash, 0);
    return { registry, admin, issuer, otherAccount };
  }

  it("replaces the old credential and links both credentials", async function () {
    const { registry, issuer } = await loadFixture(deployWithIssuerFixture);

    await expect(registry.connect(issuer).replaceCredential(oldHash, newHash, 0))
      .to.emit(registry, "CredentialReplaced")
      .withArgs(oldHash, newHash, issuer.address);

    const oldCredential = await registry.credentials(oldHash);
    const newCredential = await registry.credentials(newHash);

    expect(oldCredential.status).to.equal(3); // Replaced
    expect(oldCredential.replacedBy).to.equal(newHash);
    expect(newCredential.status).to.equal(1); // Active
    expect(newCredential.replaces).to.equal(oldHash);
  });

  it("rejects replacement by an issuer who did not issue the old credential", async function () {
    const { registry, otherAccount } = await loadFixture(deployWithIssuerFixture);
    await registry.addIssuer(otherAccount.address);

    await expect(
      registry.connect(otherAccount).replaceCredential(oldHash, newHash, 0)
    )
      .to.be.revertedWithCustomError(registry, "NotCredentialIssuer")
      .withArgs(oldHash, otherAccount.address);
  });

  it("rejects replacement when the old credential is no longer active", async function () {
    const { registry, issuer } = await loadFixture(deployWithIssuerFixture);
    await registry.connect(issuer).replaceCredential(oldHash, newHash, 0);

    await expect(
      registry.connect(issuer).replaceCredential(oldHash, ethers.id("third-credential"), 0)
    )
      .to.be.revertedWithCustomError(registry, "CredentialNotActive")
      .withArgs(oldHash);
  });

  it("rejects using the same hash for old and new credentials", async function () {
    const { registry, issuer } = await loadFixture(deployWithIssuerFixture);

    await expect(
      registry.connect(issuer).replaceCredential(oldHash, oldHash, 0)
    ).to.be.revertedWithCustomError(registry, "SameCredentialHash");
  });

  it("rejects replacement when the contract is paused", async function () {
    const { registry, admin, issuer } = await loadFixture(deployWithIssuerFixture);
    await registry.connect(admin).pause();

    await expect(
      registry.connect(issuer).replaceCredential(oldHash, newHash, 0)
    ).to.be.revertedWithCustomError(registry, "EnforcedPause");
  });
});
