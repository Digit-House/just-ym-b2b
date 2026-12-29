import { Link } from "react-router-dom";
import { TableCell, TableRow } from "@/components/ui/table";
import type { InsightsProductT } from "@/graphql/insights";
import { formatPrice } from "@/lib/utils";
import { DELETED_TICKET, count, viewedNotBought } from "@/lib/insights";

const TicketRow = ({ product }: { product: InsightsProductT }) => (
  <TableRow>
    <TableCell className="min-w-44 whitespace-normal py-3 [overflow-wrap:anywhere]">
      {product.name === DELETED_TICKET ? (
        <span className="text-gray-500">{product.name}</span>
      ) : (
        <Link to={`/tickets/${product.productId}`} className="font-medium text-indigo-700 hover:underline">
          {product.name}
        </Link>
      )}
      {viewedNotBought(product) && (
        <span className="ml-2 inline-block whitespace-nowrap rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
          Viewed, not bought
        </span>
      )}
    </TableCell>
    <TableCell className="text-right tabular-nums">{count(product.views)}</TableCell>
    <TableCell className="text-right tabular-nums">{count(product.orders)}</TableCell>
    <TableCell className="text-right tabular-nums">
      {product.conversion === null ? (
        <span title="Too few views">
          <span aria-hidden>–</span>
          <span className="sr-only">Too few views</span>
        </span>
      ) : (
        product.conversion.toLocaleString("en-US")
      )}
    </TableCell>
    <TableCell className="text-right tabular-nums">{formatPrice(product.revenue)}</TableCell>
  </TableRow>
);

export default TicketRow;
