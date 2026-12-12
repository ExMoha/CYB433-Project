const { expect } = require("chai");
const { AbiCoder, keccak256 } = require("ethers");
const { computeCredentialHash } = require("../scripts/hashCredential");

describe("Member 6 - off-chain credential hash", function () {
  const credential = {
    studentId: "demo-student-001",
    degree: "BSc Cybersecurity",
    issuedAt: "2026-12-12",
  };
  const salt = "0x" + "12".repeat(32);

  it("matches the agreed ABI field order and types", function () {
    const encoded = AbiCoder.defaultAbiCoder().encode(
      ["string", "string", "string", "bytes32"],
      [credential.studentId, credential.degree, credential.issuedAt, salt]
    );
    expect(computeCredentialHash(credential, salt)).to.equal(keccak256(encoded));
  });

  it("reproduces the hash when object properties are reordered", function () {
    const reordered = {
      issuedAt: credential.issuedAt,
      degree: credential.degree,
      studentId: credential.studentId,
    };
    expect(computeCredentialHash(reordered, salt)).to.equal(
      computeCredentialHash(credential, salt)
    );
  });

  it("changes the hash when the salt changes", function () {
    expect(computeCredentialHash(credential, "0x" + "34".repeat(32))).not.to.equal(
      computeCredentialHash(credential, salt)
    );
  });

  it("changes the hash when each credential field changes", function () {
    for (const field of ["studentId", "degree", "issuedAt"]) {
      expect(
        computeCredentialHash({ ...credential, [field]: credential[field] + "-changed" }, salt)
      ).not.to.equal(computeCredentialHash(credential, salt));
    }
  });

  it("keeps ambiguous delimiter inputs distinct", function () {
    const first = { studentId: "x", degree: "A|issuedAt=B", issuedAt: "C" };
    const second = { studentId: "x", degree: "A", issuedAt: "B|issuedAt=C" };
    expect(computeCredentialHash(first, salt)).not.to.equal(
      computeCredentialHash(second, salt)
    );
  });

  it("rejects invalid salts", function () {
    for (const invalid of [undefined, "", "0x12", "0x" + "gg".repeat(32)]) {
      expect(() => computeCredentialHash(credential, invalid)).to.throw("Salt");
    }
  });

  it("rejects invalid credentials and empty fields", function () {
    for (const invalid of [null, [], "credential"]) {
      expect(() => computeCredentialHash(invalid, salt)).to.throw("Credential");
    }
    for (const field of ["studentId", "degree", "issuedAt"]) {
      for (const invalid of [undefined, "", " ", 42]) {
        expect(() =>
          computeCredentialHash({ ...credential, [field]: invalid }, salt)
        ).to.throw(field);
      }
    }
  });
});
