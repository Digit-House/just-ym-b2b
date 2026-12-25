import { useState } from "react";
import { LockOpen } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import ButtonSpinner from "@/components/ButtonSpinner";
import { unlockAccount } from "@/graphql/user";
import { useUser } from "@/provider/UserProvider";
import { UserManagementT } from "@/types/user.type";

/** OWNER only, never on the owner's own row. */
const UnlockAccountButton = ({ user }: { user: UserManagementT }) => {
  const { user: me } = useUser();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  if (me?.type !== "OWNER" || me.id === user.id) return null;

  const run = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await unlockAccount(user.id);
      toast.success("Account unlocked");
      setOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not unlock the account");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        title="Unlock account"
        aria-label={`Unlock account of ${user.username}`}
        onClick={() => setOpen(true)}
        className="p-2 text-amber-600 hover:bg-amber-50 rounded-lg"
      >
        <LockOpen size={16} />
      </button>
      <Dialog open={open} onOpenChange={(o) => !busy && setOpen(o)}>
        <DialogContent className="text-left" showCloseButton={!busy}>
          <DialogHeader>
            <DialogTitle>Unlock account?</DialogTitle>
            <DialogDescription>{user.username} can try to sign in again.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={busy} onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="button" disabled={busy} onClick={() => void run()}>
              {busy && <ButtonSpinner />}
              Unlock account
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default UnlockAccountButton;
