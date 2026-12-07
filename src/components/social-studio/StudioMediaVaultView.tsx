import { useMemo, useRef, useState } from 'react';
import type { ContentDraftItem, MediaVaultItem } from '../../services/departmentWorkspacesService';

interface StudioMediaVaultViewProps {
  vaultItems: MediaVaultItem[];
  contentDrafts: ContentDraftItem[];
  canEdit: boolean;
  onSaveVault: (next: MediaVaultItem[]) => Promise<void>;
  onStageToCalendar: (item: MediaVaultItem) => void;
}

export const BUILTIN_STUDIO_ASSETS: MediaVaultItem[] = [
  {
    id: 'builtin_justia_post3_reel',
    title: 'Justia Post 3 — Morning Reset Reel (MiniMax H3)',
    mediaType: 'video',
    url: '/assets/social-media/justia-post3-morning-reel.mp4?v=1',
    personaTag: 'Justia',
    status: 'Approved',
    notes: 'Post 3 MiniMax H3 768x1152 portrait Reel: Justia sits up on the bed, hugs her knees, and looks out the sunlit window.',
    createdAt: '2026-12-07',
  },
  {
    id: 'builtin_justia_post3_s1',
    title: 'Justia Post 3 (Slide 1) — Morning Reset by Window',
    mediaType: 'image',
    url: '/assets/social-media/justia-post3-s1-morning.png?v=1',
    personaTag: 'Justia',
    status: 'Approved',
    notes: 'Post 3 Slide 1: Morning Reset on plush white bed by sunlit sheer curtains (RTX 5090).',
    createdAt: '2026-12-06',
  },
  {
    id: 'builtin_justia_post3_s2',
    title: 'Justia Post 3 (Slide 2) — Mom’s Intervention (Olivier)',
    mediaType: 'image',
    url: '/assets/social-media/justia-post3-s2-olivier.png?v=2',
    personaTag: 'Justia & Olivier',
    status: 'Approved',
    notes: 'Post 3 Slide 2: Olivier fixing Justia’s hair in the sunlit bedroom (BD2 + Olivier LoRA, soft painterly style).',
    createdAt: '2026-12-07',
  },
  {
    id: 'builtin_justia_post3_s3',
    title: 'Justia Post 3 (Slide 3) — New Beginnings by Window',
    mediaType: 'image',
    url: '/assets/social-media/justia-post3-s3-window.png?v=1',
    personaTag: 'Justia',
    status: 'Approved',
    notes: 'Post 3 Slide 3: Sacred Justia sitting by the sunlit window in matching white morning gown (BD2 + Justia LoRA, soft painterly style).',
    createdAt: '2026-12-07',
  },
  {
    id: 'builtin_justia_post2_s1',
    title: 'Justia Post 2 (Slide 1) — Chopping Fresh Herbs',
    mediaType: 'image',
    url: '/assets/social-media/justia-post2-s1-herbs.jpg?v=1',
    personaTag: 'Justia',
    status: 'Approved',
    notes: 'Post 2 Carousel Slide 1: Chopping fresh green herbs on wooden board (Amarette-selected).',
    createdAt: '2026-12-05',
  },
  {
    id: 'builtin_justia_post2_s2',
    title: 'Justia Post 2 (Slide 2) — Prepped Ingredients Bowl',
    mediaType: 'image',
    url: '/assets/social-media/justia-post2-s2-prep.jpg?v=1',
    personaTag: 'Justia',
    status: 'Approved',
    notes: 'Post 2 Carousel Slide 2: Holding colorful bowl of prepped veggies (Amarette-selected).',
    createdAt: '2026-12-05',
  },
  {
    id: 'builtin_justia_post2_s3',
    title: 'Justia Post 2 (Slide 3) — Tasting the Simmering Stew',
    mediaType: 'image',
    url: '/assets/social-media/justia-post2-s3-taste.jpg?v=1',
    personaTag: 'Justia',
    status: 'Approved',
    notes: 'Post 2 Carousel Slide 3: Side profile tasting simmering stew at the stove (Amarette-selected).',
    createdAt: '2026-12-05',
  },
  {
    id: 'builtin_justia_post2_s4',
    title: 'Justia Post 2 (Slide 4) — Serving the Stew',
    mediaType: 'image',
    url: '/assets/social-media/justia-post2-s4-serve.jpg?v=1',
    personaTag: 'Justia',
    status: 'Approved',
    notes: 'Post 2 Carousel Slide 4: Blushing shyly while serving steaming stew (Amarette-selected).',
    createdAt: '2026-12-05',
  },
  {
    id: 'builtin_justia_post1_debut',
    title: 'Justia Post 1 — Nervous Kitchen Debut (Spatula Pose)',
    mediaType: 'image',
    url: '/assets/social-media/justia-post1-debut.png?v=1',
    personaTag: 'Justia',
    status: 'Approved',
    notes: 'Post 1 of the Justia 10-Post Rollout (WAI v17 + browndust_wai_v9 0.9 + 4-ref IP-Adapter PLUS FACE).',
    createdAt: '2026-12-04',
  },
  {
    id: 'builtin_olivier_true_v8_modern',
    title: 'Olivier — True Modern Dusk Benchmark (Bible v8)',
    mediaType: 'image',
    url: '/assets/social-media/olivier-bible-v8.png?v=8',
    personaTag: 'Olivier',
    status: 'Benchmark',
    notes: 'Chancellor-approved Olivier hero portrait (WAI v17 + browndust_wai_v9 0.9 + 4-ref IP-Adapter PLUS FACE 0.70).',
    createdAt: '2026-12-04',
  },
  {
    id: 'builtin_olivier_true_v8_cozy',
    title: 'Olivier — Cozy Morning Kitchen Visit (v8)',
    mediaType: 'image',
    url: '/assets/social-media/olivier-cozy-v8.png?v=8',
    personaTag: 'Olivier',
    status: 'Approved',
    notes: 'Olivier visiting Justia’s kitchen (WAI v17 + BD2 LoRA + 4-ref IP-Adapter).',
    createdAt: '2026-12-04',
  },
  {
    id: 'builtin_justia_true_v8_regular',
    title: 'Justia (Regular) — Bakery & Cooking Benchmark (v8)',
    mediaType: 'image',
    url: '/assets/social-media/justia-bible-v8-regular.png?v=8',
    personaTag: 'Justia',
    status: 'Benchmark',
    notes: 'Regular Justia (short bob) benchmark via WAI v17 + browndust_wai_v9 (0.9) + 4-ref IP-Adapter PLUS FACE.',
    createdAt: '2026-12-04',
  },
  {
    id: 'builtin_justia_true_v8_sacred',
    title: 'Sacred Justia — Long Hair Tea & Pastries Benchmark (v8)',
    mediaType: 'image',
    url: '/assets/social-media/justia-bible-v8-sacred.png?v=8',
    personaTag: 'Justia',
    status: 'Benchmark',
    notes: 'Sacred Justia (long champagne-blonde hair) benchmark via WAI v17 + browndust_wai_v9 (0.9) + 4-ref IP-Adapter PLUS FACE.',
    createdAt: '2026-12-04',
  },
  {
    id: 'builtin_palette_true_v8_bedroom',
    title: 'Palette — True Anxious-Manic Bedroom Artist (Bible v8)',
    mediaType: 'image',
    url: '/assets/social-media/palette-bible-v8.png?v=8',
    personaTag: 'Palette',
    status: 'Benchmark',
    notes: 'Chancellor-approved true Palette benchmark (WAI v17 + browndust_wai_v9 0.9 + 4-ref IP-Adapter PLUS FACE 0.72).',
    createdAt: '2026-12-04',
  },
  {
    id: 'builtin_palette_true_v8_holiday',
    title: 'Palette — Cozy Holiday Couch (Anxious-Manic v8)',
    mediaType: 'image',
    url: '/assets/social-media/palette-holiday-cozy-v8.png?v=8',
    personaTag: 'Palette',
    status: 'Approved',
    notes: 'True anxious-manic Palette holiday couch portrait (WAI v17 + BD2 LoRA + 4-ref IP-Adapter).',
    createdAt: '2026-12-04',
  },
  // New Solo & Duo Modern Holiday Scenes
  {
    id: 'builtin_holiday_duo_justia_olivier',
    title: 'Justia & Olivier — Holiday Baking & Cocoa Duo',
    mediaType: 'image',
    url: '/assets/social-media/holiday-duo-justia-olivier.png?v=1',
    personaTag: 'Justia & Olivier',
    status: 'Approved',
    notes: 'Mother-daughter modern holiday scene (Pure Santa Justia + Magical Winter Olivier).',
    createdAt: '2026-12-04',
  },
  {
    id: 'builtin_holiday_duo_morpeah_eclipse',
    title: 'Morpeah & Eclipse — Midnight Lounge Holiday Duo',
    mediaType: 'image',
    url: '/assets/social-media/holiday-duo-morpeah-eclipse.png?v=1',
    personaTag: 'Morpeah & Eclipse',
    status: 'Approved',
    notes: 'Luxury midnight holiday champagne lounge duo.',
    createdAt: '2026-12-04',
  },
  {
    id: 'builtin_holiday_duo_mamonir_palette',
    title: 'Mamonir & Palette — Festive Studio Holiday Duo (v2)',
    mediaType: 'image',
    url: '/assets/social-media/holiday-duo-mamonir-palette.png?v=2',
    personaTag: 'Mamonir & Palette',
    status: 'Approved',
    notes: 'Miracle Santa Mamonir & Operation Christmas Palette holiday loft duo.',
    createdAt: '2026-12-04',
  },
  {
    id: 'builtin_holiday_solo_olivier',
    title: 'Olivier — Magical Winter Modern Boutique (Solo)',
    mediaType: 'image',
    url: '/assets/social-media/holiday-solo-olivier.png?v=1',
    personaTag: 'Olivier',
    status: 'Approved',
    notes: 'Olivier Character Bible portrait & modern holiday lifestyle shot.',
    createdAt: '2026-12-04',
  },
  {
    id: 'builtin_holiday_solo_valze',
    title: 'Valze — Ace Hunter Winter Penthouse (Solo)',
    mediaType: 'image',
    url: '/assets/social-media/holiday-solo-valze.png?v=1',
    personaTag: 'Valze',
    status: 'Approved',
    notes: 'Modern winter night balcony scene inspired by Ace Hunter Valze.',
    createdAt: '2026-12-04',
  },
  {
    id: 'builtin_holiday_solo_luvencia',
    title: 'Luvencia — Override Santa Holiday Lounge (Solo)',
    mediaType: 'image',
    url: '/assets/social-media/holiday-solo-luvencia.png?v=1',
    personaTag: 'Luvencia',
    status: 'Approved',
    notes: 'Modern holiday lounge scene inspired by Override Santa Luvencia.',
    createdAt: '2026-12-04',
  },
  // Official 3.5th Anniversary Reference Benchmarks
  {
    id: 'ref_pure_santa_justia',
    title: '[REF] Sacred Justia — Pure Santa (Official 3.5th Anniv.)',
    mediaType: 'image',
    url: '/assets/social-media/refs/ref-pure-santa-justia.jpg',
    personaTag: 'Justia',
    status: 'Benchmark',
    notes: 'Official BD2 3.5th Anniversary reference card.',
    createdAt: '2026-12-04',
  },
  {
    id: 'ref_magical_winter_olivier',
    title: '[REF] Olivier — Magical Winter (Official 3.5th Anniv.)',
    mediaType: 'image',
    url: '/assets/social-media/refs/ref-magical-winter-olivier.jpg',
    personaTag: 'Olivier',
    status: 'Benchmark',
    notes: 'Official BD2 3.5th Anniversary reference card.',
    createdAt: '2026-12-04',
  },
  {
    id: 'ref_miracle_present_palette',
    title: '[REF] Palette — Miracle Present (Official 3.5th Anniv.)',
    mediaType: 'image',
    url: '/assets/social-media/refs/ref-miracle-present-palette.jpg',
    personaTag: 'Palette',
    status: 'Benchmark',
    notes: 'Official BD2 3.5th Anniversary reference card.',
    createdAt: '2026-12-04',
  },
  {
    id: 'ref_override_santa_luvencia',
    title: '[REF] Luvencia — Override Santa (Official 3.5th Anniv.)',
    mediaType: 'image',
    url: '/assets/social-media/refs/ref-override-santa-luvencia.jpg',
    personaTag: 'Luvencia',
    status: 'Benchmark',
    notes: 'Official BD2 3.5th Anniversary reference card.',
    createdAt: '2026-12-04',
  },
  {
    id: 'ref_dominant_santa_valze',
    title: '[REF] Valze — Dominant Santa (Official 3.5th Anniv.)',
    mediaType: 'image',
    url: '/assets/social-media/refs/ref-dominant-santa-valze.jpg',
    personaTag: 'Valze',
    status: 'Benchmark',
    notes: 'Official BD2 3.5th Anniversary reference card.',
    createdAt: '2026-12-04',
  },
  {
    id: 'ref_ace_hunter_valze',
    title: '[REF] Valze — Ace Hunter (Official 3.5th Anniv.)',
    mediaType: 'image',
    url: '/assets/social-media/refs/ref-ace-hunter-valze.jpg',
    personaTag: 'Valze',
    status: 'Benchmark',
    notes: 'Official BD2 3.5th Anniversary reference card.',
    createdAt: '2026-12-04',
  },
  {
    id: 'ref_gift_from_winter_group',
    title: '[REF] A Gift From Winter — Full Group Key Art (Official)',
    mediaType: 'image',
    url: '/assets/social-media/refs/ref-gift-from-winter-group.jpg',
    personaTag: 'Group Reference',
    status: 'Benchmark',
    notes: 'Official BD2 3.5th Anniversary group poster.',
    createdAt: '2026-12-04',
  },
  {
    id: 'builtin_pure_santa_justia_reel',
    title: 'Pure Santa Sacred Justia — Holiday Baking Reel (Wan 2.2)',
    mediaType: 'video',
    url: '/assets/social-media/pure-santa-justia-reel.mp4?v=1',
    personaTag: 'Justia',
    status: 'Approved',
    notes: 'Animated from Pure Santa v5 on local RTX 5090 (Wan 2.2 14B I2V).',
    createdAt: '2026-12-03',
  },
  {
    id: 'builtin_pure_santa_justia_v6',
    title: 'Pure Santa Sacred Justia — Holiday Cookie Tray (v6)',
    mediaType: 'image',
    url: '/assets/social-media/pure-santa-justia-v6.png?v=1',
    personaTag: 'Justia',
    status: 'Approved',
    notes: 'Operation Christmas 3.5th Anniversary Pure Santa holiday baking portrait.',
    createdAt: '2026-12-03',
  },
  {
    id: 'builtin_pure_santa_justia_v5',
    title: 'Pure Santa Sacred Justia — Whipped Cream Whisk (v5)',
    mediaType: 'image',
    url: '/assets/social-media/pure-santa-justia-v5.png?v=1',
    personaTag: 'Justia',
    status: 'Approved',
    notes: 'Key frame for Pure Santa Holiday Baking Reel.',
    createdAt: '2026-12-03',
  },
  {
    id: 'builtin_op_christmas_mamonir',
    title: 'Miracle Santa Mamonir — Operation Christmas Portrait',
    mediaType: 'image',
    url: '/assets/social-media/op-christmas-mamonir.png?v=1',
    personaTag: 'Mamonir',
    status: 'Approved',
    notes: 'Operation Christmas 3.5th Anniversary holiday portrait.',
    createdAt: '2026-12-03',
  },
  {
    id: 'builtin_op_christmas_palette',
    title: 'Operation Christmas Palette — Snowflake Wand Portrait (v2)',
    mediaType: 'image',
    url: '/assets/social-media/op-christmas-palette.png?v=2',
    personaTag: 'Palette',
    status: 'Approved',
    notes: 'Operation Christmas 3.5th Anniversary holiday portrait.',
    createdAt: '2026-12-03',
  },
  {
    id: 'builtin_op_christmas_nebris',
    title: 'Operation Christmas Nebris — Candy Cane Santa Portrait',
    mediaType: 'image',
    url: '/assets/social-media/op-christmas-nebris.png?v=1',
    personaTag: 'Nebris',
    status: 'Approved',
    notes: 'Operation Christmas 3.5th Anniversary holiday portrait.',
    createdAt: '2026-12-03',
  },
  {
    id: 'builtin_justia_bible_v5',
    title: 'Justia — Bible Portrait v5 (Bakery Allure)',
    mediaType: 'image',
    url: '/assets/social-media/justia-bible-v5.png?v=5',
    personaTag: 'Justia',
    status: 'Approved',
    createdAt: '2026-12-03',
  },
  {
    id: 'builtin_mamonir_bible_v5',
    title: 'Mamonir — Bible Portrait v5 (Gothic Royal)',
    mediaType: 'image',
    url: '/assets/social-media/mamonir-bible-v5.png?v=5',
    personaTag: 'Mamonir',
    status: 'Approved',
    createdAt: '2026-12-03',
  },
  {
    id: 'builtin_palette_bible_v5',
    title: 'Palette — Bible Portrait v7 (Shattered Dream / Violet)',
    mediaType: 'image',
    url: '/assets/social-media/palette-bible-v5.png?v=7',
    personaTag: 'Palette',
    status: 'Approved',
    createdAt: '2026-12-03',
  },
  {
    id: 'builtin_eclipse_bible_v5',
    title: 'Eclipse — Bible Portrait v5 (Twilight Lounge)',
    mediaType: 'image',
    url: '/assets/social-media/eclipse-bible-v5.png?v=5',
    personaTag: 'Eclipse',
    status: 'Approved',
    createdAt: '2026-12-03',
  },
  {
    id: 'builtin_nebris_bible_v5',
    title: 'Nebris — Bible Portrait v7 (Labyrinth / Sunset)',
    mediaType: 'image',
    url: '/assets/social-media/nebris-bible-v5.png?v=7',
    personaTag: 'Nebris',
    status: 'Approved',
    createdAt: '2026-12-03',
  },
  {
    id: 'builtin_morpeah_bible_v5',
    title: 'Morpeah — Bible Portrait v7 (Apostle Terrace)',
    mediaType: 'image',
    url: '/assets/social-media/morpeah-bible-v5.png?v=7',
    personaTag: 'Morpeah',
    status: 'Approved',
    createdAt: '2026-12-03',
  },
  {
    id: 'builtin_justia_approved',
    title: 'Justia — Bakery Benchmark (Chancellor Approved)',
    mediaType: 'image',
    url: '/assets/social-media/justia-bakery-approved.jpg',
    personaTag: 'Justia',
    status: 'Benchmark',
    notes: 'Chancellor-approved fanservice / IG-safe aesthetic benchmark.',
    createdAt: '2026-12-03',
  },
  {
    id: 'builtin_justia_corset',
    title: 'Justia — Bakery Corset Alt',
    mediaType: 'image',
    url: '/assets/social-media/justia-bakery-corset.jpg',
    personaTag: 'Justia',
    status: 'Draft',
    createdAt: '2026-12-03',
  },
  {
    id: 'builtin_justia_concept',
    title: 'Justia — Concept Portrait v4',
    mediaType: 'image',
    url: '/assets/social-media/justia-concept.jpg?v=4',
    personaTag: 'Justia',
    status: 'Approved',
    createdAt: '2026-12-03',
  },
  {
    id: 'builtin_justia_reel',
    title: 'Justia — Wan 2.2 I2V Reel',
    mediaType: 'video',
    url: '/assets/social-media/justia-reel.mp4?v=1',
    personaTag: 'Justia',
    status: 'Draft',
    notes: 'Rendered locally on RTX 5090 (Wan 2.2 14B I2V).',
    createdAt: '2026-12-03',
  },
  {
    id: 'builtin_mamonir_concept',
    title: 'Mamonir — Gothic Royal Portrait',
    mediaType: 'image',
    url: '/assets/social-media/mamonir-concept.jpg?v=4',
    personaTag: 'Mamonir',
    status: 'Approved',
    createdAt: '2026-12-03',
  },
  {
    id: 'builtin_mamonir_reel',
    title: 'Mamonir — Wan 2.2 I2V Reel',
    mediaType: 'video',
    url: '/assets/social-media/mamonir-reel.mp4?v=1',
    personaTag: 'Mamonir',
    status: 'Draft',
    notes: 'Rendered locally on RTX 5090 (Wan 2.2 14B I2V).',
    createdAt: '2026-12-03',
  },
  {
    id: 'builtin_palette_concept',
    title: 'Palette — Cozy Atelier Portrait',
    mediaType: 'image',
    url: '/assets/social-media/palette-concept.jpg?v=4',
    personaTag: 'Palette',
    status: 'Approved',
    createdAt: '2026-12-03',
  },
  {
    id: 'builtin_palette_reel',
    title: 'Palette — Wan 2.2 I2V Reel',
    mediaType: 'video',
    url: '/assets/social-media/palette-reel.mp4?v=1',
    personaTag: 'Palette',
    status: 'Draft',
    notes: 'Rendered locally on RTX 5090 (Wan 2.2 14B I2V).',
    createdAt: '2026-12-03',
  },
  {
    id: 'builtin_eclipse_concept',
    title: 'Eclipse — Concept Portrait',
    mediaType: 'image',
    url: '/assets/social-media/eclipse-concept.jpg?v=4',
    personaTag: 'Eclipse',
    status: 'Draft',
    createdAt: '2026-12-03',
  },
  {
    id: 'builtin_nebris_concept',
    title: 'Nebris — Concept Portrait',
    mediaType: 'image',
    url: '/assets/social-media/nebris-concept.jpg?v=4',
    personaTag: 'Nebris',
    status: 'Draft',
    createdAt: '2026-12-03',
  },
  {
    id: 'builtin_morpeah_concept',
    title: 'Morpeah — Concept Portrait',
    mediaType: 'image',
    url: '/assets/social-media/morpeah-concept.jpg?v=4',
    personaTag: 'Morpeah',
    status: 'Draft',
    createdAt: '2026-12-03',
  },
];

