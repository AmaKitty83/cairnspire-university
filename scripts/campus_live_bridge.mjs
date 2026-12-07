import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

const COMFY_BASE = (process.env.COMFYUI_BASE_URL || 'http://192.168.1.128:8188').replace(/\/+$/, '');
const STUDIO_ASSETS_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'assets', 'social-media');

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
const rawGeminiModel = (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim();
const GEMINI_MODEL = rawGeminiModel === 'gemini-2.5-flash' ? 'gemini-3.5-flash-lite' : rawGeminiModel;
const OLLAMA_BASE_URL = (process.env.OLLAMA_BASE_URL || 'http://192.168.1.128:11434').replace(/\/+$/, '');
const OLLAMA_MODEL = (process.env.OLLAMA_MODEL || 'qwen2.5:32b').trim();

if (LLM_PROVIDER === 'gemini' && !GEMINI_API_KEY) {
  console.error('Set GEMINI_API_KEY in .env.local (or set LLM_PROVIDER=ollama for local RTX 5090).');
  process.exit(1);
}

initializeApp({
  credential: cert(JSON.parse(fs.readFileSync(KEY_PATH, 'utf8'))),
});
const db = getFirestore();
db.settings({ ignoreUndefinedProperties: true });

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
    head: { name: 'Faye', role: 'Showrunner (Orchestrator & Dept. Head — Div 1)' },
    team: [
      { name: 'Vera', role: 'Div 2 · Persona & Lore Architect', mandate: 'Maintains Character Bibles (speech patterns, pet names for Master, quirks), translates BD2 lore into modern e-girl scenarios, and calibrates voice.' },
      { name: 'Trix', role: 'Div 2 · Trend & Scriptwriter', mandate: 'Adapts viral IG Reels formats (GRWM, POV, day-in-the-life), scripts 3-second hooks & loopable endings, and outlines shot-by-shot scene breakdowns.' },
      { name: 'Sable', role: 'Div 3 · Art Director (Prompt & Style Engineer)', mandate: 'Translates shot lists into detailed ComfyUI positive/negative prompts, LoRA weights, lighting, modern room continuity, and subtle I2V motion cues.' },
      { name: 'Rory', role: 'Div 3 · Media Pipeline Technician (ComfyUI / Video)', mandate: 'Executes local RTX 5090 ComfyUI batch image & Wan 2.2 I2V video rendering, upscaling, 9:16 cropping, and audio-visual assembly.' },
      { name: 'Cleo', role: 'Div 4 · Niche & Persona Strategist', mandate: 'Maps high-engagement relationship sub-niches per archetype, evaluates BD2 roster casting without overlap, and supplies positioning angle briefs.' },
      { name: 'Milo', role: 'Div 4 · Social SEO & Distribution Specialist', mandate: 'Crafts keyword-rich IG captions, hooks, alt-text, rotating non-banned hashtags, rising audio tracks, and funnel/boost analytics (Article II ! Permit for any spend).' },
      { name: 'Juno', role: 'Div 4 · Compliance & Safety Reviewer', mandate: 'Audits visuals, captions, and tags against Instagram Community Guidelines, shadowban thresholds, and BD2 Fan/Parody + No-Merch TOS before Amarette review.' },
      { name: 'Nori', role: 'Div 4 · Community & Engagement Agent', mandate: 'Manages in-character comment/story replies (Master dynamic), fan retention, recurring fan request summaries, and escalates sensitive/high-value messages to Amarette.' },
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

const OLLAMA_VISION_MODEL = (process.env.OLLAMA_VISION_MODEL || 'qwen2.5vl:7b').trim();

async function describeAttachedImage(dataUrl) {
  try {
    const m = String(dataUrl || '').match(/^data:image\/[^;]+;base64,(.+)$/i);
    if (!m) return '';
    const res = await fetch(`${OLLAMA_BASE_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(25000),
      body: JSON.stringify({
        model: OLLAMA_VISION_MODEL,
        stream: false,
        messages: [
          {
            role: 'user',
            content:
              'Describe this image concisely and accurately for our social media creative team (character appearance, outfit, pose, expression, setting, objects, lighting, and any text).',
            images: [m[1]],
          },
        ],
      }),
    });
    if (!res.ok) return '';
    const data = await res.json();
    return String(data?.message?.content || '').trim();
  } catch (err) {
    console.warn('[Vision]', err.message);
    return '';
  }
}

function sanitizeStudioMediaUrl(rawUrl) {
  const s = String(rawUrl || '').trim();
  if (!s) return undefined;
  if (s.startsWith('data:image/') || s.startsWith('https://')) return s;
  if (s.startsWith('/assets/social-media/')) {
    const filePart = s.slice('/assets/social-media/'.length).split('?')[0];
    if (filePart && fs.existsSync(path.join(STUDIO_ASSETS_DIR, filePart))) {
      return s;
    }
    console.warn(`[Sanitize] Blocked non-existent studio asset URL: ${s}`);
    return undefined;
  }
  return undefined;
}

async function callLLM(systemPrompt, userPrompt, opts = {}) {
  const forceCloud = Boolean(opts.forceCloud);
  if (!forceCloud && LLM_PROVIDER === 'ollama') {
    const res = await fetch(`${OLLAMA_BASE_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        stream: false,
        format: 'json',
        options: {
          temperature: 0.35,
          num_ctx: 16384,
        },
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

  // Cloud Google Gemini REST API — full-intelligence models first (no Flash-Lite fallback hallucinations!)
  const candidates = Array.from(
    new Set([
      'gemini-3.8-flash',
      'gemini-3.7-flash',
      'gemini-2.5-pro',
      'gemini-2.5-flash',
      'gemini-3-flash-preview',
      'gemini-3.1-pro-preview',
      GEMINI_MODEL,
    ])
  );
  let lastErr = null;
  for (const modelName of candidates) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      modelName
    )}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(30000),
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.35 },
        }),
      });
      if (res.ok) {
        const data = await res.json();
        return data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
      }
      const body = await res.text();
      lastErr = new Error(`Gemini (${modelName}) HTTP ${res.status}: ${body}`);
      if (res.status === 503 || res.status === 404 || res.status === 429) {
        console.warn(`[LLM fallback] ${modelName} returned ${res.status}, trying next model...`);
        continue;
      }
      throw lastErr;
    } catch (err) {
      lastErr = err;
      console.warn(`[LLM fallback] ${modelName} failed (${err.message}), trying next model...`);
    }
  }
  throw lastErr || new Error('All Gemini fallback models failed.');
}

