export const GET_PAYMENT_METHODS = `
query PaymentMethods($activeOnly: Boolean) {
  paymentMethods(activeOnly: $activeOnly) {
    accountName
    accountNumber
    bankName
    id
    instructions
    description
    currency
    isActive
    logo
    name
    qrCodeUrl
    type
    createdAt
    updatedAt
  }
}
`;

export const CREATE_PAYMENT_METHOD = `
mutation CreatePaymentMethod($input: PaymentMethodCreateInput!, $stepUpCode: String) {
  createPaymentMethod(input: $input, stepUpCode: $stepUpCode) {
    id
  }
}
`;

export const UPDATE_PAYMENT_METHOD = `
mutation UpdatePaymentMethod($input: PaymentMethodUpdateInput!, $stepUpCode: String) {
  updatePaymentMethod(input: $input, stepUpCode: $stepUpCode) {
    id
  }
}
`;

export const DELETE_PAYMENT_METHOD = `
mutation RemovePaymentMethod($removePaymentMethodId: String!, $stepUpCode: String) {
  removePaymentMethod(id: $removePaymentMethodId, stepUpCode: $stepUpCode) {
    message
    status
  }
}
`;