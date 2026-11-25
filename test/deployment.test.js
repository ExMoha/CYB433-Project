const { loadFixture } = require("@nomicfoundation/hardhat-toolbox/network-helpers");
const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("CredentialRegistry", function () {
  async function deployRegistryFixture() {
    const [admin, issuer, otherAccount] = await ethers.getSigners();

    const CredentialRegistry = await ethers.getContractFactory("CredentialRegistry");
    const registry = await CredentialRegistry.deploy();

    return { registry, admin, issuer, otherAccount };
  }

  describe("Deployment", function () {
    it("Should make the deployer admin", async function () {
      const { registry, admin } = await loadFixture(deployRegistryFixture);

      const ADMIN_ROLE = await registry.DEFAULT_ADMIN_ROLE();
      expect(await registry.hasRole(ADMIN_ROLE, admin.address)).to.be.true;
    });

    it("Should not make the deployer an issuer", async function () {
      const { registry, admin } = await loadFixture(deployRegistryFixture);

      const ISSUER_ROLE = await registry.ISSUER_ROLE();
      expect(await registry.hasRole(ISSUER_ROLE, admin.address)).to.be.false;
    });
  });
});
