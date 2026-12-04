import { useEffect, useState } from 'react';
import type { CampusRole } from '../../firebase';
import {
  INITIAL_SOCIAL_DOC,
  saveSocialMediaWorkspace,
  subscribeSocialMediaWorkspace,
  type ContentDraftItem,
  type DirectorNoteItem,
  type MediaVaultItem,
  type SocialDocItem,
  type SocialMediaWorkspaceDoc,
  type SocialPersonaItem,
  type StudioSheet,
} from '../../services/departmentWorkspacesService';
import { StudioBiblesView } from './StudioBiblesView';
import { StudioDocsView } from './StudioDocsView';
import { StudioMediaVaultView } from './StudioMediaVaultView';
import { StudioPostPreviewView } from './StudioPostPreviewView';
import { StudioCalendarView } from './StudioCalendarView';
import {
  DEFAULT_STUDIO_SHEETS,
  StudioNotesView,
  StudioSheetsView,
} from './StudioSheetsAndNotesView';
import { StudioCommsView } from './StudioCommsView';

export type StudioNavId =
  | 'overview'
  | 'comms'
  | 'bibles'
  | 'docs'
  | 'vault'
  | 'preview'
  | 'calendar'
  | 'sheets'
  | 'notes';

interface SocialStudioShellProps {
  role: CampusRole;
  userEmail: string;
  onClose: () => void;
}

const NAV_ITEMS: Array<{ id: StudioNavId; icon: string; label: string; group: string }> = [
  { id: 'overview', icon: '🏠', label: 'Studio Overview', group: 'Command' },
  { id: 'comms', icon: '💬', label: 'Team Comms & Huddles', group: 'Command' },
  { id: 'bibles', icon: '📖', label: 'Character Bibles', group: 'Creative & Lore' },
  { id: 'docs', icon: '📄', label: 'Docs & Scripts', group: 'Creative & Lore' },
  { id: 'vault', icon: '🖼️', label: 'Digital Media Vault', group: 'Production' },
  { id: 'preview', icon: '📱', label: 'Post Preview', group: 'Production' },
  { id: 'calendar', icon: '📅', label: 'Content Calendar', group: 'Production' },
  { id: 'sheets', icon: '📊', label: 'Production Sheets', group: 'Operations' },
  { id: 'notes', icon: '📝', label: "Director's Notes", group: 'Operations' },
];

