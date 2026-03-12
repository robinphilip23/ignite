export const CONTRACT_ADDRESS = "0xD9Ae689ff28A48494c2A3A5274186948649D5be3";

export const CONTRACT_ABI = [
  "constructor()",
  "event TicketMinted(bytes32 indexed ticketHash)",
  "event TicketVerified(bytes32 indexed ticketHash)",
  "function admin() view returns (address)",
  "function mintTicket(bytes32 _hash)",
  "function usedTickets(bytes32) view returns (bool)",
  "function validTickets(bytes32) view returns (bool)",
  "function verifyTicket(bytes32 _hash) returns (bool)"
];
