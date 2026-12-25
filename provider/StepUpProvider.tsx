import { createContext, ReactNode, useCallback, useContext, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import ButtonSpinner from "@/components/ButtonSpinner";
import { RunWithStepUp, runStepUp, StepUpBlock, StepUpPrompt } from "@/lib/stepUp";

type View = { invalid: boolean; busy: boolean; blocked?: StepUpBlock } | null;

const StepUpContext = createContext<RunWithStepUp | undefined>(undefined);

export function StepUpProvider({ children }: { children: ReactNode }) {
  const [view, setView] = useState<View>(null);
  const [code, setCode] = useState("");
  const pending = useRef<((code: string | null) => void) | null>(null);

  const settle = useCallback((value: string | null) => {
    const resolve = pending.current;
    pending.current = null;
    setCode("");
    resolve?.(value);
  }, []);

  const prompt = useMemo<StepUpPrompt>(
    () => ({
      ask: (invalid) =>
        new Promise((resolve) => {
          settle(null);
          pending.current = resolve;
          setView({ invalid, busy: false });
        }),
      block: (blocked) => setView({ invalid: false, busy: false, blocked }),
      // A newer prompt that is still waiting stays open.
      close: () => {
        if (!pending.current) setView(null);
      },
    }),
    [settle],
  );

  const run = useCallback<RunWithStepUp>((fn) => runStepUp(fn, prompt), [prompt]);

  const cancel = () => {
    if (view?.busy) return;
    setView(null);
    settle(null);
  };
  const submit = () => {
    const value = code.trim();
    if (!value || !pending.current) return;
    setView({ invalid: false, busy: true });
    settle(value);
  };

  return (
    <StepUpContext.Provider value={run}>
      {children}
      <Dialog open={!!view} onOpenChange={(open) => !open && cancel()}>
        <DialogContent showCloseButton={!view?.busy} onInteractOutside={(e) => e.preventDefault()}>
          {view?.blocked ? (
            <>
              <DialogHeader>
                <DialogTitle>
                  {view.blocked === "STEP_UP_RATE_LIMITED" ? "Please wait" : "Two-factor authentication needed"}
                </DialogTitle>
                <DialogDescription>
                  {view.blocked === "STEP_UP_RATE_LIMITED"
                    ? "Too many wrong codes. Wait 15 minutes."
                    : "Turn on two-factor authentication for your account first."}
                </DialogDescription>
              </DialogHeader>
              {view.blocked === "OWNER_2FA_NOT_ENROLLED" && (
                <Link to="/settings/general" className="text-sm font-medium text-indigo-600 underline" onClick={cancel}>
                  Set up two-factor authentication
                </Link>
              )}
              <DialogFooter>
                <Button type="button" variant="outline" onClick={cancel}>
                  Close
                </Button>
              </DialogFooter>
            </>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle>Enter your code</DialogTitle>
                <DialogDescription>
                  Enter the 6-digit code from your authenticator app, or a backup code.
                </DialogDescription>
              </DialogHeader>
              <Input
                value={code}
                aria-label="Authenticator or backup code"
                autoComplete="one-time-code"
                autoFocus
                maxLength={32}
                disabled={view?.busy}
                onChange={(e) => setCode(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== "Enter") return;
                  e.preventDefault();
                  submit();
                }}
              />
              {view?.invalid && (
                <p role="alert" className="text-sm text-red-600">
                  That code is not valid. Try the next code.
                </p>
              )}
              <DialogFooter>
                <Button type="button" variant="outline" disabled={view?.busy} onClick={cancel}>
                  Cancel
                </Button>
                <Button type="button" disabled={view?.busy || !code.trim()} onClick={submit}>
                  {view?.busy && <ButtonSpinner />}
                  Confirm
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </StepUpContext.Provider>
  );
}

export const useStepUp = () => {
  const run = useContext(StepUpContext);
  if (!run) throw new Error("useStepUp must be used inside <StepUpProvider>");
  return run;
};
