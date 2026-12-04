import { useEffect, useState } from 'react';
import type { SocialPersonaItem } from '../../services/departmentWorkspacesService';

interface StudioBiblesViewProps {
  personas: SocialPersonaItem[];
  canEdit: boolean;
  onSavePersonas: (next: SocialPersonaItem[]) => Promise<void>;
  onAskFaye?: (prompt: string) => void;
}

const DEFAULT_AVATARS = [
  { label: 'Justia (Regular Cooking v8)', url: '/assets/social-media/justia-bible-v8-regular.png?v=8' },
  { label: 'Sacred Justia (Long Hair v8)', url: '/assets/social-media/justia-bible-v8-sacred.png?v=8' },
  { label: 'Olivier (True Modern v8)', url: '/assets/social-media/olivier-bible-v8.png?v=8' },
  { label: 'Olivier (Cozy Kitchen v8)', url: '/assets/social-media/olivier-cozy-v8.png?v=8' },
  { label: 'Justia (Approved Bakery)', url: '/assets/social-media/justia-bakery-approved.jpg' },
  { label: 'Mamonir (Bible v5)', url: '/assets/social-media/mamonir-bible-v5.png?v=5' },
  { label: 'Palette (True Bedroom v8)', url: '/assets/social-media/palette-bible-v8.png?v=8' },
  { label: 'Palette (Cozy Holiday v8)', url: '/assets/social-media/palette-holiday-cozy-v8.png?v=8' },
  { label: 'Eclipse (Bible v5)', url: '/assets/social-media/eclipse-bible-v5.png?v=5' },
  { label: 'Nebris (Bible v7)', url: '/assets/social-media/nebris-bible-v5.png?v=7' },
  { label: 'Morpeah (Bible v7)', url: '/assets/social-media/morpeah-bible-v5.png?v=7' },
];

