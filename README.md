# Member 7 – Credential Replacement

This folder contains only Member 7's contribution. It does not replace or include the full project.

## Files
- `member7.patch`: adds the replacement status, relationship fields, event, custom errors, and `replaceCredential` function to the original `contracts/CredentialRegistry.sol`.
- `test/replacement.test.js`: tests the replacement flow.

## Apply the contract patch
Run these commands from the root of the original project:

```bash
git apply --check member7.patch
git apply member7.patch
```

Then copy `test/replacement.test.js` into the project's `test/` directory.

## Run the test

```bash
npx hardhat test test/replacement.test.js
```

## Integration notes
- The patch is based on the original `CredentialRegistry.sol` supplied with the project.
- It appends `Replaced` to the existing enum, preserving the numeric values of existing statuses.
- It appends the two relationship fields to `Credential`.
- It does not implement or modify Member 3's `revokeCredential` or `isExpired` functions.
- Tests are provided but have not been executed in this package. Run them after applying the patch in the full project.
- If the leader has changed the same sections of `CredentialRegistry.sol`, review and merge the patch manually rather than overwriting their work.
