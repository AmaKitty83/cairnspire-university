import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

// Load .env.local without extra packages (never prints secret values)
function loadEnvLocal() {
  const envPath = path.join(ROOT, '.env.local');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const k = line.slice(0, eq).trim();
    const v = line.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    if (k && !(k in process.env)) process.env[k] = v;
  }
}

loadEnvLocal();

const KEY_PATH = path.join(ROOT, 'serviceAccountKey.local.json');
if (!fs.existsSync(KEY_PATH)) {
  console.error('Missing serviceAccountKey.local.json in project root.');
  process.exit(1);
}

const LLM_PROVIDER = (process.env.LLM_PROVIDER || 'gemini').trim().toLowerCase();
const GEMINI_API_KEY = (process.env.GEMINI_API_KEY || '').trim();
const GEMINI_MODEL = (process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim();
const OLLAMA_BASE_URL = (process.env.OLLAMA_BASE_URL || 'http://192.168.1.128:11434').replace(/\/+$/, '');
const OLLAMA_MODEL = (process.env.OLLAMA_MODEL || 'qwen3:30b-a3b').trim();

if (LLM_PROVIDER === 'gemini' && !GEMINI_API_KEY) {
  console.error('Set GEMINI_API_KEY in .env.local (or set LLM_PROVIDER=ollama for local RTX 5090).');
  process.exit(1);
}

initializeApp({
  credential: cert(JSON.parse(fs.readFileSync(KEY_PATH, 'utf8'))),
});
const db = getFirestore();

const DEPT_CONFIG = {
  'game-center': {
    name: 'Game Center',
    head: { name: 'Kip', role: 'Arcade Director (Dept. Head)' },
    team: [
      { name: 'Juno', role: 'Game Designer & Prototyping Lead' },
      { name: 'Toby', role: 'Family Game Night Host' },
      { name: 'Milo', role: 'Strategy, Guides & Lore Archivist' },
    ],
  },
  'social-media': {
    name: 'Social Media',
    head: { name: 'Agency Director', role: 'Social Media Dept. Head' },
    team: [
      { name: 'Persona & Lore Strategist', role: 'Persona Architect' },
      { name: 'Content & Reel Director', role: 'Photo & Reel Scriptwriter' },
      { name: 'Local ComfyUI Prompt Packager', role: 'RTX 5090 Visual Brief Specialist' },
    ],
  },
  'childrens-books': {
    name: "Children's Books",
    head: { name: 'Managing Editor', role: 'Bramblewood Dept. Head' },
    team: [
      { name: 'Story & Localization Lead', role: 'EN/ES Editorial' },
      { name: 'Character Bible Keeper', role: 'Continuity & Art Direction' },
      { name: 'Article VII QA Reviewer', role: 'Child-Safe Quality Assurance' },
    ],
  },
  rd: {
    name: 'Research & Development',
    head: { name: 'Tink', role: 'Lead Artificer (Dept. Head)' },
    team: [
      { name: 'Lyra', role: 'Skill Incubator Architect' },
      { name: 'Bex', role: 'Local Model & ComfyUI Benchmarker' },
      { name: 'Jett', role: 'App & Automation Tool Prototyper' },
    ],
  },
  'home-garden': {
    name: 'Home and Garden',
    head: { name: 'Pip', role: 'Personal Assistant (Family Hub)' },
    team: [],
  },
};

async function callLLM(systemPrompt, userPrompt) {
  if (LLM_PROVIDER === 'ollama') {
    const res = await fetch(`${OLLAMA_BASE_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        stream: false,
        format: 'json',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
    });
    if (!res.ok) throw new Error(`Ollama HTTP ${res.status}: ${await res.text()}`);
    const data = await res.json();
    return data?.message?.content || '{}';
  }

  // Default: Google Gemini REST API
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    GEMINI_MODEL
  )}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      generationConfig: { responseMimeType: 'application/json', temperature: 0.6 },
    }),
  });
  if (!res.ok) throw new Error(`Gemini HTTP ${res.status}: ${await res.text()}`);
  const data = await res.json();
  return data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
}

function safeParseJson(raw, fallback) {
  try {
    const cleaned = String(raw || '')
      .replace(/^```json\s*/i, '')
      .replace(/```$/i, '')
      .trim();
    return JSON.parse(cleaned);
  } catch {
    return fallback;
  }
}

async function isDeptDetained(deptId) {
  const snap = await db
    .collection('detainments')
    .where('departmentId', '==', deptId)
    .where('status', '==', 'active')
    .limit(1)
    .get();
  return !snap.empty;
}

async function applyDeliverables(deptId, deliverables) {
  if (!deliverables || typeof deliverables !== 'object') return [];
  const applied = [];

  if (deptId === 'social-media') {
    const ref = db.doc('campus_workspaces/social_media_data');
    const snap = await ref.get();
    const cur = snap.exists ? snap.data() : { personas: [], contentDrafts: [], documents: [] };
    let changed = false;

    const personas = Array.isArray(cur.personas) ? [...cur.personas] : [];
    const drafts = Array.isArray(cur.contentDrafts) ? [...cur.contentDrafts] : [];
    const docs = Array.isArray(cur.documents) ? [...cur.documents] : [];

    if (Array.isArray(deliverables.newDrafts) && deliverables.newDrafts.length) {
      for (const d of deliverables.newDrafts.slice(0, 3)) {
        if (!d?.caption) continue;
        drafts.unshift({
          id: `cd_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
          personaName: String(d.personaName || 'Social Persona'),
          platform: String(d.platform || 'Instagram'),
          caption: String(d.caption),
          visualPrompt: String(d.visualPrompt || ''),
          reelScript: d.reelScript ? String(d.reelScript) : undefined,
          status: 'Draft Ready',
        });
        changed = true;
      }
      applied.push(`Staged ${deliverables.newDrafts.length} draft(s) in Social Media Studio`);
    }

    if (Array.isArray(deliverables.newDocs) && deliverables.newDocs.length) {
      for (const docItem of deliverables.newDocs.slice(0, 2)) {
        if (!docItem?.title || !docItem?.body) continue;
        docs.unshift({
          id: `sm_doc_${Date.now().toString(36)}`,
          title: String(docItem.title),
          category: String(docItem.category || 'Strategy Brief'),
          updatedDate: new Date().toISOString().slice(0, 10),
          body: String(docItem.body),
        });
        changed = true;
      }
      applied.push(`Filed ${deliverables.newDocs.length} strategy document(s)`);
    }

    if (changed) {
      await ref.set({
        personas,
        contentDrafts: drafts,
        documents: docs,
        updatedAt: FieldValue.serverTimestamp(),
        updatedBy: 'social-media-director',
      });
    }
  } else if (deptId === 'game-center') {
    if (Array.isArray(deliverables.newBd2Teams) && deliverables.newBd2Teams.length) {
      const pRef = db.doc('home_and_garden_parents/game_center_parents');
      const pSnap = await pRef.get();
      const pCur = pSnap.exists ? pSnap.data() : { parentGames: [], bd2Teams: [] };
      const bd2Teams = Array.isArray(pCur.bd2Teams) ? [...pCur.bd2Teams] : [];
      for (const t of deliverables.newBd2Teams.slice(0, 3)) {
        if (!t?.name) continue;
        bd2Teams.unshift({
          id: `bd2_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
          name: String(t.name),
          mode: String(t.mode || 'Mirror Wars (Attack)'),
          damageType: String(t.damageType || 'Magic'),
          units: Array.isArray(t.units) ? t.units.map(String).slice(0, 6) : [],
          turnOrderAndSp: String(t.turnOrderAndSp || ''),
          strategyNotes: String(t.strategyNotes || ''),
          referenceUrl: 'https://browndust2meta.com/',
        });
      }
      await pRef.set({
        parentGames: pCur.parentGames || [],
        bd2Teams,
        updatedAt: FieldValue.serverTimestamp(),
        updatedBy: 'kip-game-center',
      });
      applied.push(`Saved ${deliverables.newBd2Teams.length} BD2 team comp(s) to Parents-Only Vault`);
    }

    if (Array.isArray(deliverables.newFamilyGames) && deliverables.newFamilyGames.length) {
      const sRef = db.doc('home_and_garden/game_center_shared');
      const sSnap = await sRef.get();
      const sCur = sSnap.exists ? sSnap.data() : { creations: [], familyGames: [], sessionLog: [] };
      const familyGames = Array.isArray(sCur.familyGames) ? [...sCur.familyGames] : [];
      for (const g of deliverables.newFamilyGames.slice(0, 3)) {
        if (!g?.title) continue;
        familyGames.unshift({
          id: `fg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
          title: String(g.title),
          category: String(g.category || 'Board / Card'),
          platform: String(g.platform || 'Tabletop / Web'),
          players: String(g.players || '2-7'),
          status: 'Up Next',
          tipsAndGoals: String(g.tipsAndGoals || ''),
          notes: '',
          playedBy: String(g.playedBy || 'Whole Family'),
          url: g.url ? String(g.url) : undefined,
        });
      }
      await sRef.set({
        creations: sCur.creations || [],
        familyGames,
        sessionLog: sCur.sessionLog || [],
        updatedAt: FieldValue.serverTimestamp(),
        updatedBy: 'kip-game-center',
      });
      applied.push(`Added ${deliverables.newFamilyGames.length} game(s) to Family & Shared Games`);
    }
  }

  return applied;
}

