import type { InsightsPaymentT } from "@/graphql/insights";
import PaymentRow from "./PaymentRow";
import SectionCard from "./SectionCard";

const PaymentsCard = ({ payments }: { payments: InsightsPaymentT[] }) => (
  <SectionCard title="Payments" help="Not paid includes customers who left the payment page.">
    {payments.length === 0 ? (
      <p className="text-sm text-gray-500">No payments yet</p>
    ) : (
      <ul className="divide-y divide-gray-100">
        {payments.map((p) => (
          <PaymentRow key={p.method} payment={p} />
        ))}
      </ul>
    )}
  </SectionCard>
);

export default PaymentsCard;
