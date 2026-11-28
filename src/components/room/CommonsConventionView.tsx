import { useEffect, useMemo, useState } from 'react';
import {
  CONSTITUTION_DRAFT_ARTICLES,
  CONVENTION_FLOOR_WAIVERS,
  CONVENTION_LIVE_SCRIPT,
  CONVENTION_SEAT_SPRITES,
  type DraftConstitutionArticle,
} from '../../data/constitutionalConventionSession';
import { PaintedLivingSprite } from './PaintedLivingSprite';

interface CommonsConventionViewProps {
  onExitToCampus: () => void;
  onOpenDashboard: () => void;
  onSwitchToCasual: () => void;
  constitutionActive: boolean;
}

export function CommonsConventionView({
  onExitToCampus,
  onOpenDashboard,
  onSwitchToCasual,
  constitutionActive,
}: CommonsConventionViewProps) {
  const [turnIdx, setTurnIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [animTime, setAnimTime] = useState(0);
  const [inspectArticle, setInspectArticle] = useState<DraftConstitutionArticle | null>(null);

  const currentTurn = CONVENTION_LIVE_SCRIPT[turnIdx] || CONVENTION_LIVE_SCRIPT[0];

  // Smooth sprite animation clock (~24fps is plenty for gentle sway/talk bob)
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.08, (now - last) / 1000);
      last = now;
      acc += dt;
      if (acc >= 0.04) {
        setAnimTime((t) => t + acc);
        acc = 0;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Auto-advance convention floor turns while playing
  useEffect(() => {
    if (!playing || inspectArticle) return;
    const timer = window.setInterval(() => {
      setTurnIdx((i) => (i + 1) % CONVENTION_LIVE_SCRIPT.length);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [playing, inspectArticle]);

  const sortedSeats = useMemo(
    () => [...CONVENTION_SEAT_SPRITES].sort((a, b) => a.y - b.y),
    []
  );

  const activeArticle = useMemo(() => {
    if (!currentTurn.articleNumber) return null;
    return (
      CONSTITUTION_DRAFT_ARTICLES.find((a) => a.number === currentTurn.articleNumber) || null
    );
  }, [currentTurn.articleNumber]);

  const isCelebrationTurn = currentTurn.id.startsWith('close-') || currentTurn.id === 'open-1';

  function jumpToArticle(articleNumber: string) {
    const idx = CONVENTION_LIVE_SCRIPT.findIndex((t) => t.articleNumber === articleNumber);
    if (idx >= 0) setTurnIdx(idx);
  }

  function jumpToRep(deptId: string) {
    const idx = CONVENTION_LIVE_SCRIPT.findIndex(
      (t) => t.id === `waiver-${deptId}` || t.speakerDeptId === deptId
    );
    if (idx >= 0) setTurnIdx(idx);
  }

  const speakerWaiver = useMemo(
    () => CONVENTION_FLOOR_WAIVERS.find((w) => w.deptId === currentTurn.speakerDeptId) || null,
    [currentTurn.speakerDeptId]
  );

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-[#1b120c] text-[#f7e8c6] select-none">
      {/* TOP HEADER */}
      <header className="flex items-center justify-between gap-2 px-3 py-2 bg-[#2b1d13] border-b-2 border-[#a57b42] shadow-md">
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={onExitToCampus}
            className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#402c1e] hover:bg-[#5b3f2b] border border-[#a57b42]/70 text-[#fbe8b5] shrink-0 cursor-pointer"
          >
            ← Campus Map
          </button>
          <div className="min-w-0">
            <div className="text-[10px] uppercase tracking-wider text-emerald-300 font-bold truncate">
              🏛️ Constitutional Convention · Live Floor Session (13/13 Quorum)
            </div>
            <h2 className="font-atlas text-sm sm:text-base font-bold text-[#fbe8b5] truncate">
              Commons Square — Cairnspire Amphitheater
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <span className="hidden md:inline-block px-2 py-1 rounded-md text-[11px] font-bold border bg-emerald-950/80 text-emerald-200 border-emerald-500/50">
            {constitutionActive
              ? '✅ Constitution Ratified'
              : '🟢 13 Reps & Lark Active · Non-Rep Staff Paused'}
          </span>
          <button
            onClick={onSwitchToCasual}
            className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#402c1e] hover:bg-[#5b3f2b] border border-[#a57b42]/70 text-[#fbe8b5] cursor-pointer"
          >
            ☕ Plaza Mode
          </button>
          <button
            onClick={onOpenDashboard}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#8a5a24] hover:bg-[#a16b2d] border border-[#f5d393]/60 text-[#fff8e7] shadow cursor-pointer"
          >
            📋 Convention Docket
          </button>
        </div>
      </header>

      {/* LIVE AMPHITHEATER STAGE */}
      <main className="relative flex-1 overflow-hidden flex items-center justify-center bg-[#0d0907]">
        {/* Top-left live phase pill */}
        <div className="absolute top-3 left-3 z-20 flex flex-wrap items-center gap-2 px-3 py-1.5 rounded-full ribbon-btn text-xs">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          <span className="font-bold">{currentTurn.phase}</span>
          <span className="text-[#7c5021]">
            · Turn {turnIdx + 1} / {CONVENTION_LIVE_SCRIPT.length}
          </span>
          <span className="hidden md:inline text-[#6b4b28]">
            · Click any Rep sprite to hear their house’s floor mandate
          </span>
        </div>

        <svg
          className="w-full h-full max-w-[1460px]"
          viewBox="0 0 1328 752"
          preserveAspectRatio="xMidYMid meet"
        >
          <defs>
            <filter id="convGlow" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="8" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Sunlit Cairnspire Open-Air Amphitheater Backdrop */}
          <image
            href="/assets/interiors/interior-commons.png?v=4"
            x="0"
            y="0"
            width="1328"
            height="752"
            preserveAspectRatio="xMidYMid slice"
          />

          {/* Glowing Cairnspire crystal shimmer */}
          <g pointerEvents="none" filter="url(#convGlow)">
            <circle cx="664" cy="175" r="195" fill="rgba(168, 85, 247, 0.24)" className="shimmer-a" />
            <circle cx="664" cy="270" r="145" fill="rgba(56, 189, 248, 0.18)" className="shimmer-b" />
          </g>

          {/* Subtle golden amphitheater assembly ring */}
          <ellipse
            cx="664"
            cy="538"
            rx="290"
            ry="118"
            fill="none"
            stroke="#fbbf24"
            strokeWidth="2.2"
            strokeDasharray="8 6"
            opacity="0.45"
          />

          {/* Host Podium in front of Cairnspire */}
          <g transform="translate(664, 434)">
            <ellipse cx="0" cy="6" rx="28" ry="11" fill="#180e06" opacity="0.35" />
            <image
              href="/assets/living/props/prop-commons-kiosk.png"
              x="-33"
              y="-64"
              width="66"
              height="74"
              preserveAspectRatio="xMidYMax meet"
            />
          </g>

          {/* All 13 Department Reps + Lark in Painter's Order */}
          <g>
            {sortedSeats.map((seat, idx) => {
              const isSpeaker = seat.deptId === currentTurn.speakerDeptId;
              const pose = isSpeaker ? 'talk' : isCelebrationTurn ? 'wave' : 'stand-work';
              return (
                <g key={seat.deptId}>
                  {isSpeaker && (
                    <ellipse
                      cx={seat.x}
                      cy={seat.y + 2}
                      rx="36"
                      ry="13"
                      fill="#fbbf24"
                      opacity="0.32"
                      filter="url(#convGlow)"
                    />
                  )}
                  <PaintedLivingSprite
                    name={seat.name}
                    species="Catgirl"
                    pose={pose}
                    spritePoses={{ stand: seat.sprite }}
                    spriteHeight={seat.deptId === 'commons' ? 88 : 80}
                    nativeFacing={-1}
                    rankTier={1}
                    rankBadgeColor={seat.rankColor}
                    workIcon={seat.deptId === 'commons' ? '🎙️' : '📜'}
                    x={seat.x}
                    y={seat.y}
                    facing={seat.facing}
                    isSelected={isSpeaker}
                    isTalking={isSpeaker}
                    speechText={isSpeaker ? currentTurn.bubble : null}
                    animTime={animTime + idx * 0.65}
                    showStandbyBadge={false}
                    onClick={() => jumpToRep(seat.deptId)}
                  />
                </g>
              );
            })}
          </g>
        </svg>

        {/* FULL ARTICLE READER MODAL */}
        {inspectArticle && (
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setInspectArticle(null);
            }}
            className="absolute inset-0 z-40 bg-black/65 backdrop-blur-[2px] flex items-center justify-center p-4"
          >
            <div className="parchment-panel max-w-2xl w-full max-h-[82vh] rounded-2xl overflow-hidden flex flex-col text-[#2e1e0f]">
              <div className="px-4 py-3 bg-[#362316] text-[#fbe8b5] flex items-center justify-between gap-2 border-b-2 border-[#a87e45]">
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-[#dfb97a] font-bold">
                    Draft Campus Constitution · Sponsor: {inspectArticle.sponsorDept}
                  </div>
                  <h3 className="font-atlas text-base font-bold">
                    {inspectArticle.number} — {inspectArticle.title}
                  </h3>
                </div>
                <button
                  onClick={() => setInspectArticle(null)}
                  className="w-8 h-8 rounded-full bg-[#4e3523] hover:bg-[#66462f] text-[#fbe8b5] font-bold cursor-pointer"
                >
                  ✕
                </button>
              </div>
              <div className="p-4 overflow-y-auto space-y-3 text-xs">
                <p className="font-semibold text-[#3b2410]">{inspectArticle.summary}</p>
                <div className="p-3 rounded-xl bg-white/90 border border-[#cfa96e] whitespace-pre-wrap leading-relaxed text-[#2b1a0c]">
                  {inspectArticle.body}
                </div>
                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-950">
                  <strong>Gate 1 &amp; Supreme Court Art. X.3 Check:</strong>{' '}
                  {inspectArticle.gate1AuditNote}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* LIVE CONVENTION FLOOR TRANSCRIPT & PLAYBACK DOCK */}
        <div className="absolute bottom-2 left-2 right-2 z-20 rounded-2xl bg-[#2b1d13]/95 border-2 border-[#a57b42] px-3.5 py-2.5 shadow-2xl backdrop-blur-sm space-y-2">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/60 text-amber-200 font-bold text-[10px] uppercase">
                  {currentTurn.phase}
                </span>
                <span className="font-atlas font-bold text-[#ffd166]">
                  {currentTurn.speakerName}
                </span>
                <span className="text-[#d9be8c] text-[11px]">({currentTurn.speakerDeptId})</span>
              </div>
              <p className="text-xs sm:text-[13px] text-[#fff8e7] leading-snug">
                {currentTurn.minuteLine}
              </p>
              {speakerWaiver && currentTurn.phase === 'House Floor Waivers' && (
                <div className="text-[11px] text-amber-200/90 truncate">
                  <strong>Key Issues:</strong> {speakerWaiver.issuesToBring.join(' · ')}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <button
                onClick={() =>
                  setTurnIdx((i) => (i - 1 + CONVENTION_LIVE_SCRIPT.length) % CONVENTION_LIVE_SCRIPT.length)
                }
                className="px-2 py-1 rounded-lg text-xs font-semibold bg-[#402c1e] hover:bg-[#573c29] border border-[#a57b42]/60 text-[#fbe8b5] cursor-pointer"
              >
                ◀
              </button>
              <button
                onClick={() => setPlaying((p) => !p)}
                className="px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-700 hover:bg-emerald-600 text-white cursor-pointer"
              >
                {playing ? '⏸ Pause' : '▶ Play'}
              </button>
              <button
                onClick={() => setTurnIdx((i) => (i + 1) % CONVENTION_LIVE_SCRIPT.length)}
                className="px-2 py-1 rounded-lg text-xs font-semibold bg-[#402c1e] hover:bg-[#573c29] border border-[#a57b42]/60 text-[#fbe8b5] cursor-pointer"
              >
                ▶
              </button>
              <select
                value={currentTurn.articleNumber || ''}
                onChange={(e) => {
                  if (e.target.value) jumpToArticle(e.target.value);
                }}
                className="px-2 py-1 rounded-lg text-xs bg-[#402c1e] text-[#fbe8b5] border border-[#a57b42]/70 cursor-pointer"
              >
                <option value="">Jump to Article…</option>
                {CONSTITUTION_DRAFT_ARTICLES.map((a) => (
                  <option key={a.number} value={a.number}>
                    {a.number}: {a.title.slice(0, 28)}
                  </option>
                ))}
              </select>
              {activeArticle && (
                <button
                  onClick={() => setInspectArticle(activeArticle)}
                  className="px-2.5 py-1 rounded-lg text-xs font-bold bg-[#8a5a24] hover:bg-[#a16b2d] text-[#fff8e7] border border-[#f5d393]/60 cursor-pointer"
                >
                  📜 Read {activeArticle.number}
                </button>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
