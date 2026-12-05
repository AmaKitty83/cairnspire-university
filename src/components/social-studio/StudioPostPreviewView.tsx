import { useEffect, useMemo, useState } from 'react';
import type {
  ContentDraftItem,
  MediaVaultItem,
  SocialPersonaItem,
} from '../../services/departmentWorkspacesService';
import { BUILTIN_STUDIO_ASSETS } from './StudioMediaVaultView';

interface StudioPostPreviewViewProps {
  drafts: ContentDraftItem[];
  personas: SocialPersonaItem[];
  vaultItems: MediaVaultItem[];
  canEdit: boolean;
  onSaveDrafts: (next: ContentDraftItem[]) => Promise<void>;
  onAskFaye: (promptText: string) => void;
}

const STATUS_STYLES: Record<ContentDraftItem['status'], string> = {
  Idea: 'bg-slate-500/20 text-slate-300 border-slate-400/30',
  'Draft Ready': 'bg-sky-500/20 text-sky-200 border-sky-400/35',
  'Permit Needed': 'bg-amber-500/20 text-amber-200 border-amber-400/40',
  Posted: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/35',
};

function findPersonaMeta(personaName: string, personas: SocialPersonaItem[]) {
  const lower = (personaName || '').toLowerCase();
  return (
    personas.find((p) => p.name.toLowerCase() === lower) ||
    personas.find((p) => lower.includes(p.name.toLowerCase().split(' ')[0])) ||
    null
  );
}

