# CYB433 Project – Academic Credentials Registry

Ethereum smart contract for issuing, verifying and revoking university credentials without
putting graduates personal data on-chain (only storing keccak256 hashes).

## Roles

| # | Role | Code | Tests | Report | Screenshots |
|---|---|---|---|---|---|
| 1 | Leader: issue and verify | `Credential` struct, `issueCredential`, `verifyCredential` | Issue/verify, success and failure | System architecture: entities diagram, data model | — |
| 2 | Access control | Add/suspend/reinstate issuer, modifiers, input checks and validation | Outsiders rejected, suspended issuer blocked | Access-control matrix | — |
| 3 | Lifecycle and coverage | `revokeCredential` with a reason code, expiry, `isExpired`, blocking invalid status changes | Every status change, expiry with `time.increase()`, + extra edge cases to reach ≥85% coverage | State diagram | All tests passing, coverage summary |
| 4 | Security | Emergency pause (`Pausable`), admin handover protection (`AccessControlDefaultAdminRules`) | Pause/unpause, admin handover delay | Pre deployment audit: Slither outputs and findings table | Slither initial and final runs |
| 5 | Gas optimization | The optimization pass (struct packing, custom errors, `immutable`, caching storage reads) | Keeps all tests passing after the optimizations | Gas analysis: before/after table with the technique behind each saving | Gas report before and after |
| 6 | Deployment and privacy | `scripts/deploy.js`, `scripts/hashCredential.js` (computes the credential hash off-chain) | The off-chain hash matches what verification expects | Industry analysis: public ledger vs central database, trade-offs, what stays off-chain | Deploy terminal output, Etherscan green checkmark |
| 7 | Replacement and final report | `replaceCredential`: issue a corrected credential that points to the old one, which gets marked as replaced | Replacement flow | Puts the PDF together + AI-use declaration | — |
| 8 | Batch issuance and live interaction | `issueCredentials(bytes32[] calldata, uint256)` for issuing a whole class at once, `scripts/interact.js` (3+ live transactions) | Batch issuance, whole batch fails on one bad hash, suspended/paused blocked | Evidence: live transactions with Etherscan links | Etherscan transactions |

## Order of work

```mermaid
flowchart TD
    subgraph S1[" "]
        direction LR
        A["M4: Admin role"]
        B["M6: Test deploy"]
    end
    subgraph S2[" "]
        direction LR
        C["M1: Issue & verify"]
        D["M2: Access control"]
        E["M3: Revoke & expiry"]
        F["M8: Batch issuance"]
        G["M7: Replacement"]
    end
    subgraph S3[" "]
        direction LR
        H["M5: Gas pass"]
        I["M3: Coverage"]
    end
    S1 --> S2 --> S3
    S3 --> J["M4: Final Slither"]
    J --> K["M6: Deploy & verify"]
    K --> N["M8: Live transactions"]
    N --> L["M7: Report & check"]
    L --> M(["Submit"])
```

## Setup

Requires Node.js 20 or 22.

```bash
npm install
npm test
npm run coverage
REPORT_GAS=true npx hardhat test
slither . --filter-paths node_modules
```

Deploy: copy `.env.example` to `.env`, add keys, then

```bash
npx hardhat run scripts/deploy.js --network sepolia
npx hardhat verify --network sepolia <ADDRESS>
```