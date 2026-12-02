import { useEffect, useState } from 'react';
import { DEPARTMENT_ROSTERS } from '../../data/departmentRosters';
import type { CampusRole } from '../../firebase';
import {
  getDefaultRoutingForDept,
  saveDeptInbox,
  subscribeDeptInbox,
  type DelegatedSubTask,
  type DepartmentDirective,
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

const STATUS_BADGE: Record<DirectiveStatus, string> = {
  'Queued for Dept. Head': 'bg-amber-100 text-amber-900 border-amber-400',
  Delegated: 'bg-sky-100 text-sky-900 border-sky-400',
  'In Progress': 'bg-indigo-100 text-indigo-900 border-indigo-400',
  'Ready for Review': 'bg-emerald-100 text-emerald-900 border-emerald-400',
  Completed: 'bg-stone-200 text-stone-800 border-stone-400',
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
  const [inbox, setInbox] = useState<DeptInboxDoc>({
    deptId,
    defaultRouting: getDefaultRoutingForDept(deptId),
    directives: [],
  });
  const [draftMsg, setDraftMsg] = useState('');
  const [routing, setRouting] = useState<DirectiveRouting>(getDefaultRoutingForDept(deptId));
  const [sending, setSending] = useState(false);
  const [sentFlash, setSentFlash] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  // Quick delegate sub-task state per directive
  const [delegatingId, setDelegatingId] = useState<string | null>(null);
  const [subAssigneeIdx, setSubAssigneeIdx] = useState(0);
  const [subTaskText, setSubTaskText] = useState('');

  useEffect(() => {
    setRouting(getDefaultRoutingForDept(deptId));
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

  const openCount = inbox.directives.filter((d) => d.status !== 'Completed').length;

  return (
    <div className="rounded-xl bg-[#fffaf0] border-2 border-[#b08647] overflow-hidden shadow-sm">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full px-3 py-2.5 bg-[#f2e2c2] hover:bg-[#ebd5ac] flex items-center justify-between gap-2 text-left cursor-pointer"
      >
        <div className="min-w-0">
          <div className="text-xs font-bold text-[#3b220e] flex items-center gap-1.5 flex-wrap">
            <span>📬 Direct Line to {resolvedHeadName}</span>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/80 border border-[#b08647] text-[#5c3918]">
              {resolvedHeadRole}
            </span>
            {openCount > 0 && (
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-amber-600 text-white">
                {openCount} open
              </span>
            )}
          </div>
          <div className="text-[11px] text-[#6a441f]">
            Share ideas or instructions directly with {resolvedHeadName} to delegate across {deptName}.
          </div>
        </div>
        <span className="text-xs font-bold text-[#5c3918] shrink-0">
          {expanded ? 'Hide ▲' : 'Message ▼'}
        </span>
      </button>

      {expanded && (
        <div className="p-3 space-y-3 text-xs">
          {errMsg && (
            <div className="p-2 rounded-lg bg-red-100 border border-red-300 text-red-900">
              {errMsg}
            </div>
          )}

          {canWrite ? (
            <div className="space-y-2">
              <textarea
                rows={3}
                value={draftMsg}
                onChange={(e) => setDraftMsg(e.target.value)}
                placeholder={
                  deptId === 'social-media'
                    ? `Message ${resolvedHeadName} with your persona concepts, tone, themes, or campaign direction (routes to Local RTX 5090 by default)...`
                    : `Tell ${resolvedHeadName} what you want ${deptName} to work on or delegate...`
                }
                className="w-full px-2.5 py-2 rounded-lg bg-white border border-[#b08647] text-xs text-[#2b1a0c] focus:outline-none focus:ring-2 focus:ring-[#a87e45]"
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[11px] font-semibold text-[#5c3918]">Route to:</span>
                  <button
                    type="button"
                    onClick={() => setRouting('local_5090')}
                    className={`px-2 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                      routing === 'local_5090'
                        ? 'bg-emerald-800 text-emerald-50 border-emerald-900'
                        : 'bg-white text-[#4a2b0f] border-[#cfa96e]'
                    }`}
                  >
                    🖥️ Local RTX 5090 (Ollama / ComfyUI)
                  </button>
                  <button
                    type="button"
                    onClick={() => setRouting('campus_standard')}
                    className={`px-2 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                      routing === 'campus_standard'
                        ? 'bg-[#362316] text-[#fbe8b5] border-[#362316]'
                        : 'bg-white text-[#4a2b0f] border-[#cfa96e]'
                    }`}
                  >
                    🏛️ Campus Standard
                  </button>
                </div>

                <button
                  type="button"
                  disabled={sending || !draftMsg.trim()}
                  onClick={() => void handleSendDirective()}
                  className="px-3 py-1.5 rounded-lg bg-[#6b4423] hover:bg-[#7d512b] text-[#fbe8b5] font-bold cursor-pointer disabled:opacity-50"
                >
                  {sending ? 'Sending…' : sentFlash ? 'Sent to Dept. Head ✓' : `Send to ${resolvedHeadName}`}
                </button>
              </div>

              <div className="text-[10px] text-[#6d4c2a] bg-[#f7ead0]/70 px-2.5 py-1.5 rounded-lg border border-[#d9be8d]">
                {routing === 'local_5090' ? (
                  <>
                    <strong>🖥️ Local RTX 5090 Routing:</strong> Queued for your private local models on{' '}
                    <code>oracle</code> (zero cloud credits, full local creative control).{' '}
                  </>
                ) : null}
                <strong>Article II Guardrail:</strong> {resolvedHeadName} delegates &amp; stages drafts
                internally — zero public posting or spending without a Chancellor <strong>!</strong> Permit.
              </div>
            </div>
          ) : (
            <div className="text-[11px] text-[#6a441f]">
              Read-only view of {resolvedHeadName}&rsquo;s department directive queue.
            </div>
          )}

          {/* Directive Thread */}
          <div className="space-y-2 max-h-64 overflow-y-auto pr-0.5">
            {inbox.directives.length === 0 ? (
              <div className="text-[11px] italic text-[#7a5a36] py-1">
                No directives sent to {resolvedHeadName} yet. Type a message above to start delegating!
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
                      <span
                        className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full border ${
                          d.routing === 'local_5090'
                            ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                            : 'bg-stone-100 text-stone-700 border-stone-300'
                        }`}
                      >
                        {d.routing === 'local_5090' ? '🖥️ Local RTX 5090' : '🏛️ Campus'}
                      </span>
                    </div>

                    {canWrite ? (
                      <select
                        value={d.status}
                        onChange={(e) => void handleStatusChange(d.id, e.target.value as DirectiveStatus)}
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

                  {/* Delegated sub-tasks */}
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
  );
}
