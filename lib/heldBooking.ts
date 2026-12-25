/** What the owner can do with a held row: the API refuses Resume and Refund while a refund is running. */
export const heldActions = (holdReason?: string | null, paymentMethod?: string | null) => {
  if (holdReason !== "REFUNDING") return "resume-refund" as const;
  return paymentMethod === "AYAPAY" ? ("confirm-manual" as const) : ("wait" as const);
};
