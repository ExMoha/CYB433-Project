const { loadFixture, time } = require("@nomicfoundation/hardhat-toolbox/network-helpers");
const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("CredentialRegistry - Lifecycle and Coverage (Member 3)", function () {
  const hash = ethers.id("lifecycle-credential-1");
  const newHash = ethers.id("lifecycle-credential-2");
  const unknownHash = ethers.id("unknown-credential");

  async function deployWithIssuerFixture() {
    const [admin, issuer, otherIssuer, outsider] = await ethers.getSigners();

    const registry = await ethers.deployContract("CredentialRegistry");

    await registry.addIssuer(issuer.address);
    await registry.addIssuer(otherIssuer.address);

    return { registry, admin, issuer, otherIssuer, outsider };
  }

  it("allows the issuer to revoke their credential", async function () {
    const { registry, issuer } = await loadFixture(deployWithIssuerFixture);

    await registry.connect(issuer).issueCredential(hash, 0);

    await expect(registry.connect(issuer).revokeCredential(hash, 1))
      .to.emit(registry, "CredentialRevoked")
      .withArgs(hash, 1);

    const credential = await registry.credentials(hash);
    expect(credential.status).to.equal(2);
    expect(credential.revokeReason).to.equal(1);
  });

  it("allows the admin to revoke a credential", async function () {
    const { registry, admin, issuer } = await loadFixture(deployWithIssuerFixture);

    await registry.connect(issuer).issueCredential(hash, 0);

    await expect(registry.connect(admin).revokeCredential(hash, 2))
      .to.emit(registry, "CredentialRevoked")
      .withArgs(hash, 2);

    expect((await registry.credentials(hash)).status).to.equal(2);
  });

  it("rejects revocation by an unauthorized user", async function () {
    const { registry, issuer, outsider } = await loadFixture(deployWithIssuerFixture);

    await registry.connect(issuer).issueCredential(hash, 0);

    await expect(registry.connect(outsider).revokeCredential(hash, 1))
      .to.be.revertedWithCustomError(registry, "NotCredentialIssuer")
      .withArgs(hash, outsider.address);
  });

  it("rejects revocation by another issuer", async function () {
    const { registry, issuer, otherIssuer } = await loadFixture(deployWithIssuerFixture);

    await registry.connect(issuer).issueCredential(hash, 0);

    await expect(registry.connect(otherIssuer).revokeCredential(hash, 1))
      .to.be.revertedWithCustomError(registry, "NotCredentialIssuer");
  });

  it("stores the correct revocation reason", async function () {
    const { registry, issuer } = await loadFixture(deployWithIssuerFixture);

    await registry.connect(issuer).issueCredential(hash, 0);
    await registry.connect(issuer).revokeCredential(hash, 7);

    expect((await registry.credentials(hash)).revokeReason).to.equal(7);
  });

  it("rejects revoking a credential twice", async function () {
    const { registry, issuer } = await loadFixture(deployWithIssuerFixture);

    await registry.connect(issuer).issueCredential(hash, 0);
    await registry.connect(issuer).revokeCredential(hash, 1);

    await expect(registry.connect(issuer).revokeCredential(hash, 2))
      .to.be.revertedWithCustomError(registry, "CredentialNotActive")
      .withArgs(hash);
  });

  it("rejects revoking a nonexistent credential by admin", async function () {
    const { registry, admin } = await loadFixture(deployWithIssuerFixture);

    await expect(registry.connect(admin).revokeCredential(unknownHash, 1))
      .to.be.revertedWithCustomError(registry, "CredentialNotActive")
      .withArgs(unknownHash);
  });

  it("returns false for a credential without expiry", async function () {
    const { registry, issuer } = await loadFixture(deployWithIssuerFixture);

    await registry.connect(issuer).issueCredential(hash, 0);

    expect(await registry.isExpired(hash)).to.equal(false);
  });

  it("returns false before the expiry timestamp", async function () {
    const { registry, issuer } = await loadFixture(deployWithIssuerFixture);

    const expiry = (await time.latest()) + 3600;
    await registry.connect(issuer).issueCredential(hash, expiry);

    expect(await registry.isExpired(hash)).to.equal(false);
  });

  it("returns true after the expiry timestamp", async function () {
    const { registry, issuer } = await loadFixture(deployWithIssuerFixture);

    const expiry = (await time.latest()) + 3600;
    await registry.connect(issuer).issueCredential(hash, expiry);

    await time.increase(3601);

    expect(await registry.isExpired(hash)).to.equal(true);
  });

  it("returns true exactly at the expiry timestamp", async function () {
    const { registry, issuer } = await loadFixture(deployWithIssuerFixture);

    const expiry = (await time.latest()) + 3600;
    await registry.connect(issuer).issueCredential(hash, expiry);

    await time.increaseTo(expiry);

    expect(await registry.isExpired(hash)).to.equal(true);
  });

  it("returns false for an unknown credential expiry check", async function () {
    const { registry } = await loadFixture(deployWithIssuerFixture);

    expect(await registry.isExpired(unknownHash)).to.equal(false);
  });

  it("rejects revocation of a replaced credential", async function () {
    const { registry, issuer } = await loadFixture(deployWithIssuerFixture);

    await registry.connect(issuer).issueCredential(hash, 0);
    await registry.connect(issuer).replaceCredential(hash, newHash, 0);

    await expect(registry.connect(issuer).revokeCredential(hash, 1))
      .to.be.revertedWithCustomError(registry, "CredentialNotActive")
      .withArgs(hash);
  });

  it("does not verify a revoked credential", async function () {
    const { registry, issuer } = await loadFixture(deployWithIssuerFixture);

    await registry.connect(issuer).issueCredential(hash, 0);
    await registry.connect(issuer).revokeCredential(hash, 1);

    expect(await registry.verifyCredential(hash)).to.equal(false);
  });

  it("does not verify an expired credential", async function () {
    const { registry, issuer } = await loadFixture(deployWithIssuerFixture);

    const expiry = (await time.latest()) + 3600;
    await registry.connect(issuer).issueCredential(hash, expiry);

    await time.increase(3601);

    expect(await registry.verifyCredential(hash)).to.equal(false);
  });

  it("rejects revocation by a suspended issuer", async function () {
    const { registry, issuer } = await loadFixture(deployWithIssuerFixture);

    await registry.connect(issuer).issueCredential(hash, 0);
    await registry.suspendIssuer(issuer.address);

    await expect(registry.connect(issuer).revokeCredential(hash, 1))
      .to.be.revertedWithCustomError(registry, "IssuerIsSuspended")
      .withArgs(issuer.address);
  });

  it("rejects revocation while paused", async function () {
    const { registry, issuer } = await loadFixture(deployWithIssuerFixture);

    await registry.connect(issuer).issueCredential(hash, 0);
    await registry.pause();

    await expect(registry.connect(issuer).revokeCredential(hash, 1))
      .to.be.revertedWithCustomError(registry, "EnforcedPause");
  });
});
