import { useEffect, useRef, useState } from 'react';
import { DEPARTMENT_ROSTERS } from '../../data/departmentRosters';
import type { CampusRole } from '../../firebase';
import {
  getDefaultRoutingForDept,
  saveDeptInbox,
  subscribeDeptInbox,
  type DelegatedSubTask,
  type DepartmentDirective,
  type DeptChatMessage,
  type DeptInboxDoc,
  type DirectiveRouting,
  type DirectiveStatus,
} from '../../services/deptInboxService';

interface DepartmentHeadInboxProps {
  deptId: string;
  deptName: string;
  headDisplayName?: string;
  headRoleTitle?: string;
  role: CampusRole;
  userEmail: string;
  defaultExpanded?: boolean;
}

type InboxTab = 'chat' | 'huddle' | 'directives';

const STATUS_BADGE: Record<DirectiveStatus, string> = {
  'Queued for Dept. Head': 'bg-amber-100 text-amber-900 border-amber-400',
  Delegated: 'bg-sky-100 text-sky-900 border-sky-400',
  'In Progress': 'bg-indigo-100 text-indigo-900 border-indigo-400',
  'Ready for Review': 'bg-emerald-100 text-emerald-900 border-emerald-400',
  Completed: 'bg-stone-200 text-stone-800 border-stone-400',
};

const HUDDLE_BADGE: Record<string, string> = {
  discussing: 'bg-sky-100 text-sky-900 border-sky-300',
  delegated: 'bg-indigo-100 text-indigo-900 border-indigo-300',
  completed: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  needs_permit: 'bg-amber-100 text-amber-900 border-amber-400',
};