export function SocialStudioShell({ role, userEmail, onClose }: SocialStudioShellProps) {
  const canEdit = role === 'chancellor' || role === 'university';
  const [activeNav, setActiveNav] = useState<StudioNavId>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [data, setData] = useState<SocialMediaWorkspaceDoc>(INITIAL_SOCIAL_DOC);
  const [syncErr, setSyncErr] = useState<string | null>(null);
  const [commsPrefill, setCommsPrefill] = useState<string | null>(null);

  useEffect(() => {
    const unsub = subscribeSocialMediaWorkspace(
      (docData) => {
        setData(docData);
        setSyncErr(null);
      },
      (err) => setSyncErr(err.message)
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  async function persist(patch: Partial<SocialMediaWorkspaceDoc>) {
    if (!canEdit) return;
    const prev = data;
    const next: SocialMediaWorkspaceDoc = {
      ...data,
      ...patch,
    };
    setData(next);
    try {
      await saveSocialMediaWorkspace(next, userEmail);
      setSyncErr(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Could not save to Firestore.';
      setSyncErr(msg);
      setData(prev);
      throw err;
    }
  }

  function sendToFaye(promptText: string) {
    setCommsPrefill(promptText);
    setActiveNav('comms');
  }

  function handleStageFromVault(item: MediaVaultItem) {
    const newDraft: ContentDraftItem = {
      id: `cd_${Date.now().toString(36)}`,
      personaName: item.personaTag,
      platform: item.mediaType === 'video' ? 'Instagram Reel' : 'Instagram Photo',
      caption: `${item.title}\n\n(Drafted from Media Vault — edit caption & hashtags before scheduling)`,
      visualPrompt: item.prompt || '',
      status: 'Draft Ready',
      imageUrl: item.mediaType === 'image' ? item.url : undefined,
      videoUrl: item.mediaType === 'video' ? item.url : undefined,
      scheduledDate: new Date().toISOString().slice(0, 10),
    };
    persist({ contentDrafts: [newDraft, ...data.contentDrafts] });
    setActiveNav('preview');
  }

  const activeNavMeta = NAV_ITEMS.find((n) => n.id === activeNav) || NAV_ITEMS[0];
  const vaultCount = Math.max(11, (data.vaultItems || []).length);
  const sheetCount = (data.sheets && data.sheets.length > 0 ? data.sheets : DEFAULT_STUDIO_SHEETS).length;

  function getBadgeCount(id: StudioNavId): number | null {
    if (id === 'bibles') return data.personas.length;
    if (id === 'docs') return (data.documents || []).length;
    if (id === 'vault') return vaultCount;
    if (id === 'preview') return data.contentDrafts.length;
    if (id === 'calendar') return data.contentDrafts.length;
    if (id === 'sheets') return sheetCount;
    if (id === 'notes') return (data.notes || []).length;
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 bg-[#0B0D12] text-slate-100 flex flex-col font-sans select-text">
      {/* Top Director Bar */}
      <header className="h-14 shrink-0 bg-[#12151E] border-b border-white/10 px-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden w-9 h-9 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-200 cursor-pointer"
            aria-label="Toggle studio menu"
          >
            ☰
          </button>
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-rose-500 to-violet-600 flex items-center justify-center text-sm shadow-lg shadow-rose-500/20 shrink-0">
              🎬
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-white truncate leading-tight">
                Cairnspire Media Studio
              </div>
              <div className="text-[11px] text-slate-400 truncate">
                Director's Workspace · {activeNavMeta.icon} {activeNavMeta.label}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {syncErr ? (
            <span
              title={syncErr}
              className="hidden sm:inline-flex text-[11px] px-2.5 py-1 rounded-lg bg-red-500/15 border border-red-400/30 text-red-300 max-w-xs truncate"
            >
              Sync Error: {syncErr}
            </span>
          ) : (
            <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-400/25 text-emerald-300">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              Live Sync
            </span>
          )}
          <button
            onClick={() => setActiveNav('notes')}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-slate-200 cursor-pointer"
          >
            📝 Quick Note
          </button>
          <button
            onClick={() => setActiveNav('comms')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 text-xs font-semibold text-rose-200 cursor-pointer"
          >
            💬 Message Faye
          </button>
          <button
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white cursor-pointer"
          >
            ← Campus Map
          </button>
        </div>
      </header>

      {/* Main Studio Shell */}
      <div className="flex-1 min-h-0 flex relative overflow-hidden">
        {/* Left Navigation Sidebar */}
        <aside
          className={`${
            mobileMenuOpen ? 'fixed inset-y-14 left-0 z-40 shadow-2xl' : 'hidden'
          } md:static md:flex w-60 shrink-0 bg-[#12151E] border-r border-white/10 flex-col justify-between p-3 overflow-y-auto`}
        >
          <nav className="space-y-4">
            {['Command', 'Creative & Lore', 'Production', 'Operations'].map((group) => (
              <div key={group}>
                <div className="px-2.5 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  {group}
                </div>
                <div className="space-y-1">
                  {NAV_ITEMS.filter((n) => n.group === group).map((item) => {
                    const active = activeNav === item.id;
                    const count = getBadgeCount(item.id);
                    return (
                      <button
                        key={item.id}
                        onClick={() => {
                          setActiveNav(item.id);
                          setMobileMenuOpen(false);
                        }}
                        className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-medium transition cursor-pointer ${
                          active
                            ? 'bg-rose-500/20 text-white border border-rose-400/40 font-semibold'
                            : 'text-slate-300 hover:text-white hover:bg-white/5 border border-transparent'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 truncate">
                          <span className="text-sm">{item.icon}</span>
                          <span className="truncate">{item.label}</span>
                        </span>
                        {count !== null && (
                          <span
                            className={`text-[10px] px-1.5 py-0.5 rounded-md ${
                              active
                                ? 'bg-rose-500/30 text-rose-100'
                                : 'bg-white/5 text-slate-400'
                            }`}
                          >
                            {count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          {/* Constitutional & Role Footer */}
          <div className="mt-6 pt-3 border-t border-white/10 space-y-2 text-[11px]">
            <div className="p-2.5 rounded-xl bg-[#161922] border border-white/10">
              <div className="font-bold text-rose-300">Executive Producer</div>
              <div className="text-slate-400 truncate">{userEmail || 'Chancellor Amarette'}</div>
              <div className="text-[10px] text-amber-300/90 mt-1">
                Article II: No public posting or ad spend without ! Permit.
              </div>
            </div>
          </div>
        </aside>

        {/* Active Workspace Canvas */}
        <main className="flex-1 min-w-0 min-h-0 p-4 sm:p-5 overflow-hidden flex flex-col">
          {activeNav === 'overview' && (
            <div className="flex-1 overflow-y-auto space-y-5 pr-1">
              {/* Welcome Banner */}
              <div className="rounded-2xl bg-gradient-to-r from-[#1A1D2B] via-[#1E1929] to-[#261926] border border-rose-400/25 p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-rose-300">
                    Executive Producer Studio
                  </div>
                  <h1 className="text-xl sm:text-2xl font-bold text-white mt-1">
                    Welcome back, Director Amarette
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl">
                    Your 4-Division, 9-Agent Social Media Production Company is online. Open any
                    Character Bible, edit scripts &amp; sheets, review pictures/videos in the
                    Digital Vault, schedule Reels on the Calendar, or message Faye directly.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setActiveNav('preview')}
                    className="px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-bold cursor-pointer"
                  >
                    📱 Open Post Preview
                  </button>
                  <button
                    onClick={() => setActiveNav('bibles')}
                    className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold cursor-pointer"
                  >
                    📖 Character Bibles
                  </button>
                  <button
                    onClick={() => setActiveNav('vault')}
                    className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold cursor-pointer"
                  >
                    🖼️ Media Vault
                  </button>
                </div>
              </div>

              {/* Quick Access KPI Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {[
                  { nav: 'bibles' as StudioNavId, icon: '📖', label: 'Character Bibles', val: data.personas.length, accent: 'hover:border-rose-400/50' },
                  { nav: 'vault' as StudioNavId, icon: '🖼️', label: 'Vault Assets', val: vaultCount, accent: 'hover:border-violet-400/50' },
                  { nav: 'calendar' as StudioNavId, icon: '📅', label: 'Scheduled / Drafts', val: data.contentDrafts.length, accent: 'hover:border-amber-400/50' },
                  { nav: 'docs' as StudioNavId, icon: '📄', label: 'Docs & Charters', val: (data.documents || []).length, accent: 'hover:border-emerald-400/50' },
                  { nav: 'sheets' as StudioNavId, icon: '📊', label: 'Sheets & Trackers', val: sheetCount, accent: 'hover:border-sky-400/50' },
                  { nav: 'notes' as StudioNavId, icon: '📝', label: "Director's Notes", val: (data.notes || []).length, accent: 'hover:border-pink-400/50' },
                ].map((card) => (
                  <button
                    key={card.nav}
                    onClick={() => setActiveNav(card.nav)}
                    className={`p-4 rounded-xl bg-[#161922] border border-white/10 ${card.accent} text-left transition cursor-pointer`}
                  >
                    <div className="text-xl">{card.icon}</div>
                    <div className="text-2xl font-bold text-white mt-2">{card.val}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{card.label}</div>
                  </button>
                ))}
              </div>

              {/* Active Personas Strip */}
              <div className="bg-[#161922] border border-white/10 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-white">Active Character Lineup</h2>
                  <button
                    onClick={() => setActiveNav('bibles')}
                    className="text-xs text-rose-300 hover:text-rose-200 cursor-pointer"
                  >
                    Manage all Bibles →
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  {data.personas.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => setActiveNav('bibles')}
                      className="group rounded-xl bg-[#0F1117] border border-white/10 hover:border-rose-400/50 overflow-hidden text-left cursor-pointer transition"
                    >
                      <div className="aspect-[3/4] bg-[#0B0D12] overflow-hidden">
                        {p.avatarUrl ? (
                          <img
                            src={p.avatarUrl}
                            alt={p.name}
                            className="w-full h-full object-cover object-top group-hover:scale-105 transition duration-300"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-2xl">
                            🎭
                          </div>
                        )}
                      </div>
                      <div className="p-2">
                        <div className="text-xs font-bold text-white truncate">{p.name}</div>
                        <div className="text-[10px] text-rose-300 truncate">
                          {p.handle || p.status}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* 4-Division Org Chart Card */}
              <div className="bg-[#161922] border border-white/10 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-white">
                    4-Division, 9-Agent Production Structure
                  </h2>
                  <button
                    onClick={() => setActiveNav('comms')}
                    className="text-xs text-rose-300 hover:text-rose-200 cursor-pointer"
                  >
                    Open Team Comms →
                  </button>
                </div>
                <div className="flex flex-col items-center gap-2 text-xs">
                  <div className="px-4 py-1.5 rounded-lg bg-rose-500/20 border border-rose-400/40 font-bold text-white">
                    YOU: Executive Producer (Chancellor Amarette)
                  </div>
                  <div className="h-3 w-px bg-white/20" />
                  <div className="px-4 py-1.5 rounded-lg bg-violet-500/20 border border-violet-400/40 font-bold text-violet-100">
                    Div 1 · 1. Faye — Showrunner / Orchestrator
                  </div>
                  <div className="h-3 w-px bg-white/20" />
                  <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="p-3 rounded-xl bg-[#0F1117] border border-white/10">
                      <div className="font-bold text-rose-300">Div 2 · Creative &amp; Lore</div>
                      <div className="text-slate-300 mt-1">• Vera — Persona &amp; Lore Architect</div>
                      <div className="text-slate-300">• Trix — Trend &amp; Scriptwriter</div>
                    </div>
                    <div className="p-3 rounded-xl bg-[#0F1117] border border-white/10">
                      <div className="font-bold text-amber-300">Div 3 · Visual Production</div>
                      <div className="text-slate-300 mt-1">• Sable — Art Director (Prompts)</div>
                      <div className="text-slate-300">• Rory — Media Pipeline Tech (ComfyUI)</div>
                    </div>
                    <div className="p-3 rounded-xl bg-[#0F1117] border border-white/10">
                      <div className="font-bold text-emerald-300">
                        Div 4 · Growth, Safety &amp; Community
                      </div>
                      <div className="text-slate-300 mt-1">• Cleo — Niche &amp; Persona Strategist</div>
                      <div className="text-slate-300">• Milo — Social SEO &amp; Distribution</div>
                      <div className="text-slate-300">• Juno — Compliance &amp; Safety Reviewer</div>
                      <div className="text-slate-300">• Nori — Community &amp; Engagement</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeNav === 'comms' && (
            <StudioCommsView
              canEdit={canEdit}
              userEmail={userEmail}
              prefillMessage={commsPrefill}
              onClearPrefill={() => setCommsPrefill(null)}
            />
          )}

          {activeNav === 'bibles' && (
            <StudioBiblesView
              personas={data.personas}
              canEdit={canEdit}
              onSavePersonas={(next: SocialPersonaItem[]) => persist({ personas: next })}
              onAskFaye={sendToFaye}
            />
          )}

          {activeNav === 'docs' && (
            <StudioDocsView
              documents={data.documents || []}
              canEdit={canEdit}
              onSaveDocs={(next: SocialDocItem[]) => persist({ documents: next })}
            />
          )}

          {activeNav === 'vault' && (
            <StudioMediaVaultView
              vaultItems={data.vaultItems || []}
              contentDrafts={data.contentDrafts}
              canEdit={canEdit}
              onSaveVault={(next: MediaVaultItem[]) => persist({ vaultItems: next })}
              onStageToCalendar={handleStageFromVault}
            />
          )}

          {activeNav === 'preview' && (
            <StudioPostPreviewView
              drafts={data.contentDrafts}
              personas={data.personas}
              vaultItems={data.vaultItems || []}
              canEdit={canEdit}
              onSaveDrafts={(next: ContentDraftItem[]) => persist({ contentDrafts: next })}
              onAskFaye={sendToFaye}
            />
          )}

          {activeNav === 'calendar' && (
            <StudioCalendarView
              drafts={data.contentDrafts}
              personas={data.personas}
              canEdit={canEdit}
              onSaveDrafts={(next: ContentDraftItem[]) => persist({ contentDrafts: next })}
            />
          )}

          {activeNav === 'sheets' && (
            <StudioSheetsView
              sheets={data.sheets || []}
              canEdit={canEdit}
              onSaveSheets={(next: StudioSheet[]) => persist({ sheets: next })}
            />
          )}

          {activeNav === 'notes' && (
            <StudioNotesView
              notes={data.notes || []}
              canEdit={canEdit}
              onSaveNotes={(next: DirectorNoteItem[]) => persist({ notes: next })}
              onSendToFaye={sendToFaye}
            />
          )}
        </main>
      </div>
    </div>
  );
}
