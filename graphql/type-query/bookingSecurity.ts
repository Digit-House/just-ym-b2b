const REVIEW_FIELDS = `
  id
  kind
  bookingRef
  reason
  status
  amount
  currency
  decidedBy
  decidedAt
  createdAt
  stripeDashboardUrl
`;

const STATUS_FIELDS = `
  level
  updatedBy
  updatedAt
  requireOwnerStepUp
  suggestedLevel
  warnings {
    failed24h
    failed7d
    fraudSignals7d
    byReason24h {
      reason
      count
    }
  }
`;

export const GET_BOOKING_SECURITY_STATUS = `
query BookingSecurityStatus {
  bookingSecurityStatus {${STATUS_FIELDS}}
}
`;

export const SET_BOOKING_SECURITY_LEVEL = `
mutation SetBookingSecurityLevel($level: BookingSecurityLevel!, $stepUpCode: String) {
  setBookingSecurityLevel(level: $level, stepUpCode: $stepUpCode) {${STATUS_FIELDS}}
}
`;

export const SET_OWNER_STEP_UP_REQUIRED = `
mutation SetOwnerStepUpRequired($enabled: Boolean!, $stepUpCode: String) {
  setOwnerStepUpRequired(enabled: $enabled, stepUpCode: $stepUpCode) {${STATUS_FIELDS}}
}
`;

export const GET_PAYMENT_REVIEWS = `
query PaymentReviews($status: PaymentReviewStatus) {
  paymentReviews(status: $status) {${REVIEW_FIELDS}}
}
`;

export const APPROVE_PAYMENT_REVIEW = `
mutation ApprovePaymentReview($id: ID!, $stepUpCode: String) {
  approvePaymentReview(id: $id, stepUpCode: $stepUpCode) {${REVIEW_FIELDS}}
}
`;

export const REJECT_PAYMENT_REVIEW = `
mutation RejectPaymentReview($id: ID!, $stepUpCode: String) {
  rejectPaymentReview(id: $id, stepUpCode: $stepUpCode) {${REVIEW_FIELDS}}
}
`;
