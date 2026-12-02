import { useEffect, useState } from 'react';
import type { CampusRole } from '../../firebase';
import {
  INITIAL_GAME_CENTER_PARENTS,
  INITIAL_GAME_CENTER_SHARED,
  saveGameCenterParents,
  saveGameCenterShared,
  subscribeGameCenterParents,
  subscribeGameCenterShared,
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
}

type GameTab = 'creations' | 'family' | 'sessions' | 'parents';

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

export function GameCenterInterior({
  role,
  userEmail,
  allowParentsVault,
  actorName,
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
  const [pTips, setPTips] = useState('');
  const [pNotes, setPNotes] = useState('');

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
    };
    await saveShared({ ...shared, familyGames: [item, ...shared.familyGames] });
    setFTitle('');
    setFPlat('');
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
    };
    await saveParents({ parentGames: [item, ...parents.parentGames] });
    setPTitle('');
    setPTips('');
    setPNotes('');
  }

  function pickRandomFamilyGame() {
    if (!shared.familyGames.length) return;
    const idx = Math.floor(Math.random() * shared.familyGames.length);
    setPickedTonight(shared.familyGames[idx]);
  }

  return (
    <div className="space-y-3 text-xs">
      <div className="p-3 rounded-xl bg-[#f1f9f4] border border-[#52b788] flex flex-wrap items-center justify-between gap-2">
        <div className="text-[#1b4332]">
          <strong>🎮 Cairnspire Game Center:</strong> Shared hall for games we&rsquo;ve created,
          family game nights, and personal playthrough guides — accessible to all family members.
          {showParentsTab ? (
            <>
              {' '}
              <strong>Parents-Only Vault</strong> is Firestore-locked to Amarette &amp; Ray only.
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
            🔒 Parents-Only Games ({parents.parentGames.length})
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
                  placeholder="Platform (Switch, PC, Tabletop, Xbox...)"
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
                    className="w-1/2 px-2 py-1.5 rounded-lg bg-white border border-[#b08647]"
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
                  className="px-2.5 py-1.5 rounded-lg bg-white border border-[#b08647]"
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
              {shared.familyGames.map((g) => (
                <div
                  key={g.id}
                  className="p-3 rounded-xl bg-white border border-[#b08647]/70 space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-sm text-[#1b4332]">{g.title}</div>
                      <div className="text-[11px] text-[#52796f]">
                        {g.category} · {g.platform} · {g.players} players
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
                        onClick={() =>
                          void saveShared({
                            ...shared,
                            familyGames: shared.familyGames.filter((x) => x.id !== g.id),
                          })
                        }
                        className="text-[10px] text-red-700 hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>
              ))}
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
              {shared.creations.map((c) => (
                <div
                  key={c.id}
                  className="p-3 rounded-xl bg-white border border-[#b08647]/70 space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-sm text-[#1b4332]">{c.title}</div>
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
                  <div className="flex items-center justify-between gap-2">
                    {c.playUrl ? (
                      <a
                        href={c.playUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] font-bold text-[#1d4ed8] underline"
                      >
                        Play / Open Link ↗
                      </a>
                    ) : (
                      <span />
                    )}
                    {canEditShared && (
                      <button
                        type="button"
                        onClick={() =>
                          void saveShared({
                            ...shared,
                            creations: shared.creations.filter((x) => x.id !== c.id),
                          })
                        }
                        className="text-[10px] text-red-700 hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              ))}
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

      {/* TAB 4: PARENTS-ONLY VAULT (Firestore-locked to home_and_garden_parents) */}
      {tab === 'parents' && showParentsTab && (
        <div className="space-y-3">
          <div className="p-2.5 rounded-xl bg-[#362316] text-[#fbe8b5] border border-[#a87e45]">
            <strong>🔒 Parents-Only Game Vault:</strong> Stored in{' '}
            <code>home_and_garden_parents/game_center_parents</code>. Kids, family accounts,
            guests, and bots are hard-blocked at the database level from seeing or reading anything
            in this tab.
          </div>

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
                placeholder="Platform (PC, Steam Deck, PS5, Switch...)"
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
              {parents.parentGames.map((g) => (
                <div
                  key={g.id}
                  className="p-3 rounded-xl bg-[#fffaf0] border border-[#b08647] space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-sm text-[#362316]">🔒 {g.title}</div>
                      <div className="text-[11px] text-[#7c5021]">
                        {g.playedBy} · {g.platform} · {g.category}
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
                      onClick={() =>
                        void saveParents({
                          parentGames: parents.parentGames.filter((x) => x.id !== g.id),
                        })
                      }
                      className="text-[10px] text-red-700 hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
