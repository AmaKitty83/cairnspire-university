import { useEffect, useState } from 'react';
import type { CampusRole } from '../../firebase';
import {
  INITIAL_GAME_CENTER_PARENTS,
  INITIAL_GAME_CENTER_SHARED,
  saveGameCenterParents,
  saveGameCenterShared,
  subscribeGameCenterParents,
  subscribeGameCenterShared,
  type Bd2Mode,
  type Bd2TeamComp,
  type CreatedGameItem,
  type CreatedGameStatus,
  type GameCategory,
  type GameCenterParentsDoc,
  type GameCenterSharedDoc,
  type GameSessionEntry,
  type PlayStatus,
  type TrackedGameItem,
} from '../../services/gameCenterService';

interface GameCenterInteriorProps {
  role: CampusRole;
  userEmail: string;
  /** When opened inside Family Hub, pass activePerson.mode === 'parent' so kids never see the Parents-Only tab even when parents preview Kid View. */
  allowParentsVault?: boolean;
  actorName?: string;
  requestedTab?: { tab: GameTab; nonce: number } | null;
}

export type GameTab = 'creations' | 'family' | 'sessions' | 'parents';

const STATUS_COLORS: Record<string, string> = {
  Idea: 'bg-amber-100 text-amber-900 border-amber-300',
  'In Progress': 'bg-sky-100 text-sky-900 border-sky-300',
  Playtesting: 'bg-purple-100 text-purple-900 border-purple-300',
  Playable: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  'Playing Now': 'bg-emerald-100 text-emerald-900 border-emerald-300',
  Favorite: 'bg-amber-100 text-amber-900 border-amber-300',
  'Up Next': 'bg-sky-100 text-sky-900 border-sky-300',
  Completed: 'bg-stone-200 text-stone-800 border-stone-300',
};

const BD2_MODES: Bd2Mode[] = [
  'Mirror Wars (Attack)',
  'Mirror Wars (Defense)',
  'Coliseum / PvP',
  'Fiend Hunter / Boss',
  'Guild Raid',
  'New Content / Story',
  'Last Night',
];

function extractUrl(explicitUrl?: string, fallbackText?: string): string | null {
  if (explicitUrl && /^https?:\/\//i.test(explicitUrl.trim())) return explicitUrl.trim();
  const m = (fallbackText || '').match(/https?:\/\/[^\s)]+/i);
  return m ? m[0] : null;
}

function cleanPlatformLabel(platform: string): string {
  return platform.replace(/\s*\(https?:\/\/[^)]+\)/i, '').trim() || platform;
}

