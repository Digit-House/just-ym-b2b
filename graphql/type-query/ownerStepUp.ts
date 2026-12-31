export const GET_OWNER_STEP_UP = `
query OwnerStepUp {
  bookingSecurityStatus {
    requireOwnerStepUp
  }
}
`;

export const SET_OWNER_STEP_UP = `
mutation SetOwnerStepUp($enabled: Boolean!, $stepUpCode: String) {
  setOwnerStepUpRequired(enabled: $enabled, stepUpCode: $stepUpCode) {
    requireOwnerStepUp
  }
}
`;
