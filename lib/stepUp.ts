// The API's formatError puts `code` on the error itself; other paths use extensions.code. Falls back to the message.
export const errorCode = (err: unknown): string => {
  // any: the thrown shape differs per Apollo error class.
  const e: any = err;
  const first = e?.errors?.[0] ?? e?.graphQLErrors?.[0];
  return first?.code ?? first?.extensions?.code ?? (err instanceof Error ? err.message : "");
};
