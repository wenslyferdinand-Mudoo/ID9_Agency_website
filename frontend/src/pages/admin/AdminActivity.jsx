import { useCallback, useEffect, useState } from "react";
import api from "@/lib/api";
import { Activity, ChevronLeft, ChevronRight, Loader2, RefreshCw } from "lucide-react";

const PAGE_SIZE = 25;
const ACTIONS = [
  { value: "", label: "All activity" },
  { value: "crm.stage_changed", label: "CRM stage changes" },
  { value: "contact.mark_read", label: "Submission marked read" },
];

function describe(event) {
  if (event.action === "crm.stage_changed") {
    return `Lead stage changed: ${event.details?.from || "new"} → ${event.details?.to || "unknown"}`;
  }
  if (event.action === "contact.mark_read") return "Submission marked as read";
  return event.action || "Administrative action";
}

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium", timeStyle: "short",
  }).format(date);
}

export default function AdminActivity() {
  const [events, setEvents] = useState([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [action, setAction] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = { limit: PAGE_SIZE, offset };
      if (action) params.action = action;
      const { data } = await api.get("/admin/activity", { params });
      setEvents(Array.isArray(data.items) ? data.items : []);
      setTotal(Number.isInteger(data.total) ? data.total : 0);
    } catch (requestError) {
      setError(requestError?.response?.data?.detail || "Activity history could not be loaded. Retry the request.");
    } finally {
      setLoading(false);
    }
  }, [offset, action]);

  useEffect(() => { load(); }, [load, refreshKey]);

  const page = Math.floor(offset / PAGE_SIZE) + 1;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <section className="min-w-0" data-testid="admin-activity">
      <header className="mb-7 flex flex-col gap-4 sm:mb-9 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 font-ui text-[11px] font-semibold uppercase tracking-[0.2em] text-orange_impact">ID9 Studio · Governance</p>
          <h1 className="font-display text-3xl font-black tracking-tight sm:text-4xl md:text-5xl">Activity Log</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/50">A trace of supported administrative actions, with personal submission content excluded.</p>
        </div>
        <button type="button" onClick={() => setRefreshKey((value) => value + 1)} disabled={loading} className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-full border border-white/10 px-4 text-sm text-white/75 transition-colors hover:bg-white/5 disabled:opacity-50 sm:self-auto">
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" /> Refresh
        </button>
      </header>

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-display text-2xl font-black tabular-nums">{loading ? "—" : total.toLocaleString()}</p>
          <p className="text-xs text-white/40">Recorded events matching this filter</p>
        </div>
        <label className="text-xs text-white/50">
          <span className="sr-only">Filter activity type</span>
          <select value={action} onChange={(event) => { setAction(event.target.value); setOffset(0); }} className="min-h-11 w-full rounded-xl border border-white/10 bg-ink-800 px-3 text-sm text-white outline-none focus:border-orange_impact/50 sm:w-auto">
            {ACTIONS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
        </label>
      </div>

      {error && <div role="alert" className="rounded-2xl border border-red-400/20 bg-red-400/[0.06] p-5"><p className="text-sm text-red-200">{error}</p><button type="button" onClick={() => setRefreshKey((value) => value + 1)} className="mt-3 min-h-10 text-sm font-semibold text-white">Retry</button></div>}
      {loading && !error && <div className="flex min-h-36 items-center justify-center gap-3 text-sm text-white/45" aria-live="polite"><Loader2 className="h-4 w-4 animate-spin" /> Loading activity…</div>}
      {!loading && !error && events.length === 0 && (
        <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] px-5 py-12 text-center">
          <Activity className="mx-auto mb-3 h-6 w-6 text-white/30" aria-hidden="true" />
          <p className="font-display text-lg font-bold">No activity recorded yet</p>
          <p className="mt-1 text-sm text-white/45">Supported CRM and submission actions will appear here.</p>
        </div>
      )}

      {!loading && !error && events.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-white/[0.07] bg-ink-700/35">
          {events.map((event, index) => (
            <article key={event.id} className={`flex min-w-0 gap-3 p-4 sm:gap-4 sm:p-5 ${index ? "border-t border-white/[0.06]" : ""}`}>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-orange_impact/20 bg-orange_impact/10 text-orange_impact"><Activity className="h-4 w-4" aria-hidden="true" /></span>
              <div className="min-w-0 flex-1">
                <p className="break-words text-sm font-semibold text-white">{describe(event)}</p>
                <p className="mt-1 break-all text-xs text-white/40">{event.entity_type} · {event.entity_id}</p>
                <p className="mt-2 text-[11px] text-white/35">{formatDate(event.occurred_at)} · Admin ID: {event.actor_id}</p>
              </div>
            </article>
          ))}
        </div>
      )}

      {!loading && !error && total > PAGE_SIZE && (
        <div className="mt-5 flex items-center justify-between gap-3">
          <p className="text-xs text-white/40">Page {page} of {pages}</p>
          <div className="flex gap-2">
            <button type="button" disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))} className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-white/10 px-3 text-sm text-white/70 disabled:opacity-35"><ChevronLeft className="h-4 w-4" /> Previous</button>
            <button type="button" disabled={offset + PAGE_SIZE >= total} onClick={() => setOffset(offset + PAGE_SIZE)} className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-white/10 px-3 text-sm text-white/70 disabled:opacity-35">Next <ChevronRight className="h-4 w-4" /></button>
          </div>
        </div>
      )}

      <p className="mt-7 rounded-xl border border-white/[0.06] bg-white/[0.02] p-4 text-xs leading-relaxed text-white/40">
        Current coverage records CRM stage changes and submissions marked as read. This is not yet a complete audit of every administrative action. Events are append-only at the application layer; retention policy, tamper-evidence and transactional coupling to all business writes remain future hardening work.
      </p>
    </section>
  );
}
