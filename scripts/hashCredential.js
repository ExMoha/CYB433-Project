#!/usr/bin/env node

const { AbiCoder, keccak256, randomBytes, hexlify } = require("ethers");

// Fixed field order shared by issuance and verification.
// Solidity equivalent: keccak256(abi.encode(studentId, degree, issuedAt, salt)).
function computeCredentialHash(credential, salt) {
  if (!credential || typeof credential !== "object" || Array.isArray(credential)) {
    throw new Error("Credential must be an object.");
  }

  const { studentId, degree, issuedAt } = credential;
  for (const [name, value] of Object.entries({ studentId, degree, issuedAt })) {
    if (typeof value !== "string" || value.trim().length === 0) {
      throw new Error(`${name} must be a non-empty string.`);
    }
  }

  if (typeof salt !== "string" || !/^0x[0-9a-fA-F]{64}$/.test(salt)) {
    throw new Error("Salt must be 0x followed by 64 hex characters.");
  }

  const encoded = AbiCoder.defaultAbiCoder().encode(
    ["string", "string", "string", "bytes32"],
    [studentId, degree, issuedAt, salt]
  );
  return keccak256(encoded);
}

module.exports = { computeCredentialHash };

if (require.main === module) {
  try {
    const values = process.argv.slice(2);
    if (values.length !== 3 && values.length !== 4) {
      throw new Error("Usage: node scripts/hashCredential.js <studentId> <degree> <issuedAt> [bytes32Salt]");
    }
    const [studentId, degree, issuedAt] = values;
    const salt = values[3] ?? hexlify(randomBytes(32));
    const hash = computeCredentialHash({ studentId, degree, issuedAt }, salt);
    console.log(`Salt: ${salt}`);
    console.log(`Credential hash: ${hash}`);
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exitCode = 1;
  }
}
