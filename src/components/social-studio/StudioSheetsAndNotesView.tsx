import { useEffect, useState } from 'react';
import type { DirectorNoteItem, StudioSheet } from '../../services/departmentWorkspacesService';

export const DEFAULT_STUDIO_SHEETS: StudioSheet[] = [
  {
    id: 'sheet_posting_tracker',
    name: 'Content & Posting Tracker',
    columns: ['Account', 'Post / Reel Title', 'Format', 'Status', 'Target Date', 'Compliance'],
    rows: [
      ['Justia', 'Morning Pastry Delivery POV', 'Photo + Story', 'Draft Ready', '2026-12-05', 'Benchmark Approved'],
      ['Justia', 'Bakery Apron Loop Reel', '9:16 Reel', 'Draft Ready', '2026-12-06', 'Pending Juno'],
      ['Mamonir', 'Candlelit Throne Room Q&A', '9:16 Reel', 'Draft Ready', '2026-12-07', 'Pending Juno'],
      ['Palette', 'Midnight Canvas Painting GRWM', '9:16 Reel', 'Draft Ready', '2026-12-08', 'Pending Juno'],
    ],
  },
  {
    id: 'sheet_hashtag_bank',
    name: 'Hashtag & Audio Bank',
    columns: ['Persona / Niche', 'Hashtag Set (Non-Banned)', 'Trending Audio', 'Notes'],
    rows: [
      ['Justia (Sweet Bakery)', '#browndust2 #animeegirl #cozybakery #waifuaesthetic', 'Soft lo-fi cafe beat', 'Rotate weekly'],
      ['Mamonir (Gothic Royal)', '#browndust2 #gothicanime #darkacademia #animequeen', 'Slow orchestral synth', 'High save rate'],
      ['Palette (Cozy Artist)', '#browndust2 #animeartist #paintingreel #studioaesthetic', 'Warm acoustic loop', 'Great for art Reels'],
    ],
  },
  {
    id: 'sheet_growth_metrics',
    name: 'Growth & Funnel Metrics',
    columns: ['Account', 'Handle', 'Followers', 'Avg Reach', 'Saves', 'Link Clicks'],
    rows: [
      ['Justia', '@justia_bakery_bd2', '0 (Pre-Launch)', '—', '—', '—'],
      ['Mamonir', '@mamonir_crown_bd2', '0 (Pre-Launch)', '—', '—', '—'],
      ['Palette', '@palette_atelier_bd2', '0 (Pre-Launch)', '—', '—', '—'],
    ],
  },
];

interface StudioSheetsViewProps {
  sheets: StudioSheet[];
  canEdit: boolean;
  onSaveSheets: (next: StudioSheet[]) => Promise<void>;
}

