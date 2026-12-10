const { loadFixture, time } = require("@nomicfoundation/hardhat-toolbox/network-helpers");
const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("CredentialRegistry - Issue & Verify (Member 1)", function () {
  const hash = ethers.id("credential-1");

  async function deployWithIssuerFixture() {
    const [admin, issuer, otherAccount] = await ethers.getSigners();

    const registry = await ethers.deployContract("CredentialRegistry");
    await registry.addIssuer(issuer.address);

    return { registry, admin, issuer, otherAccount };
  }

  it("Should issue a credential and emit an event", async function () {
    const { registry, issuer } = await loadFixture(deployWithIssuerFixture);

    await expect(registry.connect(issuer).issueCredential(hash, 0))
      .to.emit(registry, "CredentialIssued")
      .withArgs(hash, issuer.address);

    const credential = await registry.credentials(hash);
    expect(credential.issuer).to.equal(issuer.address);
    expect(credential.status).to.equal(1); // Active
  });

  it("Should verify an issued credential and reject an unknown one", async function () {
    const { registry, issuer } = await loadFixture(deployWithIssuerFixture);

    await registry.connect(issuer).issueCredential(hash, 0);

    expect(await registry.verifyCredential(hash)).to.be.true;
    expect(await registry.verifyCredential(ethers.id("never-issued"))).to.be.false;
  });

  it("Should not issue the same credential twice", async function () {
    const { registry, issuer } = await loadFixture(deployWithIssuerFixture);

    await registry.connect(issuer).issueCredential(hash, 0);

    await expect(registry.connect(issuer).issueCredential(hash, 0))
      .to.be.revertedWithCustomError(registry, "CredentialAlreadyExists")
      .withArgs(hash);
  });

  it("Should reject a zero hash and an expiry in the past", async function () {
    const { registry, issuer } = await loadFixture(deployWithIssuerFixture);

    await expect(registry.connect(issuer).issueCredential(ethers.ZeroHash, 0))
      .to.be.revertedWithCustomError(registry, "ZeroHash");

    const past = (await time.latest()) - 1;
    await expect(registry.connect(issuer).issueCredential(hash, past))
      .to.be.revertedWithCustomError(registry, "InvalidExpiry");
  });

  it("Should not let a non-issuer issue credentials", async function () {
    const { registry, otherAccount } = await loadFixture(deployWithIssuerFixture);

    await expect(registry.connect(otherAccount).issueCredential(hash, 0))
      .to.be.revertedWithCustomError(registry, "NotAnIssuer");
  });
});