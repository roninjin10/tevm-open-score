// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

/// A teaching ledger. Units are synthetic integers. No currency can be deposited.
contract StudyVault {
    mapping(address => uint256) public balance;
    uint256 public total;
    uint256 public elapsed;
    function advance(uint256 secondsForward) external { elapsed += secondsForward; }
    uint256 public immutable opensAt;
    event Movement(address indexed owner, bool credit, uint256 units, uint256 remaining);
    constructor(uint256 unlock) { opensAt = unlock; }
    function deposit(uint256 units) external {
        require(units > 0, "Empty deposit");
        balance[msg.sender] += units;
        total += units;
        emit Movement(msg.sender, true, units, balance[msg.sender]);
    }
    function withdraw(uint256 units) external {
        require(elapsed >= opensAt, "Vault locked");
        require(units > 0 && balance[msg.sender] >= units, "Insufficient balance");
        balance[msg.sender] -= units;
        total -= units;
        emit Movement(msg.sender, false, units, balance[msg.sender]);
    }
}