export function StudioMediaVaultView({
  vaultItems,
  contentDrafts,
  canEdit,
  onSaveVault,
  onStageToCalendar,
}: StudioMediaVaultViewProps) {
  const [typeFilter, setTypeFilter] = useState<'all' | 'image' | 'video'>('all');
  const [personaFilter, setPersonaFilter] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [activeItem, setActiveItem] = useState<MediaVaultItem | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  // Add asset form
  const [newTitle, setNewTitle] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newType, setNewType] = useState<'image' | 'video'>('image');
  const [newPersona, setNewPersona] = useState('Justia');
  const [newPrompt, setNewPrompt] = useState('');

  // Image Editor Adjustments
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturate, setSaturate] = useState(100);
  const [cropAspect, setCropAspect] = useState<'original' | '9:16' | '4:5' | '1:1'>('original');
  const [videoSpeed, setVideoSpeed] = useState(1);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  // Merge Firestore vaultItems (overrides) + built-in studio files + any extra draft media
  const mergedItems = useMemo(() => {
    const byId = new Map<string, MediaVaultItem>();
    for (const b of BUILTIN_STUDIO_ASSETS) byId.set(b.id, b);
    for (const v of vaultItems) byId.set(v.id, v);
    // Attach prompts from drafts if matching URL
    const promptByUrl = new Map<string, string>();
    for (const d of contentDrafts) {
      if (d.imageUrl && d.visualPrompt) promptByUrl.set(d.imageUrl.split('?')[0], d.visualPrompt);
      if (d.videoUrl && d.visualPrompt) promptByUrl.set(d.videoUrl.split('?')[0], d.visualPrompt);
    }
    return Array.from(byId.values()).map((item) => {
      if (!item.prompt) {
        const matched = promptByUrl.get(item.url.split('?')[0]);
        if (matched) return { ...item, prompt: matched };
      }
      return item;
    });
  }, [vaultItems, contentDrafts]);

  const personaTags = useMemo(
    () => ['All', ...Array.from(new Set(mergedItems.map((i) => i.personaTag)))],
    [mergedItems]
  );

  const filtered = mergedItems.filter((item) => {
    if (typeFilter !== 'all' && item.mediaType !== typeFilter) return false;
    if (personaFilter !== 'All' && item.personaTag !== personaFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.personaTag.toLowerCase().includes(q) ||
      (item.notes || '').toLowerCase().includes(q)
    );
  });

  function openInspector(item: MediaVaultItem) {
    setActiveItem({ ...item });
    setBrightness(100);
    setContrast(100);
    setSaturate(100);
    setCropAspect('original');
    setVideoSpeed(1);
  }

  async function saveInspectorChanges() {
    if (!canEdit || !activeItem) return;
    const exists = vaultItems.some((v) => v.id === activeItem.id);
    const next = exists
      ? vaultItems.map((v) => (v.id === activeItem.id ? activeItem : v))
      : [activeItem, ...vaultItems];
    await onSaveVault(next);
  }

  async function compressAndUploadFiles(files: FileList | File[]) {
    if (!canEdit) return;
    const imgFiles = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (imgFiles.length === 0) {
      alert('Direct browser upload supports images. For MP4 videos, paste the studio URL.');
      return;
    }
    const newItems: MediaVaultItem[] = [];
    for (const file of imgFiles.slice(0, 6)) {
      const dataUrl = await new Promise<string | null>((resolve) => {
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
            if (!ctx) return resolve(null);
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL('image/jpeg', 0.78));
          };
          img.onerror = () => resolve(null);
          img.src = String(reader.result);
        };
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(file);
      });
      if (!dataUrl) continue;
      newItems.push({
        id: `vault_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
        title: file.name.replace(/\.[^.]+$/, ''),
        mediaType: 'image',
        url: dataUrl,
        personaTag: newPersona || 'Justia',
        status: 'Draft',
        createdAt: new Date().toISOString().slice(0, 10),
      });
    }
    if (newItems.length > 0) {
      await onSaveVault([...newItems, ...vaultItems]);
      setShowAddForm(false);
      openInspector(newItems[0]);
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files?.length) {
      await compressAndUploadFiles(e.target.files);
      e.target.value = '';
    }
  }

  async function handleAddByUrl() {
    if (!canEdit || !newTitle.trim() || !newUrl.trim()) return;
    const item: MediaVaultItem = {
      id: `vault_${Date.now().toString(36)}`,
      title: newTitle.trim(),
      mediaType: newType,
      url: newUrl.trim(),
      personaTag: newPersona.trim() || 'General',
      status: 'Draft',
      prompt: newPrompt.trim() || undefined,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    await onSaveVault([item, ...vaultItems]);
    setNewTitle('');
    setNewUrl('');
    setNewPrompt('');
    setShowAddForm(false);
    openInspector(item);
  }

  function exportEditedImage() {
    if (!activeItem || activeItem.mediaType !== 'image') return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      let sx = 0;
      let sy = 0;
      let sw = img.width;
      let sh = img.height;
      if (cropAspect !== 'original') {
        const targetRatio =
          cropAspect === '9:16' ? 9 / 16 : cropAspect === '4:5' ? 4 / 5 : 1;
        const srcRatio = img.width / img.height;
        if (srcRatio > targetRatio) {
          sw = img.height * targetRatio;
          sx = (img.width - sw) / 2;
        } else {
          sh = img.width / targetRatio;
          sy = (img.height - sh) / 2;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(sw);
      canvas.height = Math.round(sh);
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturate}%)`;
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = `${activeItem.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-edited.png`;
      a.click();
    };
    img.src = activeItem.url;
  }

  return (
    <div className="flex flex-col h-full min-h-0 gap-4">
      {/* Toolbar */}
      <div className="bg-[#161922] border border-white/10 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'image', 'video'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer border ${
                typeFilter === t
                  ? 'bg-rose-500/20 border-rose-400/50 text-rose-200'
                  : 'bg-[#0F1117] border-white/10 text-slate-400 hover:text-white'
              }`}
            >
              {t === 'all' ? `All (${mergedItems.length})` : t === 'image' ? '🖼️ Pictures' : '🎬 Videos'}
            </button>
          ))}
          <select
            value={personaFilter}
            onChange={(e) => setPersonaFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg bg-[#0F1117] border border-white/10 text-xs text-slate-200"
          >
            {personaTags.map((tag) => (
              <option key={tag} value={tag}>
                Persona: {tag}
              </option>
            ))}
          </select>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search vault assets..."
            className="px-3 py-1.5 rounded-lg bg-[#0F1117] border border-white/10 text-xs text-white placeholder-slate-500 w-48"
          />
        </div>

        {canEdit && (
          <button
            onClick={() => setShowAddForm((s) => !s)}
            className="px-3.5 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-white text-xs font-semibold cursor-pointer"
          >
            {showAddForm ? '✕ Close Upload' : '+ Upload / Add Media'}
          </button>
        )}
      </div>

      {/* Add / Upload Drawer */}
      {showAddForm && canEdit && (
        <div className="bg-[#161922] border border-rose-400/35 rounded-xl p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2 border-r-0 md:border-r border-white/10 md:pr-4">
            <div className="text-xs font-bold text-rose-300 uppercase tracking-wider">
              Upload Picture from Computer
            </div>
            <p className="text-xs text-slate-400">
              Instantly adds your edited image or reference benchmark to the Digital Vault.
            </p>
            <div className="flex items-center gap-2">
              <input
                value={newPersona}
                onChange={(e) => setNewPersona(e.target.value)}
                placeholder="Persona tag (e.g. Justia)"
                className="px-2.5 py-1.5 rounded-lg bg-[#0F1117] border border-white/15 text-xs text-white w-40"
              />
              <label
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (e.dataTransfer.files?.length) compressAndUploadFiles(e.dataTransfer.files);
                }}
                className="px-3.5 py-2 rounded-lg bg-violet-500/20 hover:bg-violet-500/30 border border-dashed border-violet-400/50 text-violet-100 text-xs font-semibold cursor-pointer inline-block"
              >
                📤 Choose or Drop Images (multi-select)
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold text-amber-300 uppercase tracking-wider">
              Link Studio Image / Video URL
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Asset title"
                className="px-2.5 py-1.5 rounded-lg bg-[#0F1117] border border-white/15 text-xs text-white"
              />
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value as 'image' | 'video')}
                className="px-2.5 py-1.5 rounded-lg bg-[#0F1117] border border-white/15 text-xs text-white"
              >
                <option value="image">Picture</option>
                <option value="video">Video / Reel</option>
              </select>
            </div>
            <input
              value={newUrl}
              onChange={(e) => setNewUrl(e.target.value)}
              placeholder="/assets/social-media/... or https://..."
              className="w-full px-2.5 py-1.5 rounded-lg bg-[#0F1117] border border-white/15 text-xs text-white"
            />
            <div className="flex justify-end">
              <button
                onClick={handleAddByUrl}
                className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold cursor-pointer"
              >
                Add to Vault
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Vault Grid */}
      <div className="flex-1 min-h-0 overflow-y-auto pr-1 pb-4">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5">
          {filtered.map((item) => (
            <div
              key={item.id}
              onClick={() => openInspector(item)}
              className="group bg-[#161922] border border-white/10 hover:border-rose-400/50 rounded-xl overflow-hidden cursor-pointer transition flex flex-col shrink-0"
            >
              <div className="relative w-full aspect-[3/4] shrink-0 bg-[#0B0D12] overflow-hidden">
              {item.mediaType === 'video' ? (
                <>
                  <video
                    src={item.url}
                    muted
                    playsInline
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                  />
                  <div className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-black/70 text-[10px] font-bold text-rose-300 border border-rose-400/40">
                    🎬 REEL MP4
                  </div>
                </>
              ) : (
                <img
                  src={item.url}
                  alt={item.title}
                  loading="lazy"
                  className="w-full h-full object-cover object-top group-hover:scale-105 transition duration-300"
                />
              )}
              <span
                className={`absolute top-2 right-2 px-2 py-0.5 rounded-md text-[10px] font-bold backdrop-blur ${
                  item.status === 'Benchmark'
                    ? 'bg-amber-500/90 text-slate-950'
                    : item.status === 'Approved'
                      ? 'bg-emerald-500/90 text-slate-950'
                      : item.status === 'Needs Revision'
                        ? 'bg-red-500/90 text-white'
                        : 'bg-black/70 text-slate-200'
                }`}
              >
                {item.status}
              </span>
            </div>
            <div className="p-2.5 space-y-1 shrink-0">
              <div className="text-xs font-semibold text-white truncate">{item.title}</div>
              <div className="flex items-center justify-between text-[10px] text-slate-400">
                <span className="text-rose-300">{item.personaTag}</span>
                <span>{item.createdAt}</span>
              </div>
            </div>
          </div>
        ))}
        </div>
      </div>

      {/* Full-Screen Media Inspector & Picture/Video Editor Modal */}
      {activeItem && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveItem(null);
          }}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
        >
          <div className="bg-[#161922] border border-white/15 rounded-2xl w-full max-w-5xl max-h-[90vh] overflow-hidden flex flex-col lg:flex-row">
            {/* Left Media Canvas */}
            <div className="flex-1 bg-[#0A0C10] flex flex-col items-center justify-center p-4 min-h-[300px] relative overflow-hidden">
              {activeItem.mediaType === 'video' ? (
                <div className="flex flex-col items-center gap-3 w-full">
                  <video
                    ref={videoRef}
                    src={activeItem.url}
                    controls
                    loop
                    autoPlay
                    playsInline
                    className="max-h-[65vh] rounded-xl border border-white/15"
                  />
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-slate-400">Speed:</span>
                    {[0.5, 1, 1.5].map((sp) => (
                      <button
                        key={sp}
                        onClick={() => {
                          setVideoSpeed(sp);
                          if (videoRef.current) videoRef.current.playbackRate = sp;
                        }}
                        className={`px-2 py-0.5 rounded cursor-pointer ${
                          videoSpeed === sp
                            ? 'bg-rose-500 text-white font-bold'
                            : 'bg-white/10 text-slate-300'
                        }`}
                      >
                        {sp}x
                      </button>
                    ))}
                    <a
                      href={activeItem.url}
                      download
                      className="ml-2 px-2.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/30"
                    >
                      ⬇ Download MP4
                    </a>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3 w-full">
                  <div
                    className={`overflow-hidden rounded-xl border border-white/15 flex items-center justify-center max-h-[62vh] ${
                      cropAspect === '9:16'
                        ? 'aspect-[9/16]'
                        : cropAspect === '4:5'
                          ? 'aspect-[4/5]'
                          : cropAspect === '1:1'
                            ? 'aspect-square'
                            : ''
                    }`}
                  >
                    <img
                      src={activeItem.url}
                      alt={activeItem.title}
                      style={{
                        filter: `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturate}%)`,
                      }}
                      className="max-h-[62vh] w-full h-full object-cover"
                    />
                  </div>
                  {/* Built-in Image Adjustments */}
                  <div className="w-full max-w-lg bg-[#161922] border border-white/10 rounded-xl p-3 space-y-2 text-[11px]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-slate-300">Quick Studio Edit</span>
                      <div className="flex gap-1">
                        {(['original', '9:16', '4:5', '1:1'] as const).map((ar) => (
                          <button
                            key={ar}
                            onClick={() => setCropAspect(ar)}
                            className={`px-2 py-0.5 rounded cursor-pointer ${
                              cropAspect === ar
                                ? 'bg-rose-500 text-white font-bold'
                                : 'bg-white/5 text-slate-400'
                            }`}
                          >
                            {ar}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <label className="text-slate-400">
                        Bright ({brightness}%)
                        <input
                          type="range"
                          min={60}
                          max={140}
                          value={brightness}
                          onChange={(e) => setBrightness(Number(e.target.value))}
                          className="w-full accent-rose-500"
                        />
                      </label>
                      <label className="text-slate-400">
                        Contrast ({contrast}%)
                        <input
                          type="range"
                          min={60}
                          max={140}
                          value={contrast}
                          onChange={(e) => setContrast(Number(e.target.value))}
                          className="w-full accent-rose-500"
                        />
                      </label>
                      <label className="text-slate-400">
                        Color ({saturate}%)
                        <input
                          type="range"
                          min={50}
                          max={150}
                          value={saturate}
                          onChange={(e) => setSaturate(Number(e.target.value))}
                          className="w-full accent-rose-500"
                        />
                      </label>
                    </div>
                    <div className="flex justify-between pt-1">
                      <button
                        onClick={() => {
                          setBrightness(100);
                          setContrast(100);
                          setSaturate(100);
                          setCropAspect('original');
                        }}
                        className="text-slate-400 hover:text-white cursor-pointer"
                      >
                        Reset
                      </button>
                      <button
                        onClick={exportEditedImage}
                        className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold cursor-pointer"
                      >
                        ⬇ Export Edited PNG
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Right Metadata & Director Review Rail */}
            <div className="w-full lg:w-80 border-t lg:border-t-0 lg:border-l border-white/10 p-4 overflow-y-auto space-y-3 bg-[#161922]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-rose-300">
                  Asset Inspector
                </span>
                <button
                  onClick={() => setActiveItem(null)}
                  className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Title</label>
                <input
                  value={activeItem.title}
                  onChange={(e) => setActiveItem({ ...activeItem, title: e.target.value })}
                  disabled={!canEdit}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#0F1117] border border-white/15 text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Persona</label>
                  <input
                    value={activeItem.personaTag}
                    onChange={(e) => setActiveItem({ ...activeItem, personaTag: e.target.value })}
                    disabled={!canEdit}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#0F1117] border border-white/15 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Review Status</label>
                  <select
                    value={activeItem.status}
                    onChange={(e) =>
                      setActiveItem({
                        ...activeItem,
                        status: e.target.value as MediaVaultItem['status'],
                      })
                    }
                    disabled={!canEdit}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#0F1117] border border-white/15 text-xs text-white"
                  >
                    <option value="Benchmark">Benchmark</option>
                    <option value="Approved">Approved</option>
                    <option value="Draft">Draft</option>
                    <option value="Needs Revision">Needs Revision</option>
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] text-slate-400">ComfyUI / Visual Prompt</label>
                  {activeItem.prompt && (
                    <button
                      onClick={() => {
                        navigator.clipboard?.writeText(activeItem.prompt || '').catch(() => {});
                        setCopiedPrompt(true);
                        setTimeout(() => setCopiedPrompt(false), 1400);
                      }}
                      className="text-[10px] text-rose-300 cursor-pointer"
                    >
                      {copiedPrompt ? '✓ Copied' : '📋 Copy'}
                    </button>
                  )}
                </div>
                <textarea
                  rows={4}
                  value={activeItem.prompt || ''}
                  onChange={(e) => setActiveItem({ ...activeItem, prompt: e.target.value })}
                  disabled={!canEdit}
                  placeholder="Positive prompt / LoRA notes..."
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#0F1117] border border-white/15 text-[11px] text-slate-200 font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  Director & Compliance Notes
                </label>
                <textarea
                  rows={3}
                  value={activeItem.notes || ''}
                  onChange={(e) => setActiveItem({ ...activeItem, notes: e.target.value })}
                  disabled={!canEdit}
                  placeholder="e.g. Raise neckline slightly, approve for IG Reel..."
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#0F1117] border border-white/15 text-xs text-slate-200"
                />
              </div>

              <div className="space-y-2 pt-2 border-t border-white/10">
                {canEdit && (
                  <button
                    onClick={async () => {
                      await saveInspectorChanges();
                      setActiveItem(null);
                    }}
                    className="w-full py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold cursor-pointer"
                  >
                    💾 Save Asset Notes & Status
                  </button>
                )}
                {canEdit && (
                  <button
                    onClick={() => {
                      onStageToCalendar(activeItem);
                      setActiveItem(null);
                    }}
                    className="w-full py-2 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 text-rose-200 text-xs font-semibold cursor-pointer"
                  >
                    📅 Stage as Calendar Post / Reel
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
