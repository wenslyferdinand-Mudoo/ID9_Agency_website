import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import { BriefcaseBusiness, Loader2, RefreshCw, Search, Users } from "lucide-react";

export default function AdminClients() {
  const [records, setRecords] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get("/contact");
      setRecords(Array.isArray(response.data) ? response.data : []);
    } catch {
      setError("Client records could not be loaded. Check the connection and retry.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const clients = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return records.filter((record) => {
      if (record.lead_status !== "won") return false;
      return !needle || [record.name, record.email, record.service]
        .some((value) => String(value || "").toLowerCase().includes(needle));
    });
  }, [records, query]);

  const totalWon = records.filter((record) => record.lead_status === "won").length;

  return (
    <section className="min-w-0" data-testid="admin-clients">
      <header className="mb-7 flex flex-col gap-4 sm:mb-9 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 font-ui text-[11px] font-semibold uppercase tracking-[0.2em] text-orange_impact">ID9 Studio · Relationships</p>
          <h1 className="font-display text-3xl font-black tracking-tight sm:text-4xl md:text-5xl">Clients</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/50">A consolidated view of opportunities marked as Won in the CRM pipeline.</p>
        </div>
        <button type="button" onClick={load} disabled={loading} className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-full border border-white/10 px-4 text-sm text-white/75 transition-colors hover:bg-white/5 disabled:opacity-50 sm:self-auto">
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" /> Refresh
        </button>
      </header>

      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <article className="rounded-2xl border border-white/[0.07] bg-ink-700/45 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs uppercase tracking-[0.16em] text-white/45">Won opportunities</span>
            <BriefcaseBusiness className="h-4 w-4 text-orange_impact" aria-hidden="true" />
          </div>
          <p className="mt-3 font-display text-3xl font-black tabular-nums">{loading ? "—" : totalWon}</p>
          <p className="mt-1 text-xs text-white/40">Derived from CRM stage = Won</p>
        </article>
        <article className="rounded-2xl border border-white/[0.07] bg-ink-700/45 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs uppercase tracking-[0.16em] text-white/45">Visible results</span>
            <Users className="h-4 w-4 text-orange_impact" aria-hidden="true" />
          </div>
          <p className="mt-3 font-display text-3xl font-black tabular-nums">{loading ? "—" : clients.length}</p>
          <p className="mt-1 text-xs text-white/40">After current search filter</p>
        </article>
      </div>

      <label className="relative mb-5 block">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35" aria-hidden="true" />
        <span className="sr-only">Search clients</span>
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name, email or service…" className="min-h-12 w-full rounded-xl border border-white/10 bg-white/[0.03] pl-10 pr-4 text-sm text-white outline-none placeholder:text-white/30 focus:border-orange_impact/50" />
      </label>

      {error && <div role="alert" className="rounded-2xl border border-red-400/20 bg-red-400/[0.06] p-5"><p className="text-sm text-red-200">{error}</p><button type="button" onClick={load} className="mt-3 min-h-10 text-sm font-semibold text-white">Retry</button></div>}
      {loading && !error && <div className="flex min-h-36 items-center justify-center gap-3 text-sm text-white/45" aria-live="polite"><Loader2 className="h-4 w-4 animate-spin" /> Loading clients…</div>}
      {!loading && !error && clients.length === 0 && (
        <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] px-5 py-10 text-center">
          <Users className="mx-auto mb-3 h-6 w-6 text-white/30" aria-hidden="true" />
          <p className="font-display text-lg font-bold">No won opportunities yet</p>
          <p className="mt-1 text-sm text-white/45">Move a qualified lead to Won in the CRM to include it here.</p>
          <Link to="/admin/crm" className="mt-4 inline-flex min-h-10 items-center rounded-full border border-orange_impact/30 px-4 text-sm font-semibold text-orange_impact">Open CRM</Link>
        </div>
      )}

      <div className="grid min-w-0 gap-3 xl:grid-cols-2">
        {clients.map((client) => (
          <article key={client.id} className="min-w-0 rounded-2xl border border-white/[0.07] bg-ink-700/45 p-4 sm:p-5">
            <div className="flex min-w-0 items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-orange_impact/20 bg-orange_impact/10 text-orange_impact"><BriefcaseBusiness className="h-4 w-4" aria-hidden="true" /></span>
              <div className="min-w-0 flex-1">
                <p className="break-words font-display text-lg font-bold">{client.name}</p>
                <p className="break-all text-sm text-white/50">{client.email}</p>
                <p className="mt-2 text-xs text-white/45">{client.service || "Service not specified"}</p>
                <p className="mt-1 text-xs text-white/35">Won {client.lead_status_updated_at ? new Date(client.lead_status_updated_at).toLocaleDateString() : "—"}</p>
              </div>
              <span className="shrink-0 rounded-full border border-emerald-400/20 bg-emerald-400/[0.07] px-3 py-1 text-[10px] font-semibold text-emerald-200">Won</span>
            </div>
            <div className="mt-4 border-t border-white/[0.06] pt-3">
              <Link to="/admin/contacts" className="text-xs font-semibold text-orange_impact hover:text-white">Open original submission →</Link>
            </div>
          </article>
        ))}
      </div>

      <p className="mt-7 rounded-xl border border-white/[0.06] bg-white/[0.02] p-4 text-xs leading-relaxed text-white/40">
        This is an interim client directory derived from won CRM submissions. It does not create separate client profiles or support contracts, invoices, account contacts, project ownership, notes or lifetime value. The current source endpoint is limited to 500 submissions; server pagination is required before the directory can scale beyond that limit.
      </p>
    </section>
  );
}