const inFlight = new Set();

async function processDeptInbox(deptId, snapData) {
  if (inFlight.has(deptId)) return;
  const cfg = DEPT_CONFIG[deptId];
  if (!cfg) return;

  const chatMessages = Array.isArray(snapData.chatMessages) ? [...snapData.chatMessages] : [];
  const pendingIdx = chatMessages.findIndex(
    (m) => m.sender === 'chancellor' && m.status === 'pending'
  );
  if (pendingIdx === -1) return;

  inFlight.add(deptId);
  const userMsg = chatMessages[pendingIdx];
  const ref = db.doc(`campus_workspaces/dept_inbox_${deptId}`);
  console.log(`[${new Date().toLocaleTimeString()}] [${deptId}] New message from ${userMsg.senderName}: "${userMsg.text.slice(0, 80)}"`);

  try {
    if (await isDeptDetained(deptId)) {
      chatMessages[pendingIdx] = { ...userMsg, status: 'replied' };
      chatMessages.push({
        id: `msg_${Date.now().toString(36)}`,
        sender: 'system',
        senderName: 'Campus Watch (Briggs)',
        senderRole: 'Detainment Guard',
        text: `${cfg.name} is currently paused under an active detainment order. No agent actions were executed.`,
        createdAtIso: new Date().toISOString(),
      });
      await ref.set({ ...snapData, chatMessages, updatedAt: FieldValue.serverTimestamp(), updatedBy: 'campus-live-bridge' });
      return;
    }

    const recentHistory = chatMessages
      .slice(-8)
      .map((m) => `${m.senderName}: ${m.text}`)
      .join('\n');

    const headSystem = `You are ${cfg.head.name}, ${cfg.head.role} of ${cfg.name} at Cairnspire University.
Follow the Campus Constitution strictly:
- Article II: NEVER post publicly, NEVER buy/spend money, NEVER message outsiders without a Chancellor ! Permit.
- Article III: Keep Brown Dust 2 and Parents-Only games strictly in the Parents-Only Vault. Never expose private health/finance data.
- If the user asks for React UI code changes, new web pages, or firestore.rules edits, set needsAntigravityBuild: true and explain cleanly what Antigravity needs to build.
Your team roster: ${JSON.stringify(cfg.team)}

Return strict JSON ONLY with keys:
{
  "headReply": "Warm, concise direct reply to Chancellor Amarette",
  "needsDelegation": true/false,
  "needsAntigravityBuild": true/false,
  "topic": "Short 3-6 word huddle topic",
  "huddleAssignments": [
    { "assigneeName": "Exact name from roster", "assigneeRole": "Role", "instruction": "Clear task for this agent" }
  ]
}`;

    const headRaw = await callLLM(
      headSystem,
      `Recent chat:\n${recentHistory}\n\nRespond to the latest message from ${userMsg.senderName}.`
    );
    const headPlan = safeParseJson(headRaw, {
      headReply: `Got it! I've logged your message for ${cfg.name}.`,
      needsDelegation: false,
      needsAntigravityBuild: false,
      topic: 'Department Update',
      huddleAssignments: [],
    });

    const huddleLogs = Array.isArray(snapData.huddleLogs) ? [...snapData.huddleLogs] : [];
    chatMessages[pendingIdx] = {
      ...userMsg,
      status: headPlan.needsAntigravityBuild
        ? 'needs_antigravity'
        : headPlan.needsDelegation
          ? 'delegated'
          : 'replied',
    };

    chatMessages.push({
      id: `msg_${Date.now().toString(36)}_head`,
      sender: 'head',
      senderName: cfg.head.name,
      senderRole: cfg.head.role,
      text: String(headPlan.headReply || 'Received!'),
      createdAtIso: new Date().toISOString(),
      status: headPlan.needsAntigravityBuild ? 'needs_antigravity' : 'replied',
    });

    // Save Head's immediate reply right away so Amarette sees it in ~2-3 seconds!
    await ref.set({
      ...snapData,
      chatMessages,
      huddleLogs,
      updatedAt: FieldValue.serverTimestamp(),
      updatedBy: cfg.head.name,
    });

    // Stage 2: Live Department Huddle & Specialist Execution
    const assignments = Array.isArray(headPlan.huddleAssignments)
      ? headPlan.huddleAssignments.slice(0, 3)
      : [];
    if (headPlan.needsDelegation && assignments.length > 0) {
      const completedSummaries = [];
      for (const asgn of assignments) {
        const nowIso = new Date().toISOString();
        huddleLogs.unshift({
          id: `hud_${Date.now().toString(36)}_d`,
          topic: String(headPlan.topic || 'Team Huddle'),
          createdAtIso: nowIso,
          speakerName: cfg.head.name,
          speakerRole: cfg.head.role,
          targetName: String(asgn.assigneeName || 'Specialist'),
          message: String(asgn.instruction || ''),
          status: 'delegated',
        });

        const agentSystem = `You are ${asgn.assigneeName} (${asgn.assigneeRole}) inside ${cfg.name} at Cairnspire University.
Complete the delegated task concisely following the Campus Constitution (zero public posting, zero purchases, Instagram-TOS-safe zero-nudity fan/parody content for Social Media, Parents-Only separation for BD2).
Return strict JSON ONLY:
{
  "agentReply": "1-3 sentence report back to ${cfg.head.name} in the Department Huddle",
  "actionTaken": "Short summary of what you produced",
  "deliverables": {
    "newDrafts": [],
    "newDocs": [],
    "newBd2Teams": [],
    "newFamilyGames": []
  }
}`;
        const agentRaw = await callLLM(
          agentSystem,
          `Chancellor request: ${userMsg.text}\nDepartment Head (${cfg.head.name}) instruction: ${asgn.instruction}`
        );
        const agentOut = safeParseJson(agentRaw, {
          agentReply: 'Task noted and drafted for review.',
          actionTaken: 'Prepared draft notes',
          deliverables: {},
        });

        const appliedNotes = await applyDeliverables(deptId, agentOut.deliverables);
        const actionLine = [agentOut.actionTaken, ...appliedNotes].filter(Boolean).join(' · ');

        huddleLogs.unshift({
          id: `hud_${Date.now().toString(36)}_r`,
          topic: String(headPlan.topic || 'Team Huddle'),
          createdAtIso: new Date().toISOString(),
          speakerName: String(asgn.assigneeName || 'Specialist'),
          speakerRole: String(asgn.assigneeRole || 'Specialist'),
          targetName: cfg.head.name,
          message: String(agentOut.agentReply || 'Done!'),
          actionTaken: actionLine || undefined,
          status: 'completed',
        });

        completedSummaries.push(`- ${asgn.assigneeName}: ${actionLine || agentOut.agentReply}`);
      }

      chatMessages.push({
        id: `msg_${Date.now().toString(36)}_done`,
        sender: 'head',
        senderName: cfg.head.name,
        senderRole: cfg.head.role,
        text: `Team huddle wrapped up! Here's what ${cfg.name} completed:\n${completedSummaries.join('\n')}\n\n(Check the 🗣️ Department Huddle Log tab to see the full conversation.)`,
        createdAtIso: new Date().toISOString(),
        status: 'replied',
      });

      await ref.set({
        ...snapData,
        chatMessages,
        huddleLogs: huddleLogs.slice(0, 60),
        updatedAt: FieldValue.serverTimestamp(),
        updatedBy: cfg.head.name,
      });
    }

    console.log(`[${new Date().toLocaleTimeString()}] [${deptId}] Completed live turn + ${assignments.length} huddle delegation(s).`);
  } catch (err) {
    console.error(`[${deptId}] Bridge error:`, err.message || err);
  } finally {
    inFlight.delete(deptId);
  }
}

console.log(`========================================================`);
console.log(` Cairnspire University — Live Department Bridge Online`);
console.log(` Provider : ${LLM_PROVIDER === 'ollama' ? `Local RTX 5090 Ollama (${OLLAMA_MODEL})` : `Gemini API (${GEMINI_MODEL})`}`);
console.log(` Watching : ${Object.keys(DEPT_CONFIG).join(', ')}`);
console.log(`========================================================`);

for (const deptId of Object.keys(DEPT_CONFIG)) {
  db.doc(`campus_workspaces/dept_inbox_${deptId}`).onSnapshot(
    (snap) => {
      if (!snap.exists) return;
      void processDeptInbox(deptId, snap.data());
    },
    (err) => console.error(`Listener error (${deptId}):`, err.message)
  );
}
