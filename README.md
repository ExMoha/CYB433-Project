# CYB433 Project – Academic Credentials Registry

Ethereum smart contract for issuing, verifying and revoking university credentials without
putting graduates personal data on-chain (only storing keccak256 hashes).

## Team and roles

| # | Member (ID) | Role | Code | Tests | Report |
|---|---|---|---|---|---|
| 1 | Mohammed Alsubhi (4400777) | Leader: issue and verify | `Credential` struct, `issueCredential`, `verifyCredential` | Issue/verify, success and failure | System architecture: entities diagram, data model |
| 2 | Omar Salem (4504584) | Access control | Add/suspend/reinstate issuer, `onlyActiveIssuer` modifier, input checks | Outsiders rejected, suspended issuer blocked | Access-control matrix |
| 3 | Adel Alsubhi (4400182) | Lifecycle and coverage | `revokeCredential` with a reason code, `isExpired`, blocking invalid status changes | Every status change, expiry with `time.increase()`, suspended/paused revocation blocked, edge cases for ≥85% coverage | State diagram |
| 4 | Yamen Hussain (4405521) | Security | Emergency pause (`Pausable`), admin handover protection (`AccessControlDefaultAdminRules`) | Pause/unpause, admin handover delay | Pre-deployment audit: Slither outputs and findings table |
| 5 | Fahad Alharbi (4401448) | Gas optimization | Struct packing (`uint64 issuedAt`, status and revoke reason packed with the issuer) and `scripts/measureGas.js` | Packed fields store and read back correctly | Gas analysis: before/after table with the technique behind each saving |
| 6 | Abdulghani Shaheen (4420645) | Deployment and privacy | `scripts/deploy.js`, `scripts/interact.js` (live transactions), `scripts/hashCredential.js` (salted off-chain hash) | Hash rules, off-chain hash matches on-chain verification | Industry analysis: public ledger vs central database, trade-offs, what stays off-chain |
| 7 | Abdulaziz Khalil (4402832) | Replacement and final report | `replaceCredential`: issue a corrected credential linked to the old one, which is marked as replaced | Replacement flow | Puts the PDF together + AI-use declaration |
| 8 | Mohammed Alruhaili (4405341) | Batch issuance | `issueCredentials(bytes32[] calldata, uint256)` for issuing a whole class at once | Batch issuance, whole batch fails on one bad hash, suspended/paused blocked | Evidence: live transactions with Etherscan links |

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
        C["M1: Issue and verify"]
        D["M2: Access control"]
        E["M3: Revoke and expiry"]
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
    J --> K["M6: Deploy, verify and live transactions"]
    K --> L["M7: Report and check"]
    L --> M(["Submit"])
```

## Deployment

- Network: Ethereum Sepolia (chain ID 11155111)
- Contract address: `0x4BeB6fA7fedDF454BFDc365E1e0C1d5c474a896C`
- Etherscan: https://sepolia.etherscan.io/address/0x4BeB6fA7fedDF454BFDc365E1e0C1d5c474a896C
  
## Setup

Requires Node.js 20 or 22.

```bash
npm install
npm test
npm run coverage
REPORT_GAS=true npx hardhat test
slither . --filter-paths node_modules
```

Deploy: copy `.env.example` to `.env`, add the keys (and `CONTRACT_ADDRESS` after deploying), then

```bash
npx hardhat run scripts/deploy.js --network sepolia
npx hardhat verify --network sepolia <ADDRESS>
npx hardhat run scripts/interact.js --network sepolia
```
