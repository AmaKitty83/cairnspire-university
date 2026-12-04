import { useEffect, useState } from 'react';
import type { SocialDocItem } from '../../services/departmentWorkspacesService';

interface StudioDocsViewProps {
  documents: SocialDocItem[];
  canEdit: boolean;
  onSaveDocs: (next: SocialDocItem[]) => Promise<void>;
}

const DOC_CATEGORIES = [
  'Company Charter',
  'Character Bible',
  'Scripts & Hooks',
  'Legal & Safety Guardrails',
  'Local GPU Production Pipeline',
  'Engagement & Community',
  'SEO & Growth Brief',
  'Strategy Brief',
];

export function StudioDocsView({ documents, canEdit, onSaveDocs }: StudioDocsViewProps) {
  const [selectedId, setSelectedId] = useState<string>(documents[0]?.id || '');
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [mode, setMode] = useState<'view' | 'edit'>('view');
  const [draft, setDraft] = useState<SocialDocItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!selectedId && documents.length > 0) {
      setSelectedId(documents[0].id);
    } else if (selectedId && !documents.some((d) => d.id === selectedId) && documents.length > 0) {
      setSelectedId(documents[0].id);
    }
  }, [documents, selectedId]);

  const selected = documents.find((d) => d.id === selectedId) || documents[0] || null;

  useEffect(() => {
    if (selected) {
      setDraft({ ...selected });
      setMode('view');
    } else {
      setDraft(null);
    }
  }, [selected?.id]);

  const categories = ['All', ...Array.from(new Set(documents.map((d) => d.category)))];

  const filtered = documents.filter((d) => {
    if (catFilter !== 'All' && d.category !== catFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      d.title.toLowerCase().includes(q) ||
      d.category.toLowerCase().includes(q) ||
      d.body.toLowerCase().includes(q)
    );
  });

  async function handleAddDoc() {
    if (!canEdit) return;
    const item: SocialDocItem = {
      id: `sm_doc_${Date.now().toString(36)}`,
      title: 'Untitled Studio Document',
      category: 'Strategy Brief',
      updatedDate: new Date().toISOString().slice(0, 10),
      body: '# New Document\n\nWrite scripts, Bibles, SOPs, or strategy notes here...',
    };
    await onSaveDocs([item, ...documents]);
    setSelectedId(item.id);
    setDraft(item);
    setMode('edit');
  }

  async function handleSave() {
    if (!canEdit || !draft) return;
    setSaving(true);
    try {
      const updated = {
        ...draft,
        updatedDate: new Date().toISOString().slice(0, 10),
      };
      const next = documents.map((d) => (d.id === updated.id ? updated : d));
      await onSaveDocs(next);
      setDraft(updated);
      setMode('view');
      setSavedFlag(true);
      setTimeout(() => setSavedFlag(false), 1800);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!canEdit) return;
    if (!window.confirm('Delete this document from the studio library?')) return;
    const next = documents.filter((d) => d.id !== id);
    await onSaveDocs(next);
    setSelectedId(next[0]?.id || '');
  }

  function downloadMd(docItem: SocialDocItem) {
    const blob = new Blob([docItem.body], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${docItem.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex flex-col lg:flex-row h-full min-h-0 gap-4">
      {/* Document Library Rail */}
      <aside className="w-full lg:w-80 shrink-0 bg-[#161922] border border-white/10 rounded-xl flex flex-col overflow-hidden">
        <div className="p-3 border-b border-white/10 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Docs & Scripts ({documents.length})
            </h3>
            {canEdit && (
              <button
                onClick={handleAddDoc}
                className="px-2.5 py-1 rounded-lg bg-rose-500 hover:bg-rose-400 text-white text-xs font-semibold cursor-pointer"
              >
                + New Doc
              </button>
            )}
          </div>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search docs, charters, scripts..."
            className="w-full px-3 py-1.5 rounded-lg bg-[#0F1117] border border-white/10 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-rose-400/60"
          />
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setCatFilter(cat)}
                className={`px-2 py-0.5 rounded-md text-[11px] whitespace-nowrap cursor-pointer border ${
                  catFilter === cat
                    ? 'bg-rose-500/20 border-rose-400/50 text-rose-200'
                    : 'bg-[#0F1117] border-white/10 text-slate-400 hover:text-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
          {filtered.map((d) => {
            const active = selected?.id === d.id;
            return (
              <button
                key={d.id}
                onClick={() => setSelectedId(d.id)}
                className={`w-full text-left p-3 rounded-xl border transition cursor-pointer ${
                  active
                    ? 'bg-rose-500/15 border-rose-400/50 text-white'
                    : 'bg-[#1B1F2B]/60 border-transparent hover:border-white/10 text-slate-300 hover:text-white'
                }`}
              >
                <div className="text-xs font-semibold line-clamp-2">{d.title}</div>
                <div className="flex items-center justify-between gap-2 mt-1.5 text-[10px] text-slate-400">
                  <span className="px-1.5 py-0.5 rounded bg-white/5 text-slate-300 truncate">
                    {d.category}
                  </span>
                  <span className="shrink-0">{d.updatedDate}</span>
                </div>
              </button>
            );
          })}
          {filtered.length === 0 && (
            <div className="text-xs text-slate-500 text-center py-8">No matching documents.</div>
          )}
        </div>
      </aside>

      {/* Main Document Reader / Editor */}
      <section className="flex-1 min-w-0 bg-[#161922] border border-white/10 rounded-xl flex flex-col overflow-hidden">
        {!selected || !draft ? (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-400 p-8">
            <div className="text-4xl mb-2">📄</div>
            <div className="text-sm font-semibold text-slate-200">Select or create a document</div>
          </div>
        ) : (
          <>
            <div className="px-5 py-3.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-3 bg-[#1B1F2B]/70">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[11px] text-rose-300 font-semibold uppercase tracking-wider">
                  <span>{draft.category}</span>
                  <span className="text-slate-500">•</span>
                  <span className="text-slate-400">Updated {draft.updatedDate}</span>
                </div>
                <h2 className="text-base font-bold text-white truncate mt-0.5">{draft.title}</h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {savedFlag && (
                  <span className="text-xs text-emerald-300 bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-1 rounded-lg">
                    ✓ Saved
                  </span>
                )}
                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(draft.body).catch(() => {});
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1500);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-slate-200 cursor-pointer"
                >
                  {copied ? '✓ Copied' : '📋 Copy'}
                </button>
                <button
                  onClick={() => downloadMd(draft)}
                  className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-slate-200 cursor-pointer"
                >
                  ⬇ .md
                </button>
                {canEdit && mode === 'view' && (
                  <button
                    onClick={() => setMode('edit')}
                    className="px-3.5 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-white text-xs font-semibold cursor-pointer"
                  >
                    ✏️ Edit Document
                  </button>
                )}
                {canEdit && mode === 'edit' && (
                  <>
                    <button
                      onClick={() => {
                        setDraft({ ...selected });
                        setMode('view');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 text-xs cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleSave}
                      disabled={saving}
                      className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      {saving ? 'Saving...' : '💾 Save'}
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {mode === 'view' ? (
                <article className="max-w-4xl mx-auto bg-[#0F1117] border border-white/10 rounded-xl p-6 text-sm text-slate-200 whitespace-pre-wrap leading-relaxed">
                  {draft.body}
                </article>
              ) : (
                <div className="max-w-4xl mx-auto space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="md:col-span-2">
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                        Document Title
                      </label>
                      <input
                        value={draft.title}
                        onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-[#0F1117] border border-white/15 text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                        Category
                      </label>
                      <select
                        value={
                          DOC_CATEGORIES.includes(draft.category) ? draft.category : 'Strategy Brief'
                        }
                        onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-[#0F1117] border border-white/15 text-sm text-white"
                      >
                        {DOC_CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                      Document Content (Markdown / Plain Text)
                    </label>
                    <textarea
                      rows={22}
                      value={draft.body}
                      onChange={(e) => setDraft({ ...draft, body: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl bg-[#0F1117] border border-white/15 text-sm text-slate-100 font-mono leading-relaxed"
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => handleDelete(draft.id)}
                      className="px-3 py-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 border border-red-400/30 text-red-300 text-xs cursor-pointer"
                    >
                      🗑 Delete Document
                    </button>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
