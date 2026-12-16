import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ArrowLeft, Search } from "lucide-react";
import EmptyState from "@/components/EmptyState";
import MascotLoader from "@/components/MascotLoader";
import Pagination from "@/components/Pagination";
import ImageFallback from "@/components/ImageFallback";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useDebounce } from "@/hooks/useDebounce";
import { useCountries } from "@/hooks/useCountries";
import { useCities } from "@/hooks/useCities";
import { useSupplierAttentionDismiss } from "@/hooks/useSupplierAttentionDismiss";
import { getSupplierAttention } from "@/graphql/supplierAttention";
import { preFixImg } from "@/util/initData";
import { SupplierAttentionKind, SupplierAttentionProductT } from "@/types/supplierAttention.type";
import { KIND_LABEL, KIND_ORDER, endedText, fmtDate, fmtMoney, namesText, packageNames } from "@/lib/supplierAttention";

const MAX_COST_ITEMS = 3;

const Row = ({ p }: { p: SupplierAttentionProductT }) => {
  const navigate = useNavigate();
  const { dismiss, pending } = useSupplierAttentionDismiss();
  const kinds = KIND_ORDER.map((k) => ({ k, items: p.items.filter((i) => i.kind === k) })).filter((x) => x.items.length);
  const names = packageNames(p.items);
  const cost = p.items.filter((i) => i.kind === "COST_ABOVE_PRICE");
  const ended = p.items.map(endedText).find(Boolean);
  return (
    <li className="flex flex-col gap-3 rounded-lg border border-gray-200 bg-white p-4 sm:flex-row sm:items-start">
      <ImageFallback
        src={p.image ? preFixImg(p.image) : ""}
        alt={p.name}
        className="h-20 w-full shrink-0 rounded-md object-cover sm:h-16 sm:w-24"
      />
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
          <h3 className="break-words font-semibold text-gray-900">{p.name}</h3>
          <span className="shrink-0 text-xs text-gray-500">since {fmtDate(p.since)}</span>
        </div>
        <ul className="flex flex-wrap gap-2" aria-label="Problems">
          {kinds.map(({ k, items }) => (
            <li key={k} className="rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-800">
              {KIND_LABEL[k]}
              {items.length > 1 && ` (${items.length})`}
            </li>
          ))}
        </ul>
        {ended && <p className="text-sm text-gray-700">{ended}</p>}
        {names.length > 0 && <p className="break-words text-sm text-gray-700">Packages: {namesText(names)}</p>}
        {cost.slice(0, MAX_COST_ITEMS).map((i) => (
          <div key={i.id} className="space-y-0.5 text-sm text-gray-700">
            {i.tickets.map((t, n) => (
              <p key={n} className="break-words">
                {i.optionName ? `${i.optionName} - ` : ""}
                {t.name}: cost {fmtMoney(t.cost)}, your price {fmtMoney(t.sell)}, net {fmtMoney(t.net)}
              </p>
            ))}
          </div>
        ))}
        {cost.length > MAX_COST_ITEMS && (
          <p className="text-sm text-gray-500">and {cost.length - MAX_COST_ITEMS} more with a cost above your price</p>
        )}
        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={() => navigate(`/admin-tickets/edit/${p.productId}`)}
            className="min-h-11 rounded-md bg-indigo-600 px-4 text-sm font-medium text-white hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 sm:min-h-9"
          >
            Open
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => dismiss(p.items.map((i) => i.id))}
            className="min-h-11 rounded-md border border-gray-300 bg-white px-4 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 sm:min-h-9"
          >
            {pending ? "Dismissing..." : "Dismiss"}
          </button>
        </div>
      </div>
    </li>
  );
};

