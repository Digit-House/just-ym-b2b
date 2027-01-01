const LOCK_FIELDS = `
  isLocked
  ticketLockedAt
  ticketLockReason
  refundedAt
  refundedAmount
`;

export const GET_TICKET_LOCK_STATE = `
query TicketLockState($bookingId: ID!, $kind: BookingKind!) {
  ticketLockState(bookingId: $bookingId, kind: $kind) {${LOCK_FIELDS}}
}
`;

export const GET_TICKET_ACCESS_LOGS = `
query TicketAccessLogs($bookingId: ID!, $kind: TicketAccessKind, $page: Int!) {
  ticketAccessLogs(bookingId: $bookingId, kind: $kind, page: $page) {
    total
    pageSize
    items { id kind createdAt actorName guestId ip userAgent targetEmail reason }
  }
}
`;

export const LOCK_TICKETS = `
mutation LockTickets($bookingId: ID!, $kind: BookingKind!, $reason: String!) {
  lockTickets(bookingId: $bookingId, kind: $kind, reason: $reason) {${LOCK_FIELDS}}
}
`;

export const MARK_BOOKING_REFUNDED = `
mutation MarkBookingRefunded($bookingId: ID!, $kind: BookingKind!, $note: String!, $amount: Float, $stepUpCode: String) {
  markBookingRefunded(bookingId: $bookingId, kind: $kind, note: $note, amount: $amount, stepUpCode: $stepUpCode) {${LOCK_FIELDS}}
}
`;

export const UNLOCK_TICKETS = `
mutation UnlockTickets($bookingId: ID!, $kind: BookingKind!, $force: Boolean) {
  unlockTickets(bookingId: $bookingId, kind: $kind, force: $force) {${LOCK_FIELDS}}
}
`;
