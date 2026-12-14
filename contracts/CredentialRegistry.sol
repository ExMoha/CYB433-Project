// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./Security.sol";

// only store a hash of the credential.
// hash is computed off the chain
contract CredentialRegistry is Security {
    bytes32 public constant ISSUER_ROLE = keccak256("ISSUER_ROLE");

    enum Status {
        None,
        Active,
        Revoked,
        Replaced
    }

    struct Credential {
        address issuer;
        uint64 issuedAt;
        Status status;
        uint8 revokeReason;
        uint256 expiresAt; // 0 = no expiry
        bytes32 replaces; // hash of the credential to replace
        bytes32 replacedBy; // hash of the new credential
    }

    mapping(bytes32 => Credential) public credentials;
    mapping(address => bool) public suspended;

    event IssuerAdded(address indexed issuer);
    event IssuerSuspended(address indexed issuer);
    event IssuerReinstated(address indexed issuer);
    event CredentialIssued(bytes32 indexed credentialHash, address indexed issuer);
    event CredentialRevoked(bytes32 indexed credentialHash, uint8 reason);
    event CredentialReplaced(bytes32 indexed oldCredentialHash, bytes32 indexed newCredentialHash, address indexed issuer);

    error ZeroAddress();
    error IssuerAlreadyRegistered(address issuer);
    error NotAnIssuer(address issuer);
    error IssuerAlreadySuspended(address issuer);
    error IssuerNotSuspended(address issuer);
    error IssuerIsSuspended(address issuer);
    error ZeroHash();
    error CredentialAlreadyExists(bytes32 credentialHash);
    error InvalidExpiry(uint256 expiresAt);
    error EmptyBatch();
    error CredentialNotActive(bytes32 credentialHash);
    error NotCredentialIssuer(bytes32 credentialHash, address caller);
    error SameCredentialHash();

    modifier onlyActiveIssuer() {
        if (!hasRole(ISSUER_ROLE, msg.sender)) revert NotAnIssuer(msg.sender);
        if (suspended[msg.sender]) revert IssuerIsSuspended(msg.sender);
        _;
    }

    // Member 2

    function addIssuer(address issuer) external onlyRole(DEFAULT_ADMIN_ROLE) {
        if (issuer == address(0)) revert ZeroAddress();
        if (hasRole(ISSUER_ROLE, issuer)) revert IssuerAlreadyRegistered(issuer);

        suspended[issuer] = false;
        _grantRole(ISSUER_ROLE, issuer);

        emit IssuerAdded(issuer);
    }

    function suspendIssuer(address issuer) external onlyRole(DEFAULT_ADMIN_ROLE) {
        if (issuer == address(0)) revert ZeroAddress();
        if (!hasRole(ISSUER_ROLE, issuer)) revert NotAnIssuer(issuer);
        if (suspended[issuer]) revert IssuerAlreadySuspended(issuer);

        suspended[issuer] = true;

        emit IssuerSuspended(issuer);
    }

    function reinstateIssuer(address issuer) external onlyRole(DEFAULT_ADMIN_ROLE) {
        if (issuer == address(0)) revert ZeroAddress();
        if (!hasRole(ISSUER_ROLE, issuer)) revert NotAnIssuer(issuer);
        if (!suspended[issuer]) revert IssuerNotSuspended(issuer);

        suspended[issuer] = false;

        emit IssuerReinstated(issuer);
    }

    function issueCredential(bytes32 credentialHash, uint256 expiresAt) external onlyActiveIssuer whenNotPaused {
        _issue(credentialHash, expiresAt);
    }

    function verifyCredential(bytes32 credentialHash) external view returns (bool) {
        return credentials[credentialHash].status == Status.Active && !isExpired(credentialHash);
    }

    // member 7

    function replaceCredential(bytes32 oldCredentialHash, bytes32 newCredentialHash, uint256 expiresAt) external onlyActiveIssuer whenNotPaused {
        if (oldCredentialHash == newCredentialHash) revert SameCredentialHash();

        Credential storage oldCredential = credentials[oldCredentialHash];
        if (oldCredential.status != Status.Active || isExpired(oldCredentialHash)) revert CredentialNotActive(oldCredentialHash);
        if (oldCredential.issuer != msg.sender) revert NotCredentialIssuer(oldCredentialHash, msg.sender);

        _issue(newCredentialHash, expiresAt);

        credentials[newCredentialHash].replaces = oldCredentialHash;
        oldCredential.status = Status.Replaced;
        oldCredential.replacedBy = newCredentialHash;

        emit CredentialReplaced(oldCredentialHash, newCredentialHash, msg.sender);
    }

    // member 3

    
// member 3

function revokeCredential(bytes32 credentialHash, uint8 reason) external {
    Credential storage credential = credentials[credentialHash];

    // Only the credential issuer or admin can revoke it.
    if (
        msg.sender != credential.issuer &&
        !hasRole(DEFAULT_ADMIN_ROLE, msg.sender)
    ) {
        revert NotCredentialIssuer(credentialHash, msg.sender);
    }

    // Only active credentials can be revoked.
    if (credential.status != Status.Active) {
        revert CredentialNotActive(credentialHash);
    }

    // Update status and store the revocation reason.
    credential.status = Status.Revoked;
    credential.revokeReason = reason;

    emit CredentialRevoked(credentialHash, reason);
}

function isExpired(bytes32 credentialHash) public view returns (bool) {
    uint256 expiry = credentials[credentialHash].expiresAt;

    // Zero means the credential has no expiry.
    if (expiry == 0) {
        return false;
    }

    return block.timestamp >= expiry;
}

    // Member 8

    function issueCredentials(bytes32[] calldata credentialHashes, uint256 expiresAt) external onlyActiveIssuer whenNotPaused {
        if (credentialHashes.length == 0) revert EmptyBatch();

        for (uint256 i = 0; i < credentialHashes.length; i++) {
            _issue(credentialHashes[i], expiresAt);
        }
    }

    // shared by M1 and M8
    function _issue(bytes32 credentialHash, uint256 expiresAt) private {
        if (credentialHash == bytes32(0)) revert ZeroHash();
        Credential storage credential = credentials[credentialHash];
        if (credential.status != Status.None) revert CredentialAlreadyExists(credentialHash);
        if (expiresAt != 0 && expiresAt <= block.timestamp) revert InvalidExpiry(expiresAt);

        credential.issuer = msg.sender;
        credential.issuedAt = uint64(block.timestamp);
        credential.expiresAt = expiresAt;
        credential.status = Status.Active;

        emit CredentialIssued(credentialHash, msg.sender);
    }
}
