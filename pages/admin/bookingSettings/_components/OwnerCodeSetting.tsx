import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { getOwnerStepUp, setOwnerStepUp } from "@/graphql/ownerStepUp";
import { StepUpCancelled } from "@/lib/stepUp";
import { useStepUp } from "@/provider/StepUpProvider";

const QUERY_KEY = ["owner-step-up"];

/** Saves at once: turning it on or off always asks for the owner's own two-factor code. */
const OwnerCodeSetting = () => {
  const queryClient = useQueryClient();
  const runWithStepUp = useStepUp();
  const { data, isError } = useQuery({ queryKey: QUERY_KEY, queryFn: getOwnerStepUp, retry: 1 });

  const mutation = useMutation({
    mutationFn: (enabled: boolean) => runWithStepUp((code) => setOwnerStepUp(enabled, code)),
    onSuccess: (enabled) => {
      queryClient.setQueryData(QUERY_KEY, enabled);
      toast.success(enabled ? "Code is now required." : "Code is no longer required.");
    },
    onError: (err) => {
      if (err instanceof StepUpCancelled) return;
      toast.error(err instanceof Error ? err.message : "Failed to change the setting");
    },
  });

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 max-w-xl mt-6 flex items-start justify-between gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="ownerCode">Ask for a code on sensitive actions</Label>
        <p className="text-xs text-gray-500">
          On: owners must enter a two-factor code for money, user, role and security changes. This saves at once.
        </p>
        {isError && <p className="text-xs text-red-500">This setting could not be loaded.</p>}
      </div>
      <Switch
        id="ownerCode"
        checked={data ?? false}
        disabled={data === undefined || mutation.isPending}
        onCheckedChange={(next) => mutation.mutate(next)}
      />
    </div>
  );
};

export default OwnerCodeSetting;
