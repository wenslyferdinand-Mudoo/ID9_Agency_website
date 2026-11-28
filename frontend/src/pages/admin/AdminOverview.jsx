import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import { ArrowUpRight, Briefcase, FileText, Mail, Users } from "lucide-react";

export default function AdminOverview() {
  const [counts, setCounts] = useState({ portfolio: 0, blog: 0, contacts: 0, unread: 0 });

  useEffect(() => {
    let active = true;
    Promise.all([api.get("/portfolio"), api.get("/blog"), api.get("/contact")])
      .then(([p, b, c]) => {
        if (!active) return;
        setCounts({
          portfolio: p.data.length,
          blog: b.data.length,
          contacts: c.data.length,
          unread: c.data.filter((item) => !item.read).length,
        });
      })
      .catch(() => {
        // Keep the last known safe UI state; API errors are handled by the shared client.
      });
    return () => {
      active = false;
    };
  }, []);

  const tiles = [
    { label: "Portfolio items", value: counts.portfolio, icon: Briefcase, to: "/admin/portfolio" },
    { label: "Journal posts", value: counts.blog, icon: FileText, to: "/admin/blog" },
    { label: "Total submissions", value: counts.contacts, icon: Mail, to: "/admin/contacts" },
    { label: "Unread leads", value: counts.unread, icon: Users, to: "/admin/contacts" },
  ];

  return (
    <section className="min-w-0" data-testid="admin-overview">
      <div className="mb-7 sm:mb-10">
        <p className="mb-2 font-ui text-[11px] font-semibold uppercase tracking-[0.2em] text-orange_impact">
          ID9 studio · Workspace
        </p>
        <h1 className="font-display text-3xl font-black tracking-tight sm:text-4xl md:text-5xl">
          Overview
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/55 sm:text-base">
          A quick pulse of the ID9 studio.
        </p>
      </div>

      <div className="grid min-w-0 grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        {tiles.map((tile) => {
          const Icon = tile.icon;
          return (
            <Link
              key={tile.label}
              to={tile.to}
              className="group flex min-w-0 min-h-[148px] flex-col justify-between rounded-2xl border border-white/[0.07] bg-ink-700/60 p-4 transition-colors hover:border-orange_impact/30 hover:bg-ink-700 sm:min-h-[170px] sm:p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-orange_impact/20 bg-orange_impact/10 text-orange_impact">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <ArrowUpRight className="h-4 w-4 text-white/25 transition-colors group-hover:text-orange_impact" aria-hidden="true" />
              </div>
              <div className="mt-5 min-w-0">
                <p className="font-display text-3xl font-black tabular-nums tracking-tight sm:text-4xl">
                  {tile.value}
                </p>
                <p className="mt-1 break-words font-ui text-xs leading-relaxed text-white/55 sm:text-sm">
                  {tile.label}
                </p>
              </div>
            </Link>
          );
        })}
      </div>

      <div className="mt-7 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4 sm:mt-8 sm:p-5">
        <p className="font-ui text-xs leading-relaxed text-white/50">
          Workspace access is active. Choose a section above to manage the agency content and incoming project requests.
        </p>
      </div>
    </section>
  );
}
