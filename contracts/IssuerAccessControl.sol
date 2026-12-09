// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

abstract contract IssuerAccessControl {
    enum IssuerStatus {
        None,
        Active,
        Suspended
    }

    struct Issuer {
        string name;
        IssuerStatus status;
        uint64 addedAt;
        uint64 updatedAt;
    }

    address public admin;
    mapping(address => Issuer) public issuers;

    event AdminUpdated(address indexed oldAdmin, address indexed newAdmin);
    event IssuerAdded(address indexed issuer, string name);
    event IssuerSuspended(address indexed issuer);
    event IssuerReinstated(address indexed issuer);

    error NotAdmin(address caller);
    error NotActiveIssuer(address caller);
    error ZeroAddress();
    error EmptyName();
    error IssuerAlreadyExists(address issuer);
    error IssuerNotFound(address issuer);
    error InvalidIssuerStatus(address issuer, IssuerStatus currentStatus);

    modifier onlyAdmin() {
        if (msg.sender != admin) revert NotAdmin(msg.sender);
        _;
    }

    modifier onlyActiveIssuer() {
        if (issuers[msg.sender].status != IssuerStatus.Active) {
            revert NotActiveIssuer(msg.sender);
        }
        _;
    }

    constructor(address initialAdmin) {
        if (initialAdmin == address(0)) revert ZeroAddress();
        admin = initialAdmin;
        emit AdminUpdated(address(0), initialAdmin);
    }

    function transferAdmin(address newAdmin) external onlyAdmin {
        if (newAdmin == address(0)) revert ZeroAddress();
        address previousAdmin = admin;
        admin = newAdmin;
        emit AdminUpdated(previousAdmin, newAdmin);
    }

    function addIssuer(address issuer, string calldata name) external onlyAdmin {
        if (issuer == address(0)) revert ZeroAddress();
        if (bytes(name).length == 0) revert EmptyName();
        if (issuers[issuer].status != IssuerStatus.None) {
            revert IssuerAlreadyExists(issuer);
        }

        uint64 nowTs = uint64(block.timestamp);
        issuers[issuer] = Issuer({
            name: name,
            status: IssuerStatus.Active,
            addedAt: nowTs,
            updatedAt: nowTs
        });

        emit IssuerAdded(issuer, name);
    }

    function suspendIssuer(address issuer) external onlyAdmin {
        if (issuer == address(0)) revert ZeroAddress();
        Issuer storage info = issuers[issuer];
        if (info.status == IssuerStatus.None) revert IssuerNotFound(issuer);
        if (info.status != IssuerStatus.Active) {
            revert InvalidIssuerStatus(issuer, info.status);
        }

        info.status = IssuerStatus.Suspended;
        info.updatedAt = uint64(block.timestamp);

        emit IssuerSuspended(issuer);
    }

    function reinstateIssuer(address issuer) external onlyAdmin {
        if (issuer == address(0)) revert ZeroAddress();
        Issuer storage info = issuers[issuer];
        if (info.status == IssuerStatus.None) revert IssuerNotFound(issuer);
        if (info.status != IssuerStatus.Suspended) {
            revert InvalidIssuerStatus(issuer, info.status);
        }

        info.status = IssuerStatus.Active;
        info.updatedAt = uint64(block.timestamp);

        emit IssuerReinstated(issuer);
    }

    function isActiveIssuer(address issuer) external view returns (bool) {
        return issuers[issuer].status == IssuerStatus.Active;
    }
}