/** Owner list of tickets the supplier sync broke (?attention=1). Dismiss covers every problem shown on the row. */
const SupplierAttentionList = () => {
  // Problem, country and city live in the URL so browser back from an edit page restores them.
  const [params, setParams] = useSearchParams();
  const kindParam = params.get("problem");
  const kind: SupplierAttentionKind | "ALL" = KIND_ORDER.find((k) => k === kindParam) ?? "ALL";
  const countryId = params.get("country") ?? "";
  const cityId = countryId ? params.get("city") ?? "" : "";
  const setFilter = (changes: Record<string, string>) =>
    setParams(
      (p) => {
        const n = new URLSearchParams(p);
        for (const [k, v] of Object.entries(changes)) {
          if (v && v !== "ALL") n.set(k, v);
          else n.delete(k);
        }
        return n;
      },
      { replace: true }
    );
  const [search, setSearch] = useState("");
  const debounced = useDebounce(search.trim(), 500);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  useEffect(() => setPage(1), [kind, countryId, cityId, debounced]);

  const { data: countryData } = useCountries({ limit: 250, page: 1, orderBy: { dir: "asc" }, isPublished: true, search: undefined });
  const { data: cityData } = useCities({
    countryId,
    limit: 250,
    page: 1,
    orderBy: { dir: "desc" },
    isPublished: true,
    search: undefined,
  });
  const filtered = kind !== "ALL" || !!countryId || !!cityId || !!debounced;
  const clearFilters = () => {
    setFilter({ problem: "", country: "", city: "" });
    setSearch("");
  };

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["supplierAttention", "list", kind, countryId, cityId, debounced, page, pageSize],
    queryFn: () =>
      getSupplierAttention(
        {
          ...(kind !== "ALL" && { kind }),
          ...(countryId && { countryId }),
          ...(cityId && { cityId }),
          ...(debounced && { search: debounced }),
        },
        { page, limit: pageSize }
      ),
    placeholderData: keepPreviousData,
    retry: false,
    refetchOnWindowFocus: false,
  });
  // Dismissing the last row of a later page leaves it empty: step back.
  useEffect(() => {
    if (data && !data.data.length && data.total > 0 && page > 1) setPage(page - 1);
  }, [data, page]);

  return (
    <div className="space-y-4">
      <Link
        to="/tickets"
        className="inline-flex min-h-11 items-center gap-1 rounded-md text-sm font-medium text-indigo-600 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 sm:min-h-0"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        All tickets
      </Link>
      <div className="flex flex-col gap-3 rounded-xl border bg-white p-4 shadow-sm md:flex-row md:flex-wrap md:items-center">
        <Select value={kind} onValueChange={(v) => setFilter({ problem: v })}>
          <SelectTrigger className="w-full md:w-72" aria-label="Problem">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All problems</SelectItem>
            {KIND_ORDER.map((k) => (
              <SelectItem key={k} value={k}>
                {KIND_LABEL[k]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={countryId || "ALL"} onValueChange={(v) => setFilter({ country: v, city: "" })}>
          <SelectTrigger className="w-full md:w-56" aria-label="Country">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All countries</SelectItem>
            {countryData?.data?.map((c: any) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {countryId && (
          <Select value={cityId || "ALL"} onValueChange={(v) => setFilter({ city: v })}>
            <SelectTrigger className="w-full md:w-56" aria-label="City">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All cities</SelectItem>
              {cityData?.data?.map((c: any) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        <div className="relative w-full md:max-w-sm">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" aria-hidden="true" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tickets..."
            aria-label="Search tickets"
            className="pl-9"
          />
        </div>
      </div>

      {isLoading ? (
        <MascotLoader label="Loading tickets..." className="py-16" />
      ) : isError || !data ? (
        <EmptyState title="Could not load tickets" description="Please try again.">
          <button
            onClick={() => refetch()}
            className="rounded-md bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1"
          >
            Retry
          </button>
        </EmptyState>
      ) : !data.data.length && filtered ? (
        <EmptyState title="No ticket matches these filters" description="Change the filters or clear them.">
          <button
            type="button"
            onClick={clearFilters}
            className="min-h-11 rounded-md border border-gray-300 bg-white px-4 text-sm font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 sm:min-h-9"
          >
            Clear filters
          </button>
        </EmptyState>
      ) : !data.data.length ? (
        <EmptyState title="Nothing needs attention" description="No ticket has a supplier problem right now." />
      ) : (
        <>
          <ul className="space-y-3">
            {data.data.map((p) => (
              <Row key={p.productId} p={p} />
            ))}
          </ul>
          <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
            <Pagination
              page={page}
              pageSize={pageSize}
              total={data.total}
              onPageChange={setPage}
              onPageSizeChange={(s) => {
                setPageSize(s);
                setPage(1);
              }}
            />
          </div>
        </>
      )}
    </div>
  );
};

export default SupplierAttentionList;