export function DepartmentHeadInbox({
  deptId,
  deptName,
  headDisplayName,
  headRoleTitle,
  role,
  userEmail,
  defaultExpanded = false,
}: DepartmentHeadInboxProps) {
  const canWrite = role === 'chancellor' || role === 'university';
  const roster = DEPARTMENT_ROSTERS[deptId] || [];
  const repAgent = roster.find((a) => a.isRep) || roster[0];
  const resolvedHeadName = headDisplayName?.trim() || repAgent?.defaultName || 'Department Head';
  const resolvedHeadRole = headRoleTitle || repAgent?.roleTitle || 'Department Head';

  const [expanded, setExpanded] = useState(defaultExpanded);
  const [activeTab, setActiveTab] = useState<InboxTab>('chat');
  const [inbox, setInbox] = useState<DeptInboxDoc>({
    deptId,
    defaultRouting: getDefaultRoutingForDept(deptId),
    directives: [],
    chatMessages: [],
    huddleLogs: [],
  });
  const [chatInput, setChatInput] = useState('');
  const [draftMsg, setDraftMsg] = useState('');
  const [routing, setRouting] = useState<DirectiveRouting>(getDefaultRoutingForDept(deptId));
  const [sending, setSending] = useState(false);
  const [sentFlash, setSentFlash] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Quick delegate sub-task state per directive
  const [delegatingId, setDelegatingId] = useState<string | null>(null);
  const [subAssigneeIdx, setSubAssigneeIdx] = useState(0);
  const [subTaskText, setSubTaskText] = useState('');

  useEffect(() => {
    setRouting(getDefaultRoutingForDept(deptId));
    setChatInput('');
    setDraftMsg('');
    setErrMsg(null);
    return subscribeDeptInbox(
      deptId,
      (docData) => {
        setInbox(docData);
      },
      (err) => setErrMsg(err.message)
    );
  }, [deptId]);

  useEffect(() => {
    if (expanded && activeTab === 'chat') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [inbox.chatMessages.length, expanded, activeTab]);

  async function handleSendChat() {
    if (!canWrite || !chatInput.trim()) return;
    setSending(true);
    setErrMsg(null);
    try {
      const msg: DeptChatMessage = {
        id: `msg_${Date.now().toString(36)}`,
        sender: 'chancellor',
        senderName: role === 'chancellor' ? 'Chancellor Amarette' : 'Ray (University)',
        senderRole: role === 'chancellor' ? 'Chancellor' : 'University',
        text: chatInput.trim(),
        createdAtIso: new Date().toISOString(),
        routing,
        status: 'pending',
      };
      const next: DeptInboxDoc = {
        ...inbox,
        deptId,
        defaultRouting: routing,
        chatMessages: [...inbox.chatMessages, msg],
      };
      await saveDeptInbox(deptId, next, userEmail);
      setChatInput('');
      setExpanded(true);
    } catch (e: unknown) {
      setErrMsg(e instanceof Error ? e.message : 'Could not send chat message.');
    } finally {
      setSending(false);
    }
  }

  async function handleSendDirective() {
    if (!canWrite || !draftMsg.trim()) return;
    setSending(true);
    setErrMsg(null);
    try {
      const entry: DepartmentDirective = {
        id: `dir_${Date.now().toString(36)}`,
        from: role === 'chancellor' ? 'Chancellor Amarette' : 'Ray (University)',
        message: draftMsg.trim(),
        routing,
        status: 'Queued for Dept. Head',
        createdAtIso: new Date().toISOString(),
        delegatedTasks: [],
      };
      const next: DeptInboxDoc = {
        ...inbox,
        deptId,
        defaultRouting: routing,
        directives: [entry, ...inbox.directives],
      };
      await saveDeptInbox(deptId, next, userEmail);
      setDraftMsg('');
      setExpanded(true);
      setSentFlash(true);
      setTimeout(() => setSentFlash(false), 1800);
    } catch (e: unknown) {
      setErrMsg(e instanceof Error ? e.message : 'Could not send directive.');
    } finally {
      setSending(false);
    }
  }

  async function handleStatusChange(directiveId: string, status: DirectiveStatus) {
    if (!canWrite) return;
    const next: DeptInboxDoc = {
      ...inbox,
      directives: inbox.directives.map((d) => (d.id === directiveId ? { ...d, status } : d)),
    };
    await saveDeptInbox(deptId, next, userEmail);
  }

  async function handleAddDelegatedTask(directiveId: string) {
    if (!canWrite || !subTaskText.trim()) return;
    const picked = roster[subAssigneeIdx] || repAgent;
    const newSub: DelegatedSubTask = {
      id: `sub_${Date.now().toString(36)}`,
      assigneeName: picked?.defaultName || resolvedHeadName,
      assigneeRole: picked?.roleTitle || resolvedHeadRole,
      task: subTaskText.trim(),
      status: 'Queued',
    };
    const next: DeptInboxDoc = {
      ...inbox,
      directives: inbox.directives.map((d) =>
        d.id === directiveId
          ? {
              ...d,
              status: d.status === 'Queued for Dept. Head' ? 'Delegated' : d.status,
              delegatedTasks: [...(d.delegatedTasks || []), newSub],
            }
          : d
      ),
    };
    await saveDeptInbox(deptId, next, userEmail);
    setSubTaskText('');
    setDelegatingId(null);
  }

  async function handleToggleSubTask(directiveId: string, subId: string) {
    if (!canWrite) return;
    const cycle: Record<DelegatedSubTask['status'], DelegatedSubTask['status']> = {
      Queued: 'In Progress',
      'In Progress': 'Done',
      Done: 'Queued',
    };
    const next: DeptInboxDoc = {
      ...inbox,
      directives: inbox.directives.map((d) =>
        d.id === directiveId
          ? {
              ...d,
              delegatedTasks: (d.delegatedTasks || []).map((t) =>
                t.id === subId ? { ...t, status: cycle[t.status] } : t
              ),
            }
          : d
      ),
    };
    await saveDeptInbox(deptId, next, userEmail);
  }

  const pendingChatCount = inbox.chatMessages.filter(
    (m) => m.sender === 'chancellor' && m.status === 'pending'
  ).length;
  const openDirCount = inbox.directives.filter((d) => d.status !== 'Completed').length;

  return (
    <div className="rounded-xl bg-[#fffaf0] border-2 border-[#b08647] overflow-hidden shadow-sm">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full px-3 py-2.5 bg-[#f2e2c2] hover:bg-[#ebd5ac] flex items-center justify-between gap-2 text-left cursor-pointer"
      >
        <div className="min-w-0">
          <div className="text-xs font-bold text-[#3b220e] flex items-center gap-1.5 flex-wrap">
            <span>💬 Direct Line &amp; Huddle — {resolvedHeadName}</span>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/80 border border-[#b08647] text-[#5c3918]">
              {resolvedHeadRole}
            </span>
            {inbox.huddleLogs.length > 0 && (
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-indigo-700 text-white">
                🗣️ {inbox.huddleLogs.length} huddle
              </span>
            )}
            {openDirCount > 0 && (
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-amber-600 text-white">
                {openDirCount} open
              </span>
            )}
          </div>
          <div className="text-[11px] text-[#6a441f]">
            Chat live with {resolvedHeadName}, watch internal {deptName} agent huddles, or queue directives.
          </div>
        </div>
        <span className="text-xs font-bold text-[#5c3918] shrink-0">
          {expanded ? 'Hide ▲' : 'Open ▼'}
        </span>
      </button>

      {expanded && (
        <div className="p-3 space-y-3 text-xs">
          {errMsg && (
            <div className="p-2 rounded-lg bg-red-100 border border-red-300 text-red-900">
              {errMsg}
            </div>
          )}

          {/* 3 Sub-Tabs: Live Chat | Department Huddle Log | Directives */}
          <div className="flex flex-wrap gap-1.5 border-b border-[#d9be8d] pb-2">
            <button
              type="button"
              onClick={() => setActiveTab('chat')}
              className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                activeTab === 'chat'
                  ? 'bg-[#362316] text-[#fbe8b5]'
                  : 'bg-[#f4e4c1] text-[#4a2b0f]'
              }`}
            >
              💬 Live Chat ({inbox.chatMessages.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('huddle')}
              className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                activeTab === 'huddle'
                  ? 'bg-[#362316] text-[#fbe8b5]'
                  : 'bg-[#f4e4c1] text-[#4a2b0f]'
              }`}
            >
              🗣️ Department Huddle Log ({inbox.huddleLogs.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('directives')}
              className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                activeTab === 'directives'
                  ? 'bg-[#362316] text-[#fbe8b5]'
                  : 'bg-[#f4e4c1] text-[#4a2b0f]'
              }`}
            >
              📋 Directives ({inbox.directives.length})
            </button>
          </div>

          {/* TAB 1: LIVE CHAT WITH DEPT HEAD */}
          {activeTab === 'chat' && (
            <div className="space-y-2.5">
              <div className="max-h-64 overflow-y-auto space-y-2 p-2 rounded-xl bg-[#faf3e3] border border-[#dec494]">
                {inbox.chatMessages.length === 0 ? (
                  <div className="text-[11px] italic text-[#7a5a36] text-center py-4">
                    Start a live conversation with <strong>{resolvedHeadName}</strong> below! When
                    your desktop Live Bridge is running, {resolvedHeadName} replies in seconds and
                    can huddle with {deptName}&rsquo;s team immediately.
                  </div>
                ) : (
                  inbox.chatMessages.map((m) => {
                    const isUser = m.sender === 'chancellor';
                    return (
                      <div
                        key={m.id}
                        className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[88%] rounded-xl px-3 py-2 border space-y-1 ${
                            isUser
                              ? 'bg-[#362316] text-[#fbe8b5] border-[#6b4423]'
                              : m.sender === 'system'
                                ? 'bg-amber-50 text-amber-950 border-amber-300'
                                : 'bg-white text-[#2b1a0c] border-[#cfa96e]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-[10px] opacity-80">
                            <span className="font-bold">
                              {m.senderName}
                              {m.senderRole ? ` · ${m.senderRole}` : ''}
                            </span>
                            <span>
                              {new Date(m.createdAtIso).toLocaleTimeString([], {
                                hour: 'numeric',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                          <p className="whitespace-pre-wrap leading-relaxed text-xs">{m.text}</p>
                          {m.status === 'pending' && (
                            <div className="text-[10px] text-amber-300 font-semibold">
                              ⏳ Waiting for {resolvedHeadName} (Live Bridge)…
                            </div>
                          )}
                          {m.status === 'needs_antigravity' && (
                            <div className="text-[10px] font-bold text-indigo-800 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                              🛠️ Flagged for Antigravity Code/UI Build
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={chatEndRef} />
              </div>

              {pendingChatCount > 0 && (
                <div className="text-[10px] text-amber-900 bg-amber-50 border border-amber-300 px-2.5 py-1.5 rounded-lg">
                  ⏳ <strong>{resolvedHeadName}</strong> has {pendingChatCount} waiting message
                  {pendingChatCount > 1 ? 's' : ''}. Start <code>scripts/start_campus_bridge.bat</code>{' '}
                  on your desktop for instant automatic replies &amp; agent huddles!
                </div>
              )}

              {canWrite && (
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <textarea
                      rows={2}
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          void handleSendChat();
                        }
                      }}
                      placeholder={`Chat directly with ${resolvedHeadName} (Enter to send, Shift+Enter for new line)...`}
                      className="flex-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#b08647] text-xs text-[#2b1a0c]"
                    />
                    <button
                      type="button"
                      disabled={sending || !chatInput.trim()}
                      onClick={() => void handleSendChat()}
                      className="px-3.5 py-1.5 rounded-lg bg-[#6b4423] hover:bg-[#7d512b] text-[#fbe8b5] font-bold cursor-pointer disabled:opacity-50 shrink-0"
                    >
                      {sending ? '…' : 'Send'}
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#6d4c2a]">
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold">Engine:</span>
                      <button
                        type="button"
                        onClick={() => setRouting('campus_standard')}
                        className={`px-2 py-0.5 rounded border font-semibold cursor-pointer ${
                          routing === 'campus_standard'
                            ? 'bg-[#362316] text-[#fbe8b5] border-[#362316]'
                            : 'bg-white text-[#4a2b0f] border-[#cfa96e]'
                        }`}
                      >
                        🏛️ Campus Bridge
                      </button>
                      <button
                        type="button"
                        onClick={() => setRouting('local_5090')}
                        className={`px-2 py-0.5 rounded border font-semibold cursor-pointer ${
                          routing === 'local_5090'
                            ? 'bg-emerald-800 text-emerald-50 border-emerald-900'
                            : 'bg-white text-[#4a2b0f] border-[#cfa96e]'
                        }`}
                      >
                        🖥️ Local RTX 5090
                      </button>
                    </div>
                    <span>Article II Lock: drafts &amp; huddles only — never posts/buys without ! Permit.</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: VISIBLE DEPARTMENT HUDDLE LOG */}
          {activeTab === 'huddle' && (
            <div className="space-y-2 max-h-72 overflow-y-auto pr-0.5">
              <div className="text-[11px] text-[#5c3918] bg-[#f7ead0] px-2.5 py-1.5 rounded-lg border border-[#d9be8d]">
                <strong>🗣️ Internal {deptName} Huddle Log:</strong> Watch how {resolvedHeadName}{' '}
                delegates your requests to {deptName}&rsquo;s specialists and how they hand off
                completed work in real time.
              </div>
              {inbox.huddleLogs.length === 0 ? (
                <div className="text-[11px] italic text-[#7a5a36] text-center py-4 bg-white rounded-lg border border-[#e3cca3]">
                  No internal agent huddle conversations logged in {deptName} yet. Start a chat with{' '}
                  {resolvedHeadName} to trigger a live team huddle!
                </div>
              ) : (
                inbox.huddleLogs.map((h) => (
                  <div
                    key={h.id}
                    className="p-2.5 rounded-lg bg-white border border-[#d6bc8b] space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="text-[11px] font-bold text-[#362316]">
                        <span>{h.speakerName}</span>{' '}
                        <span className="font-normal text-[#7a5a36]">({h.speakerRole})</span>
                        {h.targetName && (
                          <span className="text-[#6b4423]"> → {h.targetName}</span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        {h.status && (
                          <span
                            className={`px-1.5 py-0.5 rounded-full border text-[10px] font-bold ${
                              HUDDLE_BADGE[h.status] || 'bg-stone-100 text-stone-700'
                            }`}
                          >
                            {h.status}
                          </span>
                        )}
                        <span className="text-[10px] text-[#7a5a36]">
                          {new Date(h.createdAtIso).toLocaleTimeString([], {
                            hour: 'numeric',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    </div>
                    {h.topic && (
                      <div className="text-[10px] font-semibold uppercase tracking-wide text-[#7c5021]">
                        Topic: {h.topic}
                      </div>
                    )}
                    <p className="text-xs text-[#2b1a0c] whitespace-pre-wrap leading-relaxed">
                      {h.message}
                    </p>
                    {h.actionTaken && (
                      <div className="text-[11px] bg-emerald-50 border border-emerald-200 text-emerald-950 px-2 py-1 rounded">
                        <strong>✓ Action Taken:</strong> {h.actionTaken}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {/* TAB 3: FORMAL DIRECTIVES & SUB-TASKS */}
          {activeTab === 'directives' && (
            <div className="space-y-2.5">
              {canWrite && (
                <div className="space-y-2">
                  <textarea
                    rows={2}
                    value={draftMsg}
                    onChange={(e) => setDraftMsg(e.target.value)}
                    placeholder={`File a formal directive for ${resolvedHeadName} to track and delegate...`}
                    className="w-full px-2.5 py-2 rounded-lg bg-white border border-[#b08647] text-xs text-[#2b1a0c]"
                  />
                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={sending || !draftMsg.trim()}
                      onClick={() => void handleSendDirective()}
                      className="px-3 py-1.5 rounded-lg bg-[#6b4423] hover:bg-[#7d512b] text-[#fbe8b5] font-bold cursor-pointer disabled:opacity-50"
                    >
                      {sending ? 'Saving…' : sentFlash ? 'Saved ✓' : `Queue Directive`}
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-2 max-h-64 overflow-y-auto pr-0.5">
                {inbox.directives.length === 0 ? (
                  <div className="text-[11px] italic text-[#7a5a36] py-1">
                    No formal directives queued yet.
                  </div>
                ) : (
                  inbox.directives.map((d) => (
                    <div
                      key={d.id}
                      className="p-2.5 rounded-lg bg-white border border-[#d6bc8b] space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-[#3b220e]">{d.from}</span>
                          <span className="text-[10px] text-[#7a5a36]">
                            {new Date(d.createdAtIso).toLocaleDateString()}
                          </span>
                        </div>
                        {canWrite ? (
                          <select
                            value={d.status}
                            onChange={(e) =>
                              void handleStatusChange(d.id, e.target.value as DirectiveStatus)
                            }
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border cursor-pointer ${STATUS_BADGE[d.status]}`}
                          >
                            <option value="Queued for Dept. Head">Queued for Dept. Head</option>
                            <option value="Delegated">Delegated</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Ready for Review">Ready for Review</option>
                            <option value="Completed">Completed</option>
                          </select>
                        ) : (
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${STATUS_BADGE[d.status]}`}
                          >
                            {d.status}
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-[#2b1a0c] whitespace-pre-wrap leading-relaxed">
                        {d.message}
                      </p>

                      {d.headReply && (
                        <div className="p-2 rounded-lg bg-[#f6ecd7] border border-[#d4b47c] text-[11px] text-[#462c13]">
                          <strong>{resolvedHeadName}:</strong> {d.headReply}
                        </div>
                      )}

                      {(d.delegatedTasks || []).length > 0 && (
                        <div className="pl-2 border-l-2 border-[#cfa96e] space-y-1">
                          {d.delegatedTasks.map((t) => (
                            <div
                              key={t.id}
                              className="flex items-center justify-between gap-2 text-[11px] bg-[#faf4e8] px-2 py-1 rounded"
                            >
                              <span className="text-[#352110]">
                                <strong>{t.assigneeName}</strong>{' '}
                                <span className="text-[#7a5a36]">({t.assigneeRole})</span>: {t.task}
                              </span>
                              <button
                                type="button"
                                disabled={!canWrite}
                                onClick={() => void handleToggleSubTask(d.id, t.id)}
                                className={`px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 cursor-pointer ${
                                  t.status === 'Done'
                                    ? 'bg-emerald-100 text-emerald-900'
                                    : t.status === 'In Progress'
                                      ? 'bg-indigo-100 text-indigo-900'
                                      : 'bg-amber-100 text-amber-900'
                                }`}
                              >
                                {t.status}
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      {canWrite && roster.length > 0 && (
                        <div>
                          {delegatingId === d.id ? (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              <select
                                value={subAssigneeIdx}
                                onChange={(e) => setSubAssigneeIdx(Number(e.target.value))}
                                className="px-2 py-1 rounded border border-[#b08647] bg-white text-[11px]"
                              >
                                {roster.map((ag, idx) => (
                                  <option key={ag.id} value={idx}>
                                    {ag.defaultName} — {ag.roleTitle}
                                  </option>
                                ))}
                              </select>
                              <input
                                type="text"
                                value={subTaskText}
                                onChange={(e) => setSubTaskText(e.target.value)}
                                placeholder="Delegated task..."
                                className="flex-1 min-w-[140px] px-2 py-1 rounded border border-[#b08647] bg-white text-[11px]"
                              />
                              <button
                                type="button"
                                onClick={() => void handleAddDelegatedTask(d.id)}
                                className="px-2 py-1 rounded bg-[#362316] text-[#fbe8b5] text-[11px] font-bold cursor-pointer"
                              >
                                Assign
                              </button>
                              <button
                                type="button"
                                onClick={() => setDelegatingId(null)}
                                className="px-2 py-1 rounded bg-stone-200 text-stone-700 text-[11px] cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setDelegatingId(d.id);
                                setSubAssigneeIdx(0);
                                setSubTaskText('');
                              }}
                              className="text-[10px] font-semibold text-[#7c5021] hover:underline cursor-pointer"
                            >
                              + Delegate sub-task to {deptName} roster
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
