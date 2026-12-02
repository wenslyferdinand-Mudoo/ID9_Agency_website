import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import Logo from "@/components/site/Logo";
import { LayoutGrid, Briefcase, FileText, Mail, LogOut, ExternalLink, Users, UserRound, Activity } from "lucide-react";

const NAV = [
  { to: "/admin", end: true, label: "Overview", icon: LayoutGrid },
  { to: "/admin/portfolio", label: "Portfolio", icon: Briefcase },
  { to: "/admin/blog", label: "Journal", icon: FileText },
  { to: "/admin/contacts", label: "Submissions", icon: Mail },
  { to: "/admin/crm", label: "CRM & Leads", icon: Users },
  { to: "/admin/clients", label: "Clients", icon: UserRound },
  { to: "/admin/activity", label: "Activity Log", icon: Activity },
];

function NavigationLinks({ mobile = false }) {
  return NAV.map((item) => {
    const Icon = item.icon;
    return (
      <NavLink
        key={item.to}
        to={item.to}
        end={item.end}
        aria-label={item.label}
        className={({ isActive }) =>
          mobile
            ? `group flex min-h-12 min-w-0 items-center gap-2.5 rounded-xl border px-3 py-3 text-sm font-ui transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange_impact ${
                isActive
                  ? "border-orange_impact/40 bg-orange_impact/10 text-white"
                  : "border-white/[0.07] bg-white/[0.025] text-white/65 hover:border-white/15 hover:bg-white/[0.06] hover:text-white"
              }`
            : `flex items-center gap-3 rounded-xl border px-3 py-3 text-sm font-ui transition-colors ${
                isActive
                  ? "border-white/10 bg-white/[0.08] text-white"
                  : "border-transparent text-white/60 hover:border-white/[0.06] hover:bg-white/[0.05] hover:text-white"
              }`
        }
        data-testid={`admin-nav-${item.label.toLowerCase()}`}
      >
        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="truncate">{item.label}</span>
      </NavLink>
    );
  });
}

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const onLogout = () => {
    logout();
    nav("/admin/login");
  };

  return (
    <div
      className="min-h-screen min-h-[100dvh] w-full overflow-x-clip bg-ink-900 text-white md:grid md:grid-cols-[250px_minmax(0,1fr)]"
      data-testid="admin-layout"
    >
      <aside className="sticky top-0 hidden h-screen flex-col border-r border-white/[0.06] p-6 md:flex">
        <div className="mb-10 flex items-center gap-3">
          <Logo className="h-9 w-9 shrink-0" />
          <p className="font-display font-black tracking-tight">
            ID9<span className="text-orange_impact">_</span>ADMIN
          </p>
        </div>

        <nav aria-label="Admin navigation" className="space-y-1">
          <NavigationLinks />
        </nav>

        <div className="mt-auto min-w-0 border-t border-white/[0.06] pt-5 font-ui text-sm">
          <p className="mb-4 truncate text-xs text-white/45" title={user?.email}>
            {user?.email}
          </p>
          <a
            href="/"
            className="mb-4 flex min-h-11 items-center gap-2 text-white/70 transition-colors hover:text-orange_impact"
          >
            <ExternalLink className="h-4 w-4" aria-hidden="true" /> Visit site
          </a>
          <button
            onClick={onLogout}
            className="flex min-h-11 items-center gap-2 text-white/70 transition-colors hover:text-orange_impact"
            data-testid="admin-logout"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" /> Sign out
          </button>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="safe-top sticky top-0 z-40 flex min-h-16 items-center justify-between gap-3 border-b border-white/[0.07] bg-ink-900/95 px-4 py-3 backdrop-blur-xl md:hidden">
          <div className="flex min-w-0 items-center gap-2.5">
            <Logo className="h-8 w-8 shrink-0" />
            <div className="min-w-0">
              <p className="font-display text-sm font-black leading-tight tracking-tight">
                ID9<span className="text-orange_impact">_</span>ADMIN
              </p>
              <p className="max-w-[48vw] truncate text-[11px] text-white/45" title={user?.email}>
                {user?.email}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <a
              href="/"
              aria-label="Visit public website"
              className="grid h-11 w-11 place-items-center rounded-xl text-white/65 transition-colors hover:bg-white/5 hover:text-white"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
            <button
              onClick={onLogout}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-white/10 px-3 text-xs font-ui text-white/75 transition-colors hover:bg-white/5 hover:text-white"
              data-testid="admin-logout"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>
        </header>

        <nav
          aria-label="Admin navigation"
          className="grid grid-cols-2 gap-2 border-b border-white/[0.06] bg-ink-900 px-4 py-3 md:hidden"
        >
          <NavigationLinks mobile />
        </nav>

        <main className="min-h-[calc(100dvh-4rem)] min-w-0 px-4 py-6 sm:px-6 sm:py-8 md:px-8 md:py-10 lg:px-10">
          <div className="mx-auto w-full max-w-[1440px] min-w-0">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
