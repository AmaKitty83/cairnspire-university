import { useEffect, useRef, useState } from 'react';
import {
  saveDeptInbox,
  subscribeDeptInbox,
  type DeptChatMessage,
  type DeptInboxDoc,
} from '../../services/deptInboxService';
import { DEPARTMENT_ROSTERS } from '../../data/departmentRosters';

interface StudioCommsViewProps {
  canEdit: boolean;
  userEmail: string;
  prefillMessage?: string | null;
  onClearPrefill?: () => void;
}

export function StudioCommsView({
  canEdit,
  userEmail,
  prefillMessage,
  onClearPrefill,
}: StudioCommsViewProps) {
  const [inbox, setInbox] = useState<DeptInboxDoc>({
    deptId: 'social-media',
    defaultRouting: 'local_5090',
    directives: [],
    chatMessages: [],
    huddleLogs: [],
  });
  const [subTab, setSubTab] = useState<'chat' | 'huddles' | 'directives'>('chat');
  const [msgText, setMsgText] = useState('');
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  function compressChatImage(file: File) {
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 768;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        setAttachedImage(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  }

  const roster = DEPARTMENT_ROSTERS['social-media'];

  useEffect(() => {
    const unsub = subscribeDeptInbox('social-media', setInbox);
    return () => unsub();
  }, []);

  useEffect(() => {
    if (prefillMessage) {
      setMsgText(prefillMessage);
      setSubTab('chat');
      onClearPrefill?.();
    }
  }, [prefillMessage]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [inbox.chatMessages.length, subTab]);

  async function handleSend(e?: React.FormEvent) {
    e?.preventDefault();
    if (!canEdit || (!msgText.trim() && !attachedImage) || sending) return;
    setSending(true);
    try {
      const msg: DeptChatMessage = {
        id: `msg_${Date.now().toString(36)}`,
        sender: 'chancellor',
        senderName: 'Executive Producer (Amarette)',
        senderRole: 'Director',
        text: msgText.trim() || 'Please review this attached image.',
        ...(attachedImage ? { imageUrl: attachedImage } : {}),
        createdAtIso: new Date().toISOString(),
        routing: 'local_5090',
        status: 'pending',
      };
      await saveDeptInbox(
        'social-media',
        { ...inbox, chatMessages: [...inbox.chatMessages, msg] },
        userEmail
      );
      setMsgText('');
      setAttachedImage(null);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="flex flex-col lg:flex-row h-full min-h-0 gap-4">
      {/* Main Comms Pane */}
      <section className="flex-1 min-w-0 bg-[#161922] border border-white/10 rounded-xl flex flex-col overflow-hidden">
        <div className="px-4 py-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 bg-[#1B1F2B]/70">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSubTab('chat')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer border ${
                subTab === 'chat'
                  ? 'bg-rose-500/20 border-rose-400/50 text-rose-200'
                  : 'bg-[#0F1117] border-white/10 text-slate-400 hover:text-white'
              }`}
            >
              💬 Live Chat with Faye ({inbox.chatMessages.length})
            </button>
            <button
              onClick={() => setSubTab('huddles')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer border ${
                subTab === 'huddles'
                  ? 'bg-rose-500/20 border-rose-400/50 text-rose-200'
                  : 'bg-[#0F1117] border-white/10 text-slate-400 hover:text-white'
              }`}
            >
              🗣️ Team Huddle Log ({inbox.huddleLogs.length})
            </button>
            <button
              onClick={() => setSubTab('directives')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer border ${
                subTab === 'directives'
                  ? 'bg-rose-500/20 border-rose-400/50 text-rose-200'
                  : 'bg-[#0F1117] border-white/10 text-slate-400 hover:text-white'
              }`}
            >
              📋 Directives ({inbox.directives.length})
            </button>
          </div>
          <span className="text-[11px] text-emerald-300 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Live Bridge Active (RTX 5090 / Cloud)
          </span>
        </div>

        {subTab === 'chat' && (
          <>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {inbox.chatMessages.length === 0 && (
                <div className="text-center py-12 text-xs text-slate-400">
                  Start a conversation with <strong>Faye (Showrunner)</strong>. She coordinates all 4
                  divisions and runs parallel team huddles!
                </div>
              )}
              {inbox.chatMessages.map((m) => {
                const isDirector = m.sender === 'chancellor';
                return (
                  <div
                    key={m.id}
                    className={`flex flex-col ${isDirector ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 border text-xs leading-relaxed ${
                        isDirector
                          ? 'bg-rose-500/20 border-rose-400/40 text-white rounded-br-sm'
                          : 'bg-[#0F1117] border-white/10 text-slate-100 rounded-bl-sm'
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1 text-[10px] text-slate-400">
                        <span className="font-bold text-slate-200">{m.senderName}</span>
                        {m.senderRole && <span>• {m.senderRole}</span>}
                        {m.status === 'pending' && (
                          <span className="text-amber-300 animate-pulse">⏳ Faye is thinking...</span>
                        )}
                      </div>
                      {m.imageUrl && (
                        <img
                          src={m.imageUrl}
                          alt="Attached"
                          className="mb-2 max-h-60 rounded-xl border border-white/15 object-contain bg-black/40"
                        />
                      )}
                      <div className="whitespace-pre-wrap">{m.text}</div>
                    </div>
                  </div>
                );
              })}
              <div ref={chatEndRef} />
            </div>

            {canEdit && (
              <form
                onSubmit={handleSend}
                className="p-3 border-t border-white/10 bg-[#0F1117] flex flex-col gap-2"
              >
                {attachedImage && (
                  <div className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl bg-[#161922] border border-rose-400/35 w-fit">
                    <img
                      src={attachedImage}
                      alt="Attachment preview"
                      className="w-12 h-12 rounded-lg object-cover border border-white/10"
                    />
                    <span className="text-[11px] text-slate-300">Image attached for Faye</span>
                    <button
                      type="button"
                      onClick={() => setAttachedImage(null)}
                      className="px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/20 text-[10px] text-white cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>
                )}
                <div className="flex gap-2 items-end">
                  <label
                    title="Attach image for Faye to see"
                    className="px-3 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs text-slate-200 cursor-pointer shrink-0"
                  >
                    🖼️
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) compressChatImage(f);
                        e.target.value = '';
                      }}
                    />
                  </label>
                  <textarea
                    rows={2}
                    value={msgText}
                    onChange={(e) => setMsgText(e.target.value)}
                    onPaste={(e) => {
                      const item = Array.from(e.clipboardData?.items || []).find((it) =>
                        it.type.startsWith('image/')
                      );
                      const file = item?.getAsFile();
                      if (file) compressChatImage(file);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSend();
                      }
                    }}
                    placeholder="Message Faye (or paste/attach an image)... (Enter to send)"
                    className="flex-1 px-3.5 py-2 rounded-xl bg-[#161922] border border-white/15 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-rose-400/60 resize-none"
                  />
                  <button
                    type="submit"
                    disabled={sending || (!msgText.trim() && !attachedImage)}
                    className="px-4 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 disabled:opacity-40 text-white text-xs font-bold cursor-pointer shrink-0"
                  >
                    {sending ? 'Sending...' : 'Send ➤'}
                  </button>
                </div>
              </form>
            )}
          </>
        )}

        {subTab === 'huddles' && (
          <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
            {inbox.huddleLogs.map((h) => (
              <div
                key={h.id}
                className="p-3.5 rounded-xl bg-[#0F1117] border border-white/10 space-y-1.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold text-rose-300">
                    {h.speakerName}{' '}
                    <span className="text-slate-400 font-normal">({h.speakerRole})</span>
                    {h.targetName && (
                      <span className="text-slate-400 font-normal"> → {h.targetName}</span>
                    )}
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-white/5 text-slate-300">
                    {h.topic}
                  </span>
                </div>
                <p className="text-xs text-slate-200 whitespace-pre-wrap leading-relaxed">
                  {h.message}
                </p>
                {h.actionTaken && (
                  <div className="text-[11px] text-emerald-300 pt-1">✓ {h.actionTaken}</div>
                )}
              </div>
            ))}
            {inbox.huddleLogs.length === 0 && (
              <div className="text-center py-12 text-xs text-slate-500">
                No team huddle entries yet.
              </div>
            )}
          </div>
        )}

        {subTab === 'directives' && (
          <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
            {inbox.directives.map((d) => (
              <div
                key={d.id}
                className="p-3.5 rounded-xl bg-[#0F1117] border border-white/10 space-y-1"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-white">{d.from}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-200">
                    {d.status}
                  </span>
                </div>
                <p className="text-xs text-slate-300 whitespace-pre-wrap">{d.message}</p>
              </div>
            ))}
            {inbox.directives.length === 0 && (
              <div className="text-center py-12 text-xs text-slate-500">
                No standing directives logged yet.
              </div>
            )}
          </div>
        )}
      </section>

      {/* Right 9-Agent / 4-Division Team Panel */}
      <aside className="w-full lg:w-80 shrink-0 bg-[#161922] border border-white/10 rounded-xl flex flex-col overflow-hidden">
        <div className="p-3.5 border-b border-white/10 bg-[#1B1F2B]/70">
          <div className="text-xs font-bold uppercase tracking-wider text-rose-300">
            9-Agent Studio Team
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            Click any specialist to draft a brief to Faye.
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
          {(roster || []).map((m) => (
            <button
              key={m.id}
              onClick={() => {
                setSubTab('chat');
                setMsgText(`Faye, please loop in ${m.defaultName || m.roleTitle} (${m.roleTitle}) on: `);
              }}
              className="w-full text-left p-2.5 rounded-xl bg-[#0F1117] hover:bg-[#1E2330] border border-white/10 hover:border-rose-400/40 transition cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-white">{m.defaultName || m.roleTitle}</span>
                {m.isRep && (
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-rose-500/25 text-rose-200 font-bold">
                    SHOWRUNNER
                  </span>
                )}
              </div>
              <div className="text-[11px] text-rose-300/90 mt-0.5">{m.roleTitle}</div>
              <div className="text-[10px] text-slate-400 mt-1 line-clamp-2">{m.mandate}</div>
            </button>
          ))}
        </div>
      </aside>
    </div>
  );
}
