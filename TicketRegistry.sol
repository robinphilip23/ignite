// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract TicketRegistry {
    address public admin;
    mapping(bytes32 => bool) public usedTickets;
    mapping(bytes32 => bool) public validTickets;

    event TicketMinted(bytes32 indexed ticketHash);
    event TicketVerified(bytes32 indexed ticketHash);

    constructor() {
        admin = msg.sender;
    }

    modifier onlyAdmin() {
        require(msg.sender == admin, "Not admin");
        _;
    }

    // Function mintTicket(bytes32 _hash): Admin-only. Marks the hash as valid.
    function mintTicket(bytes32 _hash) public onlyAdmin {
        require(!validTickets[_hash], "Ticket already minted");
        validTickets[_hash] = true;
        emit TicketMinted(_hash);
    }

    // Function verifyTicket(bytes32 _hash): Checks if valid AND not used. If so, marks as used and returns true.
    function verifyTicket(bytes32 _hash) public returns (bool) {
        require(validTickets[_hash], "Invalid");
        require(!usedTickets[_hash], "Used");
        
        usedTickets[_hash] = true;
        emit TicketVerified(_hash);
        
        return true;
    }
}
