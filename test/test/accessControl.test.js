const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("CredentialRegistry - Access Control (Member 2)", function () {
  let registry;
  let admin, issuer1, outsider;

  beforeEach(async function () {
    [admin, issuer1, outsider] = await ethers.getSigners();
    const CredentialRegistry = await ethers.getContractFactory("CredentialRegistry");
    registry = await CredentialRegistry.deploy();
    await registry.waitForDeployment();
  });

  it("allows admin to add, suspend, and reinstate an issuer with events", async function () {
    await expect(registry.connect(admin).addIssuer(issuer1.address))
      .to.emit(registry, "IssuerAdded")
      .withArgs(issuer1.address);

    expect(await registry.suspended(issuer1.address)).to.equal(false);

    await expect(registry.connect(admin).suspendIssuer(issuer1.address))
      .to.emit(registry, "IssuerSuspended")
      .withArgs(issuer1.address);

    expect(await registry.suspended(issuer1.address)).to.equal(true);

    await expect(registry.connect(admin).reinstateIssuer(issuer1.address))
      .to.emit(registry, "IssuerReinstated")
      .withArgs(issuer1.address);

    expect(await registry.suspended(issuer1.address)).to.equal(false);
  });

  it("rejects outsiders from adding, suspending, or reinstating issuers", async function () {
    await expect(
      registry.connect(outsider).addIssuer(issuer1.address)
    ).to.be.reverted;

    await registry.connect(admin).addIssuer(issuer1.address);

    await expect(
      registry.connect(outsider).suspendIssuer(issuer1.address)
    ).to.be.reverted;

    await registry.connect(admin).suspendIssuer(issuer1.address);

    await expect(
      registry.connect(outsider).reinstateIssuer(issuer1.address)
    ).to.be.reverted;
  });

  it("blocks a suspended issuer from calling onlyActiveIssuer functions", async function () {
    await registry.connect(admin).addIssuer(issuer1.address);
    await registry.connect(admin).suspendIssuer(issuer1.address);

    const sampleHash = ethers.keccak256(ethers.toUtf8Bytes("cred-1"));
    await expect(
      registry.connect(issuer1).issueCredential(sampleHash, 0)
    ).to.be.revertedWithCustomError(registry, "IssuerIsSuspended");
  });

  it("rejects zero address, duplicate issuer, and invalid suspend/reinstate states", async function () {
    await expect(
      registry.connect(admin).addIssuer(ethers.ZeroAddress)
    ).to.be.revertedWithCustomError(registry, "ZeroAddress");

    await expect(
      registry.connect(admin).suspendIssuer(ethers.ZeroAddress)
    ).to.be.revertedWithCustomError(registry, "ZeroAddress");

    await expect(
      registry.connect(admin).reinstateIssuer(ethers.ZeroAddress)
    ).to.be.revertedWithCustomError(registry, "ZeroAddress");

    await registry.connect(admin).addIssuer(issuer1.address);

    await expect(
      registry.connect(admin).addIssuer(issuer1.address)
    ).to.be.revertedWithCustomError(registry, "IssuerAlreadyRegistered");

    await expect(
      registry.connect(admin).reinstateIssuer(issuer1.address)
    ).to.be.revertedWithCustomError(registry, "IssuerNotSuspended");

    await registry.connect(admin).suspendIssuer(issuer1.address);

    await expect(
      registry.connect(admin).suspendIssuer(issuer1.address)
    ).to.be.revertedWithCustomError(registry, "IssuerAlreadySuspended");
  });
});
