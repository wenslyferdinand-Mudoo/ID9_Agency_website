import { useEffect, useState } from "react";
import api, { formatApiError } from "@/lib/api";
import { Pencil, Trash2, Plus, X } from "lucide-react";
import { toast } from "sonner";

const EMPTY = {
  title: "",
  category: "Branding",
  excerpt: "",
  content: "",
  cover_image: "",
  author: "ID9 Editorial",
  read_time: "5 min read",
  published: true,
  featured: false,
};

export default function AdminBlog() {
  const [items, setItems] = useState([]);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);

  const load = () => api.get("/blog").then((r) => setItems(r.data));
  useEffect(() => {
    load();
  }, []);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e?.target ? e.target.value : e }));

  const onSave = async () => {
    try {
      if (editing === "new") await api.post("/blog", form);
      else await api.put(`/blog/${editing}`, form);
      toast.success("Saved");
      setEditing(null);
      load();
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail) || "Save failed");
    }
  };
  const onDelete = async (id) => {
    if (!window.confirm("Delete this post?")) return;
    await api.delete(`/blog/${id}`);
    toast.success("Deleted");
    load();
  };

  return (
    <div data-testid="admin-blog">
      <div className="mb-6 flex flex-col items-start justify-between gap-4 sm:mb-8 sm:flex-row sm:items-center">
        <h1 className="font-display text-3xl font-black tracking-tight sm:text-4xl md:text-5xl">Journal</h1>
        <button
          onClick={() => {
            setForm(EMPTY);
            setEditing("new");
          }}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-orange_impact px-5 py-2.5 font-ui text-sm font-semibold text-ink-900 sm:w-auto"
          data-testid="admin-blog-new"
        >
          <Plus className="w-4 h-4" /> New post
        </button>
      </div>

      <div className="space-y-3">
        {items.map((p) => (
          <div
            key={p.id}
            className="grid min-w-0 grid-cols-[72px_minmax(0,1fr)] items-center gap-3 rounded-2xl border border-white/[0.06] bg-ink-700/50 p-3 sm:gap-4 sm:p-4 md:grid-cols-12"
          >
            <img src={p.cover_image} alt={p.title} className="col-span-1 aspect-video w-full rounded-lg object-cover md:col-span-2" />
            <div className="col-span-1 min-w-0 md:col-span-7">
              <p className="text-orange_impact text-[10px] uppercase tracking-[0.2em] font-ui">
                {p.category} · {p.published ? "Published" : "Draft"}
              </p>
              <h3 className="font-display font-bold text-lg line-clamp-1">{p.title}</h3>
              <p className="text-white/55 text-sm font-inter line-clamp-1">{p.excerpt}</p>
            </div>
            <div className="col-span-2 flex min-w-0 flex-wrap justify-end gap-2 border-t border-white/[0.06] pt-3 md:col-span-3 md:border-0 md:pt-0">
              <button
                onClick={() => {
                  setForm({ ...EMPTY, ...p });
                  setEditing(p.id);
                }}
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-4 text-xs font-ui hover:bg-white/10"
              >
                <Pencil className="w-3 h-3" /> Edit
              </button>
              <button
                onClick={() => onDelete(p.id)}
                aria-label={`Delete post ${p.title}`} className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-full border border-red-500/20 bg-red-500/10 px-3 text-xs font-ui text-red-400 hover:bg-red-500/20"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/70 p-2 backdrop-blur-md sm:p-4">
          <div className="bg-ink-800 border border-white/10 rounded-3xl w-full max-w-3xl max-h-[calc(100dvh-1rem)] overflow-y-auto overscroll-contain p-4 sm:max-h-[calc(100dvh-2rem)] sm:p-8 relative">
            <button onClick={() => setEditing(null)} aria-label="Close editor" className="absolute right-3 top-3 grid h-11 w-11 place-items-center rounded-full text-white/60 hover:bg-white/5 hover:text-white sm:right-4 sm:top-4">
              <X className="w-5 h-5" />
            </button>
            <h2 className="pr-12 font-display text-2xl font-black tracking-tight mb-6 sm:text-3xl">
              {editing === "new" ? "New post" : "Edit post"}
            </h2>
            <div className="grid md:grid-cols-2 gap-5">
              <I label="Title" value={form.title} onChange={set("title")} full />
              <I label="Category" value={form.category} onChange={set("category")} />
              <I label="Author" value={form.author} onChange={set("author")} />
              <I label="Read time" value={form.read_time} onChange={set("read_time")} />
              <I label="Cover image URL" value={form.cover_image} onChange={set("cover_image")} />
              <I label="Excerpt" value={form.excerpt} onChange={set("excerpt")} full />
              <T label="Content (Markdown-lite: ##, **bold**, lists)" value={form.content} onChange={set("content")} full rows={10} />
              <label className="inline-flex min-h-11 items-center gap-2 text-sm font-ui">
                <input
                  type="checkbox"
                  checked={!!form.published}
                  onChange={(e) => setForm((f) => ({ ...f, published: e.target.checked }))}
                />{" "}
                Published
              </label>
              <label className="inline-flex min-h-11 items-center gap-2 text-sm font-ui">
                <input
                  type="checkbox"
                  checked={!!form.featured}
                  onChange={(e) => setForm((f) => ({ ...f, featured: e.target.checked }))}
                />{" "}
                Featured
              </label>
            </div>
            <div className="mt-8 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end sm:gap-3">
              <button onClick={() => setEditing(null)} className="min-h-11 px-5 py-2 font-ui text-sm text-white/70">
                Cancel
              </button>
              <button
                onClick={onSave}
                className="min-h-11 rounded-full bg-orange_impact px-6 py-2.5 font-ui text-sm font-semibold text-ink-900"
                data-testid="admin-blog-save"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function I({ label, value, onChange, full }) {
  const fieldId = `admin-blog-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  return (
    <div className={full ? "md:col-span-2" : ""}>
      <label htmlFor={fieldId} className="text-white/40 font-ui text-xs uppercase tracking-[0.2em] block mb-2">{label}</label>
      <input
        id={fieldId}
        value={value || ""}
        onChange={onChange}
        className="min-h-11 w-full rounded-lg border border-white/10 bg-ink-700/60 px-3 py-2 font-inter outline-none focus:border-orange_impact"
      />
    </div>
  );
}
function T({ label, value, onChange, full, rows = 4 }) {
  const fieldId = `admin-blog-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  return (
    <div className={full ? "md:col-span-2" : ""}>
      <label htmlFor={fieldId} className="text-white/40 font-ui text-xs uppercase tracking-[0.2em] block mb-2">{label}</label>
      <textarea
        id={fieldId}
        value={value || ""}
        onChange={onChange}
        rows={rows}
        className="min-h-11 w-full rounded-lg border border-white/10 bg-ink-700/60 px-3 py-2 font-inter outline-none focus:border-orange_impact"
      />
    </div>
  );
}
