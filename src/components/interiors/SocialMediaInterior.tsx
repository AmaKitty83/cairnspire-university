import { useEffect, useState } from 'react';
import type { CampusRole } from '../../firebase';
import {
  INITIAL_SOCIAL_DOC,
  saveSocialMediaWorkspace,
  subscribeSocialMediaWorkspace,
  type ContentDraftItem,
  type SocialDocItem,
  type SocialMediaWorkspaceDoc,
  type SocialPersonaItem,
} from '../../services/departmentWorkspacesService';
import { OfflineRosterPanel } from './OfflineRosterPanel';

export type SocialTab = 'personas' | 'calendar' | 'docs' | 'agency';

interface SocialMediaInteriorProps {
  role: CampusRole;
  userEmail: string;
  requestedTab?: { tab: SocialTab; nonce: number } | null;
}

export function SocialMediaInterior({ role, userEmail, requestedTab }: SocialMediaInteriorProps) {
  const canEdit = role === 'chancellor' || role === 'university';
  const [tab, setTab] = useState<SocialTab>('personas');
  const [data, setData] = useState<SocialMediaWorkspaceDoc>(INITIAL_SOCIAL_DOC);
  const [syncErr, setSyncErr] = useState<string | null>(null);
  const [lightboxMedia, setLightboxMedia] = useState<{ src: string; title: string; isVideo?: boolean } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedDocId, setExpandedDocId] = useState<string | null>(null);

  const [pName, setPName] = useState('');
  const [pPlat, setPPlat] = useState('');
  const [pTone, setPTone] = useState('');
  const [pPillars, setPPillars] = useState('');

  const [dPersona, setDPersona] = useState('');
  const [dPlat, setDPlat] = useState('');
  const [dCap, setDCap] = useState('');
  const [dPrompt, setDPrompt] = useState('');

  useEffect(() => {
    if (requestedTab) setTab(requestedTab.tab);
  }, [requestedTab]);

  useEffect(() => {
    return subscribeSocialMediaWorkspace(setData, (e) => setSyncErr(e.message));
  }, []);

  async function saveNext(next: SocialMediaWorkspaceDoc) {
    if (!canEdit) return;
    setData(next);
    await saveSocialMediaWorkspace(next, userEmail);
  }

  function copyText(id: string, text: string) {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  }

  const docs: SocialDocItem[] = data.documents || [];

  return (
    <div className="space-y-3 text-xs">
      <div className="p-3 rounded-xl bg-[#fff8e7] border border-[#b08647] flex flex-wrap items-center justify-between gap-2">
        <div className="text-[#54371b]">
          <strong>Social Media Company (AI Personas):</strong> Full visual studio for AI personas,
          Instagram-safe concept art, Reel scripts, packaged RTX 5090 ComfyUI prompts, and strategy
          documents. All public posting stays <strong>locked behind a Chancellor ! Permit</strong>{' '}
          (Article II).
        </div>
        <span className="px-2 py-0.5 rounded-full bg-emerald-900 border border-emerald-400 text-emerald-100 text-[10px] font-bold">
          🖥️ Local RTX 5090 Ready
        </span>
      </div>

      {syncErr && <div className="p-2 rounded bg-red-100 text-red-900">{syncErr}</div>}

      <div className="flex flex-wrap gap-1.5 border-b border-[#cfa96e] pb-2">
        <button
          type="button"
          onClick={() => setTab('personas')}
          className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
            tab === 'personas' ? 'bg-[#362316] text-[#fbe8b5]' : 'bg-[#f4e4c1] text-[#4a2b0f]'
          }`}
        >
          🎭 AI Personas &amp; Portraits ({data.personas.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('calendar')}
          className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
            tab === 'calendar' ? 'bg-[#362316] text-[#fbe8b5]' : 'bg-[#f4e4c1] text-[#4a2b0f]'
          }`}
        >
          🖼️ Drafts, Reels &amp; Prompts ({data.contentDrafts.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('docs')}
          className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
            tab === 'docs' ? 'bg-[#362316] text-[#fbe8b5]' : 'bg-[#f4e4c1] text-[#4a2b0f]'
          }`}
        >
          📄 Full Strategy Docs ({docs.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('agency')}
          className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
            tab === 'agency' ? 'bg-[#362316] text-[#fbe8b5]' : 'bg-[#f4e4c1] text-[#4a2b0f]'
          }`}
        >
          🤖 9-Agent Studio (4 Divisions)
        </button>
      </div>

      {/* TAB 1: AI PERSONAS & VISUAL PORTRAITS */}
      {tab === 'personas' && (
        <div className="space-y-3">
          {canEdit && (
            <div className="p-3 rounded-xl bg-[#f7ead0] border border-[#b08647] grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                value={pName}
                onChange={(e) => setPName(e.target.value)}
                placeholder="AI Persona name / handle"
                className="px-2 py-1.5 rounded bg-white border border-[#b89259]"
              />
              <input
                value={pPlat}
                onChange={(e) => setPPlat(e.target.value)}
                placeholder="Target platforms (Instagram, TikTok, YT)"
                className="px-2 py-1.5 rounded bg-white border border-[#b89259]"
              />
              <input
                value={pTone}
                onChange={(e) => setPTone(e.target.value)}
                placeholder="Voice & personality tone"
                className="px-2 py-1.5 rounded bg-white border border-[#b89259]"
              />
              <div className="flex gap-1.5">
                <input
                  value={pPillars}
                  onChange={(e) => setPPillars(e.target.value)}
                  placeholder="Content pillars / lore"
                  className="flex-1 px-2 py-1.5 rounded bg-white border border-[#b89259]"
                />
                <button
                  type="button"
                  onClick={async () => {
                    if (!pName.trim()) return;
                    const item: SocialPersonaItem = {
                      id: `per_${Date.now().toString(36)}`,
                      name: pName.trim(),
                      platform: pPlat.trim(),
                      voiceTone: pTone.trim(),
                      pillars: pPillars.trim(),
                      status: 'Draft Concept',
                    };
                    await saveNext({ ...data, personas: [item, ...data.personas] });
                    setPName('');
                    setPPlat('');
                    setPTone('');
                    setPPillars('');
                  }}
                  className="px-3 py-1.5 rounded bg-[#362316] text-[#fbe8b5] font-bold cursor-pointer"
                >
                  ＋
                </button>
              </div>
            </div>
          )}

          {data.personas.length === 0 ? (
            <div className="p-4 rounded-xl bg-white/75 border border-[#c9a86a] text-center text-[#6b4b28]">
              No AI personas drafted yet.
            </div>
          ) : (
            data.personas.map((p) => (
              <div
                key={p.id}
                className="p-3 rounded-xl bg-white border border-[#b89259] space-y-2.5 shadow-sm"
              >
                <div className="flex flex-col sm:flex-row items-start gap-3">
                  {p.avatarUrl && (
                    <img
                      src={p.avatarUrl}
                      alt={p.name}
                      onClick={() => setLightboxMedia({ src: p.avatarUrl!, title: p.name })}
                      className="w-28 h-36 object-cover rounded-xl border-2 border-[#b08647] shadow cursor-pointer hover:scale-[1.02] transition shrink-0"
                    />
                  )}
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <div>
                        <div className="font-bold text-sm text-[#331d0b]">
                          {p.name}{' '}
                          {p.handle && (
                            <span className="text-xs font-mono text-[#7c5021]">{p.handle}</span>
                          )}
                        </div>
                        {p.platform && (
                          <div className="text-[11px] text-[#6b4b28]">{p.platform}</div>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        {canEdit ? (
                          <select
                            value={p.status}
                            onChange={(e) =>
                              void saveNext({
                                ...data,
                                personas: data.personas.map((x) =>
                                  x.id === p.id
                                    ? { ...x, status: e.target.value as SocialPersonaItem['status'] }
                                    : x
                                ),
                              })
                            }
                            className="px-2 py-0.5 rounded-full bg-amber-100 border border-amber-300 text-amber-900 text-[10px] font-bold cursor-pointer"
                          >
                            <option value="Draft Concept">Draft Concept</option>
                            <option value="Awaiting Constitution">Awaiting Constitution</option>
                            <option value="Approved">Approved</option>
                          </select>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">
                            {p.status}
                          </span>
                        )}
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() =>
                              void saveNext({
                                ...data,
                                personas: data.personas.filter((x) => x.id !== p.id),
                              })
                            }
                            className="text-red-700 font-bold cursor-pointer px-1"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    </div>

                    {p.bioText && (
                      <div className="p-2 rounded-lg bg-[#faf4e8] border border-[#d9be8d] space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-wide text-[#7c5021]">
                            Instagram Bio Preview (TOS-Compliant Fan/Parody)
                          </span>
                          <button
                            type="button"
                            onClick={() => copyText(`bio_${p.id}`, p.bioText!)}
                            className="text-[10px] font-bold text-[#6b4423] hover:underline cursor-pointer"
                          >
                            {copiedId === `bio_${p.id}` ? 'Copied ✓' : 'Copy Bio'}
                          </button>
                        </div>
                        <div className="whitespace-pre-wrap text-[11px] text-[#2b1a0c]">
                          {p.bioText}
                        </div>
                      </div>
                    )}

                    {p.voiceTone && (
                      <div className="text-[#4a2f17]">
                        <strong>Voice &amp; Personality:</strong> {p.voiceTone}
                      </div>
                    )}
                    {p.pillars && (
                      <div className="text-[11px] text-[#5c3d1e]">
                        <strong>Content Pillars:</strong> {p.pillars}
                      </div>
                    )}
                    {p.fanEncounterHooks && (
                      <div className="text-[11px] bg-emerald-50 border border-emerald-200 p-2 rounded-lg text-emerald-950">
                        <strong>💬 Interactive Fan Encounters:</strong> {p.fanEncounterHooks}
                      </div>
                    )}
                  </div>
                </div>

                {p.fullDossier && (
                  <details className="rounded-lg bg-[#fdf8ee] border border-[#d6bc8b] p-2">
                    <summary className="cursor-pointer font-bold text-[#5c3918]">
                      📖 Open Full Persona Dossier &amp; Visual Consistency Sheet
                    </summary>
                    <div className="mt-2 whitespace-pre-wrap text-[11px] leading-relaxed text-[#2b1a0c]">
                      {p.fullDossier}
                    </div>
                  </details>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 2: VISUAL CONTENT DRAFTS, REEL SCRIPTS & RTX 5090 COMFYUI PROMPTS */}
      {tab === 'calendar' && (
        <div className="space-y-3">
          {canEdit && (
            <div className="p-3 rounded-xl bg-[#f7ead0] border border-[#b08647] space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  value={dPersona}
                  onChange={(e) => setDPersona(e.target.value)}
                  placeholder="Persona"
                  className="px-2 py-1.5 rounded bg-white border border-[#b89259]"
                />
                <input
                  value={dPlat}
                  onChange={(e) => setDPlat(e.target.value)}
                  placeholder="Format (Instagram Photo / Instagram Reel)"
                  className="px-2 py-1.5 rounded bg-white border border-[#b89259]"
                />
              </div>
              <textarea
                rows={2}
                value={dCap}
                onChange={(e) => setDCap(e.target.value)}
                placeholder="Caption & hashtags..."
                className="w-full px-2 py-1.5 rounded bg-white border border-[#b89259]"
              />
              <div className="flex gap-2">
                <input
                  value={dPrompt}
                  onChange={(e) => setDPrompt(e.target.value)}
                  placeholder="Optional Local RTX 5090 ComfyUI visual prompt..."
                  className="flex-1 px-2 py-1.5 rounded bg-white border border-[#b89259]"
                />
                <button
                  type="button"
                  onClick={async () => {
                    if (!dCap.trim()) return;
                    const row: ContentDraftItem = {
                      id: `cd_${Date.now().toString(36)}`,
                      personaName: dPersona.trim() || 'Persona',
                      platform: dPlat.trim() || 'Instagram',
                      caption: dCap.trim(),
                      visualPrompt: dPrompt.trim(),
                      status: 'Draft Ready',
                    };
                    await saveNext({ ...data, contentDrafts: [row, ...data.contentDrafts] });
                    setDCap('');
                    setDPrompt('');
                  }}
                  className="px-3 py-1.5 rounded bg-[#362316] text-[#fbe8b5] font-bold cursor-pointer"
                >
                  Save Draft
                </button>
              </div>
            </div>
          )}

          {data.contentDrafts.map((c) => (
            <div
              key={c.id}
              className="p-3 rounded-xl bg-white border border-[#b89259] space-y-2.5 shadow-sm"
            >
              <div className="flex flex-col sm:flex-row items-start gap-3">
                {c.videoUrl ? (
                  <div className="shrink-0 space-y-1">
                    <video
                      src={c.videoUrl}
                      poster={c.imageUrl}
                      controls
                      loop
                      muted
                      playsInline
                      className="w-36 h-48 object-cover rounded-xl border-2 border-[#7c3aed] shadow bg-black"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxMedia({
                          src: c.videoUrl!,
                          title: `${c.personaName} · ${c.platform}`,
                          isVideo: true,
                        })
                      }
                      className="w-full text-[10px] font-bold text-purple-900 bg-purple-100 hover:bg-purple-200 border border-purple-300 rounded-lg py-1 cursor-pointer"
                    >
                      🎬 Expand Reel ↗
                    </button>
                  </div>
                ) : c.imageUrl ? (
                  <img
                    src={c.imageUrl}
                    alt={`${c.personaName} ${c.platform}`}
                    onClick={() =>
                      setLightboxMedia({ src: c.imageUrl!, title: `${c.personaName} · ${c.platform}` })
                    }
                    className="w-28 h-36 object-cover rounded-xl border-2 border-[#b08647] shadow cursor-pointer hover:scale-[1.02] transition shrink-0"
                  />
                ) : null}
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="font-bold text-[#331d0b]">
                      {c.personaName}{' '}
                      <span className="font-normal text-[#7c5021]">· {c.platform}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {canEdit ? (
                        <select
                          value={c.status}
                          onChange={(e) =>
                            void saveNext({
                              ...data,
                              contentDrafts: data.contentDrafts.map((x) =>
                                x.id === c.id
                                  ? { ...x, status: e.target.value as ContentDraftItem['status'] }
                                  : x
                              ),
                            })
                          }
                          className="px-2 py-0.5 rounded-full bg-amber-100 border border-amber-300 text-amber-900 text-[10px] font-bold cursor-pointer"
                        >
                          <option value="Idea">Idea</option>
                          <option value="Draft Ready">Draft Ready</option>
                          <option value="Permit Needed">Permit Needed</option>
                          <option value="Posted">Posted</option>
                        </select>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">
                          {c.status}
                        </span>
                      )}
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() =>
                            void saveNext({
                              ...data,
                              contentDrafts: data.contentDrafts.filter((x) => x.id !== c.id),
                            })
                          }
                          className="text-red-700 font-bold cursor-pointer px-1"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Caption */}
                  <div className="p-2 rounded-lg bg-[#faf4e8] border border-[#e3cca3] space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase text-[#7c5021]">
                        Instagram Caption
                      </span>
                      <button
                        type="button"
                        onClick={() => copyText(`cap_${c.id}`, c.caption)}
                        className="text-[10px] font-bold text-[#6b4423] hover:underline cursor-pointer"
                      >
                        {copiedId === `cap_${c.id}` ? 'Copied ✓' : 'Copy Caption'}
                      </button>
                    </div>
                    <p className="whitespace-pre-wrap text-[#2b1a0c] leading-relaxed">{c.caption}</p>
                  </div>

                  {/* Reel Script (if present) */}
                  {c.reelScript && (
                    <div className="p-2 rounded-lg bg-purple-50 border border-purple-200 space-y-1">
                      <div className="text-[10px] font-bold uppercase text-purple-900">
                        🎬 Reel Shot-by-Shot Script &amp; Audio Cue
                      </div>
                      <div className="whitespace-pre-wrap text-[11px] text-purple-950 leading-relaxed">
                        {c.reelScript}
                      </div>
                    </div>
                  )}

                  {/* Packaged Local RTX 5090 ComfyUI Prompt */}
                  {c.visualPrompt && (
                    <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-300 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-bold uppercase text-emerald-900">
                          🖥️ Packaged Local RTX 5090 ComfyUI Prompt
                        </span>
                        <button
                          type="button"
                          onClick={() => copyText(`pr_${c.id}`, c.visualPrompt)}
                          className="text-[10px] font-bold text-emerald-800 hover:underline cursor-pointer"
                        >
                          {copiedId === `pr_${c.id}` ? 'Copied ✓' : 'Copy Prompt'}
                        </button>
                      </div>
                      <p className="whitespace-pre-wrap text-[11px] font-mono text-emerald-950 leading-relaxed">
                        {c.visualPrompt}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 3: FULL STRATEGY & COMPLIANCE DOCUMENTS */}
      {tab === 'docs' && (
        <div className="space-y-2.5">
          {docs.length === 0 ? (
            <div className="p-4 rounded-xl bg-white/75 border border-[#c9a86a] text-center text-[#6b4b28]">
              No strategy documents filed yet.
            </div>
          ) : (
            docs.map((docItem) => {
              const isOpen = expandedDocId === docItem.id || docs.length <= 3;
              return (
                <div
                  key={docItem.id}
                  className="rounded-xl bg-white border border-[#b89259] overflow-hidden shadow-sm"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedDocId((cur) => (cur === docItem.id ? null : docItem.id))
                    }
                    className="w-full px-3 py-2.5 bg-[#f7ead0] hover:bg-[#efe0be] flex items-center justify-between gap-2 text-left cursor-pointer"
                  >
                    <div>
                      <div className="font-bold text-sm text-[#362316]">📄 {docItem.title}</div>
                      <div className="text-[10px] text-[#7c5021]">
                        {docItem.category} · Updated {docItem.updatedDate}
                      </div>
                    </div>
                    <span className="text-[11px] font-bold text-[#5c3918]">
                      {isOpen ? 'Hide ▲' : 'Read Full Doc ▼'}
                    </span>
                  </button>
                  {isOpen && (
                    <div className="p-3 whitespace-pre-wrap text-xs leading-relaxed text-[#2b1a0c] bg-[#fffdf7]">
                      {docItem.body}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 4: 4-DIVISION 9-AGENT ROSTER & ORG CHART */}
      {tab === 'agency' && (
        <div className="space-y-3">
          <div className="p-3 rounded-xl bg-[#2b1d13] text-[#fbe8b5] border border-[#a87e45] space-y-2.5">
            <div className="text-center space-y-1">
              <div className="inline-block px-3 py-1 rounded-lg bg-[#4e3523] border border-[#cfa96e] font-bold text-xs">
                👑 Executive Producer: Chancellor Amarette
              </div>
              <div className="text-[#cfa96e] text-xs">↓</div>
              <div className="inline-block px-3 py-1 rounded-lg bg-[#3e2919] border border-[#d4a45a] font-bold text-xs">
                1. Showrunner / Orchestrator — Faye (Div 1 · Executive Management)
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
              <div className="p-2 rounded-lg bg-[#3b2718] border border-[#a87e45]/60">
                <div className="font-bold text-[#ffd166] mb-1">Div 2 · Creative &amp; Lore</div>
                <div>2. Persona &amp; Lore Architect (Vera)</div>
                <div>3. Trend &amp; Scriptwriter (Trix)</div>
              </div>
              <div className="p-2 rounded-lg bg-[#3b2718] border border-[#a87e45]/60">
                <div className="font-bold text-[#ffd166] mb-1">Div 3 · Visual Production</div>
                <div>4. Art Director / Prompt Eng. (Sable)</div>
                <div>5. Media Pipeline Tech / ComfyUI (Rory)</div>
              </div>
              <div className="p-2 rounded-lg bg-[#3b2718] border border-[#a87e45]/60">
                <div className="font-bold text-[#ffd166] mb-1">Div 4 · Growth, Safety &amp; Community</div>
                <div>6. Niche &amp; Persona Strategist (Cleo)</div>
                <div>7. Social SEO &amp; Distribution (Milo)</div>
                <div>8. Compliance &amp; Safety Reviewer (Juno)</div>
                <div>9. Community &amp; Engagement (Nori)</div>
              </div>
            </div>
          </div>

          <OfflineRosterPanel
            deptId="social-media"
            heading="🤖 9-Agent Social Media Production Company (4 Divisions)"
          />
        </div>
      )}

      {/* FULL-SIZE IMAGE / VIDEO LIGHTBOX */}
      {lightboxMedia && (
        <div
          onClick={() => setLightboxMedia(null)}
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 cursor-pointer"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-lg w-full bg-[#2b1d13] border-2 border-[#c4a167] rounded-2xl overflow-hidden shadow-2xl"
          >
            <div className="px-3 py-2 flex items-center justify-between text-[#fbe8b5]">
              <span className="font-bold text-xs">{lightboxMedia.title}</span>
              <button
                type="button"
                onClick={() => setLightboxMedia(null)}
                className="px-2 py-0.5 rounded bg-[#4e3523] text-xs font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>
            {lightboxMedia.isVideo ? (
              <video
                src={lightboxMedia.src}
                controls
                autoPlay
                loop
                playsInline
                className="w-full max-h-[75vh] object-contain bg-black"
              />
            ) : (
              <img
                src={lightboxMedia.src}
                alt={lightboxMedia.title}
                className="w-full max-h-[75vh] object-contain bg-black"
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
