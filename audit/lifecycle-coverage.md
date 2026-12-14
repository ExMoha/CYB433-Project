# Credential Lifecycle and Test Coverage

## 1. Overview

This document describes the credential lifecycle implementation and testing performed by Member 3.

The main responsibilities include:
- Credential revocation.
- Revocation reason storage.
- Credential expiration checking.
- Validation of credential state transitions.
- Lifecycle testing and coverage documentation.

## 2. Credential State Diagram

```mermaid
stateDiagram-v2
    [*] --> Active: Issue Credential
    Active --> Revoked: Revoke Credential
    Active --> Replaced: Replace Credential
    Active --> Expired: Expiration Time Reached
    Revoked --> [*]
    Replaced --> [*]
    Expired --> [*]
```

Note: Expiration is determined by the expiry timestamp. It does not necessarily change the stored credential status.

## 3. Lifecycle Functions

### 3.1 revokeCredential()

This function allows:
- The credential's original issuer to revoke it.
- The contract administrator to revoke it.

The function stores the revocation reason and changes the credential status from Active to Revoked.

Unauthorized users cannot revoke credentials. Credentials that are not Active cannot be revoked again.

### 3.2 isExpired()

This function checks whether a credential has passed its expiration timestamp.

- Returns false when the credential has no expiration timestamp.
- Returns false before the expiration timestamp.
- Returns true when the current blockchain timestamp reaches or passes the expiration timestamp.

## 4. Lifecycle Test Cases

The `test/lifecycle.test.js` file contains 15 test cases:

| No. | Test Case |
|---|---|
| 1 | Issuer can revoke their credential |
| 2 | Admin can revoke a credential |
| 3 | Unauthorized user cannot revoke |
| 4 | Another issuer cannot revoke someone else's credential |
| 5 | Revocation reason is stored correctly |
| 6 | Already revoked credential cannot be revoked again |
| 7 | Nonexistent credential cannot be revoked |
| 8 | Credential without expiry never expires |
| 9 | Credential is not expired before expiry |
| 10 | Credential expires after time increases |
| 11 | Credential expires exactly at expiry time |
| 12 | Unknown credential returns false for expiry check |
| 13 | Replaced credential cannot be revoked |
| 14 | Revoked credential cannot be verified |
| 15 | Expired credential cannot be verified |

## 5. Time-Based Testing

The tests use Hardhat Network Helpers:

- `time.latest()` to obtain the current blockchain timestamp.
- `time.increase()` to advance blockchain time.
- `time.increaseTo()` to move directly to the expiration timestamp.

These functions allow testing expiration behavior without waiting in real time.

## 6. Test Execution and Coverage Results

The lifecycle test file contains 15 test cases.

**Execution Status:** Pending verification.

**Test Results:** Not yet confirmed.

**Code Coverage:** Pending execution of the coverage report.

The final test execution and coverage percentages must be added after running the tests.

## 7. Conclusion

The lifecycle implementation and test cases address credential revocation, authorization, revocation reasons, expiration handling, and invalid lifecycle operations.

Final verification is required to confirm that all tests pass and that the required project coverage target of at least 85% is achieved.
