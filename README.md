# CYB433 Project – Academic Credentials Registry

Ethereum smart contract for issuing, verifying and revoking university credentials without
putting graduates personal data on-chain (only storing keccak256 hashes).

## Members

| # | Name | Student ID | Responsibility |
|---|------|-----------|----------------|
| 1 | Mohammed Alsubhi | 4400777 | Leader: issue/verify credentials, repo, architecture |
| 2 | | | Access control and issuer management |
| 3 | | | Lifecycle: revoke and expiry |
| 4 | | | Emergency pause, admin-role protection, Slither audit |
| 5 | | | Gas optimization |
| 6 | | | Sepolia deployment, hashing script |
| 7 | | | Credential replacement, test coverage, final report |

## Setup

```bash
npm install
npm test
npm run coverage
REPORT_GAS=true npx hardhat test
slither .
```

Deploy: copy `.env.example` to `.env`, add keys, then

```bash
npx hardhat run scripts/deploy.js --network sepolia
npx hardhat verify --network sepolia <ADDRESS>
```
