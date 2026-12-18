import { useEffect, useMemo, useState } from 'react';
import {
  FAMILY_PEOPLE,
  sanitizeGiftId,
  subscribeSecretPublicWishList,
  type FamilyPersonProfile,
  type GiftItem,
  type GiftSection,
  type GiftShareConfig,
  type GoalItem,
  type HouseholdAnnouncementsDoc,
  type LinkGroup,
  type PublicGiftClaim,
  type SurpriseGiftItem,
} from '../../services/familyHubService';
import { PersonChip } from './PersonBadge';

// 1. GOALS TAB
export function FamilyGoalsTab({
  activePerson,
  canEdit,
  goals,
  onAddGoal,
  onUpdateGoal,
  onDeleteGoal,
}: {
  activePerson: FamilyPersonProfile;
  canEdit: boolean;
  goals: GoalItem[];
  onAddGoal: (goal: string, step: string) => Promise<void>;
  onUpdateGoal: (item: GoalItem) => Promise<void>;
  onDeleteGoal: (id: string) => Promise<void>;
}) {
  const isParent = activePerson.mode === 'parent';
  const [newGoal, setNewGoal] = useState('');
  const [newStep, setNewStep] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftGoal, setDraftGoal] = useState<GoalItem | null>(null);

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-2xl bg-white border border-[#95d5b2] space-y-3">
        <h2 className="font-atlas text-lg font-bold text-[#1b4332]">🎯 Family Goals</h2>
        {canEdit && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
            <input
              type="text"
              value={newGoal}
              onChange={(e) => setNewGoal(e.target.value)}
              placeholder={`Add a goal (${activePerson.name})...`}
              className="px-2.5 py-1.5 rounded-lg border border-[#95d5b2]"
            />
            <input
              type="text"
              value={newStep}
              onChange={(e) => setNewStep(e.target.value)}
              placeholder="First tiny step"
              className="px-2.5 py-1.5 rounded-lg border border-[#95d5b2]"
            />
            <button
              onClick={async () => {
                if (!newGoal.trim()) return;
                await onAddGoal(newGoal.trim(), newStep.trim());
                setNewGoal('');
                setNewStep('');
              }}
              className="px-3 py-1.5 rounded-lg bg-[#2d6a4f] text-white font-bold cursor-pointer"
            >
              ＋ Add Goal
            </button>
          </div>
        )}
      </div>

      <div className="space-y-2.5">
        {goals.map((g) => {
          const pObj = FAMILY_PEOPLE.find((p) => p.name === g.person);
          const canModify = canEdit && (isParent || g.person === activePerson.name);
          const pctNum = parseInt(String(g.progress || '0').replace(/[^0-9]/g, ''), 10) || 0;
          const isEditing = editingId === g.id && draftGoal;

          return (
            <div key={g.id} className="p-3.5 rounded-2xl bg-white border border-[#95d5b2] space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {pObj ? <PersonChip person={pObj} /> : <strong>{g.person}</strong>}
                  <span className="font-bold text-sm text-[#1b4332]">{g.goal}</span>
                </div>
                {canModify && (
                  <div className="flex items-center gap-1.5">
                    <select
                      value={g.status}
                      onChange={(e) => void onUpdateGoal({ ...g, status: e.target.value })}
                      className="px-2 py-0.5 rounded border border-[#95d5b2] bg-[#f4fbf6]"
                    >
                      <option>Not started</option>
                      <option>In progress</option>
                      <option>Done</option>
                    </select>
                    <button
                      onClick={() => {
                        if (isEditing) {
                          setEditingId(null);
                          setDraftGoal(null);
                        } else {
                          setEditingId(g.id);
                          setDraftGoal({ ...g });
                        }
                      }}
                      className="px-2 py-0.5 rounded border border-[#95d5b2] cursor-pointer"
                    >
                      ✏️
                    </button>
                    <button
                      onClick={() => void onDeleteGoal(g.id)}
                      className="px-2 py-0.5 rounded border border-red-200 text-red-700 cursor-pointer"
                    >
                      🗑️
                    </button>
                  </div>
                )}
              </div>

              <div className="w-full h-2 rounded-full bg-[#e5f3ea] overflow-hidden">
                <div
                  className="h-full bg-[#2d6a4f] transition-all"
                  style={{ width: `${Math.min(100, Math.max(0, pctNum))}%` }}
                />
              </div>

              {isEditing ? (
                <div className="p-2.5 rounded-xl bg-[#f4fbf6] border border-[#74c69d] space-y-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={draftGoal.goal}
                      onChange={(e) => setDraftGoal({ ...draftGoal, goal: e.target.value })}
                      placeholder="Goal"
                      className="px-2 py-1 rounded border border-[#95d5b2] bg-white"
                    />
                    <input
                      type="text"
                      value={draftGoal.step}
                      onChange={(e) => setDraftGoal({ ...draftGoal, step: e.target.value })}
                      placeholder="Next step"
                      className="px-2 py-1 rounded border border-[#95d5b2] bg-white"
                    />
                    <input
                      type="text"
                      value={draftGoal.why}
                      onChange={(e) => setDraftGoal({ ...draftGoal, why: e.target.value })}
                      placeholder="Why this matters"
                      className="px-2 py-1 rounded border border-[#95d5b2] bg-white"
                    />
                    <input
                      type="text"
                      value={draftGoal.celebrate}
                      onChange={(e) => setDraftGoal({ ...draftGoal, celebrate: e.target.value })}
                      placeholder="How we celebrate"
                      className="px-2 py-1 rounded border border-[#95d5b2] bg-white"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <span>Progress:</span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={parseInt(String(draftGoal.progress).replace(/[^0-9]/g, ''), 10) || 0}
                      onChange={(e) =>
                        setDraftGoal({ ...draftGoal, progress: `${e.target.value}%` })
                      }
                      className="flex-1 accent-[#2d6a4f]"
                    />
                    <span className="font-bold">{draftGoal.progress}</span>
                  </div>
                  <button
                    onClick={async () => {
                      await onUpdateGoal(draftGoal);
                      setEditingId(null);
                      setDraftGoal(null);
                    }}
                    className="px-3 py-1 rounded bg-[#2d6a4f] text-white font-bold cursor-pointer"
                  >
                    💾 Save Changes
                  </button>
                </div>
              ) : (
                <>
                  {g.why && <div className="text-[#40916c]">Why: {g.why}</div>}
                  {g.step && <div className="text-[#355e47]">Next step: {g.step}</div>}
                  {g.celebrate && <div className="text-[#b45309]">🎉 Celebrate: {g.celebrate}</div>}
                  {g.notes && <div className="text-[#52796f]">{g.notes}</div>}
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// 2. GIFT LISTS TAB (parents-only bought status + household No-Peeking shopping + secret relatives link)
function normalizeGiftSections(list: GiftSection[]) {
  return list.map((s) => ({
    person: s.person,
    title: s.title,
    items: s.items.map((it) => ({
      id: sanitizeGiftId(it.id),
      idea: it.idea,
      link: it.link || '',
      price: it.price || '',
      priority: it.priority || '',
      occasion: it.occasion || '',
    })),
  }));
}

export function FamilyGiftsTab({
  activePerson,
  loggedInPerson,
  isParentActor,
  canEdit,
  readOnly,
  viewAs,
  sections,
  parentBoughtMap,
  giftShareConfig,
  claims,
  surprises,
  onAddGift,
  onUpdateGift,
  onDeleteGift,
  onToggleBought,
  onToggleReserve,
  onPublishPublic,
  onRotatePublicLink,
  onUnpublishPublic,
}: {
  activePerson: FamilyPersonProfile;
  loggedInPerson: string;
  isParentActor: boolean;
  canEdit: boolean;
  readOnly: boolean;
  viewAs: string;
  sections: GiftSection[];
  parentBoughtMap: Record<string, string>;
  giftShareConfig: GiftShareConfig | null;
  claims: Record<string, PublicGiftClaim>;
  surprises?: SurpriseGiftItem[];
  onAddGift: (forPerson: string, item: Omit<GiftItem, 'id'>) => Promise<void>;
  onUpdateGift: (forPerson: string, item: GiftItem) => Promise<void>;
  onDeleteGift: (forPerson: string, giftId: string) => Promise<void>;
  onToggleBought: (giftId: string, bought: boolean) => Promise<void>;
  onToggleReserve: (giftId: string, forPerson: string, claimed: boolean) => Promise<void>;
  onPublishPublic: (passcode: string) => Promise<void>;
  onRotatePublicLink: (passcode: string) => Promise<void>;
  onUnpublishPublic: () => Promise<void>;
}) {
  const showParentBought = isParentActor && !viewAs && !readOnly;
  const [forWho, setForWho] = useState(activePerson.name);
  const [idea, setIdea] = useState('');
  const [link, setLink] = useState('');
  const [price, setPrice] = useState('');
  const [priority, setPriority] = useState('');
  const [editingGift, setEditingGift] = useState<{ person: string; item: GiftItem } | null>(null);
  const [shareBusy, setShareBusy] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [passcodeDraft, setPasscodeDraft] = useState(giftShareConfig?.passcode || '');
  const [reservingId, setReservingId] = useState<string | null>(null);
  const [publishedSections, setPublishedSections] = useState<GiftSection[] | null>(null);

  useEffect(() => {
    setPasscodeDraft(giftShareConfig?.passcode || '');
  }, [giftShareConfig?.passcode]);

  const publicPublished = Boolean(giftShareConfig?.active && giftShareConfig?.token);

  useEffect(() => {
    if (!showParentBought || !publicPublished || !giftShareConfig?.token) {
      setPublishedSections(null);
      return;
    }
    return subscribeSecretPublicWishList(giftShareConfig.token, (res) => {
      setPublishedSections(res.exists ? res.sections : []);
    });
  }, [showParentBought, publicPublished, giftShareConfig?.token]);

  const hasUnsyncedChanges = useMemo(() => {
    if (!publicPublished || publishedSections === null) return false;
    return (
      JSON.stringify(normalizeGiftSections(sections)) !==
      JSON.stringify(normalizeGiftSections(publishedSections))
    );
  }, [publicPublished, publishedSections, sections]);
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://cairnspire-university.web.app';
  const shareUrl = publicPublished ? `${origin}/gifts?k=${giftShareConfig?.token}` : '';

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-2xl bg-white border border-[#95d5b2] space-y-3">
        <h2 className="font-atlas text-lg font-bold text-[#1b4332]">🎁 Family Gift Lists</h2>
        <p className="text-[11px] text-[#40916c]">
          {loggedInPerson
            ? `No-Peeking active for ${loggedInPerson}: you can see & reserve gifts for others in the house, while surprises on your own wish list stay locked & hidden!`
            : 'Surprises stay hidden while shopping inside Home & Garden!'}
        </p>

        {/* Secret Shareable Extended-Family Link Panel (Parents Only) */}
        {showParentBought && (
          <div className="p-3 rounded-xl bg-[#eef6ff] border border-[#93c5fd] space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-bold text-[#1e3a8a]">
                🔒 Secret Wish List Link for Outside Relatives
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {hasUnsyncedChanges && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                    ⚠️ Unsynced Changes
                  </span>
                )}
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    publicPublished ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {publicPublished ? 'Secret Link Active' : 'Paused (Bare /gifts Retired)'}
                </span>
              </div>
            </div>
            <p className="text-[11px] text-[#1e40af]">
              Bare <code>/gifts</code> is retired so nobody in the house can peek. Share this private link
              (with an optional passcode) only with outside relatives. You can reset the link anytime!
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <label className="font-bold text-[#1e3a8a]">Passcode (optional):</label>
              <input
                type="text"
                value={passcodeDraft}
                onChange={(e) => setPasscodeDraft(e.target.value)}
                placeholder="e.g., family2026 (leave blank for link-only)"
                className="flex-1 min-w-[180px] px-2.5 py-1 rounded-lg bg-white border border-[#93c5fd] text-xs"
              />
            </div>

            {publicPublished && (
              <div className="flex flex-wrap items-center gap-2">
                <code className="px-2 py-1 rounded bg-white border border-[#bfdbfe] text-[11px] select-all break-all">
                  {shareUrl}
                </code>
                <button
                  onClick={() => {
                    const msg = passcodeDraft.trim()
                      ? `${shareUrl}\nPasscode: ${passcodeDraft.trim()}`
                      : shareUrl;
                    void navigator.clipboard?.writeText(msg);
                    setCopiedLink(true);
                    setTimeout(() => setCopiedLink(false), 1800);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-white border border-[#93c5fd] font-bold text-[#1e3a8a] cursor-pointer"
                >
                  {copiedLink ? 'Copied ✔' : '📋 Copy Secret Link'}
                </button>
                <a
                  href={`/gifts?k=${giftShareConfig?.token}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 rounded-lg bg-white border border-[#93c5fd] font-bold text-[#1e3a8a] underline"
                >
                  Preview ↗
                </a>
              </div>
            )}

            {hasUnsyncedChanges && (
              <div className="px-2.5 py-2 rounded-lg bg-amber-50 border border-amber-300 text-[11px] text-amber-950 font-medium">
                ⚠️ <strong>Unsynced changes:</strong> Household wish lists were updated since your last sync. Click{' '}
                <strong>🔄 Save / Sync Secret Link</strong> below so outside relatives see the latest items.
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <button
                disabled={shareBusy}
                onClick={async () => {
                  setShareBusy(true);
                  try {
                    await onPublishPublic(passcodeDraft);
                  } finally {
                    setShareBusy(false);
                  }
                }}
                className={`px-2.5 py-1 rounded-lg text-white font-bold cursor-pointer disabled:opacity-50 ${
                  hasUnsyncedChanges ? 'bg-amber-600 hover:bg-amber-700' : 'bg-[#2563eb]'
                }`}
              >
                {publicPublished ? '🔄 Save / Sync Secret Link' : '🚀 Turn On Secret Link'}
              </button>
              {publicPublished && (
                <>
                  <button
                    disabled={shareBusy}
                    onClick={async () => {
                      setShareBusy(true);
                      try {
                        await onRotatePublicLink(passcodeDraft);
                      } finally {
                        setShareBusy(false);
                      }
                    }}
                    className="px-2.5 py-1 rounded-lg bg-amber-100 border border-amber-400 text-amber-950 font-bold cursor-pointer"
                    title="Immediately kills the old link and generates a brand-new secret link"
                  >
                    🔑 Reset Link
                  </button>
                  <button
                    disabled={shareBusy}
                    onClick={async () => {
                      setShareBusy(true);
                      try {
                        await onUnpublishPublic();
                      } finally {
                        setShareBusy(false);
                      }
                    }}
                    className="px-2.5 py-1 rounded-lg bg-red-100 text-red-800 font-bold cursor-pointer"
                  >
                    Pause Link
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {canEdit && (
          <div className="grid grid-cols-1 sm:grid-cols-6 gap-2 text-xs p-3 rounded-xl bg-[#f4fbf6] border border-[#dcefe2]">
            <select
              value={forWho}
              onChange={(e) => setForWho(e.target.value)}
              className="px-2 py-1.5 rounded-lg border border-[#95d5b2] bg-white"
            >
              {FAMILY_PEOPLE.map((p) => (
                <option key={p.name} value={p.name}>
                  For {p.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={idea}
              onChange={(e) => setIdea(e.target.value)}
              placeholder="Gift idea"
              className="sm:col-span-2 px-2.5 py-1.5 rounded-lg border border-[#95d5b2] bg-white"
            />
            <input
              type="text"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="Price"
              className="px-2.5 py-1.5 rounded-lg border border-[#95d5b2] bg-white"
            />
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="px-2 py-1.5 rounded-lg border border-[#95d5b2] bg-white"
            >
              <option value="">Priority</option>
              <option value="1">1 (Top!)</option>
              <option value="2">2 (Really want)</option>
              <option value="3">3 (Nice idea)</option>
            </select>
            <button
              onClick={async () => {
                if (!idea.trim()) return;
                await onAddGift(forWho, {
                  idea: idea.trim(),
                  link: link.trim(),
                  price: price.trim(),
                  priority,
                  occasion: forWho === activePerson.name ? '' : `(idea from ${activePerson.name})`,
                });
                setIdea('');
                setLink('');
                setPrice('');
                setPriority('');
              }}
              className="px-3 py-1.5 rounded-lg bg-[#2d6a4f] text-white font-bold cursor-pointer"
            >
              ＋ Add
            </button>
            <input
              type="url"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="Store link (optional)"
              className="sm:col-span-6 px-2.5 py-1.5 rounded-lg border border-[#95d5b2] bg-white"
            />
          </div>
        )}
      </div>

      <div className="space-y-3">
        {sections.map((sec) => {
          const pObj = FAMILY_PEOPLE.find((p) => p.name === sec.person);
          const isOwnList =
            sec.person === activePerson.name || (Boolean(loggedInPerson) && sec.person === loggedInPerson);
          const canShopThisSection =
            !readOnly && !viewAs && activePerson.mode !== 'little' && Boolean(loggedInPerson) && !isOwnList;
          const canSeeParentBought = showParentBought && !isOwnList;

          return (
            <div key={sec.person} className="p-4 rounded-2xl bg-white border border-[#95d5b2] space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                {pObj ? <PersonChip person={pObj} /> : <strong>{sec.person}</strong>}
                <div className="flex items-center gap-2">
                  {isOwnList && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">
                      🤫 Surprises hidden — no peeking!
                    </span>
                  )}
                  <span className="text-xs text-[#52796f]">{sec.items.length} ideas</span>
                </div>
              </div>
              <div className="space-y-1.5 text-xs">
                {sec.items.map((it) => {
                  const isBought = Boolean(parentBoughtMap[it.id]);
                  const pubClaim = claims[sanitizeGiftId(it.id)];
                  const isPublicClaimed = Boolean(pubClaim?.claimed);
                  const canSeeStatus = canShopThisSection || canSeeParentBought;
                  const isEditingThis =
                    editingGift?.person === sec.person && editingGift.item.id === it.id;

                  if (isEditingThis && editingGift) {
                    return (
                      <div
                        key={it.id}
                        className="p-2.5 rounded-xl bg-[#f4fbf6] border border-[#74c69d] space-y-2"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <input
                            type="text"
                            value={editingGift.item.idea}
                            onChange={(e) =>
                              setEditingGift({
                                ...editingGift,
                                item: { ...editingGift.item, idea: e.target.value },
                              })
                            }
                            placeholder="Idea"
                            className="px-2 py-1 rounded border border-[#95d5b2] bg-white sm:col-span-2"
                          />
                          <input
                            type="text"
                            value={editingGift.item.price}
                            onChange={(e) =>
                              setEditingGift({
                                ...editingGift,
                                item: { ...editingGift.item, price: e.target.value },
                              })
                            }
                            placeholder="Price"
                            className="px-2 py-1 rounded border border-[#95d5b2] bg-white"
                          />
                          <input
                            type="url"
                            value={editingGift.item.link}
                            onChange={(e) =>
                              setEditingGift({
                                ...editingGift,
                                item: { ...editingGift.item, link: e.target.value },
                              })
                            }
                            placeholder="Link"
                            className="px-2 py-1 rounded border border-[#95d5b2] bg-white sm:col-span-2"
                          />
                          <input
                            type="text"
                            value={editingGift.item.priority}
                            onChange={(e) =>
                              setEditingGift({
                                ...editingGift,
                                item: { ...editingGift.item, priority: e.target.value },
                              })
                            }
                            placeholder="Priority (1-3)"
                            className="px-2 py-1 rounded border border-[#95d5b2] bg-white"
                          />
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={async () => {
                              await onUpdateGift(editingGift.person, editingGift.item);
                              setEditingGift(null);
                            }}
                            className="px-3 py-1 rounded bg-[#2d6a4f] text-white font-bold cursor-pointer"
                          >
                            💾 Save
                          </button>
                          <button
                            onClick={() => setEditingGift(null)}
                            className="px-2.5 py-1 rounded bg-white border border-[#95d5b2] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={it.id}
                      className="flex items-center justify-between gap-2 p-2 rounded-xl bg-[#f4fbf6] border border-[#dcefe2]"
                    >
                      <div className="min-w-0">
                        <div
                          className={`font-semibold ${
                            canSeeStatus && (isBought || isPublicClaimed)
                              ? 'line-through text-[#52796f]'
                              : 'text-[#1b4332]'
                          }`}
                        >
                          {it.link ? (
                            <a href={it.link} target="_blank" rel="noopener noreferrer" className="underline">
                              {it.idea} ↗
                            </a>
                          ) : (
                            it.idea
                          )}
                          {it.price ? ` · ${it.price}` : ''}
                          {it.priority ? ` · ⭐P${it.priority}` : ''}
                        </div>
                        {it.occasion && <div className="text-[10px] text-[#52796f]">{it.occasion}</div>}
                        {canSeeStatus && isPublicClaimed && (
                          <div className="text-[10px] font-bold text-[#1d4ed8]">
                            ✔ Reserved{pubClaim?.claimedBy ? ` (${pubClaim.claimedBy})` : ''}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {canShopThisSection && (
                          <button
                            disabled={reservingId === it.id}
                            onClick={async () => {
                              setReservingId(it.id);
                              try {
                                await onToggleReserve(it.id, sec.person, !isPublicClaimed);
                              } finally {
                                setReservingId(null);
                              }
                            }}
                            className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                              isPublicClaimed
                                ? 'bg-[#16a34a] text-white'
                                : 'bg-[#eef6ff] border border-[#93c5fd] text-[#1e3a8a]'
                            }`}
                          >
                            {isPublicClaimed ? '✔ Reserved (Undo)' : '🎁 I’ve got this!'}
                          </button>
                        )}
                        {canSeeParentBought && (
                          <button
                            onClick={() => void onToggleBought(it.id, !isBought)}
                            className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                              isBought ? 'bg-[#2d6a4f] text-white' : 'bg-white border border-[#95d5b2]'
                            }`}
                          >
                            {isBought ? '✔ Covered' : 'Mark Covered'}
                          </button>
                        )}
                        {canEdit && (isParentActor || isOwnList) && (
                          <>
                            <button
                              onClick={() => setEditingGift({ person: sec.person, item: { ...it } })}
                              className="px-1.5 py-0.5 rounded border border-[#95d5b2] cursor-pointer"
                            >
                              ✏️
                            </button>
                            <button
                              onClick={() => void onDeleteGift(sec.person, it.id)}
                              className="px-1.5 py-0.5 rounded border border-red-200 text-red-700 cursor-pointer"
                            >
                              🗑️
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {!isOwnList &&
                (() => {
                  const secSurprises = (surprises || []).filter((sg) => sg.forPerson === sec.person);
                  if (!secSurprises.length) return null;
                  return (
                    <div className="pt-2 border-t border-[#e5f3ea] space-y-1.5">
                      <div className="text-[11px] font-bold text-[#7c5329]">
                        🎁 Off-List Gifts from Relatives (Hidden from {sec.person})
                      </div>
                      {secSurprises.map((sg) => (
                        <div
                          key={sg.giftId}
                          className="p-2 rounded-xl bg-[#fff8e7] border border-[#f5d08a] text-xs"
                        >
                          <div className="font-semibold text-[#5c3d1e]">{sg.idea}</div>
                          <div className="text-[10px] text-[#7c5329]">
                            {sg.claimedBy ? `From ${sg.claimedBy}` : 'From a relative'}
                            {sg.notes ? ` · ${sg.notes}` : ''}
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })()}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// 2B. MY GIFTS / WHAT WE GOT TAB (Strict No-Peeking: hides active/loggedIn person's own gifts)
export function FamilyGiftShoppingTab({
  activePerson,
  loggedInPerson,
  isParentActor,
  readOnly,
  viewAs,
  sections,
  parentBoughtMap,
  claims,
  surprises = [],
}: {
  activePerson: FamilyPersonProfile;
  loggedInPerson: string;
  isParentActor: boolean;
  readOnly: boolean;
  viewAs: string;
  sections: GiftSection[];
  parentBoughtMap: Record<string, string>;
  claims: Record<string, PublicGiftClaim>;
  surprises?: SurpriseGiftItem[];
}) {
  const viewerName = loggedInPerson || activePerson.name;
  const blocked = readOnly || Boolean(viewAs) || !loggedInPerson;

  const grouped = useMemo(() => {
    const mine: Array<{
      person: string;
      items: Array<{ id: string; idea: string; price?: string; note?: string; kind: 'wishlist' | 'surprise' }>;
    }> = [];
    const others: Array<{
      person: string;
      items: Array<{ id: string; idea: string; by: string; price?: string; note?: string; kind: 'wishlist' | 'surprise' }>;
    }> = [];

    if (blocked) return { mine, others };

    const myNameLower = viewerName.trim().toLowerCase();

    for (const sec of sections) {
      if (sec.person === viewerName) continue; // Strict No-Peeking!

      const myItems: typeof mine[number]['items'] = [];
      const otherItems: typeof others[number]['items'] = [];

      for (const it of sec.items) {
        const cl = claims[sanitizeGiftId(it.id)];
        const boughtVal = isParentActor ? parentBoughtMap[it.id] || '' : '';
        const isBought = Boolean(boughtVal);
        const isClaimed = Boolean(cl?.claimed);
        if (!isBought && !isClaimed) continue;

        const byRaw = cl?.claimedBy || boughtVal.replace(/^✔\s*\(?|\)?$/g, '').trim() || 'Family';
        const byLower = byRaw.toLowerCase();
        const isMine =
          byLower === myNameLower ||
          byLower.includes(myNameLower) ||
          boughtVal.toLowerCase().includes(myNameLower);

        if (isMine) {
          myItems.push({ id: it.id, idea: it.idea, price: it.price, kind: 'wishlist' });
        } else {
          otherItems.push({ id: it.id, idea: it.idea, by: byRaw, price: it.price, kind: 'wishlist' });
        }
      }

      for (const sg of surprises) {
        if (sg.forPerson !== sec.person) continue;
        const byRaw = sg.claimedBy || 'Relative';
        const isMine = byRaw.toLowerCase().includes(myNameLower);
        if (isMine) {
          myItems.push({ id: sg.giftId, idea: sg.idea, note: sg.notes, kind: 'surprise' });
        } else {
          otherItems.push({ id: sg.giftId, idea: sg.idea, by: byRaw, note: sg.notes, kind: 'surprise' });
        }
      }

      if (myItems.length) mine.push({ person: sec.person, items: myItems });
      if (otherItems.length) others.push({ person: sec.person, items: otherItems });
    }

    return { mine, others };
  }, [blocked, viewerName, sections, claims, parentBoughtMap, isParentActor, surprises]);

  if (blocked) {
    return (
      <div className="p-5 rounded-2xl bg-white border border-[#95d5b2] text-xs text-[#52796f]">
        🔒 Switch back to your own signed-in profile to view your shopping list with No-Peeking protection.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-2xl bg-white border border-[#95d5b2] space-y-2">
        <h2 className="font-atlas text-lg font-bold text-[#1b4332]">
          🛍️ What {viewerName} Has Gotten
        </h2>
        <p className="text-[11px] text-[#40916c]">
          🤫 No-Peeking active: everything bought or reserved for <strong>{viewerName}</strong> is hidden here.
        </p>

        {!grouped.mine.length ? (
          <p className="text-xs text-[#52796f] pt-1">
            You haven’t marked any gifts as bought or reserved yet.
          </p>
        ) : (
          <div className="space-y-3 pt-1">
            {grouped.mine.map((grp) => {
              const pObj = FAMILY_PEOPLE.find((p) => p.name === grp.person);
              return (
                <div key={grp.person} className="p-3 rounded-xl bg-[#f4fbf6] border border-[#dcefe2] space-y-1.5">
                  <div className="flex items-center justify-between">
                    {pObj ? <PersonChip person={pObj} /> : <strong className="text-xs">{grp.person}</strong>}
                    <span className="text-[10px] font-bold text-[#2d6a4f]">{grp.items.length} item(s)</span>
                  </div>
                  <ul className="space-y-1 text-xs">
                    {grp.items.map((it) => (
                      <li key={it.id} className="flex flex-wrap items-center gap-1.5 text-[#1b4332]">
                        <span>{it.kind === 'surprise' ? '🎁' : '✔'}</span>
                        <span className="font-semibold">{it.idea}</span>
                        {it.price && <span className="text-[10px] text-[#40916c]">· {it.price}</span>}
                        {it.kind === 'surprise' && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-bold">
                            Off-list
                          </span>
                        )}
                        {it.note && <span className="text-[10px] text-[#52796f]">({it.note})</span>}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="p-4 rounded-2xl bg-white border border-[#95d5b2] space-y-2">
        <h3 className="font-atlas text-base font-bold text-[#1b4332]">
          👀 What Everyone Else Has Gotten (Hidden from Recipients)
        </h3>
        {!grouped.others.length ? (
          <p className="text-xs text-[#52796f]">No other reservations yet.</p>
        ) : (
          <div className="space-y-3 pt-1">
            {grouped.others.map((grp) => {
              const pObj = FAMILY_PEOPLE.find((p) => p.name === grp.person);
              return (
                <div key={grp.person} className="p-3 rounded-xl bg-[#f8fcf9] border border-[#dcefe2] space-y-1.5">
                  <div className="flex items-center justify-between">
                    {pObj ? <PersonChip person={pObj} /> : <strong className="text-xs">{grp.person}</strong>}
                    <span className="text-[10px] text-[#52796f]">{grp.items.length} reserved</span>
                  </div>
                  <ul className="space-y-1 text-xs">
                    {grp.items.map((it) => (
                      <li key={it.id} className="flex flex-wrap items-center gap-1.5 text-[#1b4332]">
                        <span>{it.kind === 'surprise' ? '🎁' : '✔'}</span>
                        <span className="font-semibold">{it.idea}</span>
                        <span className="text-[10px] font-bold text-[#1d4ed8]">({it.by})</span>
                        {it.kind === 'surprise' && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-bold">
                            Off-list
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// 3. LINKS & HOUSEHOLD INFO TABS
export function FamilyLinksTab({ groups }: { groups: LinkGroup[] }) {
  return (
    <div className="space-y-3">
      <div className="p-4 rounded-2xl bg-white border border-[#95d5b2]">
        <h2 className="font-atlas text-lg font-bold text-[#1b4332]">🔗 Family Links &amp; Games</h2>
      </div>
      {groups.map((g) => (
        <div key={g.title} className="p-4 rounded-2xl bg-white border border-[#95d5b2] space-y-2">
          <div className="font-bold text-sm text-[#1b4332]">{g.title}</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            {g.links.map((lk, idx) => (
              <div key={idx} className="p-2.5 rounded-xl bg-[#f4fbf6] border border-[#dcefe2]">
                {lk.url ? (
                  <a
                    href={lk.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold text-[#1d4ed8] underline"
                  >
                    {lk.name} ↗
                  </a>
                ) : (
                  <div className="font-bold text-[#1b4332]">{lk.name}</div>
                )}
                {lk.notes && <div className="text-[11px] text-[#52796f] mt-0.5">{lk.notes}</div>}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function FamilyInfoTab({ data }: { data: HouseholdAnnouncementsDoc }) {
  return (
    <div className="space-y-3 text-xs">
      <div className="p-4 rounded-2xl bg-white border border-[#95d5b2]">
        <h2 className="font-atlas text-lg font-bold text-[#1b4332]">📌 Household Info &amp; Contacts</h2>
      </div>
      {data.rules.length > 0 && (
        <div className="p-4 rounded-2xl bg-white border border-[#95d5b2] space-y-1.5">
          <div className="font-bold text-sm text-[#1b4332]">House Rules &amp; Routines</div>
          <ul className="list-disc pl-5 space-y-1 text-[#26382c]">
            {data.rules.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        </div>
      )}
      {data.info.length > 0 && (
        <div className="p-4 rounded-2xl bg-white border border-[#95d5b2] space-y-1.5">
          <div className="font-bold text-sm text-[#1b4332]">Quick Reference</div>
          {data.info.map((inf, i) => (
            <div key={i} className="p-2 rounded-lg bg-[#f4fbf6]">
              <strong>{inf.item}:</strong> {inf.details}
            </div>
          ))}
        </div>
      )}
      {data.contacts.length > 0 && (
        <div className="p-4 rounded-2xl bg-white border border-[#95d5b2] space-y-1.5">
          <div className="font-bold text-sm text-[#1b4332]">Important Contacts</div>
          {data.contacts.map((c, i) => (
            <div key={i} className="p-2 rounded-lg bg-[#f4fbf6] flex flex-wrap justify-between gap-2">
              <div>
                <strong>{c.name}</strong> {c.notes ? `— ${c.notes}` : ''}
              </div>
              {c.phone && (
                <a href={`tel:${c.phone}`} className="underline text-[#1d4ed8] font-semibold">
                  {c.phone}
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
