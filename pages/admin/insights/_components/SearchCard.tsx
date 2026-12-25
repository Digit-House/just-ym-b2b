import type { InsightsSearchT } from "@/graphql/insights";
import { count } from "@/lib/insights";
import SectionCard from "./SectionCard";

type Props = {
  title: string;
  help?: string;
  empty: string;
  rows: InsightsSearchT[];
  /** Count only the searches that found nothing. */
  missed?: boolean;
};

const SearchCard = ({ title, help, empty, rows, missed = false }: Props) => (
  <SectionCard title={title} help={help}>
    {rows.length === 0 ? (
      <p className="text-sm text-gray-500">{empty}</p>
    ) : (
      <>
        <div aria-hidden className="flex justify-between border-b border-gray-100 pb-2 text-xs font-medium text-gray-500">
          <span>Term</span>
          <span>{missed ? "Not found" : "Searches"}</span>
        </div>
        <ul className="divide-y divide-gray-100">
          {rows.map((row) => (
            <li key={row.term} className="flex items-start justify-between gap-4 py-2 text-sm">
              <span className="min-w-0 break-words leading-relaxed text-gray-900 [overflow-wrap:anywhere]">{row.term}</span>
              <span className="tabular-nums text-gray-600">
                {count(missed ? row.noResult : row.searches)}
                <span className="sr-only">{missed ? " times not found" : " searches"}</span>
              </span>
            </li>
          ))}
        </ul>
      </>
    )}
  </SectionCard>
);

export default SearchCard;
