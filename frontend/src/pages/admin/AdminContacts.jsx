import { useEffect, useState } from "react";
import api from "@/lib/api";
import { Trash2, MessageCircle, Mail, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { whatsappLink } from "@/lib/brand";

export default function AdminContacts() {
  const [items, setItems] = useState([]);

  const load = () => api.get("/contact").then((r) => setItems(r.data));
  useEffect(() => {
    load();
  }, []);

  const markRead = async (id) => {
    await api.patch(`/contact/${id}/read`);
    load();
  };
  const remove = async (id) => {
    if (!window.confirm("Delete submission?")) return;
    await api.delete(`/contact/${id}`);
    toast.success("Deleted");
    load();
  };

  return (
    <section className="min-w-0" data-testid="admin-contacts">
      <div className="mb-6 flex flex-col gap-2 sm:mb-8">
        <p className="font-ui text-[11px] font-semibold uppercase tracking-[0.2em] text-orange_impact">
          ID9 studio · Inbox
        </p>
        <h1 className="font-display text-3xl font-black tracking-tight sm:text-4xl md:text-5xl">
          Submissions
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-white/50">
          Review incoming project requests and follow up with prospective clients.
        </p>
      </div>

      <div className="space-y-3">
        {items.length === 0 && (
          <div className="rounded-2xl border border-white/[0.07] bg-ink-700/40 px-5 py-8 text-center text-sm text-white/50">
            No submissions yet.
          </div>
        )}
        {items.map((c) => (
          <details
            key={c.id}
            className="group min-w-0 overflow-hidden rounded-2xl border border-white/[0.07] bg-ink-700/50 transition-colors open:border-white/15"
          >
            <summary className="grid min-w-0 cursor-pointer list-none grid-cols-1 gap-3 p-4 marker:hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange_impact sm:grid-cols-12 sm:items-center sm:gap-4 sm:p-5 [&::-webkit-details-marker]:hidden">
              <div className="min-w-0 sm:col-span-5">
                <div className="flex min-w-0 items-center gap-2">
                  {!c.read && (
                    <span
                      className="h-2 w-2 shrink-0 rounded-full bg-orange_impact"
                      aria-label="Unread submission"
                      title="Unread"
                    />
                  )}
                  <p className="truncate font-display font-bold">{c.name}</p>
                </div>
                <p className="break-all text-sm text-white/55">{c.email}</p>
              </div>

              <div className="grid min-w-0 grid-cols-2 gap-3 sm:col-span-4 sm:grid-cols-1 sm:gap-1">
                <div className="min-w-0">
                  <p className="mb-1 text-[10px] font-ui uppercase tracking-[0.16em] text-white/35 sm:hidden">
                    Service
                  </p>
                  <p className="break-words text-sm text-white/75">{c.service || "—"}</p>
                  <p className="break-words text-xs text-white/40">{c.budget || "—"}</p>
                </div>
                <div className="min-w-0 sm:hidden">
                  <p className="mb-1 text-[10px] font-ui uppercase tracking-[0.16em] text-white/35">
                    Received
                  </p>
                  <p className="text-xs leading-relaxed text-white/50">
                    {new Date(c.created_at).toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="hidden min-w-0 text-xs text-white/50 sm:col-span-3 sm:block">
                {new Date(c.created_at).toLocaleString()}
              </div>

              <div className="flex min-w-0 items-center justify-between gap-2 border-t border-white/[0.06] pt-3 sm:col-span-12 sm:justify-end sm:border-0 sm:pt-0 md:col-span-12 lg:col-span-12">
                <span className="text-xs text-white/40 sm:hidden">Open to view details</span>
                <div className="flex items-center gap-2">
                  {!c.read && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        markRead(c.id);
                      }}
                      className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 text-xs font-ui text-white/80 transition-colors hover:bg-white/10"
                      aria-label={`Mark submission from ${c.name} as read`}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Mark read</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      remove(c.id);
                    }}
                    className="grid h-11 w-11 place-items-center rounded-full border border-red-500/20 bg-red-500/10 text-red-400 transition-colors hover:bg-red-500/20"
                    aria-label={`Delete submission from ${c.name}`}
                    title="Delete submission"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </summary>

            <div className="grid min-w-0 gap-5 border-t border-white/[0.06] px-4 pb-5 pt-4 sm:grid-cols-3 sm:px-5">
              <div className="min-w-0 sm:col-span-2">
                <p className="mb-2 font-ui text-[10px] uppercase tracking-[0.2em] text-white/40">
                  Message
                </p>
                <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-white/80">
                  {c.message}
                </p>
              </div>
              <div className="min-w-0 space-y-4 text-sm font-ui">
                <div>
                  <p className="mb-1 text-[10px] uppercase tracking-[0.2em] text-white/40">
                    WhatsApp
                  </p>
                  <p className="break-words text-white/80">{c.whatsapp || "—"}</p>
                </div>
                <div>
                  <p className="mb-1 text-[10px] uppercase tracking-[0.2em] text-white/40">
                    Deadline
                  </p>
                  <p className="break-words text-white/80">{c.deadline || "—"}</p>
                </div>
                <div className="flex flex-col gap-2 pt-1">
                  <a
                    href={`mailto:${c.email}?subject=ID9_AGENCY — Re: ${c.service || "your project"}`}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 text-sm text-white/85 transition-colors hover:bg-white/10"
                  >
                    <Mail className="h-4 w-4" /> Reply by email
                  </a>
                  {c.whatsapp && (
                    <a
                      href={whatsappLink(`Hello ${c.name}, this is ID9_AGENCY following up on your message.`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-orange_impact/30 bg-orange_impact/15 px-4 text-sm text-orange_impact transition-colors hover:bg-orange_impact/20"
                    >
                      <MessageCircle className="h-4 w-4" /> WhatsApp
                    </a>
                  )}
                </div>
              </div>
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}