export function StudioPostPreviewView({
  drafts,
  personas,
  vaultItems,
  canEdit,
  onSaveDrafts,
  onAskFaye,
}: StudioPostPreviewViewProps) {
  const [selectedId, setSelectedId] = useState<string>(drafts[0]?.id || '');
  const [search, setSearch] = useState('');
  const [personaFilter, setPersonaFilter] = useState('ALL');
  const [showHookOverlay, setShowHookOverlay] = useState(true);
  const [vaultPickerOpen, setVaultPickerOpen] = useState(false);
  const [vaultSearch, setVaultSearch] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);
  const [slideIdx, setSlideIdx] = useState(0);

  // Local editable form state synced to selected draft
  const selectedDraft = useMemo(
    () => drafts.find((d) => d.id === selectedId) || drafts[0] || null,
    [drafts, selectedId]
  );

  const [editHook, setEditHook] = useState('');
  const [editCaption, setEditCaption] = useState('');
  const [editHashtags, setEditHashtags] = useState('');
  const [editPersona, setEditPersona] = useState('');
  const [editPlatform, setEditPlatform] = useState('Instagram Photo');
  const [editStatus, setEditStatus] = useState<ContentDraftItem['status']>('Draft Ready');
  const [editDate, setEditDate] = useState('');
  const [editTime, setEditTime] = useState('');
  const [editImageUrl, setEditImageUrl] = useState('');
  const [editVideoUrl, setEditVideoUrl] = useState('');
  const [editReelScript, setEditReelScript] = useState('');
  const [editDirectorNotes, setEditDirectorNotes] = useState('');

  useEffect(() => {
    if (!selectedDraft) return;
    if (selectedDraft.id !== selectedId) {
      setSelectedId(selectedDraft.id);
    }
    setEditHook(selectedDraft.hook || '');
    setEditCaption(selectedDraft.caption || '');
    setEditHashtags(selectedDraft.hashtags || '');
    setEditPersona(selectedDraft.personaName || '');
    setEditPlatform(selectedDraft.platform || 'Instagram Photo');
    setEditStatus(selectedDraft.status || 'Draft Ready');
    setEditDate(selectedDraft.scheduledDate || '');
    setEditTime(selectedDraft.scheduledTime || '');
    setEditImageUrl(selectedDraft.imageUrl || '');
    setEditVideoUrl(selectedDraft.videoUrl || '');
    setEditReelScript(selectedDraft.reelScript || '');
    setEditDirectorNotes(selectedDraft.directorNotes || '');
    setSlideIdx(0);
  }, [selectedDraft, selectedId]);

  const carouselSlides = useMemo(() => {
    const list = Array.isArray(selectedDraft?.carouselUrls)
      ? selectedDraft.carouselUrls.filter(Boolean)
      : [];
    if (list.length > 0) return list;
    return editImageUrl ? [editImageUrl] : [];
  }, [selectedDraft?.carouselUrls, editImageUrl]);

  const activeSlideUrl = carouselSlides[slideIdx] || carouselSlides[0] || editImageUrl;

  const allVaultAssets = useMemo(() => {
    const seen = new Set<string>();
    const merged: MediaVaultItem[] = [];
    for (const item of [...vaultItems, ...BUILTIN_STUDIO_ASSETS]) {
      if (!item?.url || seen.has(item.url)) continue;
      seen.add(item.url);
      merged.push(item);
    }
    return merged;
  }, [vaultItems]);

  const filteredVault = useMemo(() => {
    const q = vaultSearch.trim().toLowerCase();
    if (!q) return allVaultAssets;
    return allVaultAssets.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        (a.personaTag || '').toLowerCase().includes(q) ||
        (a.notes || '').toLowerCase().includes(q)
    );
  }, [allVaultAssets, vaultSearch]);

  const personaOptions = useMemo(() => {
    const set = new Set<string>();
    personas.forEach((p) => set.add(p.name));
    drafts.forEach((d) => {
      if (d.personaName) set.add(d.personaName);
    });
    return Array.from(set);
  }, [personas, drafts]);

  const filteredDrafts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return drafts.filter((d) => {
      if (personaFilter !== 'ALL' && d.personaName !== personaFilter) return false;
      if (!q) return true;
      return (
        (d.personaName || '').toLowerCase().includes(q) ||
        (d.caption || '').toLowerCase().includes(q) ||
        (d.hook || '').toLowerCase().includes(q) ||
        (d.platform || '').toLowerCase().includes(q)
      );
    });
  }, [drafts, personaFilter, search]);

  const activePersonaMeta = useMemo(
    () => findPersonaMeta(editPersona || selectedDraft?.personaName || '', personas),
    [editPersona, selectedDraft, personas]
  );

  const displayHandle =
    activePersonaMeta?.handle ||
    `@${(editPersona || 'persona').toLowerCase().replace(/[^a-z0-9]+/g, '.')}`;

  const isDirty = Boolean(
    selectedDraft &&
      (editHook !== (selectedDraft.hook || '') ||
        editCaption !== (selectedDraft.caption || '') ||
        editHashtags !== (selectedDraft.hashtags || '') ||
        editPersona !== (selectedDraft.personaName || '') ||
        editPlatform !== (selectedDraft.platform || 'Instagram Photo') ||
        editStatus !== (selectedDraft.status || 'Draft Ready') ||
        editDate !== (selectedDraft.scheduledDate || '') ||
        editTime !== (selectedDraft.scheduledTime || '') ||
        editImageUrl !== (selectedDraft.imageUrl || '') ||
        editVideoUrl !== (selectedDraft.videoUrl || '') ||
        editReelScript !== (selectedDraft.reelScript || '') ||
        editDirectorNotes !== (selectedDraft.directorNotes || ''))
  );

  async function handleSaveCurrent(overridePatch?: Partial<ContentDraftItem>) {
    if (!canEdit || !selectedDraft) return;
    setSaving(true);
    try {
      const updated: ContentDraftItem = {
        ...selectedDraft,
        personaName: editPersona.trim() || selectedDraft.personaName,
        platform: editPlatform.trim() || 'Instagram Photo',
        hook: editHook.trim() || undefined,
        caption: editCaption,
        hashtags: editHashtags.trim() || undefined,
        status: editStatus,
        scheduledDate: editDate.trim() || undefined,
        scheduledTime: editTime.trim() || undefined,
        imageUrl: editImageUrl.trim() || undefined,
        videoUrl: editVideoUrl.trim() || undefined,
        reelScript: editReelScript.trim() || undefined,
        directorNotes: editDirectorNotes.trim() || undefined,
        ...overridePatch,
      };
      const next = drafts.map((d) => (d.id === selectedDraft.id ? updated : d));
      await onSaveDrafts(next);
      setSavedFlash(true);
      setTimeout(() => setSavedFlash(false), 1800);
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateNewPost() {
    if (!canEdit) return;
    const defaultPersona = personas[0]?.name || 'Justia';
    const newItem: ContentDraftItem = {
      id: `cd_${Date.now().toString(36)}`,
      personaName: defaultPersona,
      platform: 'Instagram Photo',
      hook: 'Write your 3-second scroll-stopping hook here...',
      caption: 'Write your Instagram caption here...',
      hashtags: '#BrownDust2 #FanParody',
      visualPrompt: '',
      status: 'Draft Ready',
      scheduledDate: new Date().toISOString().slice(0, 10),
    };
    await onSaveDrafts([newItem, ...drafts]);
    setSelectedId(newItem.id);
  }

  async function handleDeleteCurrent() {
    if (!canEdit || !selectedDraft) return;
    if (!window.confirm(`Delete this post package for ${selectedDraft.personaName}?`)) return;
    const next = drafts.filter((d) => d.id !== selectedDraft.id);
    await onSaveDrafts(next);
    setSelectedId(next[0]?.id || '');
  }

  function handleAttachVaultAsset(asset: MediaVaultItem) {
    if (asset.mediaType === 'video') {
      setEditVideoUrl(asset.url);
      setEditImageUrl('');
      setEditPlatform('Instagram Reel');
      handleSaveCurrent({
        videoUrl: asset.url,
        imageUrl: undefined,
        platform: 'Instagram Reel',
      });
    } else {
      setEditImageUrl(asset.url);
      setEditVideoUrl('');
      handleSaveCurrent({
        imageUrl: asset.url,
        videoUrl: undefined,
      });
    }
    setVaultPickerOpen(false);
  }

  function copyText(key: string, text: string) {
    if (!text.trim()) return;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  }

  const fullPostCopy = [editCaption.trim(), editHashtags.trim()].filter(Boolean).join('\n\n');

  return (
    <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-4 overflow-hidden">
      {/* LEFT RAIL: Post Packages Selector */}
      <aside className="w-full lg:w-72 shrink-0 bg-[#161922] border border-white/10 rounded-2xl p-3 flex flex-col min-h-0 max-h-56 lg:max-h-none">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-rose-300">
              Post Packages
            </h2>
            <p className="text-[11px] text-slate-400">{drafts.length} staged in Studio</p>
          </div>
          {canEdit && (
            <button
              onClick={handleCreateNewPost}
              className="px-2.5 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-white text-[11px] font-bold cursor-pointer"
            >
              + New
            </button>
          )}
        </div>

        <div className="flex gap-1.5 mb-2.5">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search posts..."
            className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-[#0F1117] border border-white/10 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-rose-400/50"
          />
          <select
            value={personaFilter}
            onChange={(e) => setPersonaFilter(e.target.value)}
            className="w-24 px-2 py-1.5 rounded-lg bg-[#0F1117] border border-white/10 text-[11px] text-slate-200 focus:outline-none"
          >
            <option value="ALL">All</option>
            {personaOptions.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div className="flex-1 overflow-y-auto space-y-2 pr-0.5">
          {filteredDrafts.length === 0 ? (
            <div className="text-center py-8 text-xs text-slate-500">
              No matching post packages yet.
            </div>
          ) : (
            filteredDrafts.map((d) => {
              const active = selectedDraft?.id === d.id;
              return (
                <button
                  key={d.id}
                  onClick={() => setSelectedId(d.id)}
                  className={`w-full text-left p-2 rounded-xl border transition cursor-pointer flex gap-2.5 items-start ${
                    active
                      ? 'bg-rose-500/15 border-rose-400/50'
                      : 'bg-[#0F1117] border-white/5 hover:border-white/20'
                  }`}
                >
                  <div className="w-12 h-12 rounded-lg bg-[#0B0D12] border border-white/10 overflow-hidden shrink-0 flex items-center justify-center">
                    {d.imageUrl ? (
                      <img
                        src={d.imageUrl}
                        alt={d.personaName}
                        className="w-full h-full object-cover object-top"
                      />
                    ) : d.videoUrl ? (
                      <span className="text-lg">🎬</span>
                    ) : (
                      <span className="text-lg opacity-50">🖼️</span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold text-white truncate">
                        {d.personaName}
                      </span>
                      <span
                        className={`text-[9px] px-1.5 py-0.5 rounded border shrink-0 ${
                          STATUS_STYLES[d.status] || STATUS_STYLES['Draft Ready']
                        }`}
                      >
                        {d.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300 line-clamp-2 mt-0.5 leading-snug">
                      {d.hook ? `🪝 ${d.hook}` : d.caption}
                    </p>
                    <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-500">
                      <span>{d.platform}</span>
                      {d.scheduledDate && <span>· {d.scheduledDate}</span>}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* CENTER STAGE: Single-Screen Instagram Mobile Preview */}
      {!selectedDraft ? (
        <div className="flex-1 bg-[#161922] border border-white/10 rounded-2xl flex flex-col items-center justify-center p-8 text-center">
          <div className="text-4xl mb-3">📱</div>
          <h3 className="text-base font-bold text-white">No Post Package Selected</h3>
          <p className="text-xs text-slate-400 mt-1 max-w-sm">
            Create a new post package or stage an image from the Digital Media Vault to preview its
            picture, hook, and caption together on one screen.
          </p>
          {canEdit && (
            <button
              onClick={handleCreateNewPost}
              className="mt-4 px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-bold cursor-pointer"
            >
              + Create First Post Package
            </button>
          )}
        </div>
      ) : (
        <div className="flex-1 min-w-0 min-h-0 flex flex-col xl:flex-row gap-4 overflow-y-auto xl:overflow-hidden pr-0.5">
          {/* Phone Mockup Column */}
          <section className="flex-1 min-w-0 flex flex-col items-center justify-start xl:overflow-y-auto py-1">
            {/* Top Preview Controls */}
            <div className="w-full max-w-[400px] flex items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
                <span className="px-2 py-0.5 rounded-md bg-white/5 border border-white/10 font-semibold">
                  📱 {editPlatform}
                </span>
                {editDate && (
                  <span className="text-slate-400">
                    📅 {editDate} {editTime}
                  </span>
                )}
              </div>
              <button
                onClick={() => setShowHookOverlay((v) => !v)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                  showHookOverlay
                    ? 'bg-amber-500/20 border-amber-400/40 text-amber-200'
                    : 'bg-white/5 border-white/10 text-slate-400'
                }`}
              >
                🪝 Hook Overlay {showHookOverlay ? 'ON' : 'OFF'}
              </button>
            </div>

            {/* Instagram Dark-Mode Phone Card */}
            <div className="w-full max-w-[400px] rounded-[28px] bg-[#0A0C10] border-2 border-white/15 shadow-2xl shadow-black/60 overflow-hidden">
              {/* Top Phone Status Notch Bar */}
              <div className="px-5 pt-2.5 pb-1.5 flex items-center justify-between text-[10px] text-slate-400 border-b border-white/5">
                <span className="font-semibold">9:41</span>
                <div className="w-20 h-3.5 rounded-full bg-black border border-white/10" />
                <span>5G · 100%</span>
              </div>

              {/* Instagram Post Header */}
              <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-full p-[2px] bg-gradient-to-tr from-amber-400 via-rose-500 to-violet-600 shrink-0">
                    <div className="w-full h-full rounded-full overflow-hidden bg-[#12151E]">
                      {activePersonaMeta?.avatarUrl ? (
                        <img
                          src={activePersonaMeta.avatarUrl}
                          alt={editPersona}
                          className="w-full h-full object-cover object-top"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-xs">
                          🎭
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate flex items-center gap-1">
                      <span>{displayHandle}</span>
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">
                      {editPersona} · Fan/Parody · No Merch
                    </div>
                  </div>
                </div>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full border shrink-0 ${
                    STATUS_STYLES[editStatus]
                  }`}
                >
                  {editStatus}
                </span>
              </div>

              {/* Media Frame (Picture or Video) */}
              <div className="relative bg-[#07090D] aspect-[4/5] w-full overflow-hidden flex items-center justify-center group">
                {editVideoUrl ? (
                  <video
                    src={editVideoUrl}
                    controls
                    loop
                    playsInline
                    className="w-full h-full object-cover"
                  />
                ) : activeSlideUrl ? (
                  <>
                    <img
                      src={activeSlideUrl}
                      alt={editPersona}
                      className="w-full h-full object-cover object-top"
                    />
                    {carouselSlides.length > 1 && (
                      <>
                        <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-black/75 border border-white/15 text-[10px] font-bold text-white">
                          {slideIdx + 1} / {carouselSlides.length}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setSlideIdx((i) => (i - 1 + carouselSlides.length) % carouselSlides.length)
                          }
                          className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/70 hover:bg-black/90 border border-white/20 text-white text-xs font-bold flex items-center justify-center cursor-pointer"
                          aria-label="Previous slide"
                        >
                          ‹
                        </button>
                        <button
                          type="button"
                          onClick={() => setSlideIdx((i) => (i + 1) % carouselSlides.length)}
                          className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/70 hover:bg-black/90 border border-white/20 text-white text-xs font-bold flex items-center justify-center cursor-pointer"
                          aria-label="Next slide"
                        >
                          ›
                        </button>
                        <div className="absolute top-3 left-1/2 -translate-x-1/2 flex gap-1.5">
                          {carouselSlides.map((_, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => setSlideIdx(idx)}
                              className={`w-1.5 h-1.5 rounded-full cursor-pointer ${
                                idx === slideIdx ? 'bg-white' : 'bg-white/40'
                              }`}
                              aria-label={`Slide ${idx + 1}`}
                            />
                          ))}
                        </div>
                      </>
                    )}
                  </>
                ) : (
                  <div className="p-6 text-center space-y-3">
                    <div className="text-4xl opacity-60">🖼️</div>
                    <div className="text-xs text-slate-400">
                      No picture or video attached to this post yet.
                    </div>
                    {canEdit && (
                      <button
                        onClick={() => setVaultPickerOpen(true)}
                        className="px-3.5 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-bold cursor-pointer"
                      >
                        🖼️ Pick from Media Vault
                      </button>
                    )}
                  </div>
                )}

                {/* On-Screen 3-Second Hook Overlay */}
                {showHookOverlay && editHook.trim() && (
                  <div className="absolute inset-x-3 bottom-3 pointer-events-none">
                    <div className="rounded-xl bg-black/75 backdrop-blur-md border border-amber-400/45 px-3.5 py-2.5 shadow-xl">
                      <div className="text-[9px] font-bold uppercase tracking-wider text-amber-300 mb-0.5">
                        🪝 3-Second Hook
                      </div>
                      <div className="text-xs sm:text-[13px] font-bold text-white leading-snug">
                        “{editHook}”
                      </div>
                    </div>
                  </div>
                )}

                {/* Quick Swap Overlay Button */}
                {canEdit && (editImageUrl || editVideoUrl) && (
                  <button
                    onClick={() => setVaultPickerOpen(true)}
                    className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-lg bg-black/70 hover:bg-black/90 border border-white/20 text-[11px] font-semibold text-white opacity-90 group-hover:opacity-100 transition cursor-pointer"
                  >
                    🖼️ Swap Media
                  </button>
                )}
              </div>

              {/* Instagram Action Bar */}
              <div className="px-3.5 pt-2.5 pb-1 flex items-center justify-between text-slate-200">
                <div className="flex items-center gap-3.5 text-lg">
                  <span title="Like">♡</span>
                  <span title="Comment">💬</span>
                  <span title="Share">➤</span>
                </div>
                <span className="text-lg" title="Save">
                  🔖
                </span>
              </div>

              {/* Caption & Hashtags Preview */}
              <div className="px-3.5 pb-4 pt-1 space-y-2 text-xs">
                <div className="text-[11px] font-semibold text-slate-300">
                  Preview · Not yet published (Article II ! Permit required)
                </div>
                <div className="text-slate-100 leading-relaxed whitespace-pre-wrap break-words">
                  <span className="font-bold text-white mr-1.5">{displayHandle}</span>
                  {editCaption || <span className="text-slate-500 italic">No caption yet…</span>}
                </div>
                {editHashtags.trim() && (
                  <div className="text-sky-300/95 leading-relaxed break-words text-[11px]">
                    {editHashtags}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* RIGHT PANEL: Director's Controls & Inline Editor */}
          <section className="w-full xl:w-[410px] shrink-0 bg-[#161922] border border-white/10 rounded-2xl p-4 flex flex-col gap-3.5 xl:overflow-y-auto">
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/10">
              <div>
                <h3 className="text-sm font-bold text-white">Director&apos;s Post Controls</h3>
                <p className="text-[11px] text-slate-400">
                  Review, copy, edit, or send notes to Faye
                </p>
              </div>
              {savedFlash && (
                <span className="text-[11px] px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/35 text-emerald-200 font-semibold">
                  ✓ Saved
                </span>
              )}
            </div>

            {/* 1-Click Action Buttons */}
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => copyText('full', fullPostCopy)}
                className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-100 cursor-pointer transition"
              >
                {copiedKey === 'full' ? '✓ Copied Post!' : '📋 Copy Caption + Tags'}
              </button>
              <button
                onClick={() => copyText('hook', editHook)}
                disabled={!editHook.trim()}
                className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 disabled:opacity-40 border border-white/10 text-xs font-semibold text-slate-100 cursor-pointer transition"
              >
                {copiedKey === 'hook' ? '✓ Copied Hook!' : '🪝 Copy Hook'}
              </button>
              {canEdit && (
                <button
                  onClick={() => setVaultPickerOpen(true)}
                  className="px-3 py-2 rounded-xl bg-violet-500/20 hover:bg-violet-500/30 border border-violet-400/35 text-xs font-semibold text-violet-100 cursor-pointer transition"
                >
                  🖼️ Pick / Swap Media
                </button>
              )}
              <button
                onClick={() =>
                  onAskFaye(
                    `Faye, let's review this Post Package for ${editPersona} (${editPlatform}):\n• Hook: "${editHook || '(none)'}"\n• Caption: "${editCaption.slice(0, 180)}"\nHere is my direction: `
                  )
                }
                className="px-3 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 text-xs font-semibold text-rose-100 cursor-pointer transition"
              >
                💬 Send Notes to Faye
              </button>
            </div>

            {/* Quick Status Switcher */}
            {canEdit && (
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Approval &amp; Permit Status
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {(['Idea', 'Draft Ready', 'Permit Needed', 'Posted'] as const).map((st) => (
                    <button
                      key={st}
                      onClick={() => {
                        setEditStatus(st);
                        handleSaveCurrent({ status: st });
                      }}
                      className={`px-2 py-1.5 rounded-lg text-[10px] font-bold border transition cursor-pointer ${
                        editStatus === st
                          ? STATUS_STYLES[st]
                          : 'bg-[#0F1117] border-white/10 text-slate-400 hover:text-white'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Editable Fields */}
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Persona
                  </label>
                  <input
                    value={editPersona}
                    onChange={(e) => setEditPersona(e.target.value)}
                    disabled={!canEdit}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#0F1117] border border-white/10 text-xs text-white focus:outline-none focus:border-rose-400/50"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Platform Format
                  </label>
                  <select
                    value={editPlatform}
                    onChange={(e) => setEditPlatform(e.target.value)}
                    disabled={!canEdit}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#0F1117] border border-white/10 text-xs text-white focus:outline-none focus:border-rose-400/50"
                  >
                    <option value="Instagram Photo">Instagram Photo</option>
                    <option value="Instagram Reel">Instagram Reel</option>
                    <option value="Instagram Carousel">Instagram Carousel</option>
                    <option value="Instagram Story">Instagram Story</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-amber-300 mb-1">
                  🪝 3-Second Hook
                </label>
                <textarea
                  rows={2}
                  value={editHook}
                  onChange={(e) => setEditHook(e.target.value)}
                  disabled={!canEdit}
                  placeholder="Opening hook line shown on screen or first line..."
                  className="w-full px-3 py-2 rounded-xl bg-[#0F1117] border border-amber-400/25 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400/60"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  ✍️ Caption
                </label>
                <textarea
                  rows={5}
                  value={editCaption}
                  onChange={(e) => setEditCaption(e.target.value)}
                  disabled={!canEdit}
                  placeholder="Write the full Instagram caption..."
                  className="w-full px-3 py-2 rounded-xl bg-[#0F1117] border border-white/10 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-rose-400/50 leading-relaxed"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-sky-300 mb-1">
                  # Hashtags
                </label>
                <input
                  value={editHashtags}
                  onChange={(e) => setEditHashtags(e.target.value)}
                  disabled={!canEdit}
                  placeholder="#JustiaCooks #BrownDust2 #HomeCooking"
                  className="w-full px-3 py-1.5 rounded-xl bg-[#0F1117] border border-white/10 text-xs text-sky-200 placeholder:text-slate-500 focus:outline-none focus:border-sky-400/50"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Scheduled Date
                  </label>
                  <input
                    type="date"
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    disabled={!canEdit}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#0F1117] border border-white/10 text-xs text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Scheduled Time
                  </label>
                  <input
                    value={editTime}
                    onChange={(e) => setEditTime(e.target.value)}
                    disabled={!canEdit}
                    placeholder="e.g. 6:00 PM EST"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#0F1117] border border-white/10 text-xs text-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  🎬 Reel Script / Production Notes
                </label>
                <textarea
                  rows={2}
                  value={editReelScript}
                  onChange={(e) => setEditReelScript(e.target.value)}
                  disabled={!canEdit}
                  placeholder="Optional shot list, audio cue, or pacing notes..."
                  className="w-full px-3 py-2 rounded-xl bg-[#0F1117] border border-white/10 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  📝 Director&apos;s Notes
                </label>
                <textarea
                  rows={2}
                  value={editDirectorNotes}
                  onChange={(e) => setEditDirectorNotes(e.target.value)}
                  disabled={!canEdit}
                  placeholder="Private feedback for Faye, Sable, or Trix..."
                  className="w-full px-3 py-2 rounded-xl bg-[#0F1117] border border-white/10 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none"
                />
              </div>
            </div>

            {canEdit && (
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
                <button
                  onClick={handleDeleteCurrent}
                  className="px-3 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-400/25 text-xs font-semibold text-red-300 cursor-pointer"
                >
                  🗑️ Delete
                </button>
                <button
                  onClick={() => handleSaveCurrent()}
                  disabled={saving || !isDirty}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                    isDirty
                      ? 'bg-rose-500 hover:bg-rose-400 text-white shadow-lg shadow-rose-500/20'
                      : 'bg-white/10 text-slate-400 cursor-default'
                  }`}
                >
                  {saving ? 'Saving...' : isDirty ? '💾 Save Post Package' : '✓ Up to Date'}
                </button>
              </div>
            )}
          </section>
        </div>
      )}

      {/* MEDIA VAULT PICKER MODAL */}
      {vaultPickerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setVaultPickerOpen(false)}
        >
          <div
            className="w-full max-w-4xl max-h-[82vh] bg-[#141722] border border-white/15 rounded-2xl p-4 flex flex-col gap-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-white">
                  🖼️ Attach Picture or Video from Digital Media Vault
                </h3>
                <p className="text-[11px] text-slate-400">
                  Click any asset to immediately attach it to {editPersona}&apos;s Post Preview
                </p>
              </div>
              <button
                onClick={() => setVaultPickerOpen(false)}
                className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 text-xs text-white cursor-pointer"
              >
                ✕ Close
              </button>
            </div>

            <input
              value={vaultSearch}
              onChange={(e) => setVaultSearch(e.target.value)}
              placeholder="Filter by character or title (e.g. Justia, Olivier, Palette, Post 1)..."
              className="w-full px-3 py-2 rounded-xl bg-[#0B0D12] border border-white/10 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-rose-400/50"
            />

            <div className="flex-1 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 pr-1">
              {filteredVault.map((asset) => {
                const isAttached =
                  (asset.mediaType === 'image' && asset.url === editImageUrl) ||
                  (asset.mediaType === 'video' && asset.url === editVideoUrl);
                return (
                  <button
                    key={asset.id}
                    onClick={() => handleAttachVaultAsset(asset)}
                    className={`text-left rounded-xl overflow-hidden border transition cursor-pointer bg-[#0B0D12] ${
                      isAttached
                        ? 'border-rose-400 ring-2 ring-rose-400/40'
                        : 'border-white/10 hover:border-rose-400/50'
                    }`}
                  >
                    <div className="aspect-[3/4] bg-black overflow-hidden relative">
                      {asset.mediaType === 'video' ? (
                        <video
                          src={asset.url}
                          muted
                          playsInline
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <img
                          src={asset.url}
                          alt={asset.title}
                          className="w-full h-full object-cover object-top"
                        />
                      )}
                      <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/75 text-[9px] font-bold text-white">
                        {asset.mediaType === 'video' ? '🎬 VIDEO' : '🖼️ PHOTO'}
                      </span>
                      {isAttached && (
                        <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-rose-500 text-[9px] font-bold text-white">
                          ACTIVE
                        </span>
                      )}
                    </div>
                    <div className="p-2">
                      <div className="text-[11px] font-bold text-white truncate">{asset.title}</div>
                      <div className="text-[10px] text-rose-300 truncate">{asset.personaTag}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
