
const { loadFixture, time } = require("@nomicfoundation/hardhat-toolbox/network-helpers");
const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("CredentialRegistry - Lifecycle and Coverage (Member 3)", function () {

  const hash = ethers.id("lifecycle-credential-1");
  const newHash = ethers.id("lifecycle-credential-2");
  const unknownHash = ethers.id("unknown-credential");

  async function deployWithIssuerFixture() {
    const [admin, issuer, otherIssuer, outsider] =
      await ethers.getSigners();

    const registry = await ethers.deployContract("CredentialRegistry");

    await registry.addIssuer(issuer.address);
    await registry.addIssuer(otherIssuer.address);

    return { registry, admin, issuer, otherIssuer, outsider };
  }

  // 1. Issuer can revoke their own credential
  it("allows the issuer to revoke their credential", async function () {
    const { registry, issuer } =
      await loadFixture(deployWithIssuerFixture);

    await registry.connect(issuer).issueCredential(hash, 0);

    await expect(registry.connect(issuer).revokeCredential(hash, 1))
      .to.emit(registry, "CredentialRevoked")
      .withArgs(hash, 1);

    const credential = await registry.credentials(hash);

    expect(credential.status).to.equal(2); // Revoked
    expect(credential.revokeReason).to.equal(1);
  });

  // 2. Admin can revoke a credential
  it("allows the admin to revoke a credential", async function () {
    const { registry, admin, issuer } =
      await loadFixture(deployWithIssuerFixture);

    await registry.connect(issuer).issueCredential(hash, 0);

    await expect(registry.connect(admin).revokeCredential(hash, 2))
      .to.emit(registry, "CredentialRevoked")
      .withArgs(hash, 2);

    expect((await registry.credentials(hash)).status).to.equal(2);
  });

  // 3. Unauthorized user cannot revoke
  it("rejects revocation by an unauthorized user", async function () {
    const { registry, issuer, outsider } =
      await loadFixture(deployWithIssuerFixture);

    await registry.connect(issuer).issueCredential(hash, 0);

    await expect(
      registry.connect(outsider).revokeCredential(hash, 1)
    )
      .to.be.revertedWithCustomError(registry, "NotCredentialIssuer")
      .withArgs(hash, outsider.address);
  });

  // 4. Another issuer cannot revoke someone else's credential
  it("rejects revocation by another issuer", async function () {
    const { registry, issuer, otherIssuer } =
      await loadFixture(deployWithIssuerFixture);

    await registry.connect(issuer).issueCredential(hash, 0);

    await expect(
      registry.connect(otherIssuer).revokeCredential(hash, 1)
    )
      .to.be.revertedWithCustomError(registry, "NotCredentialIssuer");
  });

  // 5. Revocation reason is stored
  it("stores the correct revocation reason", async function () {
    const { registry, issuer } =
      await loadFixture(deployWithIssuerFixture);

    await registry.connect(issuer).issueCredential(hash, 0);
    await registry.connect(issuer).revokeCredential(hash, 7);

    const credential = await registry.credentials(hash);

    expect(credential.revokeReason).to.equal(7);
  });

  // 6. Cannot revoke an already revoked credential
  it("rejects revoking a credential twice", async function () {
    const { registry, issuer } =
      await loadFixture(deployWithIssuerFixture);

    await registry.connect(issuer).issueCredential(hash, 0);
    await registry.connect(issuer).revokeCredential(hash, 1);

    await expect(
      registry.connect(issuer).revokeCredential(hash, 2)
    )
      .to.be.revertedWithCustomError(registry, "CredentialNotActive")
      .withArgs(hash);
  });

  // 7. Cannot revoke a credential that was never issued
  it("rejects revoking a nonexistent credential by admin", async function () {
    const { registry, admin } =
      await loadFixture(deployWithIssuerFixture);

    await expect(
      registry.connect(admin).revokeCredential(unknownHash, 1)
    )
      .to.be.revertedWithCustomError(registry, "CredentialNotActive")
      .withArgs(unknownHash);
  });

  // 8. Credential without expiry never expires
  it("returns false for a credential without expiry", async function () {
    const { registry, issuer } =
      await loadFixture(deployWithIssuerFixture);

    await registry.connect(issuer).issueCredential(hash, 0);

    expect(await registry.isExpired(hash)).to.equal(false);
  });

  // 9. Credential is not expired before expiry time
  it("returns false before the expiry timestamp", async function () {
    const { registry, issuer } =
      await loadFixture(deployWithIssuerFixture);

    const expiry = (await time.latest()) + 3600;

    await registry.connect(issuer).issueCredential(hash, expiry);

    expect(await registry.isExpired(hash)).to.equal(false);
  });

  // 10. Credential expires after time increases
  it("returns true after the expiry timestamp", async function () {
    const { registry, issuer } =
      await loadFixture(deployWithIssuerFixture);

    const expiry = (await time.latest()) + 3600;

    await registry.connect(issuer).issueCredential(hash, expiry);

    await time.increase(3601);

    expect(await registry.isExpired(hash)).to.equal(true);
  });

  // 11. Credential expires exactly at expiry timestamp
  it("returns true exactly at the expiry timestamp", async function () {
    const { registry, issuer } =
      await loadFixture(deployWithIssuerFixture);

    const expiry = (await time.latest()) + 3600;

    await registry.connect(issuer).issueCredential(hash, expiry);

    await time.increaseTo(expiry);

    expect(await registry.isExpired(hash)).to.equal(true);
  });

  // 12. Unknown credential has no expiry
  it("returns false for an unknown credential expiry check", async function () {
    const { registry } =
      await loadFixture(deployWithIssuerFixture);

    expect(await registry.isExpired(unknownHash)).to.equal(false);
  });

  // 13. Replaced credentials cannot be revoked
  it("rejects revocation of a replaced credential", async function () {
    const { registry, issuer } =
      await loadFixture(deployWithIssuerFixture);

    await registry.connect(issuer).issueCredential(hash, 0);

    await registry.connect(issuer).replaceCredential(
      hash,
      newHash,
      0
    );

    await expect(
      registry.connect(issuer).revokeCredential(hash, 1)
    )
      .to.be.revertedWithCustomError(registry, "CredentialNotActive")
      .withArgs(hash);
  });

  // 14. Revoked credential cannot be verified
  it("does not verify a revoked credential", async function () {
    const { registry, issuer } =
      await loadFixture(deployWithIssuerFixture);

    await registry.connect(issuer).issueCredential(hash, 0);
    await registry.connect(issuer).revokeCredential(hash, 1);

    expect(await registry.verifyCredential(hash)).to.equal(false);
  });

  // 15. Expired credential cannot be verified
  it("does not verify an expired credential", async function () {
    const { registry, issuer } =
      await loadFixture(deployWithIssuerFixture);

    const expiry = (await time.latest()) + 3600;

    await registry.connect(issuer).issueCredential(hash, expiry);

    await time.increase(3601);

    expect(await registry.verifyCredential(hash)).to.equal(false);
  });

});
