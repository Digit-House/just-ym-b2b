import type { InsightsPaymentT } from "@/graphql/insights";
import { count, paymentName } from "@/lib/insights";

const PaymentRow = ({ payment }: { payment: InsightsPaymentT }) => (
  <li className="grid gap-2 py-3 md:grid-cols-2 md:items-center md:gap-6">
    <div className="min-w-0">
      <p className="break-words font-medium text-gray-900">{paymentName(payment.method)}</p>
      <p className="text-sm tabular-nums text-gray-600">
        Started {count(payment.started)} · Paid {count(payment.paid)} · Not paid {count(payment.notPaid)}
      </p>
    </div>
    <div>
      <p className="mb-1 text-sm text-gray-600">
        {payment.successRate === null ? "No finished payments yet" : `Success rate ${payment.successRate}%`}
      </p>
      <div aria-hidden className="h-2 overflow-hidden rounded-full bg-gray-100">
        <div className="h-full rounded-full bg-indigo-600" style={{ width: `${payment.successRate ?? 0}%` }} />
      </div>
    </div>
  </li>
);

export default PaymentRow;
