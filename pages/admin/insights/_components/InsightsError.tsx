import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { isOutdatedServer } from "@/lib/insights";

type Props = { error: unknown; retrying: boolean; onRetry: () => void };

const InsightsError = ({ error, retrying, onRetry }: Props) => (
  <div role="alert" className="flex flex-col items-center gap-3 rounded-2xl border border-gray-100 bg-white p-8 text-center shadow-sm">
    <TriangleAlert aria-hidden className="size-8 text-amber-600" />
    <h2 className="text-lg font-bold text-gray-900">Couldn't load the numbers</h2>
    {isOutdatedServer(error) && (
      <p className="text-sm text-gray-600">The server needs an update before this page works.</p>
    )}
    <Button loading={retrying} onClick={onRetry}>
      Try again
    </Button>
  </div>
);

export default InsightsError;
