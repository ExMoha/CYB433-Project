const { expect } = require("chai");
const { ethers } = require("hardhat");
const { computeCredentialHash } = require("../scripts/hashCredential");
const { interact } = require("../scripts/interact");

describe("Member 6 - registry integration", function () {
  it("verifies an issued off-chain hash and rejects changed data or salt", async function () {
    const [admin] = await ethers.getSigners();
    const registry = await ethers.deployContract("CredentialRegistry");
    await registry.waitForDeployment();
    await (await registry.addIssuer(admin.address)).wait();
    const credential = { studentId: "demo-001", degree: "BSc", issuedAt: "2026-12-12" };
    const salt = "0x" + "12".repeat(32);
    const hash = computeCredentialHash(credential, salt);
    await (await registry.issueCredential(hash, 0)).wait();
    expect(await registry.verifyCredential(hash)).to.equal(true);
    const changed = computeCredentialHash({ ...credential, degree: "MSc" }, salt);
    expect(await registry.verifyCredential(changed)).to.equal(false);
    const changedSalt = computeCredentialHash(credential, "0x" + "34".repeat(32));
    expect(await registry.verifyCredential(changedSalt)).to.equal(false);
  });

  it("executes three issuance transactions and can run again", async function () {
    const [admin] = await ethers.getSigners();
    const registry = await ethers.deployContract("CredentialRegistry");
    await registry.waitForDeployment();
    for (let run = 0; run < 2; run += 1) {
      const results = await interact(registry, admin, () => {});
      expect(results).to.have.length(3);
      for (const result of results) {
        expect(await registry.verifyCredential(result.hash)).to.equal(true);
      }
    }
  });

  it("rejects unauthorized, suspended and paused callers before issuance", async function () {
    const [admin, outsider] = await ethers.getSigners();
    const registry = await ethers.deployContract("CredentialRegistry");
    await registry.waitForDeployment();
    await expect(interact(registry, outsider, () => {})).to.be.rejectedWith("issuer access");
    await (await registry.addIssuer(admin.address)).wait();
    await (await registry.suspendIssuer(admin.address)).wait();
    await expect(interact(registry, admin, () => {})).to.be.rejectedWith("suspended");
    await (await registry.reinstateIssuer(admin.address)).wait();
    await (await registry.pause()).wait();
    await expect(interact(registry, admin, () => {})).to.be.rejectedWith("paused");
  });
});