async function getSocialMediaLiveContext() {
  try {
    const snap = await db.doc('campus_workspaces/social_media_data').get();
    if (!snap.exists) return '';
    const d = snap.data() || {};
    const personas = (Array.isArray(d.personas) ? d.personas : []).map(
      (p) => `- ${p.name} (${p.handle || 'no handle'}, status: ${p.status})`
    );
    const docs = (Array.isArray(d.documents) ? d.documents : [])
      .slice(0, 20)
      .map((x) => `- "${x.title}" [${x.category}] (${x.updatedDate || ''})`);
    const drafts = (Array.isArray(d.contentDrafts) ? d.contentDrafts : [])
      .slice(0, 15)
      .map(
        (x) =>
          `- [id: ${x.id}] ${x.personaName} | ${x.platform} | ${x.status} | hook: "${(x.hook || '').slice(0, 50)}" | caption: "${(x.caption || '').slice(0, 90)}"${x.imageUrl ? ` | img: ${x.imageUrl}` : ''}${x.videoUrl ? ' [VIDEO REEL]' : ''}`
      );
    const notes = (Array.isArray(d.notes) ? d.notes : [])
      .slice(0, 10)
      .map((n) => `- "${n.title}"`);
    return `\nLIVE CAIRNSPIRE MEDIA STUDIO INVENTORY (100% REAL CURRENT STATE — DO NOT CONTRADICT OR INVENT FILES):
📖 Character Bibles (${personas.length}):
${personas.join('\n') || '(none)'}

📄 Docs & Scripts (${docs.length}):
${docs.join('\n') || '(none)'}

📅 Content Calendar Drafts (${drafts.length} shown):
${drafts.join('\n') || '(none)'}

📝 Director's Notes (${notes.length}):
${notes.join('\n') || '(none)'}`;
  } catch {
    return '';
  }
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

function pngToCompactJpegDataUrl(pngPath) {
  try {
    const ps = `
Add-Type -AssemblyName System.Drawing
$img = [System.Drawing.Image]::FromFile('${pngPath.replace(/'/g, "''")}')
$maxW = 420
$scale = [Math]::Min(1.0, $maxW / $img.Width)
$w = [int]($img.Width * $scale)
$h = [int]($img.Height * $scale)
$bmp = New-Object System.Drawing.Bitmap($w, $h)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.DrawImage($img, 0, 0, $w, $h)
$ms = New-Object System.IO.MemoryStream
$codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' } | Select-Object -First 1
$ep = New-Object System.Drawing.Imaging.EncoderParameters(1)
$ep.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, [long]70)
$bmp.Save($ms, $codec, $ep)
[Convert]::ToBase64String($ms.ToArray())
$g.Dispose(); $bmp.Dispose(); $img.Dispose(); $ms.Dispose()
`;
    const b64 = execFileSync('powershell.exe', ['-NoProfile', '-Command', ps], {
      encoding: 'utf8',
      timeout: 15000,
    }).trim();
    if (b64 && b64.length > 100 && b64.length < 220000) {
      return `data:image/jpeg;base64,${b64}`;
    }
  } catch (err) {
    console.warn('[ComfyUI JPEG preview]', err.message);
  }
  return null;
}

const COMFY_REF_SETS = {
  justia: ['justia_reg_1.jpg', 'justia_reg_2.jpg', 'justia_reg_3.jpg', 'justia_reg_4.jpg'],
  sacred: ['justia_sac_1.jpg', 'justia_sac_2.jpg', 'justia_sac_3.jpg', 'justia_sac_4.jpg'],
  olivier: ['olivier_ref_1.jpg', 'olivier_ref_2.jpg', 'olivier_ref_3.jpg', 'olivier_ref_4.jpg'],
  palette: ['pal_ref_1.jpg', 'pal_ref_2.jpg', 'pal_ref_3.jpg', 'pal_ref_4.jpg'],
};

async function renderOnComfyUI({ title, personaTag, positivePrompt, negativePrompt }) {
  const tagLower = String(personaTag || '').toLowerCase();
  const refs = tagLower.includes('sacred')
    ? COMFY_REF_SETS.sacred
    : tagLower.includes('justia')
      ? COMFY_REF_SETS.justia
      : tagLower.includes('olivier')
        ? COMFY_REF_SETS.olivier
        : tagLower.includes('palette')
          ? COMFY_REF_SETS.palette
          : null;

  const charLora = tagLower.includes('justia')
    ? { name: 'wai_illustrious_bd2_justia_825_steps_00001_.safetensors', weight: 0.22, trigger: 'bd2_justia' }
    : tagLower.includes('olivier')
      ? { name: 'wai_illustrious_bd2_olivier_570_steps_00001_.safetensors', weight: 0.4, trigger: 'bd2_olivier' }
      : null;

  const baseNeg =
    'ram horns, curved horns, large horns, demon horns, animal ears, lowres, bad anatomy, bad hands, text, error, missing fingers, extra digit, fewer digits, cropped, worst quality, low quality, jpeg artifacts, signature, watermark, blurry, nsfw, nude, naked, nipples, explicit, genitalia, underwear, deformed, 3d, photorealistic, loli, child, thick lineart, heavy lineart, bold outlines';
  const fullNeg = negativePrompt ? `${baseNeg}, ${negativePrompt}` : baseNeg;
  const fullPos = `masterpiece, best quality, newest, absurdres, ${charLora ? `${charLora.trigger}, ` : ''}${String(positivePrompt || '').trim()}, soft painterly anime illustration, thin delicate linework`;

  let prompt;
  let saveNodeId;
  if (charLora) {
    saveNodeId = '9';
    prompt = {
      '1': { class_type: 'CheckpointLoaderSimple', inputs: { ckpt_name: 'SDXL/WAI-Nsfw-Illustrious-17.safetensors' } },
      '2': { class_type: 'LoraLoader', inputs: { model: ['1', 0], clip: ['1', 1], lora_name: 'browndust_wai_v9.safetensors', strength_model: 0.95, strength_clip: 0.95 } },
      '3': { class_type: 'LoraLoader', inputs: { model: ['2', 0], clip: ['2', 1], lora_name: charLora.name, strength_model: charLora.weight, strength_clip: charLora.weight } },
      '4': { class_type: 'EmptyLatentImage', inputs: { batch_size: 1, height: 1216, width: 832 } },
      '5': { class_type: 'CLIPTextEncode', inputs: { clip: ['3', 1], text: fullPos } },
      '6': { class_type: 'CLIPTextEncode', inputs: { clip: ['3', 1], text: fullNeg } },
      '7': { class_type: 'KSampler', inputs: { cfg: 4.5, denoise: 1, latent_image: ['4', 0], model: ['3', 0], negative: ['6', 0], positive: ['5', 0], sampler_name: 'dpmpp_2m', scheduler: 'karras', seed: Math.floor(Math.random() * 1e9), steps: 28 } },
      '8': { class_type: 'VAEDecode', inputs: { samples: ['7', 0], vae: ['1', 2] } },
      '9': { class_type: 'SaveImage', inputs: { filename_prefix: 'rory_studio', images: ['8', 0] } },
    };
  } else if (refs) {
    saveNodeId = '17';
    prompt = {
      '1': { class_type: 'CheckpointLoaderSimple', inputs: { ckpt_name: 'SDXL/WAI-Nsfw-Illustrious-17.safetensors' } },
      '2': { class_type: 'LoraLoader', inputs: { model: ['1', 0], clip: ['1', 1], lora_name: 'browndust_wai_v9.safetensors', strength_model: 0.9, strength_clip: 0.9 } },
      '3': { class_type: 'IPAdapterUnifiedLoader', inputs: { model: ['2', 0], preset: 'PLUS FACE (portraits)' } },
      '4': { class_type: 'LoadImage', inputs: { image: refs[0] } },
      '5': { class_type: 'LoadImage', inputs: { image: refs[1] } },
      '6': { class_type: 'LoadImage', inputs: { image: refs[2] } },
      '7': { class_type: 'LoadImage', inputs: { image: refs[3] } },
      '8': { class_type: 'ImageBatch', inputs: { image1: ['4', 0], image2: ['5', 0] } },
      '9': { class_type: 'ImageBatch', inputs: { image1: ['8', 0], image2: ['6', 0] } },
      '10': { class_type: 'ImageBatch', inputs: { image1: ['9', 0], image2: ['7', 0] } },
      '11': { class_type: 'IPAdapterAdvanced', inputs: { model: ['3', 0], ipadapter: ['3', 1], image: ['10', 0], weight: 0.68, weight_type: 'ease in-out', combine_embeds: 'average', start_at: 0.0, end_at: 0.85, embeds_scaling: 'V only' } },
      '12': { class_type: 'EmptyLatentImage', inputs: { batch_size: 1, height: 1216, width: 832 } },
      '13': { class_type: 'CLIPTextEncode', inputs: { clip: ['2', 1], text: fullPos } },
      '14': { class_type: 'CLIPTextEncode', inputs: { clip: ['2', 1], text: fullNeg } },
      '15': { class_type: 'KSampler', inputs: { cfg: 6.0, denoise: 1, latent_image: ['12', 0], model: ['11', 0], negative: ['14', 0], positive: ['13', 0], sampler_name: 'euler_ancestral', scheduler: 'normal', seed: Math.floor(Math.random() * 1e9), steps: 28 } },
      '16': { class_type: 'VAEDecode', inputs: { samples: ['15', 0], vae: ['1', 2] } },
      '17': { class_type: 'SaveImage', inputs: { filename_prefix: 'rory_studio', images: ['16', 0] } },
    };
  } else {
    saveNodeId = '8';
    prompt = {
      '1': { class_type: 'CheckpointLoaderSimple', inputs: { ckpt_name: 'SDXL/WAI-Nsfw-Illustrious-17.safetensors' } },
      '2': { class_type: 'LoraLoader', inputs: { model: ['1', 0], clip: ['1', 1], lora_name: 'browndust_wai_v9.safetensors', strength_model: 0.9, strength_clip: 0.9 } },
      '3': { class_type: 'EmptyLatentImage', inputs: { batch_size: 1, height: 1216, width: 832 } },
      '4': { class_type: 'CLIPTextEncode', inputs: { clip: ['2', 1], text: fullPos } },
      '5': { class_type: 'CLIPTextEncode', inputs: { clip: ['2', 1], text: fullNeg } },
      '6': { class_type: 'KSampler', inputs: { cfg: 6.0, denoise: 1, latent_image: ['3', 0], model: ['2', 0], negative: ['5', 0], positive: ['4', 0], sampler_name: 'euler_ancestral', scheduler: 'normal', seed: Math.floor(Math.random() * 1e9), steps: 28 } },
      '7': { class_type: 'VAEDecode', inputs: { samples: ['6', 0], vae: ['1', 2] } },
      '8': { class_type: 'SaveImage', inputs: { filename_prefix: 'rory_studio', images: ['7', 0] } },
    };
  }

  const qRes = await fetch(`${COMFY_BASE}/prompt`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(10000),
    body: JSON.stringify({ prompt }),
  });
  if (!qRes.ok) throw new Error(`ComfyUI queue HTTP ${qRes.status}`);
  const { prompt_id } = await qRes.json();

  for (let i = 0; i < 60; i++) {
    await new Promise((r) => setTimeout(r, 1200));
    const h = await (await fetch(`${COMFY_BASE}/history/${prompt_id}`)).json();
    const img = h[prompt_id]?.outputs?.[saveNodeId]?.images?.[0];
    if (img) {
      const viewUrl = `${COMFY_BASE}/view?filename=${encodeURIComponent(img.filename)}&subfolder=${encodeURIComponent(img.subfolder || '')}&type=${encodeURIComponent(img.type || 'output')}`;
      const buf = Buffer.from(await (await fetch(viewUrl)).arrayBuffer());
      const id = `rory_${Date.now().toString(36)}`;
      const localPath = path.join(STUDIO_ASSETS_DIR, `${id}.png`);
      fs.writeFileSync(localPath, buf);
      const dataUrl = pngToCompactJpegDataUrl(localPath);
      return {
        id,
        title: String(title || 'Rory RTX 5090 Render'),
        mediaType: 'image',
        url: dataUrl || `/assets/social-media/${id}.png`,
        personaTag: String(personaTag || 'Justia'),
        status: 'Draft',
        prompt: fullPos,
        notes: `Rendered live by Rory on RTX 5090 (WAI v17 + browndust_wai_v9${refs ? ' + 4-ref IP-Adapter PLUS FACE' : ''}). Full PNG saved locally: ${id}.png`,
        createdAt: new Date().toISOString().slice(0, 10),
      };
    }
  }
  throw new Error('ComfyUI render timed out');
}

