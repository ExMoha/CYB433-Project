#!/usr/bin/env node

// Computes the Ethereum keccak256 hash used as a credential identifier.
// Keep personal data off-chain. Pass only the values needed to identify the
// credential, and make sure the Solidity contract uses the same field order.

const { keccak256, toUtf8Bytes } = require("ethers");

function usage() {
  console.error("Usage: node scripts/hashCredential.js <studentId> <degree> <issuedAt>");
  process.exitCode = 1;
}

function canonicalize(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("The input must be a JSON object.");
  }

  const keys = Object.keys(value).sort();
  if (keys.length === 0) {
    throw new Error("The input object cannot be empty.");
  }

  return keys
    .map((key) => {
      const field = value[key];
      if (field === null || field === undefined || typeof field === "object") {
        throw new Error(`Field '${key}' must be a non-null primitive value.`);
      }
      return `${key}=${String(field)}`;
    })
    .join("|");
}

try {
  const values = process.argv.slice(2);
  if (values.length !== 3) {
    usage();
  } else {
    const [studentId, degree, issuedAt] = values;
    const canonicalValue = canonicalize({ studentId, degree, issuedAt });
    const hash = keccak256(toUtf8Bytes(canonicalValue));

    console.log(`Canonical value: ${canonicalValue}`);
    console.log(`Credential hash: ${hash}`);
  }
} catch (error) {
  console.error(`Error: ${error.message}`);
  process.exitCode = 1;
}
