import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import {
  AlertCircle,
  ArrowUpRight,
  Briefcase,
  FileText,
  Mail,
  RefreshCw,
  Send,
  Users,
} from "lucide-react";

const EMPTY_METRICS = {
  portfolio_api_records: 0,
  journal_published: 0,
  journal_drafts: 0,
  submissions_total: 0,
  submissions_unread: 0,
  email_notifications_failed: 0,
};

const numberFormat = new Intl.NumberFormat();

function formatMetric(value) {
  return Number.isInteger(value) && value >= 0 ? numberFormat.format(value) : "—";
}

function formatUpdatedAt(value) {
  if (!value) return "Not yet updated";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Update time unavailable";
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export default function AdminOverview() {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [updatedAt, setUpdatedAt] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    api.get("/admin/overview")
      .then(({ data }) => {
        if (!active) return;
        const valid = data && Object.keys(EMPTY_METRICS).every(
          (key) => Number.isInteger(data[key]) && data[key] >= 0
        );
        if (!valid) throw new Error("The dashboard returned an invalid metrics response.");
        setMetrics(data);
        setUpdatedAt(data.generated_at || null);
      })
      .catch((requestError) => {
        if (!active) return;
        setError(
          requestError?.response?.data?.detail ||
          requestError?.message ||
          "Unable to load dashboard metrics. Please try again."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [refreshKey]);

  const tiles = [
    {
      label: "Portfolio API records",
      value: metrics?.portfolio_api_records,
      icon: Briefcase,
      to: "/admin/portfolio",
      hint: "Legacy MongoDB records",
    },
    {
      label: "Published Journal posts",
      value: metrics?.journal_published,
      icon: FileText,
      to: "/admin/blog",
    },
    {
      label: "Journal drafts",
      value: metrics?.journal_drafts,
      icon: FileText,
      to: "/admin/blog",
    },
    {
      label: "Total submissions",
      value: metrics?.submissions_total,
      icon: Mail,
      to: "/admin/contacts",
    },
    {
      label: "Unread submissions",
      value: metrics?.submissions_unread,
      icon: Users,
      to: "/admin/contacts",
    },
    {
      label: "Failed email notifications",
      value: metrics?.email_notifications_failed,
      icon: Send,
      to: "/admin/contacts",
      hint: "Requires delivery review",
    },
  ];

  return (
    <section className="min-w-0" data-testid="admin-overview" aria-busy={loading}>
      <div className="mb-7 flex flex-col gap-4 sm:mb-10 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 font-ui text-[11px] font-semibold uppercase tracking-[0.2em] text-orange_impact">
            ID9 studio · Workspace
          </p>
          <h1 className="font-display text-3xl font-black tracking-tight sm:text-4xl md:text-5xl">
            Overview
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/55 sm:text-base">
            A live operational snapshot of the ID9 studio.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <p className="text-xs text-white/45" aria-live="polite">
            {loading ? "Refreshing metrics…" : `Last updated: ${formatUpdatedAt(updatedAt)}`}
          </p>
          <button
            type="button"
            onClick={() => setRefreshKey((value) => value + 1)}
            disabled={loading}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/10 px-4 text-sm font-ui text-white/80 transition-colors hover:border-orange_impact/40 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
            aria-label="Refresh dashboard metrics"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div
          className="mb-5 flex flex-col gap-3 rounded-2xl border border-red-400/25 bg-red-400/[0.07] p-4 sm:flex-row sm:items-center sm:justify-between"
          role="alert"
          data-testid="admin-overview-error"
        >
          <div className="flex min-w-0 items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-300" aria-hidden="true" />
            <div>
              <p className="font-ui text-sm font-semibold text-red-100">{metrics ? "Refresh failed — showing the last successful snapshot" : "Dashboard data unavailable"}</p>
              <p className="mt-1 break-words text-xs leading-relaxed text-red-100/70">{error}{metrics && updatedAt ? ` Last successful update: ${formatUpdatedAt(updatedAt)}.` : ""}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setRefreshKey((value) => value + 1)}
            className="min-h-11 shrink-0 rounded-xl border border-red-200/20 px-4 text-sm text-red-100 hover:bg-red-100/10"
          >
            Try again
          </button>
        </div>
      )}

      <div className="grid min-w-0 grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:gap-4 xl:grid-cols-3">
        {tiles.map((tile) => {
          const Icon = tile.icon;
          const value = metrics ? formatMetric(tile.value) : loading ? "…" : "—";
          return (
            <Link
              key={tile.label}
              to={tile.to}
              aria-disabled={!metrics}
              onClick={(event) => {
                if (!metrics) event.preventDefault();
              }}
              className={`group flex min-w-0 min-h-[148px] flex-col justify-between rounded-2xl border border-white/[0.07] bg-ink-700/60 p-4 transition-colors sm:min-h-[160px] sm:p-5 ${metrics ? "hover:border-orange_impact/30 hover:bg-ink-700" : "cursor-not-allowed opacity-60"}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-orange_impact/20 bg-orange_impact/10 text-orange_impact">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <ArrowUpRight className="h-4 w-4 text-white/25 transition-colors group-hover:text-orange_impact" aria-hidden="true" />
              </div>
              <div className="mt-5 min-w-0">
                <p className="font-display text-3xl font-black tabular-nums tracking-tight sm:text-4xl" data-testid="admin-overview-metric">
                  {value}
                </p>
                <p className="mt-1 break-words font-ui text-xs leading-relaxed text-white/55 sm:text-sm">
                  {tile.label}
                </p>
                {tile.hint && <p className="mt-1 text-[11px] text-white/35">{tile.hint}</p>}
              </div>
            </Link>
          );
        })}
      </div>

      <div className="mt-7 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4 sm:mt-8 sm:p-5">
        <p className="font-ui text-xs leading-relaxed text-white/55">
          Portfolio count represents legacy MongoDB API records only. It is not a count of published Sanity projects while the two sources remain separate. Journal counts distinguish published posts from records explicitly marked as drafts.
        </p>
      </div>
    </section>
  );
}
