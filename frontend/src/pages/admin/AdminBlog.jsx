import { useCallback, useEffect, useState } from "react";
import api, { formatApiError } from "@/lib/api";
import { Pencil, Trash2, Plus, X, RefreshCw, ChevronLeft, ChevronRight, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";

const PAGE_SIZE = 10;
const EMPTY = {
  title: "",
  category: "Branding",
  excerpt: "",
  content: "",
  cover_image: "",
  author: "ID9 Editorial",
  read_time: "5 min read",
  published: false,
  featured: false,
};

export default function AdminBlog() {
  const [items, setItems] = useState([]);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ ...EMPTY });
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [mutatingId, setMutatingId] = useState(null);
  const [loadError, setLoadError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const params = { limit: PAGE_SIZE, offset: page * PAGE_SIZE };
      if (statusFilter !== "all") params.published = statusFilter === "published";
      const { data } = await api.get("/admin/blog", { params });
      setItems(Array.isArray(data?.items) ? data.items : []);
      setTotal(Number.isFinite(data?.total) ? data.total : 0);
    } catch (error) {
      setLoadError(formatApiError(error.response?.data?.detail) || "Unable to load Journal articles.");
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const set = (key) => (event) =>
    setForm((current) => ({ ...current, [key]: event?.target ? event.target.value : event }));

  const onSave = async (publish) => {
    if (saving) return;
    if (!form.title.trim() || !form.category.trim() || !form.excerpt.trim() || !form.content.trim() || !form.cover_image.trim()) {
      toast.error("Complete the title, category, excerpt, content and cover image before saving.");
      return;
    }

    const wasPublished = editing !== "new" && Boolean(form.published);
    if (publish && !window.confirm("Publish this article? It will become visible on the public website.")) return;
    if (!publish && wasPublished && !window.confirm("Unpublish this article? It will immediately disappear from the public website.")) return;

    const payload = { ...form, published: Boolean(publish) };
    setSaving(true);
    try {
      if (editing === "new") await api.post("/blog", payload);
      else await api.put(`/blog/${editing}`, payload);
      toast.success(publish ? "Article published" : "Draft saved");
      setEditing(null);
      await load();
    } catch (error) {
      toast.error(formatApiError(error.response?.data?.detail) || "Unable to save this article.");
    } finally {
      setSaving(false);
    }
  };

  const onTogglePublication = async (post) => {
    const nextPublished = !post.published;
    const message = nextPublished
      ? `Publish “${post.title}”? It will become visible on the public website.`
      : `Unpublish “${post.title}”? It will disappear from the public website.`;
    if (!window.confirm(message)) return;

    setMutatingId(post.id);
    try {
      await api.put(`/blog/${post.id}`, { ...post, published: nextPublished });
      toast.success(nextPublished ? "Article published" : "Article unpublished");
      await load();
    } catch (error) {
      toast.error(formatApiError(error.response?.data?.detail) || "Unable to change publication status.");
    } finally {
      setMutatingId(null);
    }
  };

  const onDelete = async (id) => {
    if (!window.confirm("Delete this article permanently? This action cannot be undone.")) return;
    setMutatingId(id);
    try {
      await api.delete(`/blog/${id}`);
      toast.success("Article deleted");
      if (items.length === 1 && page > 0) setPage((value) => value - 1);
      else await load();
    } catch (error) {
      toast.error(formatApiError(error.response?.data?.detail) || "Unable to delete this article.");
    } finally {
      setMutatingId(null);
    }
  };

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div data-testid="admin-blog">
      <div className="mb-6 flex flex-col items-start justify-between gap-4 sm:mb-8 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-3xl font-black tracking-tight sm:text-4xl md:text-5xl">Journal</h1>
          <p className="mt-2 text-sm text-white/50">New articles are saved as drafts. Publication always requires explicit confirmation.</p>
        </div>
        <button
          type="button"
          onClick={() => { setForm({ ...EMPTY }); setEditing("new"); }}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-orange_impact px-5 py-2.5 font-ui text-sm font-semibold text-ink-900 sm:w-auto"
          data-testid="admin-blog-new"
        >
          <Plus className="h-4 w-4" /> New post
        </button>
      </div>

      <div className="mb-5 flex flex-wrap items-center gap-2" aria-label="Filter Journal articles">
        {[
          { value: "all", label: "All articles" },
          { value: "draft", label: "Drafts" },
          { value: "published", label: "Published" },
        ].map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => { setStatusFilter(option.value); setPage(0); }}
            aria-pressed={statusFilter === option.value}
            className={`min-h-10 rounded-full border px-4 py-2 text-sm font-ui transition-colors ${
              statusFilter === option.value
                ? "border-orange_impact bg-orange_impact/10 text-orange_impact"
                : "border-white/10 bg-white/[0.03] text-white/65 hover:bg-white/[0.08]"
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="rounded-2xl border border-white/10 bg-ink-700/30 p-8 text-center text-white/60" role="status">Loading Journal…</div>
      ) : loadError ? (
        <div className="rounded-2xl border border-red-400/20 bg-red-400/5 p-6" role="alert">
          <p className="text-sm text-red-200">{loadError}</p>
          <button type="button" onClick={load} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full border border-white/15 px-4 text-sm">
            <RefreshCw className="h-4 w-4" /> Retry
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-ink-700/30 p-8 text-center">
          <p className="font-medium text-white/80">No articles found</p>
          <p className="mt-1 text-sm text-white/45">
            {statusFilter === "draft" ? "No drafts are waiting for review." : statusFilter === "published" ? "No published articles in this view." : "Create your first Journal article."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((post) => (
            <article key={post.id} className="grid grid-cols-12 items-center gap-4 rounded-2xl border border-white/[0.06] bg-ink-700/50 p-4">
              {post.cover_image ? (
                <img src={post.cover_image} alt="" loading="lazy" className="col-span-3 aspect-video rounded-lg object-cover md:col-span-2" />
              ) : (
                <div className="col-span-3 aspect-video rounded-lg bg-white/5 md:col-span-2" aria-hidden="true" />
              )}
              <div className="col-span-9 min-w-0 md:col-span-7">
                <p className="text-[10px] font-ui uppercase tracking-[0.2em] text-orange_impact">
                  {post.category} · {post.published ? "Published" : "Draft"}
                </p>
                <h3 className="line-clamp-1 font-display text-lg font-bold">{post.title}</h3>
                <p className="line-clamp-1 font-inter text-sm text-white/55">{post.excerpt}</p>
              </div>
              <div className="col-span-12 flex flex-wrap justify-end gap-2 md:col-span-3">
                <button
                  type="button"
                  onClick={() => { setForm({ ...EMPTY, ...post }); setEditing(post.id); }}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 text-xs font-ui hover:bg-white/10"
                  aria-label={`Edit ${post.title}`}
                  disabled={mutatingId === post.id}
                >
                  <Pencil className="h-3 w-3" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => onTogglePublication(post)}
                  disabled={mutatingId === post.id}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 text-xs font-ui hover:bg-white/10 disabled:opacity-50"
                  aria-label={post.published ? `Unpublish ${post.title}` : `Publish ${post.title}`}
                >
                  {post.published ? <><EyeOff className="h-3.5 w-3.5" /> Unpublish</> : <><Eye className="h-3.5 w-3.5" /> Publish</>}
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(post.id)}
                  disabled={mutatingId === post.id}
                  className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-red-500/20 bg-red-500/10 text-red-400 hover:bg-red-500/20 disabled:opacity-50"
                  aria-label={`Delete ${post.title}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {!loading && !loadError && total > PAGE_SIZE && (
        <div className="mt-5 flex items-center justify-between gap-3">
          <p className="text-sm text-white/50">{page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, total)} of {total}</p>
          <div className="flex gap-2">
            <button type="button" disabled={page === 0} onClick={() => setPage((value) => Math.max(0, value - 1))} className="inline-flex min-h-11 items-center gap-1 rounded-full border border-white/10 px-3 text-sm disabled:opacity-40">
              <ChevronLeft className="h-4 w-4" /> Previous
            </button>
            <button type="button" disabled={page + 1 >= pageCount} onClick={() => setPage((value) => Math.min(pageCount - 1, value + 1))} className="inline-flex min-h-11 items-center gap-1 rounded-full border border-white/10 px-3 text-sm disabled:opacity-40">
              Next <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4 backdrop-blur-md">
          <div className="relative max-h-[calc(100dvh-2rem)] w-full max-w-3xl overflow-y-auto overscroll-contain rounded-3xl border border-white/10 bg-ink-800 p-5 sm:p-8">
            <button type="button" onClick={() => !saving && setEditing(null)} disabled={saving} className="absolute right-4 top-4 inline-flex min-h-11 min-w-11 items-center justify-center text-white/60 disabled:opacity-40" aria-label="Close editor">
              <X className="h-5 w-5" />
            </button>
            <h2 className="mb-2 pr-12 font-display text-3xl font-black tracking-tighter">{editing === "new" ? "New post" : "Edit post"}</h2>
            <p className="mb-6 text-sm text-white/50">{form.published ? "This article is publicly visible. Save as draft to unpublish it." : "This article remains private until you explicitly publish it."}</p>
            <div className="grid gap-5 md:grid-cols-2">
              <I label="Title" value={form.title} onChange={set("title")} full />
              <I label="Category" value={form.category} onChange={set("category")} />
              <I label="Author" value={form.author} onChange={set("author")} />
              <I label="Read time" value={form.read_time} onChange={set("read_time")} />
              <I label="Cover image URL" value={form.cover_image} onChange={set("cover_image")} />
              <I label="Excerpt" value={form.excerpt} onChange={set("excerpt")} full />
              <T label="Content (Markdown-lite: ##, **bold**, lists)" value={form.content} onChange={set("content")} full rows={10} />
              <label className="inline-flex min-h-11 items-center gap-3 text-sm font-ui">
                <input type="checkbox" checked={!!form.featured} onChange={(event) => setForm((current) => ({ ...current, featured: event.target.checked }))} className="h-4 w-4 accent-orange-500" />
                Featured
              </label>
            </div>
            <div className="mt-8 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end sm:gap-3">
              <button type="button" onClick={() => setEditing(null)} disabled={saving} className="min-h-11 px-5 py-2 text-sm text-white/70 disabled:opacity-40">Cancel</button>
              <button type="button" onClick={() => onSave(false)} disabled={saving} className="min-h-11 rounded-full border border-white/15 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
                {saving ? "Saving…" : "Save draft"}
              </button>
              <button type="button" onClick={() => onSave(true)} disabled={saving} className="min-h-11 rounded-full bg-orange_impact px-6 py-2.5 text-sm font-semibold text-ink-900 disabled:opacity-50">
                {saving ? "Saving…" : form.published ? "Save published changes" : "Publish"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function I({ label, value, onChange, full }) {
  const id = `journal-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  return (
    <div className={full ? "md:col-span-2" : ""}>
      <label htmlFor={id} className="mb-2 block font-ui text-xs uppercase tracking-[0.2em] text-white/40">{label}</label>
      <input id={id} value={value || ""} onChange={onChange} className="min-h-11 w-full rounded-lg border border-white/10 bg-ink-700/60 px-3 py-2 font-inter outline-none focus:border-orange_impact" />
    </div>
  );
}

function T({ label, value, onChange, full, rows = 4 }) {
  const id = `journal-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  return (
    <div className={full ? "md:col-span-2" : ""}>
      <label htmlFor={id} className="mb-2 block font-ui text-xs uppercase tracking-[0.2em] text-white/40">{label}</label>
      <textarea id={id} value={value || ""} onChange={onChange} rows={rows} className="min-h-11 w-full rounded-lg border border-white/10 bg-ink-700/60 px-3 py-2 font-inter outline-none focus:border-orange_impact" />
    </div>
  );
}
