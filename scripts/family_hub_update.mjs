import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const KEY_PATH = path.join(ROOT, 'serviceAccountKey.local.json');

if (!fs.existsSync(KEY_PATH)) {
  console.error('Missing serviceAccountKey.local.json in project root.');
  process.exit(1);
}

const serviceAccount = JSON.parse(fs.readFileSync(KEY_PATH, 'utf8'));
initializeApp({
  credential: cert(serviceAccount),
});

const db = getFirestore();

const [, , cmd, ...args] = process.argv;

async function runSpelling(kid, weekOf, wordsCsv) {
  if (kid !== 'Liam' && kid !== 'Oliver') {
    throw new Error('Kid must be "Liam" or "Oliver".');
  }
  const words = wordsCsv
    .split(',')
    .map((w) => w.trim())
    .filter(Boolean)
    .slice(0, 20);
  if (!words.length) throw new Error('At least one spelling word is required.');

  const ref = db.doc('home_and_garden/spelling_words');
  const snap = await ref.get();
  const existing = snap.exists ? snap.data() : {};
  const payload = {
    Liam: existing.Liam || { weekOf: '', words: [] },
    Oliver: existing.Oliver || { weekOf: '', words: [] },
    [kid]: { weekOf, words },
    updatedAt: FieldValue.serverTimestamp(),
    updatedBy: 'pip-family-hub',
  };
  await ref.set(payload);
  console.log(`Saved ${words.length} spelling words for ${kid} (Week of: ${weekOf}):`);
  console.log(words.join(', '));
}

async function runAddRecipe(jsonPath) {
  const rec = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  const ref = db.doc('home_and_garden/recipes');
  const snap = await ref.get();
  const existing = snap.exists && Array.isArray(snap.data().items) ? snap.data().items : [];

  const already = existing.find(
    (r) =>
      (rec.link && r.link && r.link.trim() === rec.link.trim()) ||
      (r.name && rec.name && r.name.trim().toLowerCase() === rec.name.trim().toLowerCase())
  );
  if (already) {
    console.log(`Recipe already exists in home_and_garden/recipes: "${already.name}" (id: ${already.id}). Total recipes: ${existing.length}`);
    return;
  }

  const newRec = {
    id: `rec_${Date.now().toString(36)}`,
    name: String(rec.name || '').trim(),
    cuisine: String(rec.cuisine || '').trim(),
    protein: String(rec.protein || '').trim(),
    ingredients: Array.isArray(rec.ingredients) ? rec.ingredients.map((x) => String(x).trim()).filter(Boolean) : [],
    steps: Array.isArray(rec.steps) ? rec.steps.map((x) => String(x).trim()).filter(Boolean) : [],
    time: Number(rec.time) || 0,
    link: String(rec.link || '').trim(),
    safe: Boolean(rec.safe),
    tags: String(rec.tags || '').trim(),
    favs: Array.isArray(rec.favs) ? rec.favs : [],
    source: String(rec.source || 'Family / original').trim(),
    serves: String(rec.serves || '').trim(),
    backups: String(rec.backups || '').trim(),
    fitsChecked: Array.isArray(rec.fitsChecked) ? rec.fitsChecked : [],
  };

  const next = [...existing, newRec];
  await ref.set({
    items: next,
    updatedAt: FieldValue.serverTimestamp(),
    updatedBy: 'pip-family-hub',
  });
  console.log(`Added recipe "${newRec.name}" (id: ${newRec.id}) to home_and_garden/recipes. Total recipes: ${next.length}`);
}

try {
  if (cmd === 'spelling') {
    await runSpelling(args[0], args[1], args[2]);
  } else if (cmd === 'add-recipe') {
    await runAddRecipe(args[0]);
  } else {
    console.error('Usage:\n  node scripts/family_hub_update.mjs spelling <Liam|Oliver> <weekOf> <w1,w2,...>\n  node scripts/family_hub_update.mjs add-recipe <path-to-json>');
    process.exit(1);
  }
  process.exit(0);
} catch (err) {
  console.error('Error:', err.message || err);
  process.exit(1);
}