export function GameCenterInterior({
  role,
  userEmail,
  allowParentsVault,
  actorName,
  requestedTab,
}: GameCenterInteriorProps) {
  const isParentOperator = role === 'chancellor' || role === 'university';
  const showParentsTab =
    typeof allowParentsVault === 'boolean' ? allowParentsVault && isParentOperator : isParentOperator;
  const canEditShared = role === 'chancellor' || role === 'university' || role === 'family';

  const [tab, setTab] = useState<GameTab>('family');
  const [shared, setShared] = useState<GameCenterSharedDoc>(INITIAL_GAME_CENTER_SHARED);
  const [parents, setParents] = useState<GameCenterParentsDoc>(INITIAL_GAME_CENTER_PARENTS);
  const [syncErr, setSyncErr] = useState<string | null>(null);
  const [pickedTonight, setPickedTonight] = useState<TrackedGameItem | null>(null);

  // Add Creation form
  const [cTitle, setCTitle] = useState('');
  const [cCreator, setCCreator] = useState(actorName || 'Family');
  const [cEngine, setCEngine] = useState('');
  const [cGenre, setCGenre] = useState('');
  const [cStatus, setCStatus] = useState<CreatedGameStatus>('Idea');
  const [cUrl, setCUrl] = useState('');
  const [cNotes, setCNotes] = useState('');

  // Add Family Game form
  const [fTitle, setFTitle] = useState('');
  const [fCat, setFCat] = useState<GameCategory>('Board / Card');
  const [fPlat, setFPlat] = useState('');
  const [fPlayers, setFPlayers] = useState('2–7');
  const [fStatus, setFStatus] = useState<PlayStatus>('Playing Now');
  const [fUrl, setFUrl] = useState('');
  const [fTips, setFTips] = useState('');
  const [fPlayedBy, setFPlayedBy] = useState(actorName || 'Whole Family');

  // Add Session Log form
  const [sGame, setSGame] = useState('');
  const [sPlayers, setSPlayers] = useState('');
  const [sHighlight, setSHighlight] = useState('');

  // Add Parents-Only Game form
  const [pTitle, setPTitle] = useState('');
  const [pCat, setPCat] = useState<GameCategory>('Video Game');
  const [pPlat, setPPlat] = useState('PC');
  const [pStatus, setPStatus] = useState<PlayStatus>('Playing Now');
  const [pPlayedBy, setPPlayedBy] = useState('Amarette');
  const [pUrl, setPUrl] = useState('');
  const [pTips, setPTips] = useState('');
  const [pNotes, setPNotes] = useState('');

  // Brown Dust 2 Parents-Only Team Builder state
  const [bd2Filter, setBd2Filter] = useState<'All' | Bd2Mode>('All');
  const [tName, setTName] = useState('');
  const [tMode, setTMode] = useState<Bd2Mode>('Mirror Wars (Attack)');
  const [tDmg, setTDmg] = useState<'Magic' | 'Physical' | 'Hybrid / Utility'>('Magic');
  const [tUnits, setTUnits] = useState('');
  const [tOrder, setTOrder] = useState('');
  const [tNotes, setTNotes] = useState('');

  useEffect(() => {
    if (!requestedTab) return;
    if (requestedTab.tab === 'parents' && !showParentsTab) return;
    setTab(requestedTab.tab);
  }, [requestedTab, showParentsTab]);

  useEffect(() => {
    return subscribeGameCenterShared(setShared, (e) => setSyncErr(e.message));
  }, []);

  useEffect(() => {
    if (!showParentsTab) {
      setParents(INITIAL_GAME_CENTER_PARENTS);
      if (tab === 'parents') setTab('family');
      return;
    }
    return subscribeGameCenterParents(setParents, (e) => setSyncErr(e.message));
  }, [showParentsTab, tab]);

  async function saveShared(next: GameCenterSharedDoc) {
    if (!canEditShared) return;
    setShared(next);
    await saveGameCenterShared(next, userEmail);
  }

  async function saveParents(next: GameCenterParentsDoc) {
    if (!showParentsTab) return;
    setParents(next);
    await saveGameCenterParents(next, userEmail);
  }

  async function handleAddCreation() {
    if (!canEditShared || !cTitle.trim()) return;
    const item: CreatedGameItem = {
      id: `cg_${Date.now().toString(36)}`,
      title: cTitle.trim(),
      creator: cCreator.trim() || 'Family',
      engineOrFormat: cEngine.trim() || 'Board / Web / Custom',
      genre: cGenre.trim(),
      status: cStatus,
      playUrl: cUrl.trim(),
      notes: cNotes.trim(),
    };
    await saveShared({ ...shared, creations: [item, ...shared.creations] });
    setCTitle('');
    setCEngine('');
    setCGenre('');
    setCUrl('');
    setCNotes('');
  }

  async function handleAddFamilyGame() {
    if (!canEditShared || !fTitle.trim()) return;
    const item: TrackedGameItem = {
      id: `fg_${Date.now().toString(36)}`,
      title: fTitle.trim(),
      category: fCat,
      platform: fPlat.trim() || 'Tabletop / Switch / PC',
      players: fPlayers.trim() || '2–7',
      status: fStatus,
      tipsAndGoals: fTips.trim(),
      notes: '',
      playedBy: fPlayedBy.trim() || 'Whole Family',
      url: fUrl.trim() || undefined,
    };
    await saveShared({ ...shared, familyGames: [item, ...shared.familyGames] });
    setFTitle('');
    setFPlat('');
    setFUrl('');
    setFTips('');
  }

  async function handleAddSession() {
    if (!canEditShared || !sGame.trim()) return;
    const entry: GameSessionEntry = {
      id: `gs_${Date.now().toString(36)}`,
      date: new Date().toISOString().slice(0, 10),
      gameTitle: sGame.trim(),
      players: sPlayers.trim() || 'Family',
      highlight: sHighlight.trim(),
    };
    await saveShared({ ...shared, sessionLog: [entry, ...shared.sessionLog] });
    setSGame('');
    setSPlayers('');
    setSHighlight('');
  }

  async function handleAddParentGame() {
    if (!showParentsTab || !pTitle.trim()) return;
    const item: TrackedGameItem = {
      id: `pg_${Date.now().toString(36)}`,
      title: pTitle.trim(),
      category: pCat,
      platform: pPlat.trim() || 'PC',
      players: '1–2',
      status: pStatus,
      tipsAndGoals: pTips.trim(),
      notes: pNotes.trim(),
      playedBy: pPlayedBy.trim() || 'Amarette',
      url: pUrl.trim() || undefined,
    };
    await saveParents({ ...parents, parentGames: [item, ...parents.parentGames] });
    setPTitle('');
    setPUrl('');
    setPTips('');
    setPNotes('');
  }

  async function handleAddBd2Team() {
    if (!showParentsTab || !tName.trim()) return;
    const units = tUnits
      .split(',')
      .map((u) => u.trim())
      .filter(Boolean)
      .slice(0, 6);
    const comp: Bd2TeamComp = {
      id: `bd2_${Date.now().toString(36)}`,
      name: tName.trim(),
      mode: tMode,
      damageType: tDmg,
      units,
      turnOrderAndSp: tOrder.trim(),
      strategyNotes: tNotes.trim(),
      referenceUrl: 'https://browndust2meta.com/',
    };
    await saveParents({ ...parents, bd2Teams: [comp, ...parents.bd2Teams] });
    setTName('');
    setTUnits('');
    setTOrder('');
    setTNotes('');
  }

  function pickRandomFamilyGame() {
    if (!shared.familyGames.length) return;
    const idx = Math.floor(Math.random() * shared.familyGames.length);
    setPickedTonight(shared.familyGames[idx]);
  }

  const filteredBd2Teams =
    bd2Filter === 'All'
      ? parents.bd2Teams
      : parents.bd2Teams.filter((t) => t.mode === bd2Filter);

  return (
    <div className="space-y-3 text-xs">
      <div className="p-3 rounded-xl bg-[#f1f9f4] border border-[#52b788] flex flex-wrap items-center justify-between gap-2">
        <div className="text-[#1b4332]">
          <strong>🎮 Cairnspire Game Center:</strong> Click any linked game card to jump straight to
          the game or guide! Accessible to all family members.
          {showParentsTab ? (
            <>
              {' '}
              <strong>Parents-Only Vault &amp; Brown Dust 2 Hub</strong> are Firestore-locked to
              Amarette &amp; Ray only.
            </>
          ) : null}
        </div>
        <span className="px-2 py-0.5 rounded-full bg-emerald-800 text-emerald-50 text-[10px] font-bold">
          🎮 Family Open Hall
        </span>
      </div>

      {syncErr && (
        <div className="p-2 rounded-lg bg-red-100 border border-red-300 text-red-900">{syncErr}</div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-[#cfa96e] pb-2">
        <button
          type="button"
          onClick={() => setTab('family')}
          className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
            tab === 'family' ? 'bg-[#1b4332] text-[#e9f5ec]' : 'bg-[#e9f5ec] text-[#1b4332]'
          }`}
        >
          🎲 Family &amp; Shared Games ({shared.familyGames.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('creations')}
          className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
            tab === 'creations' ? 'bg-[#1b4332] text-[#e9f5ec]' : 'bg-[#e9f5ec] text-[#1b4332]'
          }`}
        >
          🛠️ Games We Created ({shared.creations.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('sessions')}
          className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
            tab === 'sessions' ? 'bg-[#1b4332] text-[#e9f5ec]' : 'bg-[#e9f5ec] text-[#1b4332]'
          }`}
        >
          🏆 Game Night Log ({shared.sessionLog.length})
        </button>
        {showParentsTab && (
          <button
            type="button"
            onClick={() => setTab('parents')}
            className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
              tab === 'parents' ? 'bg-[#362316] text-[#fbe8b5]' : 'bg-[#f4e4c1] text-[#4a2b0f]'
            }`}
          >
            🔒 Parents-Only &amp; BD2 Hub ({parents.parentGames.length + parents.bd2Teams.length})
          </button>
        )}
      </div>

      {/* TAB 1: FAMILY & SHARED GAMES */}
      {tab === 'family' && (
        <div className="space-y-3">
          {shared.familyGames.length > 0 && (
            <div className="p-2.5 rounded-xl bg-[#fff8e7] border border-[#cfa96e] flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-bold text-[#3b220e]">🎲 Can&rsquo;t decide what to play?</div>
                {pickedTonight ? (
                  <div className="text-[#1b4332] font-semibold">
                    Tonight&rsquo;s pick: <strong>{pickedTonight.title}</strong> ({pickedTonight.category} ·{' '}
                    {pickedTonight.players} players)
                  </div>
                ) : (
                  <div className="text-[#6a441f]">Roll the dice to pick a family game!</div>
                )}
              </div>
              <button
                type="button"
                onClick={pickRandomFamilyGame}
                className="px-3 py-1.5 rounded-lg bg-[#2d6a4f] hover:bg-[#1b4332] text-white font-bold cursor-pointer"
              >
                🎲 Pick a Game
              </button>
            </div>
          )}

          {canEditShared && (
            <div className="p-3 rounded-xl bg-[#f7ead0] border border-[#b08647] space-y-2">
              <div className="font-bold text-[#3b220e]">+ Add a Family or Shared Game</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  value={fTitle}
                  onChange={(e) => setFTitle(e.target.value)}
                  placeholder="Game title (e.g., Minecraft, Ticket to Ride, Mario Kart)"
                  className="px-2.5 py-1.5 rounded-lg bg-white border border-[#b08647]"
                />
                <select
                  value={fCat}
                  onChange={(e) => setFCat(e.target.value as GameCategory)}
                  className="px-2.5 py-1.5 rounded-lg bg-white border border-[#b08647]"
                >
                  <option value="Board / Card">Board / Card</option>
                  <option value="Tabletop / D&D">Tabletop / D&amp;D</option>
                  <option value="Video Game">Video Game</option>
                  <option value="Co-Op">Co-Op</option>
                  <option value="Party">Party</option>
                </select>
                <input
                  value={fPlat}
                  onChange={(e) => setFPlat(e.target.value)}
                  placeholder="Platform (Switch, PC, Tabletop, Web...)"
                  className="px-2.5 py-1.5 rounded-lg bg-white border border-[#b08647]"
                />
                <input
                  value={fUrl}
                  onChange={(e) => setFUrl(e.target.value)}
                  placeholder="Direct link to play or game info (https://...)"
                  className="px-2.5 py-1.5 rounded-lg bg-white border border-[#b08647]"
                />
                <div className="flex gap-2">
                  <input
                    value={fPlayers}
                    onChange={(e) => setFPlayers(e.target.value)}
                    placeholder="Players (e.g. 2-7)"
                    className="w-1/2 px-2.5 py-1.5 rounded-lg bg-white border border-[#b08647]"
                  />
                  <select
                    value={fStatus}
                    onChange={(e) => setFStatus(e.target.value as PlayStatus)}
                    className="w-1/2 px-2.5 py-1.5 rounded-lg bg-white border border-[#b08647]"
                  >
                    <option value="Playing Now">Playing Now</option>
                    <option value="Favorite">Favorite</option>
                    <option value="Up Next">Up Next</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
                <input
                  value={fPlayedBy}
                  onChange={(e) => setFPlayedBy(e.target.value)}
                  placeholder="Who plays? (Whole Family, Amarette, Liam & Oliver...)"
                  className="px-2.5 py-1.5 rounded-lg bg-white border border-[#b08647]"
                />
                <input
                  value={fTips}
                  onChange={(e) => setFTips(e.target.value)}
                  placeholder="House rules, tips, seeds, or goals to get the most out of it"
                  className="sm:col-span-2 px-2.5 py-1.5 rounded-lg bg-white border border-[#b08647]"
                />
              </div>
              <button
                type="button"
                onClick={() => void handleAddFamilyGame()}
                disabled={!fTitle.trim()}
                className="px-3 py-1.5 rounded-lg bg-[#2d6a4f] hover:bg-[#1b4332] text-white font-bold cursor-pointer disabled:opacity-50"
              >
                + Save to Family Games
              </button>
            </div>
          )}

          {shared.familyGames.length === 0 ? (
            <div className="p-4 rounded-xl bg-white border border-[#d6bc8b] text-center text-[#6a441f]">
              No family games added yet — add your favorites above!
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {shared.familyGames.map((g) => {
                const href = extractUrl(g.url, g.platform);
                return (
                  <div
                    key={g.id}
                    onClick={() => {
                      if (href) window.open(href, '_blank', 'noopener,noreferrer');
                    }}
                    className={`p-3 rounded-xl bg-white border border-[#b08647]/70 space-y-1.5 transition ${
                      href ? 'cursor-pointer hover:border-[#2d6a4f] hover:shadow-md hover:bg-[#fcfffd]' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-bold text-sm text-[#1b4332] flex items-center gap-1.5 flex-wrap">
                          <span>{g.title}</span>
                          {href && (
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                              Open ↗
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#52796f]">
                          {g.category} · {cleanPlatformLabel(g.platform)} · {g.players} players
                        </div>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full border text-[10px] font-bold shrink-0 ${
                          STATUS_COLORS[g.status] || 'bg-stone-100'
                        }`}
                      >
                        {g.status}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#4a2b0f]">
                      <strong>Players:</strong> {g.playedBy}
                    </div>
                    {g.tipsAndGoals && (
                      <div className="text-[11px] bg-[#f4fbf6] p-2 rounded-lg border border-[#d8f3dc] text-[#1b4332]">
                        <strong>Tips / House Rules:</strong> {g.tipsAndGoals}
                      </div>
                    )}
                    {canEditShared && (
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void saveShared({
                              ...shared,
                              familyGames: shared.familyGames.filter((x) => x.id !== g.id),
                            });
                          }}
                          className="text-[10px] text-red-700 hover:underline cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: GAMES WE CREATED */}
      {tab === 'creations' && (
        <div className="space-y-3">
          {canEditShared && (
            <div className="p-3 rounded-xl bg-[#f7ead0] border border-[#b08647] space-y-2">
              <div className="font-bold text-[#3b220e]">+ Track a Game We Created</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  value={cTitle}
                  onChange={(e) => setCTitle(e.target.value)}
                  placeholder="Game title"
                  className="px-2.5 py-1.5 rounded-lg bg-white border border-[#b08647]"
                />
                <input
                  value={cCreator}
                  onChange={(e) => setCCreator(e.target.value)}
                  placeholder="Creator(s) (e.g., Amarette, Liam, Chase, Family)"
                  className="px-2.5 py-1.5 rounded-lg bg-white border border-[#b08647]"
                />
                <input
                  value={cEngine}
                  onChange={(e) => setCEngine(e.target.value)}
                  placeholder="Format / Engine (Web, Godot, Scratch, Printable Board Game...)"
                  className="px-2.5 py-1.5 rounded-lg bg-white border border-[#b08647]"
                />
                <select
                  value={cStatus}
                  onChange={(e) => setCStatus(e.target.value as CreatedGameStatus)}
                  className="px-2.5 py-1.5 rounded-lg bg-white border border-[#b08647]"
                >
                  <option value="Idea">Idea</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Playtesting">Playtesting</option>
                  <option value="Playable">Playable</option>
                </select>
                <input
                  value={cGenre}
                  onChange={(e) => setCGenre(e.target.value)}
                  placeholder="Genre (Puzzle, RPG, Spelling, Platformer...)"
                  className="px-2.5 py-1.5 rounded-lg bg-white border border-[#b08647]"
                />
                <input
                  value={cUrl}
                  onChange={(e) => setCUrl(e.target.value)}
                  placeholder="Optional play / repo link"
                  className="px-2.5 py-1.5 rounded-lg bg-white border border-[#b08647]"
                />
              </div>
              <textarea
                rows={2}
                value={cNotes}
                onChange={(e) => setCNotes(e.target.value)}
                placeholder="Design notes, next milestones, or playtest feedback..."
                className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#b08647]"
              />
              <button
                type="button"
                onClick={() => void handleAddCreation()}
                disabled={!cTitle.trim()}
                className="px-3 py-1.5 rounded-lg bg-[#2d6a4f] hover:bg-[#1b4332] text-white font-bold cursor-pointer disabled:opacity-50"
              >
                + Save Created Game
              </button>
            </div>
          )}

          {shared.creations.length === 0 ? (
            <div className="p-4 rounded-xl bg-white border border-[#d6bc8b] text-center text-[#6a441f]">
              No created games logged yet — add your first game concept or playable build above!
            </div>
          ) : (
            <div className="space-y-2">
              {shared.creations.map((c) => {
                const href = extractUrl(c.playUrl);
                return (
                  <div
                    key={c.id}
                    onClick={() => {
                      if (href) window.open(href, '_blank', 'noopener,noreferrer');
                    }}
                    className={`p-3 rounded-xl bg-white border border-[#b08647]/70 space-y-1.5 transition ${
                      href ? 'cursor-pointer hover:border-[#2d6a4f] hover:shadow-md hover:bg-[#fcfffd]' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-bold text-sm text-[#1b4332] flex items-center gap-1.5 flex-wrap">
                          <span>{c.title}</span>
                          {href && (
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                              Play / Open ↗
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#52796f]">
                          By {c.creator} · {c.engineOrFormat}
                          {c.genre ? ` · ${c.genre}` : ''}
                        </div>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full border text-[10px] font-bold shrink-0 ${
                          STATUS_COLORS[c.status] || 'bg-stone-100'
                        }`}
                      >
                        {c.status}
                      </span>
                    </div>
                    {c.notes && <p className="text-[11px] text-[#352110]">{c.notes}</p>}
                    {canEditShared && (
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void saveShared({
                              ...shared,
                              creations: shared.creations.filter((x) => x.id !== c.id),
                            });
                          }}
                          className="text-[10px] text-red-700 hover:underline cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: GAME NIGHT LOG */}
      {tab === 'sessions' && (
        <div className="space-y-3">
          {canEditShared && (
            <div className="p-3 rounded-xl bg-[#f7ead0] border border-[#b08647] grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                value={sGame}
                onChange={(e) => setSGame(e.target.value)}
                placeholder="Game played"
                className="px-2.5 py-1.5 rounded-lg bg-white border border-[#b08647]"
              />
              <input
                value={sPlayers}
                onChange={(e) => setSPlayers(e.target.value)}
                placeholder="Who played?"
                className="px-2.5 py-1.5 rounded-lg bg-white border border-[#b08647]"
              />
              <input
                value={sHighlight}
                onChange={(e) => setSHighlight(e.target.value)}
                placeholder="Winner or favorite moment!"
                className="px-2.5 py-1.5 rounded-lg bg-white border border-[#b08647]"
              />
              <button
                type="button"
                onClick={() => void handleAddSession()}
                disabled={!sGame.trim()}
                className="sm:col-span-3 px-3 py-1.5 rounded-lg bg-[#2d6a4f] hover:bg-[#1b4332] text-white font-bold cursor-pointer disabled:opacity-50"
              >
                🏆 Log Game Night
              </button>
            </div>
          )}

          {shared.sessionLog.length === 0 ? (
            <div className="p-4 rounded-xl bg-white border border-[#d6bc8b] text-center text-[#6a441f]">
              No game nights logged yet!
            </div>
          ) : (
            <div className="space-y-2">
              {shared.sessionLog.map((s) => (
                <div
                  key={s.id}
                  className="p-2.5 rounded-xl bg-white border border-[#d6bc8b] flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="font-bold text-[#1b4332]">
                      {s.gameTitle}{' '}
                      <span className="text-[10px] font-normal text-[#7a5a36]">({s.date})</span>
                    </div>
                    <div className="text-[11px] text-[#4a2b0f]">
                      <strong>Players:</strong> {s.players}
                      {s.highlight ? ` — ${s.highlight}` : ''}
                    </div>
                  </div>
                  {canEditShared && (
                    <button
                      type="button"
                      onClick={() =>
                        void saveShared({
                          ...shared,
                          sessionLog: shared.sessionLog.filter((x) => x.id !== s.id),
                        })
                      }
                      className="text-[10px] text-red-700 hover:underline shrink-0 cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: PARENTS-ONLY VAULT + BROWN DUST 2 STRATEGY HUB (Firestore-locked to home_and_garden_parents) */}
      {tab === 'parents' && showParentsTab && (
        <div className="space-y-4">
          <div className="p-2.5 rounded-xl bg-[#362316] text-[#fbe8b5] border border-[#a87e45]">
            <strong>🔒 Parents-Only Vault (Amarette &amp; Ray Only):</strong> Stored in{' '}
            <code>home_and_garden_parents/game_center_parents</code>. Kids, family accounts,
            guests, and bots are hard-blocked at the database level from seeing or reading anything
            in this tab.
          </div>

          {/* BROWN DUST 2 CENTRAL STRATEGY & TEAM BUILDER HUB */}
          <div className="p-3 rounded-xl bg-[#fdf6e7] border-2 border-[#a87e45] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-atlas font-bold text-sm text-[#362316]">
                  ⚔️ Brown Dust 2 — Team Builder &amp; Strategy Hub
                </div>
                <div className="text-[11px] text-[#6a441f]">
                  Golden rule: never mix Physical &amp; Magic buffers/DPS. Stack chains before your
                  main nuker!
                </div>
              </div>
              <a
                href="https://browndust2meta.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1 rounded-lg bg-[#6b4423] hover:bg-[#7d512b] text-[#fbe8b5] font-bold text-[11px]"
              >
                Open browndust2meta.com ↗
              </a>
            </div>

            {/* Mode filter pills */}
            <div className="flex flex-wrap gap-1">
              {(['All', ...BD2_MODES] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setBd2Filter(m)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-bold border cursor-pointer ${
                    bd2Filter === m
                      ? 'bg-[#362316] text-[#fbe8b5] border-[#362316]'
                      : 'bg-white text-[#4a2b0f] border-[#cfa96e]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            {/* Saved BD2 Teams */}
            <div className="grid grid-cols-1 gap-2">
              {filteredBd2Teams.length === 0 ? (
                <div className="p-3 rounded-lg bg-white border border-[#d6bc8b] text-[#7a5a36] text-center">
                  No teams saved for this mode yet — add one below!
                </div>
              ) : (
                filteredBd2Teams.map((t) => (
                  <div
                    key={t.id}
                    className="p-2.5 rounded-xl bg-white border border-[#cfa96e] space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <div>
                        <div className="font-bold text-xs text-[#362316]">{t.name}</div>
                        <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                          <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-bold">
                            {t.mode}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-purple-100 text-purple-900 border border-purple-300 text-[10px] font-bold">
                            {t.damageType}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          void saveParents({
                            ...parents,
                            bd2Teams: parents.bd2Teams.filter((x) => x.id !== t.id),
                          })
                        }
                        className="text-[10px] text-red-700 hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>

                    {t.units.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {t.units.map((u, idx) => (
                          <span
                            key={`${t.id}_${idx}`}
                            className="px-2 py-0.5 rounded-full bg-[#f7ead0] border border-[#b08647] text-[10px] font-semibold text-[#362316]"
                          >
                            {idx + 1}. {u}
                          </span>
                        ))}
                      </div>
                    )}

                    {t.turnOrderAndSp && (
                      <div className="text-[11px] text-[#4a2b0f]">
                        <strong>Turn Order / SP:</strong> {t.turnOrderAndSp}
                      </div>
                    )}
                    {t.strategyNotes && (
                      <div className="text-[11px] bg-[#faf4e8] p-2 rounded-lg border border-[#e3cca3] text-[#352110]">
                        <strong>Strategy:</strong> {t.strategyNotes}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            {/* Add new BD2 Team */}
            <div className="p-2.5 rounded-lg bg-[#f4e4c1]/80 border border-[#b08647] space-y-2">
              <div className="font-bold text-[#362316]">+ Save a Brown Dust 2 Team Comp</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  value={tName}
                  onChange={(e) => setTName(e.target.value)}
                  placeholder="Team name (e.g. Mirror Wars Turn-1 Magic Burst)"
                  className="px-2 py-1.5 rounded-lg bg-white border border-[#b08647]"
                />
                <select
                  value={tMode}
                  onChange={(e) => setTMode(e.target.value as Bd2Mode)}
                  className="px-2 py-1.5 rounded-lg bg-white border border-[#b08647]"
                >
                  {BD2_MODES.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
                <select
                  value={tDmg}
                  onChange={(e) =>
                    setTDmg(e.target.value as 'Magic' | 'Physical' | 'Hybrid / Utility')
                  }
                  className="px-2 py-1.5 rounded-lg bg-white border border-[#b08647]"
                >
                  <option value="Magic">Magic</option>
                  <option value="Physical">Physical</option>
                  <option value="Hybrid / Utility">Hybrid / Utility</option>
                </select>
                <input
                  value={tUnits}
                  onChange={(e) => setTUnits(e.target.value)}
                  placeholder="5 units (comma-separated, e.g. B-Helena, Levia, Eclipse, Loen, Venaka)"
                  className="sm:col-span-3 px-2 py-1.5 rounded-lg bg-white border border-[#b08647]"
                />
                <input
                  value={tOrder}
                  onChange={(e) => setTOrder(e.target.value)}
                  placeholder="Turn order & SP budget notes (e.g. T1: B-Helena -> Levia -> Eclipse)"
                  className="sm:col-span-3 px-2 py-1.5 rounded-lg bg-white border border-[#b08647]"
                />
                <input
                  value={tNotes}
                  onChange={(e) => setTNotes(e.target.value)}
                  placeholder="Counters, gear targets, costume +levels, or boss notes"
                  className="sm:col-span-3 px-2 py-1.5 rounded-lg bg-white border border-[#b08647]"
                />
              </div>
              <button
                type="button"
                onClick={() => void handleAddBd2Team()}
                disabled={!tName.trim()}
                className="px-3 py-1.5 rounded-lg bg-[#362316] hover:bg-[#4e3523] text-[#fbe8b5] font-bold cursor-pointer disabled:opacity-50"
              >
                ⚔️ Save Team Comp
              </button>
            </div>
          </div>

          {/* PARENTS-ONLY GAMES LIST */}
          <div className="p-3 rounded-xl bg-[#f7ead0] border border-[#b08647] space-y-2">
            <div className="font-bold text-[#3b220e]">+ Add a Parents-Only Game</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                value={pTitle}
                onChange={(e) => setPTitle(e.target.value)}
                placeholder="Game title"
                className="px-2.5 py-1.5 rounded-lg bg-white border border-[#b08647]"
              />
              <input
                value={pPlat}
                onChange={(e) => setPPlat(e.target.value)}
                placeholder="Platform (PC, Steam Deck, Mobile, PS5...)"
                className="px-2.5 py-1.5 rounded-lg bg-white border border-[#b08647]"
              />
              <select
                value={pCat}
                onChange={(e) => setPCat(e.target.value as GameCategory)}
                className="px-2.5 py-1.5 rounded-lg bg-white border border-[#b08647]"
              >
                <option value="Video Game">Video Game</option>
                <option value="Co-Op">Co-Op</option>
                <option value="Board / Card">Board / Card</option>
                <option value="Tabletop / D&D">Tabletop / D&amp;D</option>
                <option value="Party">Party</option>
              </select>
              <div className="flex gap-2">
                <select
                  value={pPlayedBy}
                  onChange={(e) => setPPlayedBy(e.target.value)}
                  className="w-1/2 px-2 py-1.5 rounded-lg bg-white border border-[#b08647]"
                >
                  <option value="Amarette">Amarette</option>
                  <option value="Ray">Ray</option>
                  <option value="Amarette & Ray">Amarette &amp; Ray</option>
                </select>
                <select
                  value={pStatus}
                  onChange={(e) => setPStatus(e.target.value as PlayStatus)}
                  className="w-1/2 px-2 py-1.5 rounded-lg bg-white border border-[#b08647]"
                >
                  <option value="Playing Now">Playing Now</option>
                  <option value="Favorite">Favorite</option>
                  <option value="Up Next">Up Next</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>
              <input
                value={pUrl}
                onChange={(e) => setPUrl(e.target.value)}
                placeholder="Direct link / wiki / meta hub (https://...)"
                className="sm:col-span-2 px-2.5 py-1.5 rounded-lg bg-white border border-[#b08647]"
              />
              <input
                value={pTips}
                onChange={(e) => setPTips(e.target.value)}
                placeholder="Builds, mods, walkthrough goals, or tips"
                className="sm:col-span-2 px-2.5 py-1.5 rounded-lg bg-white border border-[#b08647]"
              />
              <input
                value={pNotes}
                onChange={(e) => setPNotes(e.target.value)}
                placeholder="Personal notes / current quest / where you left off"
                className="sm:col-span-2 px-2.5 py-1.5 rounded-lg bg-white border border-[#b08647]"
              />
            </div>
            <button
              type="button"
              onClick={() => void handleAddParentGame()}
              disabled={!pTitle.trim()}
              className="px-3 py-1.5 rounded-lg bg-[#6b4423] hover:bg-[#7d512b] text-[#fbe8b5] font-bold cursor-pointer disabled:opacity-50"
            >
              🔒 Save to Parents-Only Vault
            </button>
          </div>

          {parents.parentGames.length === 0 ? (
            <div className="p-4 rounded-xl bg-white border border-[#d6bc8b] text-center text-[#6a441f]">
              No parents-only games added yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {parents.parentGames.map((g) => {
                const href = extractUrl(g.url, g.platform);
                return (
                  <div
                    key={g.id}
                    onClick={() => {
                      if (href) window.open(href, '_blank', 'noopener,noreferrer');
                    }}
                    className={`p-3 rounded-xl bg-[#fffaf0] border border-[#b08647] space-y-1.5 transition ${
                      href ? 'cursor-pointer hover:border-[#6b4423] hover:shadow-md' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-bold text-sm text-[#362316] flex items-center gap-1.5 flex-wrap">
                          <span>🔒 {g.title}</span>
                          {href && (
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300">
                              Open ↗
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#7c5021]">
                          {g.playedBy} · {cleanPlatformLabel(g.platform)} · {g.category}
                        </div>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full border text-[10px] font-bold shrink-0 ${
                          STATUS_COLORS[g.status] || 'bg-stone-100'
                        }`}
                      >
                        {g.status}
                      </span>
                    </div>
                    {g.tipsAndGoals && (
                      <div className="text-[11px] bg-white p-2 rounded-lg border border-[#d6bc8b] text-[#352110]">
                        <strong>Builds / Tips / Goals:</strong> {g.tipsAndGoals}
                      </div>
                    )}
                    {g.notes && <div className="text-[11px] text-[#54371b]">{g.notes}</div>}
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void saveParents({
                            ...parents,
                            parentGames: parents.parentGames.filter((x) => x.id !== g.id),
                          });
                        }}
                        className="text-[10px] text-red-700 hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