export function StudioSheetsView({ sheets, canEdit, onSaveSheets }: StudioSheetsViewProps) {
  const effectiveSheets = sheets.length > 0 ? sheets : DEFAULT_STUDIO_SHEETS;
  const [activeId, setActiveId] = useState(effectiveSheets[0]?.id || '');
  const [localSheets, setLocalSheets] = useState<StudioSheet[]>(effectiveSheets);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);

  useEffect(() => {
    const src = sheets.length > 0 ? sheets : DEFAULT_STUDIO_SHEETS;
    setLocalSheets(src);
    if (!src.some((s) => s.id === activeId) && src[0]) {
      setActiveId(src[0].id);
    }
    setDirty(false);
  }, [sheets]);

  const activeSheet = localSheets.find((s) => s.id === activeId) || localSheets[0];

  function updateCell(rowIdx: number, colIdx: number, val: string) {
    if (!canEdit || !activeSheet) return;
    setLocalSheets((prev) =>
      prev.map((s) => {
        if (s.id !== activeSheet.id) return s;
        const rows = s.rows.map((r, ri) =>
          ri === rowIdx ? r.map((c, ci) => (ci === colIdx ? val : c)) : r
        );
        return { ...s, rows };
      })
    );
    setDirty(true);
  }

  function updateHeader(colIdx: number, val: string) {
    if (!canEdit || !activeSheet) return;
    setLocalSheets((prev) =>
      prev.map((s) => {
        if (s.id !== activeSheet.id) return s;
        const columns = s.columns.map((c, ci) => (ci === colIdx ? val : c));
        return { ...s, columns };
      })
    );
    setDirty(true);
  }

  function addRow() {
    if (!canEdit || !activeSheet) return;
    setLocalSheets((prev) =>
      prev.map((s) =>
        s.id === activeSheet.id ? { ...s, rows: [...s.rows, s.columns.map(() => '')] } : s
      )
    );
    setDirty(true);
  }

  function deleteRow(rowIdx: number) {
    if (!canEdit || !activeSheet) return;
    setLocalSheets((prev) =>
      prev.map((s) =>
        s.id === activeSheet.id ? { ...s, rows: s.rows.filter((_, i) => i !== rowIdx) } : s
      )
    );
    setDirty(true);
  }

  function addColumn() {
    if (!canEdit || !activeSheet) return;
    setLocalSheets((prev) =>
      prev.map((s) =>
        s.id === activeSheet.id
          ? {
              ...s,
              columns: [...s.columns, `Column ${s.columns.length + 1}`],
              rows: s.rows.map((r) => [...r, '']),
            }
          : s
      )
    );
    setDirty(true);
  }

  function addNewSheet() {
    if (!canEdit) return;
    const name = window.prompt('Name for new spreadsheet tab:', 'Campaign Budget & Ads');
    if (!name?.trim()) return;
    const created: StudioSheet = {
      id: `sheet_${Date.now().toString(36)}`,
      name: name.trim(),
      columns: ['Item', 'Owner', 'Status', 'Notes'],
      rows: [['', '', '', '']],
    };
    setLocalSheets((prev) => [...prev, created]);
    setActiveId(created.id);
    setDirty(true);
  }

  async function saveAll() {
    if (!canEdit) return;
    setSaving(true);
    try {
      await onSaveSheets(localSheets);
      setDirty(false);
      setSavedFlag(true);
      setTimeout(() => setSavedFlag(false), 1800);
    } finally {
      setSaving(false);
    }
  }

  function exportCsv() {
    if (!activeSheet) return;
    const esc = (v: string) => `"${String(v || '').replace(/"/g, '""')}"`;
    const lines = [
      activeSheet.columns.map(esc).join(','),
      ...activeSheet.rows.map((r) => r.map(esc).join(',')),
    ].join('\n');
    const blob = new Blob([lines], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeSheet.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex flex-col h-full min-h-0 gap-3">
      {/* Sheet Tabs & Actions */}
      <div className="bg-[#161922] border border-white/10 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {localSheets.map((s) => (
            <button
              key={s.id}
              onClick={() => setActiveId(s.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer border ${
                activeSheet?.id === s.id
                  ? 'bg-rose-500/20 border-rose-400/50 text-rose-200'
                  : 'bg-[#0F1117] border-white/10 text-slate-400 hover:text-white'
              }`}
            >
              📊 {s.name}
            </button>
          ))}
          {canEdit && (
            <button
              onClick={addNewSheet}
              className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-slate-300 cursor-pointer"
            >
              + Tab
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {savedFlag && (
            <span className="text-xs text-emerald-300 bg-emerald-500/15 px-2 py-1 rounded">
              ✓ Saved
            </span>
          )}
          <button
            onClick={exportCsv}
            className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-slate-200 cursor-pointer"
          >
            ⬇ Export CSV
          </button>
          {canEdit && (
            <>
              <button
                onClick={addRow}
                className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-slate-200 cursor-pointer"
              >
                + Row
              </button>
              <button
                onClick={addColumn}
                className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-slate-200 cursor-pointer"
              >
                + Col
              </button>
              <button
                onClick={saveAll}
                disabled={saving || !dirty}
                className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 text-xs font-bold cursor-pointer"
              >
                {saving ? 'Saving...' : '💾 Save Sheet'}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Interactive Table */}
      {activeSheet && (
        <div className="flex-1 overflow-auto bg-[#161922] border border-white/10 rounded-xl">
          <table className="w-full border-collapse text-xs">
            <thead className="sticky top-0 bg-[#1E2330] z-10">
              <tr>
                <th className="w-9 px-2 py-2 border-b border-r border-white/10 text-slate-500 font-mono">
                  #
                </th>
                {activeSheet.columns.map((col, ci) => (
                  <th
                    key={ci}
                    className="min-w-[150px] p-1 border-b border-r border-white/10 text-left"
                  >
                    <input
                      value={col}
                      disabled={!canEdit}
                      onChange={(e) => updateHeader(ci, e.target.value)}
                      className="w-full px-2 py-1 bg-transparent text-xs font-bold text-rose-200 focus:bg-[#0F1117] focus:outline-none rounded"
                    />
                  </th>
                ))}
                {canEdit && <th className="w-10 border-b border-white/10" />}
              </tr>
            </thead>
            <tbody>
              {activeSheet.rows.map((row, ri) => (
                <tr key={ri} className="hover:bg-white/[0.02]">
                  <td className="px-2 py-1.5 border-b border-r border-white/10 text-center text-slate-500 font-mono">
                    {ri + 1}
                  </td>
                  {activeSheet.columns.map((_, ci) => (
                    <td key={ci} className="p-0.5 border-b border-r border-white/10">
                      <input
                        value={row[ci] || ''}
                        disabled={!canEdit}
                        onChange={(e) => updateCell(ri, ci, e.target.value)}
                        className="w-full px-2 py-1.5 bg-transparent text-xs text-slate-100 focus:bg-[#0F1117] focus:outline-none rounded"
                      />
                    </td>
                  ))}
                  {canEdit && (
                    <td className="px-1 border-b border-white/10 text-center">
                      <button
                        onClick={() => deleteRow(ri)}
                        title="Delete row"
                        className="text-slate-500 hover:text-red-400 cursor-pointer"
                      >
                        ✕
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// DIRECTOR'S NOTES SCRATCHPAD
// ============================================================================
interface StudioNotesViewProps {
  notes: DirectorNoteItem[];
  canEdit: boolean;
  onSaveNotes: (next: DirectorNoteItem[]) => Promise<void>;
  onSendToFaye: (text: string) => void;
}

const NOTE_COLORS: Record<DirectorNoteItem['color'], string> = {
  rose: 'border-rose-400/40 bg-rose-500/10',
  amber: 'border-amber-400/40 bg-amber-500/10',
  violet: 'border-violet-400/40 bg-violet-500/10',
  emerald: 'border-emerald-400/40 bg-emerald-500/10',
  slate: 'border-white/15 bg-[#161922]',
};

export function StudioNotesView({
  notes,
  canEdit,
  onSaveNotes,
  onSendToFaye,
}: StudioNotesViewProps) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [color, setColor] = useState<DirectorNoteItem['color']>('rose');
  const [editingId, setEditingId] = useState<string | null>(null);

  const sorted = [...notes].sort((a, b) => Number(b.pinned) - Number(a.pinned));

  async function handleAdd() {
    if (!canEdit || (!title.trim() && !body.trim())) return;
    const item: DirectorNoteItem = {
      id: `note_${Date.now().toString(36)}`,
      title: title.trim() || 'Quick Director Note',
      body: body.trim(),
      color,
      pinned: false,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    await onSaveNotes([item, ...notes]);
    setTitle('');
    setBody('');
  }

  async function togglePin(id: string) {
    if (!canEdit) return;
    await onSaveNotes(notes.map((n) => (n.id === id ? { ...n, pinned: !n.pinned } : n)));
  }

  async function updateNote(id: string, patch: Partial<DirectorNoteItem>) {
    if (!canEdit) return;
    await onSaveNotes(
      notes.map((n) =>
        n.id === id ? { ...n, ...patch, updatedAt: new Date().toISOString().slice(0, 10) } : n
      )
    );
  }

  async function deleteNote(id: string) {
    if (!canEdit) return;
    await onSaveNotes(notes.filter((n) => n.id !== id));
  }

  return (
    <div className="flex flex-col h-full min-h-0 gap-4">
      {canEdit && (
        <div className="bg-[#161922] border border-white/10 rounded-xl p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-rose-300">
              📝 Quick Director's Note
            </span>
            <div className="flex items-center gap-1.5">
              {(['rose', 'amber', 'violet', 'emerald', 'slate'] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`w-5 h-5 rounded-full border-2 cursor-pointer ${
                    c === 'rose'
                      ? 'bg-rose-500'
                      : c === 'amber'
                        ? 'bg-amber-500'
                        : c === 'violet'
                          ? 'bg-violet-500'
                          : c === 'emerald'
                            ? 'bg-emerald-500'
                            : 'bg-slate-600'
                  } ${color === c ? 'border-white scale-110' : 'border-transparent opacity-70'}`}
                />
              ))}
            </div>
          </div>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Note title (e.g. Justia Reel audio idea, Mamonir outfit tweak)..."
            className="w-full px-3 py-2 rounded-lg bg-[#0F1117] border border-white/15 text-xs text-white"
          />
          <textarea
            rows={3}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Jot down ideas, feedback, ComfyUI seeds, or reminders..."
            className="w-full px-3 py-2 rounded-lg bg-[#0F1117] border border-white/15 text-xs text-slate-100"
          />
          <div className="flex justify-end">
            <button
              onClick={handleAdd}
              className="px-4 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-white text-xs font-semibold cursor-pointer"
            >
              + Save Note
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 content-start pb-4">
        {sorted.map((n) => (
          <div
            key={n.id}
            className={`rounded-xl border p-4 flex flex-col gap-2 ${NOTE_COLORS[n.color]}`}
          >
            <div className="flex items-start justify-between gap-2">
              {editingId === n.id ? (
                <input
                  value={n.title}
                  onChange={(e) => updateNote(n.id, { title: e.target.value })}
                  className="flex-1 px-2 py-1 rounded bg-[#0F1117] border border-white/15 text-xs font-bold text-white"
                />
              ) : (
                <h4 className="text-sm font-bold text-white leading-snug">{n.title}</h4>
              )}
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => togglePin(n.id)}
                  title="Pin note"
                  className={`text-xs px-1.5 py-0.5 rounded cursor-pointer ${
                    n.pinned ? 'bg-amber-500/30 text-amber-200' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  📌
                </button>
                {canEdit && (
                  <button
                    onClick={() => setEditingId(editingId === n.id ? null : n.id)}
                    className="text-xs text-slate-300 hover:text-white px-1 cursor-pointer"
                  >
                    {editingId === n.id ? '✓' : '✏️'}
                  </button>
                )}
              </div>
            </div>

            {editingId === n.id ? (
              <textarea
                rows={4}
                value={n.body}
                onChange={(e) => updateNote(n.id, { body: e.target.value })}
                className="w-full px-2 py-1.5 rounded bg-[#0F1117] border border-white/15 text-xs text-slate-100"
              />
            ) : (
              <p className="text-xs text-slate-200 whitespace-pre-wrap leading-relaxed flex-1">
                {n.body}
              </p>
            )}

            <div className="flex items-center justify-between pt-2 border-t border-white/10 text-[10px] text-slate-400">
              <span>{n.updatedAt}</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onSendToFaye(`Director Note — ${n.title}:\n${n.body}`)}
                  className="text-violet-300 hover:text-violet-200 font-semibold cursor-pointer"
                >
                  💬 Send to Faye
                </button>
                {canEdit && (
                  <button
                    onClick={() => deleteNote(n.id)}
                    className="text-red-300/80 hover:text-red-300 cursor-pointer"
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
        {sorted.length === 0 && (
          <div className="col-span-full text-center py-12 text-xs text-slate-500">
            No notes yet. Jot down your first Director's Note above!
          </div>
        )}
      </div>
    </div>
  );
}
