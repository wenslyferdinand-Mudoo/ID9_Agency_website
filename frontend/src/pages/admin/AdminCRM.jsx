import { useCallback, useEffect, useMemo, useState } from "react";
import api from "@/lib/api";
import { toast } from "sonner";
import { ArrowRight, BriefcaseBusiness, Loader2, RefreshCw, Search, Users } from "lucide-react";

const STAGES = [
  { id: "new", label: "New" },
  { id: "qualified", label: "Qualified" },
  { id: "proposal", label: "Proposal" },
  { id: "won", label: "Won" },
  { id: "lost", label: "Lost" },
];

const stageLabel = (id) => STAGES.find((stage) => stage.id === id)?.label || "New";

export default function AdminCRM() {
  const [leads, setLeads] = useState([]);
  const [query, setQuery] = useState("");
  const [stageFilter, setStageFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get("/contact");
      setLeads(Array.isArray(response.data) ? response.data : []);
    } catch {
      setError("CRM data could not be loaded. Check the connection and retry.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return leads.filter((lead) => {
      const stage = lead.lead_status || "new";
      const matchesStage = stageFilter === "all" || stage === stageFilter;
      const matchesQuery = !needle || [lead.name, lead.email, lead.service, lead.budget]
        .some((value) => String(value || "").toLowerCase().includes(needle));
      return matchesStage && matchesQuery;
    });
  }, [leads, query, stageFilter]);

  const counts = useMemo(() => STAGES.reduce((result, stage) => {
    result[stage.id] = leads.filter((lead) => (lead.lead_status || "new") === stage.id).length;
    return result;
  }, {}), [leads]);

  const updateStage = async (lead, nextStage) => {
    const previousStage = lead.lead_status || "new";
    if (previousStage === nextStage) return;
    setUpdating(lead.id);
    try {
      await api.patch(`/contact/${encodeURIComponent(lead.id)}/lead-status?lead_status=${encodeURIComponent(nextStage)}`);
      setLeads((current) => current.map((item) => item.id === lead.id ? { ...item, lead_status: nextStage } : item));
      toast.success(`Lead moved to ${stageLabel(nextStage)}`);
    } catch (error) {
      const detail = error?.response?.data?.detail;
      toast.error(
        detail || "The stage change could not be confirmed. Refresh the lead before retrying."
      );
      // Reconcile the UI with persisted state after any ambiguous server response.
      await load();
    } finally {
      setUpdating("");
    }
  };

  return (
    <section className="min-w-0" data-testid="admin-crm">
      <header className="mb-7 flex flex-col gap-4 sm:mb-9 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 font-ui text-[11px] font-semibold uppercase tracking-[0.2em] text-orange_impact">ID9 Studio · Growth</p>
          <h1 className="font-display text-3xl font-black tracking-tight sm:text-4xl md:text-5xl">CRM & Leads</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/50">Qualify incoming project requests and track their commercial progress.</p>
        </div>
        <button type="button" onClick={load} disabled={loading} className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-full border border-white/10 px-4 text-sm text-white/75 transition-colors hover:bg-white/5 disabled:opacity-50 sm:self-auto">
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" /> Refresh
        </button>
      </header>

      <div className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {STAGES.map((stage) => (
          <button key={stage.id} type="button" onClick={() => setStageFilter(stageFilter === stage.id ? "all" : stage.id)} aria-pressed={stageFilter === stage.id} className={`min-h-[76px] rounded-2xl border p-3 text-left transition-colors ${stageFilter === stage.id ? "border-orange_impact/40 bg-orange_impact/10" : "border-white/[0.07] bg-white/[0.025] hover:border-white/15"}`}>
            <span className="block text-[10px] font-ui uppercase tracking-[0.16em] text-white/45">{stage.label}</span>
            <span className="mt-1 block font-display text-2xl font-black tabular-nums">{loading ? "—" : counts[stage.id]}</span>
          </button>
        ))}
      </div>

      <div className="mb-5 flex flex-col gap-3 sm:flex-row">
        <label className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35" aria-hidden="true" />
          <span className="sr-only">Search leads</span>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name, email, service…" className="min-h-12 w-full rounded-xl border border-white/10 bg-white/[0.03] pl-10 pr-4 text-sm text-white outline-none placeholder:text-white/30 focus:border-orange_impact/50" />
        </label>
        <label className="sr-only" htmlFor="crm-stage-filter">Filter leads by stage</label>
        <select id="crm-stage-filter" value={stageFilter} onChange={(event) => setStageFilter(event.target.value)} className="min-h-12 rounded-xl border border-white/10 bg-ink-800 px-4 text-sm text-white outline-none focus:border-orange_impact/50">
          <option value="all">All stages</option>
          {STAGES.map((stage) => <option key={stage.id} value={stage.id}>{stage.label}</option>)}
        </select>
      </div>

      {error && (
        <div role="alert" className="rounded-2xl border border-red-400/20 bg-red-400/[0.06] p-5">
          <p className="text-sm text-red-200">{error}</p>
          <button type="button" onClick={load} className="mt-3 inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-white"><RefreshCw className="h-4 w-4" /> Retry</button>
        </div>
      )}
      {loading && !error && <div className="flex min-h-36 items-center justify-center gap-3 text-sm text-white/45" aria-live="polite"><Loader2 className="h-4 w-4 animate-spin" /> Loading leads…</div>}
      {!loading && !error && filtered.length === 0 && (
        <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] px-5 py-10 text-center">
          <Users className="mx-auto mb-3 h-6 w-6 text-white/30" aria-hidden="true" />
          <p className="font-display text-lg font-bold">No matching leads</p>
          <p className="mt-1 text-sm text-white/45">{leads.length ? "Try another search or stage filter." : "New website submissions will appear here."}</p>
        </div>
      )}

      <div className="grid min-w-0 gap-3 xl:grid-cols-2">
        {filtered.map((lead) => (
          <article key={lead.id} className="min-w-0 rounded-2xl border border-white/[0.07] bg-ink-700/45 p-4 sm:p-5">
            <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <p className="break-words font-display text-lg font-bold">{lead.name}</p>
                <p className="break-all text-sm text-white/50">{lead.email}</p>
                <p className="mt-2 text-xs text-white/40">{lead.service || "Service not specified"} · {lead.budget || "Budget not specified"}</p>
              </div>
              <span className="inline-flex min-h-8 w-fit shrink-0 items-center rounded-full border border-orange_impact/20 bg-orange_impact/[0.07] px-3 text-[11px] font-semibold text-orange_impact">{stageLabel(lead.lead_status || "new")}</span>
            </div>
            <div className="mt-4 flex flex-col gap-3 border-t border-white/[0.06] pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-white/40">{lead.created_at ? new Date(lead.created_at).toLocaleDateString() : "Date unavailable"}</p>
              <label className="flex min-h-11 items-center gap-2 text-xs text-white/55">
                <span>Move to</span>
                <select value={lead.lead_status || "new"} disabled={updating === lead.id} onChange={(event) => updateStage(lead, event.target.value)} aria-label={`Change stage for ${lead.name}`} className="min-h-10 min-w-0 rounded-lg border border-white/10 bg-ink-800 px-3 text-sm text-white outline-none focus:border-orange_impact/50 disabled:opacity-50">
                  {STAGES.map((stage) => <option key={stage.id} value={stage.id}>{stage.label}</option>)}
                </select>
                {updating === lead.id ? <Loader2 className="h-4 w-4 animate-spin" aria-label="Updating" /> : <ArrowRight className="h-4 w-4 text-white/25" aria-hidden="true" />}
              </label>
            </div>
          </article>
        ))}
      </div>

      <p className="mt-7 rounded-xl border border-white/[0.06] bg-white/[0.02] p-4 text-xs leading-relaxed text-white/40">
        CRM currently tracks the five lead stages against existing website submissions. It does not yet create separate client profiles, record calls or notes, assign owners, or calculate revenue forecasts.
      </p>
    </section>
  );
}
