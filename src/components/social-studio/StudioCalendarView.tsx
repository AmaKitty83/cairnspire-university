import { useMemo, useState } from 'react';
import type { ContentDraftItem, SocialPersonaItem } from '../../services/departmentWorkspacesService';

interface StudioCalendarViewProps {
  drafts: ContentDraftItem[];
  personas: SocialPersonaItem[];
  canEdit: boolean;
  onSaveDrafts: (next: ContentDraftItem[]) => Promise<void>;
}

const STATUS_META: Record<
  ContentDraftItem['status'],
  { label: string; badge: string; border: string }
> = {
  Idea: {
    label: 'Idea',
    badge: 'bg-slate-500/25 text-slate-200',
    border: 'border-slate-500/40',
  },
  'Draft Ready': {
    label: 'Draft Ready',
    badge: 'bg-violet-500/25 text-violet-200',
    border: 'border-violet-400/40',
  },
  'Permit Needed': {
    label: 'Permit Needed (!)',
    badge: 'bg-amber-500/25 text-amber-200',
    border: 'border-amber-400/40',
  },
  Posted: {
    label: 'Posted',
    badge: 'bg-emerald-500/25 text-emerald-200',
    border: 'border-emerald-400/40',
  },
};

export function StudioCalendarView({
  drafts,
  personas,
  canEdit,
  onSaveDrafts,
}: StudioCalendarViewProps) {
  const [viewMode, setViewMode] = useState<'calendar' | 'pipeline'>('calendar');
  const [monthCursor, setMonthCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [editing, setEditing] = useState<ContentDraftItem | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const year = monthCursor.getFullYear();
  const month = monthCursor.getMonth();
  const monthLabel = monthCursor.toLocaleString('en-US', { month: 'long', year: 'numeric' });

  const calendarDays = useMemo(() => {
    const firstDayOfWeek = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ dateIso: string | null; dayNum: number | null }> = [];
    for (let i = 0; i < firstDayOfWeek; i++) cells.push({ dateIso: null, dayNum: null });
    for (let d = 1; d <= daysInMonth; d++) {
      const mm = String(month + 1).padStart(2, '0');
      const dd = String(d).padStart(2, '0');
      cells.push({ dateIso: `${year}-${mm}-${dd}`, dayNum: d });
    }
    return cells;
  }, [year, month]);

  const scheduledByDate = useMemo(() => {
    const map = new Map<string, ContentDraftItem[]>();
    for (const d of drafts) {
      if (!d.scheduledDate) continue;
      const list = map.get(d.scheduledDate) || [];
      list.push(d);
      map.set(d.scheduledDate, list);
    }
    return map;
  }, [drafts]);

  const unscheduledDrafts = useMemo(
    () => drafts.filter((d) => !d.scheduledDate),
    [drafts]
  );

  function openNewPost(dateIso?: string) {
    if (!canEdit) return;
    setIsNew(true);
    setEditing({
      id: `cd_${Date.now().toString(36)}`,
      personaName: personas[0]?.name || 'Justia',
      platform: 'Instagram Reel',
      caption: '',
      visualPrompt: '',
      reelScript: '',
      hashtags: '#browndust2 #animeegirl #cosplayvibes',
      status: 'Draft Ready',
      scheduledDate: dateIso || new Date().toISOString().slice(0, 10),
      scheduledTime: '18:00',
    });
  }

  function openExisting(item: ContentDraftItem) {
    setIsNew(false);
    setEditing({ ...item });
  }

  async function handleSavePost() {
    if (!canEdit || !editing) return;
    setSaving(true);
    try {
      const next = isNew
        ? [editing, ...drafts]
        : drafts.map((d) => (d.id === editing.id ? editing : d));
      await onSaveDrafts(next);
      setEditing(null);
    } finally {
      setSaving(false);
    }
  }

  async function handleDeletePost(id: string) {
    if (!canEdit) return;
    if (!window.confirm('Delete this scheduled post / draft?')) return;
    await onSaveDrafts(drafts.filter((d) => d.id !== id));
    setEditing(null);
  }

  function copy(key: string, text: string) {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  }

  return (
    <div className="flex flex-col h-full min-h-0 gap-4">
      {/* Top Bar */}
      <div className="bg-[#161922] border border-white/10 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setViewMode('calendar')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer border ${
              viewMode === 'calendar'
                ? 'bg-rose-500/20 border-rose-400/50 text-rose-200'
                : 'bg-[#0F1117] border-white/10 text-slate-400 hover:text-white'
            }`}
          >
            📅 Month Calendar
          </button>
          <button
            onClick={() => setViewMode('pipeline')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer border ${
              viewMode === 'pipeline'
                ? 'bg-rose-500/20 border-rose-400/50 text-rose-200'
                : 'bg-[#0F1117] border-white/10 text-slate-400 hover:text-white'
            }`}
          >
            🗂️ Pipeline Board ({drafts.length})
          </button>
        </div>

        {viewMode === 'calendar' && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setMonthCursor(new Date(year, month - 1, 1))}
              className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-slate-200 cursor-pointer"
            >
              ◀
            </button>
            <span className="text-sm font-bold text-white min-w-[140px] text-center">
              {monthLabel}
            </span>
            <button
              onClick={() => setMonthCursor(new Date(year, month + 1, 1))}
              className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-slate-200 cursor-pointer"
            >
              ▶
            </button>
          </div>
        )}

        {canEdit && (
          <button
            onClick={() => openNewPost()}
            className="px-3.5 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-white text-xs font-semibold cursor-pointer"
          >
            + Schedule Post / Reel
          </button>
        )}
      </div>

      {viewMode === 'calendar' ? (
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-4 overflow-hidden">
          {/* Calendar Grid */}
          <div className="flex-1 bg-[#161922] border border-white/10 rounded-xl p-3 flex flex-col overflow-y-auto">
            <div className="grid grid-cols-7 gap-1.5 mb-1.5 text-[11px] font-bold uppercase text-slate-400 text-center">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d} className="py-1">
                  {d}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1.5 flex-1 auto-rows-fr">
              {calendarDays.map((cell, idx) => {
                if (!cell.dateIso) {
                  return <div key={`empty_${idx}`} className="rounded-lg bg-[#0F1117]/40" />;
                }
                const dayItems = scheduledByDate.get(cell.dateIso) || [];
                const isToday = cell.dateIso === new Date().toISOString().slice(0, 10);
                return (
                  <div
                    key={cell.dateIso}
                    className={`min-h-[92px] rounded-lg p-1.5 border flex flex-col gap-1 transition ${
                      isToday
                        ? 'bg-rose-500/10 border-rose-400/50'
                        : 'bg-[#0F1117] border-white/10 hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`text-[11px] font-bold ${
                          isToday ? 'text-rose-300' : 'text-slate-400'
                        }`}
                      >
                        {cell.dayNum}
                      </span>
                      {canEdit && (
                        <button
                          onClick={() => openNewPost(cell.dateIso || undefined)}
                          title="Schedule post on this date"
                          className="text-[10px] text-slate-500 hover:text-rose-300 px-1 cursor-pointer"
                        >
                          +
                        </button>
                      )}
                    </div>
                    <div className="space-y-1 overflow-y-auto">
                      {dayItems.map((item) => (
                        <button
                          key={item.id}
                          onClick={() => openExisting(item)}
                          className="w-full text-left px-1.5 py-1 rounded bg-[#1E2330] hover:bg-rose-500/25 border border-white/10 text-[10px] text-slate-100 truncate cursor-pointer flex items-center gap-1"
                        >
                          <span>{item.videoUrl ? '🎬' : '🖼️'}</span>
                          <span className="truncate">{item.personaName.split(' ')[0]}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Unscheduled Queue Rail */}
          <aside className="w-full lg:w-72 shrink-0 bg-[#161922] border border-white/10 rounded-xl flex flex-col overflow-hidden">
            <div className="p-3 border-b border-white/10">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Unscheduled Drafts ({unscheduledDrafts.length})
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Click any draft to assign a publish date or edit.
              </p>
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-2">
              {unscheduledDrafts.map((item) => (
                <button
                  key={item.id}
                  onClick={() => openExisting(item)}
                  className="w-full text-left p-2.5 rounded-xl bg-[#0F1117] hover:bg-[#1B1F2B] border border-white/10 flex gap-2.5 items-start cursor-pointer transition"
                >
                  {item.imageUrl && (
                    <img
                      src={item.imageUrl}
                      alt=""
                      className="w-11 h-14 rounded-lg object-cover object-top shrink-0 border border-white/10"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-white truncate">
                      {item.personaName}
                    </div>
                    <div className="text-[11px] text-slate-400 line-clamp-2 mt-0.5">
                      {item.caption || '(No caption yet)'}
                    </div>
                    <div className="mt-1 flex items-center gap-1.5">
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-violet-500/20 text-violet-200">
                        {item.videoUrl ? '🎬 Reel' : '🖼️ Photo'}
                      </span>
                      <span className="text-[10px] text-slate-500">{item.status}</span>
                    </div>
                  </div>
                </button>
              ))}
              {unscheduledDrafts.length === 0 && (
                <div className="text-xs text-slate-500 text-center py-6">
                  All drafts have scheduled dates!
                </div>
              )}
            </div>
          </aside>
        </div>
      ) : (
        /* Pipeline Board (Kanban) View */
        <div className="flex-1 min-h-0 overflow-x-auto grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5 pb-2">
          {(['Idea', 'Draft Ready', 'Permit Needed', 'Posted'] as const).map((status) => {
            const colItems = drafts.filter((d) => d.status === status);
            const meta = STATUS_META[status];
            return (
              <div
                key={status}
                className="bg-[#161922] border border-white/10 rounded-xl flex flex-col overflow-hidden min-h-[260px]"
              >
                <div className="px-3.5 py-2.5 border-b border-white/10 flex items-center justify-between bg-[#1B1F2B]/70">
                  <span className="text-xs font-bold text-white">{meta.label}</span>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${meta.badge}`}>
                    {colItems.length}
                  </span>
                </div>
                <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5">
                  {colItems.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => openExisting(item)}
                      className={`p-3 rounded-xl bg-[#0F1117] border ${meta.border} hover:border-rose-400/60 cursor-pointer space-y-2 transition`}
                    >
                      <div className="flex items-start gap-2.5">
                        {item.imageUrl && (
                          <img
                            src={item.imageUrl}
                            alt=""
                            className="w-12 h-14 rounded-lg object-cover object-top shrink-0 border border-white/10"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-white truncate">
                            {item.personaName}
                          </div>
                          <div className="text-[11px] text-rose-300">{item.platform}</div>
                          {item.scheduledDate && (
                            <div className="text-[10px] text-emerald-300 mt-0.5">
                              📅 {item.scheduledDate} {item.scheduledTime || ''}
                            </div>
                          )}
                        </div>
                      </div>
                      <p className="text-[11px] text-slate-300 line-clamp-2">{item.caption}</p>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Post & Reel Editor Modal */}
      {editing && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditing(null);
          }}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
        >
          <div className="bg-[#161922] border border-white/15 rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between bg-[#1B1F2B]">
              <h3 className="text-sm font-bold text-white">
                {isNew ? 'Schedule New Post / Reel' : 'Edit Post / Reel Package'}
              </h3>
              <button
                onClick={() => setEditing(null)}
                className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {(editing.imageUrl || editing.videoUrl) && (
                <div className="flex flex-wrap gap-3 items-center bg-[#0F1117] border border-white/10 rounded-xl p-3">
                  {editing.videoUrl ? (
                    <video
                      src={editing.videoUrl}
                      controls
                      loop
                      muted
                      className="h-36 rounded-lg border border-white/15"
                    />
                  ) : (
                    editing.imageUrl && (
                      <img
                        src={editing.imageUrl}
                        alt=""
                        className="h-36 rounded-lg object-cover border border-white/15"
                      />
                    )
                  )}
                  <div className="flex-1 min-w-[200px] space-y-2 text-xs">
                    <div>
                      <label className="text-[11px] text-slate-400">Image URL</label>
                      <input
                        value={editing.imageUrl || ''}
                        onChange={(e) => setEditing({ ...editing, imageUrl: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[#161922] border border-white/15 text-xs text-white mt-0.5"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-400">Video / Reel MP4 URL</label>
                      <input
                        value={editing.videoUrl || ''}
                        onChange={(e) => setEditing({ ...editing, videoUrl: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[#161922] border border-white/15 text-xs text-white mt-0.5"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] text-slate-400 mb-1">Persona Account</label>
                  <input
                    value={editing.personaName}
                    onChange={(e) => setEditing({ ...editing, personaName: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#0F1117] border border-white/15 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Platform / Format</label>
                  <input
                    value={editing.platform}
                    onChange={(e) => setEditing({ ...editing, platform: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#0F1117] border border-white/15 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Status</label>
                  <select
                    value={editing.status}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        status: e.target.value as ContentDraftItem['status'],
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#0F1117] border border-white/15 text-xs text-white"
                  >
                    <option value="Idea">Idea</option>
                    <option value="Draft Ready">Draft Ready</option>
                    <option value="Permit Needed">Permit Needed (!)</option>
                    <option value="Posted">Posted</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] text-slate-400 mb-1">Scheduled Date</label>
                  <input
                    type="date"
                    value={editing.scheduledDate || ''}
                    onChange={(e) => setEditing({ ...editing, scheduledDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#0F1117] border border-white/15 text-xs text-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] text-slate-400 mb-1">Scheduled Time</label>
                  <input
                    type="time"
                    value={editing.scheduledTime || ''}
                    onChange={(e) => setEditing({ ...editing, scheduledTime: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#0F1117] border border-white/15 text-xs text-white"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] text-slate-400">Caption</label>
                  <button
                    type="button"
                    onClick={() => copy('cap', editing.caption)}
                    className="text-[11px] text-rose-300 cursor-pointer"
                  >
                    {copiedKey === 'cap' ? '✓ Copied' : '📋 Copy Caption'}
                  </button>
                </div>
                <textarea
                  rows={4}
                  value={editing.caption}
                  onChange={(e) => setEditing({ ...editing, caption: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#0F1117] border border-white/15 text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  Hashtags & SEO Keywords
                </label>
                <input
                  value={editing.hashtags || ''}
                  onChange={(e) => setEditing({ ...editing, hashtags: e.target.value })}
                  placeholder="#browndust2 #animegirl ..."
                  className="w-full px-3 py-2 rounded-lg bg-[#0F1117] border border-white/15 text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Reel Script / Shot List
                  </label>
                  <textarea
                    rows={4}
                    value={editing.reelScript || ''}
                    onChange={(e) => setEditing({ ...editing, reelScript: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#0F1117] border border-white/15 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    ComfyUI / Art Director Prompt
                  </label>
                  <textarea
                    rows={4}
                    value={editing.visualPrompt}
                    onChange={(e) => setEditing({ ...editing, visualPrompt: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#0F1117] border border-white/15 text-xs text-slate-200 font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="px-5 py-3 border-t border-white/10 flex items-center justify-between bg-[#1B1F2B]">
              {!isNew && canEdit ? (
                <button
                  type="button"
                  onClick={() => handleDeletePost(editing.id)}
                  className="px-3 py-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 border border-red-400/30 text-red-300 text-xs cursor-pointer"
                >
                  🗑 Delete
                </button>
              ) : (
                <div />
              )}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 text-xs cursor-pointer"
                >
                  Cancel
                </button>
                {canEdit && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSavePost}
                    className="px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    {saving ? 'Saving...' : '💾 Save to Calendar'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