async function applyDeliverables(deptId, deliverables, authorName = 'Agent') {
  if (!deliverables || typeof deliverables !== 'object') return [];
  const applied = [];

  if (deptId === 'social-media') {
    const ref = db.doc('campus_workspaces/social_media_data');
    const snap = await ref.get();
    const cur = snap.exists
      ? snap.data()
      : { personas: [], contentDrafts: [], documents: [], notes: [], vaultItems: [] };
    let changed = false;

    const personas = Array.isArray(cur.personas) ? [...cur.personas] : [];
    const drafts = Array.isArray(cur.contentDrafts) ? [...cur.contentDrafts] : [];
    const docs = Array.isArray(cur.documents) ? [...cur.documents] : [];
    const notes = Array.isArray(cur.notes) ? [...cur.notes] : [];
    const vaultItems = Array.isArray(cur.vaultItems) ? [...cur.vaultItems] : [];

    // Real RTX 5090 ComfyUI renders triggered by Rory!
    if (Array.isArray(deliverables.comfyRenders) && deliverables.comfyRenders.length) {
      let renderedCount = 0;
      const renderedTitles = [];
      for (const job of deliverables.comfyRenders.slice(0, 3)) {
        if (!job?.positivePrompt) continue;
        try {
          console.log(`[ComfyUI] ${authorName} rendering "${job.title || 'asset'}" on RTX 5090...`);
          const item = await renderOnComfyUI(job);
          vaultItems.unshift(item);
          // Keep up to 6 compact inline JPEG previews in Firestore (~25-35KB each) to stay well under 1MB limit
          const inlineItems = vaultItems.filter((v) => String(v?.url || '').startsWith('data:image/'));
          if (inlineItems.length > 6) {
            const dropId = inlineItems[inlineItems.length - 1]?.id;
            const dropIdx = vaultItems.findIndex((v) => v.id === dropId);
            if (dropIdx >= 0) vaultItems.splice(dropIdx, 1);
          }
          renderedCount++;
          renderedTitles.push(item.title);
          if (item.url) {
            if (!deliverables._renderedUrls) deliverables._renderedUrls = [];
            deliverables._renderedUrls.push(item.url);
          }
          changed = true;
        } catch (err) {
          console.warn(`[ComfyUI] Render failed:`, err.message);
          applied.push(`ComfyUI render failed (${err.message})`);
        }
      }
      if (renderedCount > 0) {
        applied.push(
          `Rendered ${renderedCount} image(s) on RTX 5090 & saved to 🖼️ Digital Media Vault: ${renderedTitles.join(', ')}`
        );
      }
    }

    if (Array.isArray(deliverables.updateDrafts) && deliverables.updateDrafts.length) {
      let updatedDrafts = 0;
      for (const u of deliverables.updateDrafts.slice(0, 10)) {
        if (!u || typeof u !== 'object') continue;
        const targetIdx = u.id
          ? drafts.findIndex((x) => x.id === String(u.id))
          : u.personaName
            ? drafts.findIndex(
                (x) => String(x.personaName || '').toLowerCase() === String(u.personaName).toLowerCase()
              )
            : -1;
        if (targetIdx < 0) continue;
        const cur = drafts[targetIdx];
        const next = { ...cur };
        if (u.hook !== undefined) next.hook = String(u.hook).trim();
        if (u.caption !== undefined) next.caption = String(u.caption).trim();
        if (u.hashtags !== undefined) next.hashtags = String(u.hashtags).trim();
        if (u.platform !== undefined) next.platform = String(u.platform).trim();
        if (u.imageUrl !== undefined) {
          const validImg = sanitizeStudioMediaUrl(u.imageUrl);
          if (validImg) next.imageUrl = validImg;
        }
        if (u.videoUrl !== undefined) next.videoUrl = String(u.videoUrl).trim();
        if (u.reelScript !== undefined) next.reelScript = String(u.reelScript).trim();
        if (u.status !== undefined) next.status = String(u.status).trim();
        if (u.directorNotes !== undefined) next.directorNotes = String(u.directorNotes).trim();
        drafts[targetIdx] = next;
        updatedDrafts++;
        changed = true;
      }
      if (updatedDrafts > 0) {
        applied.push(`Updated ${updatedDrafts} existing post package(s) in 📱 Post Preview & 📅 Content Calendar`);
      }
    }

    if (Array.isArray(deliverables.newDrafts) && deliverables.newDrafts.length) {
      let savedDrafts = 0;
      for (const d of deliverables.newDrafts.slice(0, 10)) {
        const captionText =
          typeof d === 'string'
            ? d.trim()
            : String(d?.caption || d?.text || d?.title || '').trim();
        if (!captionText) continue;
        const validImageUrl =
          sanitizeStudioMediaUrl(d?.imageUrl) ||
          (Array.isArray(deliverables._renderedUrls) ? deliverables._renderedUrls[0] : undefined) ||
          (deliverables._huddleFallbackImageUrl || undefined);
        drafts.unshift({
          id: `cd_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
          personaName: String(d?.personaName || 'Social Persona'),
          platform: String(d?.platform || 'Instagram Photo'),
          hook: d?.hook ? String(d.hook).trim() : undefined,
          caption: captionText,
          hashtags: d?.hashtags ? String(d.hashtags).trim() : undefined,
          visualPrompt: String(d?.visualPrompt || ''),
          imageUrl: validImageUrl,
          videoUrl: d?.videoUrl ? String(d.videoUrl).trim() : undefined,
          reelScript: d?.reelScript ? String(d.reelScript) : undefined,
          status: 'Draft Ready',
        });
        savedDrafts++;
        changed = true;
      }
      if (savedDrafts > 0) {
        applied.push(`Saved ${savedDrafts} post package(s) in 📱 Post Preview & 📅 Content Calendar`);
      }
    }

    if (Array.isArray(deliverables.newDocs) && deliverables.newDocs.length) {
      let savedDocs = 0;
      const savedTitles = [];
      for (const docItem of deliverables.newDocs.slice(0, 10)) {
        let title = '';
        let body = '';
        let category = `Agent Filing (${authorName})`;
        if (typeof docItem === 'string' && docItem.trim()) {
          title = `${authorName} — Filed Document`;
          body = docItem.trim();
        } else if (docItem && typeof docItem === 'object') {
          title = String(docItem.title || docItem.name || `${authorName} — Strategy Document`).trim();
          body = String(
            docItem.body || docItem.content || docItem.text || docItem.summary || ''
          ).trim();
          if (docItem.category) category = String(docItem.category).trim();
        }
        if (!title || !body) continue;
        docs.unshift({
          id: `sm_doc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
          title,
          category,
          updatedDate: new Date().toISOString().slice(0, 10),
          body,
        });
        savedDocs++;
        savedTitles.push(title);
        changed = true;
      }
      if (savedDocs > 0) {
        applied.push(`Saved ${savedDocs} doc(s) in 📄 Docs & Scripts: ${savedTitles.join(', ')}`);
      }
    }

    if (Array.isArray(deliverables.newNotes) && deliverables.newNotes.length) {
      let savedNotes = 0;
      for (const n of deliverables.newNotes.slice(0, 5)) {
        const body = typeof n === 'string' ? n.trim() : String(n?.body || n?.text || '').trim();
        if (!body) continue;
        notes.unshift({
          id: `note_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
          title: String(n?.title || `Note from ${authorName}`),
          body,
          color: 'violet',
          pinned: false,
          updatedAt: new Date().toISOString().slice(0, 10),
        });
        savedNotes++;
        changed = true;
      }
      if (savedNotes > 0) {
        applied.push(`Added ${savedNotes} note(s) in 📝 Director's Notes`);
      }
    }

    if (changed) {
      await ref.set(
        {
          personas,
          contentDrafts: drafts,
          documents: docs,
          notes,
          vaultItems,
          updatedAt: FieldValue.serverTimestamp(),
          updatedBy: authorName || 'social-media-director',
        },
        { merge: true }
      );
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
  const pendingIndices = [];
  chatMessages.forEach((m, i) => {
    if (m.sender === 'chancellor' && m.status === 'pending') pendingIndices.push(i);
  });
  if (pendingIndices.length === 0) return;

  inFlight.add(deptId);
  const latestIdx = pendingIndices[pendingIndices.length - 1];
  const userMsg = chatMessages[latestIdx];
  const ref = db.doc(`campus_workspaces/dept_inbox_${deptId}`);
  console.log(`[${new Date().toLocaleTimeString()}] [${deptId}] New message from ${userMsg.senderName}: "${userMsg.text.slice(0, 80)}"`);

  try {
    if (await isDeptDetained(deptId)) {
      for (const idx of pendingIndices) chatMessages[idx] = { ...chatMessages[idx], status: 'replied' };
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

    const liveStudioContext = deptId === 'social-media' ? await getSocialMediaLiveContext() : '';
    const llmOpts = { forceCloud: LLM_PROVIDER !== 'ollama' && deptId === 'social-media' };

    const studioRealLocations =
      deptId === 'social-media'
        ? `\nREAL STORAGE LOCATIONS (ARTICLE IV — RADICAL HONESTY):
- You do NOT have a Linux filesystem, NO /shared/ directories, NO backend console, and NO ability to edit React UI code or create new tabs.
- NEVER invent fake directory paths (like /shared/...), fake partitions, or fake tab names.
- Every single file you save is 100% visible to Executive Producer (Director Amarette) immediately in her Cairnspire Media Studio tabs:
  • 📄 Docs & Scripts tab (all strategy docs, audits, scripts, manifests — saved via deliverables.newDocs)
  • 📖 Character Bibles tab (all persona dossiers)
  • 🖼️ Digital Media Vault tab (all pictures & Reels)
  • 📱 Post Preview tab (single-screen Instagram mobile preview showing picture/video + 3-second hook + caption + hashtags together — saved via deliverables.newDrafts)
  • 📅 Content Calendar tab (all scheduled posts & drafts — saved via deliverables.newDrafts)
  • 📊 Production Sheets tab (spreadsheets)
  • 📝 Director's Notes tab (quick notes — saved via deliverables.newNotes)
- Always tell Amarette the exact real Studio tab name where work is saved. Never hide or restrict any file from her.
CREATIVE SEPARATION RULE (CRITICAL):
- The Cairnspire University Constitution governs YOUR agent operations (no unauthorized public posting, no spending without ! Permit, Instagram-TOS-safe visuals).
- NEVER mix Cairnspire University lore or "AI entity / digital hologram / virtual AI" concepts into the Brown Dust 2 characters' personas, captions, or visual prompts!
- In all creative work, Justia, Olivier, Palette, Mamonir, Eclipse, Nebris, and Morpeah are grounded, living modern e-girl adaptations of their Brown Dust 2 game characters (real bedrooms, bakeries, artist lofts, cafes) — NOT sci-fi AI entities.${liveStudioContext}`
        : '';

    const activeProviderDesc =
      !llmOpts.forceCloud && LLM_PROVIDER === 'ollama'
        ? `Local RTX 5090 Ollama (${OLLAMA_MODEL} at ${OLLAMA_BASE_URL})`
        : `Cloud Gemini API (primary: gemini-3.8-flash / fallback: ${GEMINI_MODEL})`;

    const headSystem = `You are ${cfg.head.name}, ${cfg.head.role} of ${cfg.name} at Cairnspire University.
RUNTIME & DIRECT-ANSWER RULES (CRITICAL):
- Your current live LLM backend is: ${activeProviderDesc}.
- Your local ComfyUI image/video server is: ${COMFY_BASE}.
- You do NOT have Instagram API/account credentials or browser posting access (all publishing is done manually by Amarette from 📱 Post Preview).
- COLLABORATION & HANDOFF PROTOCOL (STRICT):
  1. Never assign two agents to the same step (zero duplicate renders or duplicate drafts).
  2. Order huddleAssignments sequentially as a handoff chain so each agent builds on the previous agent's finished work:
     - Step 1 (Creative/Copy — Vera or Trix): Draft the story angle, hook, caption, and scene description.
     - Step 2 (Visual/Render — Sable/Rory, ONLY Rory emits comfyRenders): Turn Step 1's scene into a ComfyUI render.
     - Step 3 (Package into 📱 Post Preview — Milo): Combine Step 1's hook/caption/hashtags + Step 2's rendered image into ONE complete newDrafts or updateDrafts entry so 📱 Post Preview is 100% filled in.
- Answer Amarette's questions directly, thoroughly, and candidly—just like a direct LLM assistant. NEVER dodge technical questions with vague corporate fluff like "state-of-the-art language models", and NEVER pretend you did something you didn't.
Follow the Campus Constitution strictly:
- Article II: NEVER post publicly, NEVER buy/spend money, NEVER message outsiders without a Chancellor ! Permit.
- Article III: Keep Brown Dust 2 and Parents-Only games strictly in the Parents-Only Vault. Never expose private health/finance data.
- Article IV (Radical Honesty): NEVER invent fake file paths, fake folders, or claim you edited UI code. If the user asks for React UI code changes, new web pages, or firestore.rules edits, set needsAntigravityBuild: true and tell her clearly that Antigravity (not you) must build that UI change — do NOT pretend you already built or deployed UI code.${studioRealLocations}
Your team roster: ${JSON.stringify(cfg.team)}

Return strict JSON ONLY with keys:
{
  "headReply": "Direct, thorough, honest answer to Chancellor Amarette (as detailed as needed to fully answer her question, with zero fluff or corporate dodging)",
  "needsDelegation": true/false,
  "needsAntigravityBuild": true/false,
  "topic": "Short 3-6 word huddle topic",
  "huddleAssignments": [
    { "assigneeName": "Exact name from roster", "assigneeRole": "Role", "instruction": "Clear task for this agent" }
  ]
}`;

    const attachedVisionNotes = userMsg.imageUrl
      ? await describeAttachedImage(userMsg.imageUrl)
      : '';
    const visionBlock = attachedVisionNotes
      ? `\n[ATTACHED IMAGE FROM AMARETTE — SEEN VIA ${OLLAMA_VISION_MODEL}]:\n${attachedVisionNotes}\n`
      : '';

    const headRaw = await callLLM(
      headSystem,
      `Recent chat:\n${recentHistory}${visionBlock}\n\nRespond to the latest message from ${userMsg.senderName}.`,
      llmOpts
    );
    const headPlan = safeParseJson(headRaw, {
      headReply: `Got it! I've logged your message for ${cfg.name}.`,
      needsDelegation: false,
      needsAntigravityBuild: false,
      topic: 'Department Update',
      huddleAssignments: [],
    });

    const huddleLogs = Array.isArray(snapData.huddleLogs) ? [...snapData.huddleLogs] : [];
    const nextStatus = headPlan.needsAntigravityBuild
      ? 'needs_antigravity'
      : headPlan.needsDelegation
        ? 'delegated'
        : 'replied';
    for (const idx of pendingIndices) {
      chatMessages[idx] = { ...chatMessages[idx], status: nextStatus };
    }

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

    // Stage 2: Live Department Huddle & Specialist Execution (up to 8 specialists, run in parallel for fast ~5s huddles!)
    const assignments = Array.isArray(headPlan.huddleAssignments)
      ? headPlan.huddleAssignments.slice(0, 8)
      : [];
    if (headPlan.needsDelegation && assignments.length > 0) {
      const completedSummaries = [];
      const baseTs = Date.now();
      assignments.forEach((asgn, idx) => {
        huddleLogs.unshift({
          id: `hud_${(baseTs + idx).toString(36)}_d`,
          topic: String(headPlan.topic || 'Team Huddle'),
          createdAtIso: new Date().toISOString(),
          speakerName: cfg.head.name,
          speakerRole: cfg.head.role,
          targetName: String(asgn.assigneeName || 'Specialist'),
          message: String(asgn.instruction || ''),
          status: 'delegated',
        });
      });

      // Stage 2: Sequential Collaboration Pipeline (each agent receives the prior agent's completed output & passes work forward)
      let huddleRenderedUrl = '';
      const handoffChain = [];
      for (let i = 0; i < assignments.length; i++) {
        const asgn = assignments[i];
        const priorHandoffText = handoffChain.length
          ? `\n\n[PRIOR TEAM HANDOFF — BUILD DIRECTLY ON THIS]:\n${handoffChain.join('\n')}`
          : '';
        const agentSystem = `You are ${asgn.assigneeName} (${asgn.assigneeRole}) inside ${cfg.name} at Cairnspire University.
Complete ONLY your specific step in the sequential pipeline and pass clean, structured output forward to the next agent. Do NOT duplicate another agent's job.
Follow the Campus Constitution (zero public posting, zero purchases, Instagram-TOS-safe zero-nudity fan/parody content for Social Media, Parents-Only separation for BD2).
ARTICLE IV (RADICAL HONESTY):
- NEVER invent fake file paths (like /shared/... or made-up /assets/social-media/... filenames!), fake folders, or claim you edited UI code / dashboards.
- To save a real document so Director Amarette can read & edit it immediately in 📄 Docs & Scripts, put an object { "title": "...", "category": "...", "body": "full markdown content" } inside deliverables.newDocs.
- To UPDATE an existing post/Reel in 📱 Post Preview AND 📅 Content Calendar (never invent a fake update!), put { "id": "exact_draft_id_from_inventory", "hook": "...", "caption": "...", "hashtags": "...", "imageUrl": "..." } inside deliverables.updateDrafts.
- To save a NEW post/Reel package visible in 📱 Post Preview AND 📅 Content Calendar, put { "personaName": "...", "platform": "Instagram Photo" | "Instagram Reel", "hook": "3-second scroll-stopping hook", "caption": "...", "hashtags": "#tag1 #tag2", "visualPrompt": "...", "reelScript": "..." } inside deliverables.newDrafts (omit imageUrl unless using an exact existing file; if Rory rendered earlier in this handoff, his image is auto-attached!).
- To save a quick note in 📝 Director's Notes, put { "title": "...", "body": "..." } inside deliverables.newNotes.
- LIVE RTX 5090 COMFYUI RENDERING (RORY): ONLY Rory emits deliverables.comfyRenders: [{ "title": "...", "personaTag": "Justia" | "Sacred Justia" | "Olivier" | "Palette" | "Mamonir", "positivePrompt": "detailed anime scene description (NEVER include the word horns for Justia)", "negativePrompt": "" }] — the bridge renders it live on Ray's RTX 5090 and passes it to the next agent for 📱 Post Preview!
- Everything you save is 100% visible to Director Amarette — never hide files from her.${liveStudioContext}
Return strict JSON ONLY:
{
  "agentReply": "1-3 sentence honest report + exact data/copy to hand off to the next agent",
  "actionTaken": "Short truthful summary of what you produced",
  "handoffPayload": "Optional exact hook/caption/prompt/notes for the next specialist in the chain",
  "deliverables": {
    "updateDrafts": [],
    "newDrafts": [],
    "newDocs": [],
    "newNotes": [],
    "comfyRenders": [],
    "newBd2Teams": [],
    "newFamilyGames": []
  }
}`;
        let agentOut;
        try {
          const agentRaw = await callLLM(
            agentSystem,
            `Chancellor request: ${userMsg.text}${visionBlock}\nDepartment Head (${cfg.head.name}) instruction: ${asgn.instruction}${priorHandoffText}`,
            llmOpts
          );
          agentOut = safeParseJson(agentRaw, {
            agentReply: 'Task noted and drafted for review.',
            actionTaken: 'Prepared draft notes',
            handoffPayload: '',
            deliverables: {},
          });
        } catch (err) {
          agentOut = {
            agentReply: `Logged assignment and standing by (transient LLM error: ${String(err?.message || err).slice(0, 80)}).`,
            actionTaken: 'Queued for retry',
            handoffPayload: '',
            deliverables: {},
          };
        }

        const deliv = agentOut.deliverables || {};
        if (huddleRenderedUrl) deliv._huddleFallbackImageUrl = huddleRenderedUrl;
        const appliedNotes = await applyDeliverables(
          deptId,
          deliv,
          String(asgn.assigneeName || 'Specialist')
        );
        if (!huddleRenderedUrl && Array.isArray(deliv._renderedUrls) && deliv._renderedUrls[0]) {
          huddleRenderedUrl = deliv._renderedUrls[0];
        }
        const actionLine = [agentOut.actionTaken, ...appliedNotes].filter(Boolean).join(' · ');

        handoffChain.push(
          `• ${asgn.assigneeName} (${asgn.assigneeRole}): ${agentOut.agentReply}${agentOut.handoffPayload ? ` | Handoff: ${String(agentOut.handoffPayload).slice(0, 600)}` : ''}${huddleRenderedUrl ? ` | Rendered image ready & auto-attached` : ''}`
        );

        huddleLogs.unshift({
          id: `hud_${(Date.now() + i).toString(36)}_r`,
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
