
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/utils/Pausable.sol";
import "@openzeppelin/contracts/access/extensions/AccessControlDefaultAdminRules.sol";

abstract contract Security is Pausable, AccessControlDefaultAdminRules {
    uint48 private constant ADMIN_TRANSFER_DELAY = 24 hours;

    constructor()
        AccessControlDefaultAdminRules(ADMIN_TRANSFER_DELAY, msg.sender)
    {}

    function pause() external onlyRole(DEFAULT_ADMIN_ROLE) {
        _pause();
    }

    function unpause() external onlyRole(DEFAULT_ADMIN_ROLE) {
        _unpause();
    }
}
