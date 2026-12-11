
const { loadFixture } = require("@nomicfoundation/hardhat-toolbox/network-helpers");
const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("CredentialRegistry - Security (M4)", function () {
  const ADMIN_DELAY = 24 * 60 * 60;

  async function deployRegistryFixture() {
    const [admin, newAdmin, otherAccount] = await ethers.getSigners();

    const CredentialRegistry = await ethers.getContractFactory("CredentialRegistry");
    const registry = await CredentialRegistry.deploy();

    return { registry, admin, newAdmin, otherAccount };
  }

  describe("Emergency Pause", function () {
    it("Should allow admin to pause the contract", async function () {
      const { registry } = await loadFixture(deployRegistryFixture);

      await registry.pause();

      expect(await registry.paused()).to.equal(true);
    });

    it("Should allow admin to unpause the contract", async function () {
      const { registry } = await loadFixture(deployRegistryFixture);

      await registry.pause();
      await registry.unpause();

      expect(await registry.paused()).to.equal(false);
    });

    it("Should prevent non-admin from pausing the contract", async function () {
      const { registry, otherAccount } =
        await loadFixture(deployRegistryFixture);

      await expect(
        registry.connect(otherAccount).pause()
      ).to.be.reverted;
    });

    it("Should prevent non-admin from unpausing the contract", async function () {
      const { registry, otherAccount } =
        await loadFixture(deployRegistryFixture);

      await registry.pause();

      await expect(
        registry.connect(otherAccount).unpause()
      ).to.be.reverted;
    });

    it("Should block issuing while paused but still allow verifying", async function () {
      const { registry, otherAccount: issuer } = await loadFixture(deployRegistryFixture);
      const hash = ethers.id("credential-1");

      await registry.addIssuer(issuer.address);
      await registry.connect(issuer).issueCredential(hash, 0);
      await registry.pause();

      await expect(registry.connect(issuer).issueCredential(ethers.id("credential-2"), 0))
      .to.be.revertedWithCustomError(registry, "EnforcedPause");
      expect(await registry.verifyCredential(hash)).to.be.true;
    });
  });

  describe("Admin Transfer Delay", function () {
    it("Should set the admin transfer delay to 24 hours", async function () {
      const { registry } = await loadFixture(deployRegistryFixture);

      expect(await registry.defaultAdminDelay()).to.equal(ADMIN_DELAY);
    });

    it("Should prevent new admin from accepting before the delay", async function () {
      const { registry, newAdmin } =
        await loadFixture(deployRegistryFixture);

      await registry.beginDefaultAdminTransfer(newAdmin.address);

      await expect(
        registry.connect(newAdmin).acceptDefaultAdminTransfer()
      ).to.be.reverted;
    });

    it("Should allow new admin to accept after 24 hours", async function () {
      const { registry, newAdmin } =
        await loadFixture(deployRegistryFixture);

      await registry.beginDefaultAdminTransfer(newAdmin.address);

      await ethers.provider.send("evm_increaseTime", [ADMIN_DELAY]);
      await ethers.provider.send("evm_mine", []);

      await registry.connect(newAdmin).acceptDefaultAdminTransfer();

      expect(
        await registry.hasRole(
          await registry.DEFAULT_ADMIN_ROLE(),
          newAdmin.address
        )
      ).to.equal(true);
    });
  });
});