export function StudioBiblesView({
  personas,
  canEdit,
  onSavePersonas,
  onAskFaye,
}: StudioBiblesViewProps) {
  const [selectedId, setSelectedId] = useState<string>(personas[0]?.id || '');
  const [search, setSearch] = useState('');
  const [mode, setMode] = useState<'view' | 'edit'>('view');
  const [draft, setDraft] = useState<SocialPersonaItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedId && personas.length > 0) {
      setSelectedId(personas[0].id);
    } else if (selectedId && !personas.some((p) => p.id === selectedId) && personas.length > 0) {
      setSelectedId(personas[0].id);
    }
  }, [personas, selectedId]);

  const selected = personas.find((p) => p.id === selectedId) || personas[0] || null;

  useEffect(() => {
    if (selected) {
      setDraft({ ...selected });
      setMode('view');
    } else {
      setDraft(null);
    }
  }, [selected?.id]);

  const filtered = personas.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      (p.handle || '').toLowerCase().includes(q) ||
      p.voiceTone.toLowerCase().includes(q) ||
      (p.fullDossier || '').toLowerCase().includes(q)
    );
  });

  function copyText(key: string, text: string) {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(key);
    setTimeout(() => setCopied(null), 1600);
  }

  async function handleSave() {
    if (!canEdit || !draft) return;
    setSaving(true);
    try {
      const next = personas.map((p) => (p.id === draft.id ? draft : p));
      await onSavePersonas(next);
      setMode('view');
      setSavedMsg('Saved to Firestore');
      setTimeout(() => setSavedMsg(null), 2000);
    } finally {
      setSaving(false);
    }
  }

  async function handleAddPersona() {
    if (!canEdit) return;
    const newItem: SocialPersonaItem = {
      id: `persona_${Date.now().toString(36)}`,
      name: 'New Character Persona',
      handle: '@new_persona_bd2',
      platform: 'Instagram · Reels & Stories',
      voiceTone: 'Playful, affectionate, modern e-girl tone',
      pillars: 'Daily vlogs, outfit checks, cozy fan Q&As',
      status: 'Draft Concept',
      bioText: 'Fan/Parody account · Not official · No merch.',
      fanEncounterHooks: 'Ask followers to vote on tonight’s outfit or snack.',
      fullDossier:
        '# Character Bible\n\n## Core Archetype & Voice\n- Speech patterns:\n- Pet names for Master:\n- Signature quirks:\n\n## Modern-World Setting\n- Bedroom / studio details:\n- Daily routine:\n\n## Visual & LoRA Continuity\n- Outfit staples:\n- Lighting & palette:',
    };
    await onSavePersonas([newItem, ...personas]);
    setSelectedId(newItem.id);
    setDraft(newItem);
    setMode('edit');
  }

  async function handleDelete(id: string) {
    if (!canEdit) return;
    if (!window.confirm('Delete this Character Bible and persona from the studio?')) return;
    const next = personas.filter((p) => p.id !== id);
    await onSavePersonas(next);
    setSelectedId(next[0]?.id || '');
  }

  function downloadBible(p: SocialPersonaItem) {
    const content = [
      `# ${p.name}`,
      p.handle ? `Handle: ${p.handle}` : '',
      `Platform: ${p.platform}`,
      `Status: ${p.status}`,
      `\n## Voice & Tone\n${p.voiceTone}`,
      `\n## Content Pillars\n${p.pillars}`,
      p.bioText ? `\n## Bio\n${p.bioText}` : '',
      p.fanEncounterHooks ? `\n## Fan Encounter Hooks\n${p.fanEncounterHooks}` : '',
      `\n## Full Character Bible\n${p.fullDossier || '(Empty)'}`,
    ]
      .filter(Boolean)
      .join('\n');
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-bible.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex flex-col lg:flex-row h-full min-h-0 gap-4">
      {/* Left Roster Rail */}
      <aside className="w-full lg:w-72 shrink-0 bg-[#161922] border border-white/10 rounded-xl flex flex-col overflow-hidden">
        <div className="p-3 border-b border-white/10 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Character Bibles ({personas.length})
            </h3>
            {canEdit && (
              <button
                onClick={handleAddPersona}
                className="px-2.5 py-1 rounded-lg bg-rose-500 hover:bg-rose-400 text-white text-xs font-semibold cursor-pointer transition"
              >
                + New
              </button>
            )}
          </div>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search personas or lore..."
            className="w-full px-3 py-1.5 rounded-lg bg-[#0F1117] border border-white/10 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-rose-400/60"
          />
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
          {filtered.map((p) => {
            const active = selected?.id === p.id;
            return (
              <button
                key={p.id}
                onClick={() => setSelectedId(p.id)}
                className={`w-full text-left p-2.5 rounded-xl border transition flex items-center gap-3 cursor-pointer ${
                  active
                    ? 'bg-rose-500/15 border-rose-400/50 text-white'
                    : 'bg-[#1B1F2B]/60 border-transparent hover:border-white/10 text-slate-300 hover:text-white'
                }`}
              >
                {p.avatarUrl ? (
                  <img
                    src={p.avatarUrl}
                    alt={p.name}
                    className="w-11 h-11 rounded-lg object-cover object-top border border-white/15 shrink-0"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-lg bg-slate-800 border border-white/10 flex items-center justify-center text-lg shrink-0">
                    🎭
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold truncate">{p.name}</div>
                  {p.handle && (
                    <div className="text-[11px] text-rose-300/80 truncate">{p.handle}</div>
                  )}
                  <div className="flex items-center gap-1.5 mt-1">
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                        p.status === 'Approved'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-amber-500/20 text-amber-300'
                      }`}
                    >
                      {p.status}
                    </span>
                    {p.fullDossier && (
                      <span className="text-[10px] text-slate-400">📖 Bible</span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
          {filtered.length === 0 && (
            <div className="text-xs text-slate-500 text-center py-8">No matching personas.</div>
          )}
        </div>
      </aside>

      {/* Main Character Bible Workspace */}
      <section className="flex-1 min-w-0 bg-[#161922] border border-white/10 rounded-xl flex flex-col overflow-hidden">
        {!selected || !draft ? (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-400 p-8 text-center">
            <div className="text-4xl mb-2">📖</div>
            <div className="text-sm font-semibold text-slate-200">Select a Character Bible</div>
            <p className="text-xs text-slate-400 mt-1">
              Click any persona on the left to open, read, or edit their complete Character Bible.
            </p>
          </div>
        ) : (
          <>
            {/* Top Action Bar */}
            <div className="px-5 py-3.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-3 bg-[#1B1F2B]/70">
              <div className="flex items-center gap-3 min-w-0">
                {draft.avatarUrl && (
                  <img
                    src={draft.avatarUrl}
                    alt={draft.name}
                    className="w-12 h-12 rounded-xl object-cover object-top border border-white/15 shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <h2 className="text-base font-bold text-white truncate">{draft.name}</h2>
                  <div className="text-xs text-slate-400 flex flex-wrap items-center gap-2">
                    {draft.handle && <span className="text-rose-300 font-medium">{draft.handle}</span>}
                    <span>•</span>
                    <span>{draft.platform}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {savedMsg && (
                  <span className="text-xs text-emerald-300 bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-1 rounded-lg">
                    ✓ {savedMsg}
                  </span>
                )}
                <button
                  onClick={() => downloadBible(draft)}
                  className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-slate-200 cursor-pointer"
                >
                  ⬇ Export .md
                </button>
                {onAskFaye && (
                  <button
                    onClick={() =>
                      onAskFaye(
                        `Faye, please have Vera (Persona & Lore Architect) and Trix (Scriptwriter) review ${draft.name}'s Character Bible and pitch 3 fresh Reels concepts.`
                      )
                    }
                    className="px-3 py-1.5 rounded-lg bg-violet-500/20 hover:bg-violet-500/30 border border-violet-400/40 text-xs text-violet-200 cursor-pointer"
                  >
                    💬 Brief Faye on Persona
                  </button>
                )}
                {canEdit && mode === 'view' && (
                  <button
                    onClick={() => setMode('edit')}
                    className="px-3.5 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-white text-xs font-semibold cursor-pointer"
                  >
                    ✏️ Edit Bible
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
                      {saving ? 'Saving...' : '💾 Save Changes'}
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Body Content */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {mode === 'view' ? (
                <>
                  {/* Hero Portrait + Bio & Metadata Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
                    {draft.avatarUrl && (
                      <div className="bg-[#0F1117] border border-rose-400/30 rounded-xl overflow-hidden shadow-lg">
                        <img
                          src={draft.avatarUrl}
                          alt={draft.name}
                          className="w-full aspect-[2/3] object-cover object-top"
                        />
                      </div>
                    )}
                    <div className={`${draft.avatarUrl ? 'md:col-span-2' : 'md:col-span-3'} grid grid-cols-1 gap-4`}>
                      <div className="bg-[#0F1117] border border-white/10 rounded-xl p-4 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-rose-300">
                            Instagram Bio & Disclaimer
                          </span>
                          {draft.bioText && (
                            <button
                              onClick={() => copyText('bio', draft.bioText || '')}
                              className="text-[11px] text-slate-300 hover:text-white bg-white/5 px-2 py-0.5 rounded cursor-pointer"
                            >
                              {copied === 'bio' ? '✓ Copied' : '📋 Copy Bio'}
                            </button>
                          )}
                        </div>
                        <p className="text-xs text-slate-200 whitespace-pre-wrap leading-relaxed">
                          {draft.bioText || 'No bio drafted yet.'}
                        </p>
                      </div>

                      <div className="bg-[#0F1117] border border-white/10 rounded-xl p-4 space-y-2.5">
                        <div>
                          <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                            Voice & Tone
                          </div>
                          <p className="text-xs text-slate-200 mt-1">{draft.voiceTone}</p>
                        </div>
                        <div>
                          <div className="text-[11px] font-bold uppercase tracking-wider text-violet-300">
                            Content Pillars
                          </div>
                          <p className="text-xs text-slate-200 mt-1">{draft.pillars}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {draft.fanEncounterHooks && (
                    <div className="bg-[#0F1117] border border-white/10 rounded-xl p-4">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-300 mb-1.5">
                        Fan Encounter & Engagement Hooks
                      </div>
                      <p className="text-xs text-slate-200 whitespace-pre-wrap leading-relaxed">
                        {draft.fanEncounterHooks}
                      </p>
                    </div>
                  )}

                  {/* Full Character Bible — ALWAYS OPEN & EASY TO READ */}
                  <div className="bg-[#0F1117] border border-rose-400/25 rounded-xl p-5">
                    <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-white/10">
                      <div className="text-sm font-bold text-white flex items-center gap-2">
                        <span>📖</span> Complete Character Bible & Lore Dossier
                      </div>
                      <button
                        onClick={() => copyText('bible', draft.fullDossier || '')}
                        className="text-xs text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 px-2.5 py-1 rounded-lg cursor-pointer"
                      >
                        {copied === 'bible' ? '✓ Copied Bible' : '📋 Copy Full Bible'}
                      </button>
                    </div>
                    <div className="text-sm text-slate-200 whitespace-pre-wrap leading-relaxed font-sans">
                      {draft.fullDossier ||
                        'No Character Bible text yet. Click "Edit Bible" above to write or paste the lore, speech patterns, and continuity rules.'}
                    </div>
                  </div>
                </>
              ) : (
                /* Full Director Edit Mode */
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                        Persona Name
                      </label>
                      <input
                        value={draft.name}
                        onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-[#0F1117] border border-white/15 text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                        Account Handle
                      </label>
                      <input
                        value={draft.handle || ''}
                        onChange={(e) => setDraft({ ...draft, handle: e.target.value })}
                        placeholder="@handle"
                        className="w-full px-3 py-2 rounded-lg bg-[#0F1117] border border-white/15 text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                        Platform
                      </label>
                      <input
                        value={draft.platform}
                        onChange={(e) => setDraft({ ...draft, platform: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-[#0F1117] border border-white/15 text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                        Approval Status
                      </label>
                      <select
                        value={draft.status}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            status: e.target.value as SocialPersonaItem['status'],
                          })
                        }
                        className="w-full px-3 py-2 rounded-lg bg-[#0F1117] border border-white/15 text-sm text-white"
                      >
                        <option value="Draft Concept">Draft Concept</option>
                        <option value="Awaiting Constitution">Awaiting Constitution</option>
                        <option value="Approved">Approved</option>
                      </select>
                    </div>
                  </div>

                  {/* Portrait Selector */}
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                      Portrait Image URL (or pick from Vault)
                    </label>
                    <div className="flex flex-wrap gap-2 mb-2">
                      {DEFAULT_AVATARS.map((av) => (
                        <button
                          key={av.url}
                          type="button"
                          onClick={() => setDraft({ ...draft, avatarUrl: av.url })}
                          className={`px-2 py-1 rounded text-[11px] border cursor-pointer ${
                            draft.avatarUrl === av.url
                              ? 'bg-rose-500/25 border-rose-400 text-white'
                              : 'bg-[#0F1117] border-white/10 text-slate-300 hover:border-white/25'
                          }`}
                        >
                          {av.label}
                        </button>
                      ))}
                    </div>
                    <input
                      value={draft.avatarUrl || ''}
                      onChange={(e) => setDraft({ ...draft, avatarUrl: e.target.value })}
                      placeholder="/assets/social-media/..."
                      className="w-full px-3 py-2 rounded-lg bg-[#0F1117] border border-white/15 text-xs text-slate-200"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                        Voice & Tone
                      </label>
                      <textarea
                        rows={2}
                        value={draft.voiceTone}
                        onChange={(e) => setDraft({ ...draft, voiceTone: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-[#0F1117] border border-white/15 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                        Content Pillars
                      </label>
                      <textarea
                        rows={2}
                        value={draft.pillars}
                        onChange={(e) => setDraft({ ...draft, pillars: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-[#0F1117] border border-white/15 text-xs text-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                        Instagram Bio Text
                      </label>
                      <textarea
                        rows={3}
                        value={draft.bioText || ''}
                        onChange={(e) => setDraft({ ...draft, bioText: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-[#0F1117] border border-white/15 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                        Fan Encounter Hooks
                      </label>
                      <textarea
                        rows={3}
                        value={draft.fanEncounterHooks || ''}
                        onChange={(e) => setDraft({ ...draft, fanEncounterHooks: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-[#0F1117] border border-white/15 text-xs text-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-rose-300 mb-1">
                      Complete Character Bible & Lore Dossier
                    </label>
                    <textarea
                      rows={16}
                      value={draft.fullDossier || ''}
                      onChange={(e) => setDraft({ ...draft, fullDossier: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl bg-[#0F1117] border border-white/15 text-sm text-slate-100 font-mono leading-relaxed"
                    />
                  </div>

                  <div className="flex justify-end pt-2 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => handleDelete(draft.id)}
                      className="px-3 py-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 border border-red-400/30 text-red-300 text-xs cursor-pointer"
                    >
                      🗑 Delete Persona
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
