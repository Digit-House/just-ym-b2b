// The API's formatError puts `code` on the error itself; other paths use extensions.code. Falls back to the message.
export const errorCode = (err: unknown): string => {
  // any: the thrown shape differs per Apollo error class.
  const e: any = err;
  const first = e?.errors?.[0] ?? e?.graphQLErrors?.[0];
  return first?.code ?? first?.extensions?.code ?? (err instanceof Error ? err.message : "");
};

/** The owner closed the code dialog; callers stop quietly. */
export class StepUpCancelled extends Error {
  constructor() {
    super("Step-up cancelled");
  }
}

export type StepUpBlock = "OWNER_2FA_NOT_ENROLLED" | "STEP_UP_RATE_LIMITED";

export type StepUpPrompt = {
  /** Resolves the typed code, or null when cancelled. */
  ask: (invalid: boolean) => Promise<string | null>;
  block: (reason: StepUpBlock) => void;
  close: () => void;
};

export type RunWithStepUp = <T>(fn: (stepUpCode?: string) => Promise<T>) => Promise<T>;

// Each code is used for one call only and never kept.
export const runStepUp = async <T>(
  fn: (stepUpCode?: string) => Promise<T>,
  prompt: StepUpPrompt,
): Promise<T> => {
  let stepUpCode: string | undefined;
  let asked = false;
  for (;;) {
    try {
      const result = await fn(stepUpCode);
      if (asked) prompt.close();
      return result;
    } catch (err) {
      const code = errorCode(err);
      const is = (k: string) => code.startsWith(k);
      const blocked = (["OWNER_2FA_NOT_ENROLLED", "STEP_UP_RATE_LIMITED"] as const).find(is);
      if (blocked) {
        prompt.block(blocked);
        throw new StepUpCancelled();
      }
      const invalid = is("STEP_UP_CODE_INVALID");
      if (!invalid && !is("STEP_UP_CODE_REQUIRED")) {
        if (asked) prompt.close();
        throw err;
      }
      asked = true;
      const next = await prompt.ask(invalid);
      if (!next) {
        prompt.close();
        throw new StepUpCancelled();
      }
      stepUpCode = next;
    }
  }
};
