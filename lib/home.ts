/** Which page "/" shows. Only "owner" and "reseller" run dashboard queries. */
export const homePage = (type: string | null | undefined) => {
  if (type === "OWNER") return "owner";
  if (type === "RESELLER") return "reseller";
  if (type === "CONTENT_EDITOR") return "editor";
  return "none";
};
