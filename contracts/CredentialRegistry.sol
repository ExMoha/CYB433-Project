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
        Revoked
    }

    struct Credential {
        address issuer;
        uint64 issuedAt; // packed with issuer in one storage slot
        uint256 expiresAt; // 0 = no expiry
        Status status;
        uint8 revokeReason;
    }

    mapping(bytes32 => Credential) public credentials;
    mapping(address => bool) public suspended;

    event IssuerAdded(address indexed issuer);
    event IssuerSuspended(address indexed issuer);
    event IssuerReinstated(address indexed issuer);
    event CredentialIssued(bytes32 indexed credentialHash, address indexed issuer);
    event CredentialRevoked(bytes32 indexed credentialHash, uint8 reason);

    error ZeroAddress();
    error IssuerAlreadyRegistered(address issuer);
    error NotAnIssuer(address issuer);
    error IssuerAlreadySuspended(address issuer);
    error IssuerNotSuspended(address issuer);
    error IssuerIsSuspended(address issuer);
    error ZeroHash();
    error CredentialAlreadyExists(bytes32 credentialHash);
    error InvalidExpiry(uint256 expiresAt);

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
        if (credentialHash == bytes32(0)) revert ZeroHash();
        Credential storage credential = credentials[credentialHash];
        if (credential.status != Status.None) revert CredentialAlreadyExists(credentialHash);
        if (expiresAt != 0 && expiresAt <= block.timestamp) revert InvalidExpiry(expiresAt);

        credential.issuer = msg.sender;
        credential.issuedAt = uint64(block.timestamp);
        credential.expiresAt = expiresAt;
        credential.status = Status.Active;
        credential.revokeReason = 0;

        emit CredentialIssued(credentialHash, msg.sender);
    }

    function verifyCredential(bytes32 credentialHash) external view returns (bool) {
        return credentials[credentialHash].status == Status.Active && !isExpired(credentialHash);
    }

    // member 3

    function revokeCredential(bytes32 credentialHash, uint8 reason) external {
        // TODO: only the issuer of this credential or the admin
    }

    function isExpired(bytes32 credentialHash) public view returns (bool) {
        // TODO
    }

    // Member 8: Batch Issuance

    error EmptyBatch();

    function issueCredentials(bytes32[] calldata credentialHashes, uint256 expiresAt) external onlyActiveIssuer whenNotPaused {
        uint256 length = credentialHashes.length;
        if (length == 0) revert EmptyBatch();
        if (expiresAt != 0 && expiresAt <= block.timestamp) revert InvalidExpiry(expiresAt);

        address issuer = msg.sender;
        uint64 issuedAt = uint64(block.timestamp);

        for (uint256 i = 0; i < length; ) {
            bytes32 credentialHash = credentialHashes[i];
            if (credentialHash == bytes32(0)) revert ZeroHash();
            Credential storage credential = credentials[credentialHash];
            if (credential.status != Status.None) revert CredentialAlreadyExists(credentialHash);

            credential.issuer = issuer;
            credential.issuedAt = issuedAt;
            credential.expiresAt = expiresAt;
            credential.status = Status.Active;
            credential.revokeReason = 0;

            emit CredentialIssued(credentialHash, issuer);

            unchecked {
                ++i;
            }
        }
    }
}


