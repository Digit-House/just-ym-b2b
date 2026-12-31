import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { InsightsProductT } from "@/graphql/insights";
import { DEFAULT_SORT, count, nextSort, sortProducts, type SortKeyT } from "@/lib/insights";
import SectionCard from "./SectionCard";
import SortHeader from "./SortHeader";
import TicketRow from "./TicketRow";

const COLUMNS: { key: SortKeyT; label: string }[] = [
  { key: "views", label: "Views" },
  { key: "orders", label: "Orders" },
  { key: "conversion", label: "Bought per 100 views" },
  { key: "revenue", label: "Revenue" },
];
const FIRST_ROWS = 10;

const TicketsCard = ({ products }: { products: InsightsProductT[] }) => {
  const [sort, setSort] = useState(DEFAULT_SORT);
  const [showAll, setShowAll] = useState(false);
  const rows = sortProducts(products, sort);

  return (
    <SectionCard title="Tickets">
      {products.length === 0 ? (
        <p className="text-sm text-gray-500">No ticket views or orders yet</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-gray-600">Ticket</TableHead>
              {COLUMNS.map((c) => (
                <SortHeader
                  key={c.key}
                  column={c.key}
                  label={c.label}
                  sort={sort}
                  onSort={(key) => setSort(nextSort(sort, key))}
                />
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {(showAll ? rows : rows.slice(0, FIRST_ROWS)).map((p) => (
              <TicketRow key={p.productId} product={p} />
            ))}
          </TableBody>
        </Table>
      )}
      {products.length > FIRST_ROWS && (
        <Button variant="outline" className="mt-4" onClick={() => setShowAll(!showAll)}>
          {showAll ? "Show fewer" : `Show all (${count(products.length)})`}
        </Button>
      )}
    </SectionCard>
  );
};

export default TicketsCard;
