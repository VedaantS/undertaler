// Deltarune save parser (Chapters 1–4)
// Field layout verified against tennaproject/tenna-editor (TypeScript source).
// Format: plain text, one value per line, CRLF line endings.
//
// Two file versions:
//   V1 — Chapter 1 only  (~10,318 lines, 9,999 flags)
//   V2 — Chapters 2–5    (~3,055 lines,  2,500 flags)
// Both share the same header (lines 0–15) and character-block structure.

export const PRIMARY_FILE = 'filech1_0';

export function getSaveFiles(chapter) {
  const n = String(chapter).replace('ch', '');
  return [0,1,2,3,4,9].map(i => `filech${n}_${i}`).concat(['dr.ini']);
}
export function getSlotFile(chapter, slot) {
  return `filech${String(chapter).replace('ch','')}_${slot}`;
}

// ── Lookup tables ─────────────────────────────────────────────────────────────
export const CHARACTERS = { 0:'Empty', 1:'Kris', 2:'Susie', 3:'Ralsei', 4:'Noelle' };

export const WEAPONS = {
  0:'Empty',    1:'Wood Blade', 2:'Mane Ax',    3:'Red Scarf',   4:'EverybodyWeapon',
  5:'Spookysword', 6:'Brave Ax', 7:'Devilsknife', 8:'Trefoil',  9:'Ragger',
  10:'DaintyScarf', 11:'TwistedSwd', 12:'SnowRing', 13:'ThornRing', 14:'BounceBlade',
  15:'CheerScarf', 16:'MechaSaber', 17:'AutoAxe', 18:'FiberScarf', 19:'Ragger2',
  20:'BrokenSwd', 21:'PuppetScarf', 22:'FreezeRing', 23:'Saber10', 24:'ToxicAxe',
  25:'FlexScarf', 26:'BlackShard',
  50:'JingleBlade', 51:'ScarfMark', 52:'JusticeAxe', 53:'Winglade', 54:'AbsorbAx',
};

export const ARMORS = {
  0:'Empty', 1:'Amber Card', 2:'Dice Brace', 3:'Pink Ribbon', 4:'White Ribbon',
  5:'Iron Shackle', 6:'MouseToken', 7:'Jevilstail', 8:'Silver Card', 9:'TwinRibbon',
  10:'GlowWrist', 11:'ChainMail', 12:'B.ShotBowtie', 13:'SpikeBand', 14:'Silver Watch',
  15:'TensionBow', 16:'Mannequin', 17:'DarkGoldBand', 18:'SkyMantle', 19:'SpikeShackle',
  20:'FrayedBowtie', 21:'Dealmaker', 22:'RoyalPin', 23:'ShadowMantle', 24:'LodeStone',
  25:'GingerGuard', 26:'BlueRibbon', 27:'TennaTie',
  50:'Waferguard', 51:'MysticBand', 52:'PowerBand', 53:'PrincessRBN', 54:'GoldWidow',
};

export const CONSUMABLES = {
  0:'Empty', 1:'Dark Candy', 2:'ReviveMint', 3:'Glowshard', 4:'Manual',
  5:'BrokenCake', 6:'TopCake', 7:'SpinCake', 8:'Darkburger', 9:'LancerCookie',
  10:'GigaSalad', 11:'ClubsSandwich', 12:'HeartsDonut', 13:'ChocoDiamond',
  14:'FavSandwich', 15:'RouxlsRoux', 16:'CD Bagel', 17:'Mannequin',
  18:'Kris Tea', 19:'Noelle Tea', 20:'Ralsei Tea', 21:'Susie Tea',
  22:'DD-Burger', 23:'LightCandy', 24:'ButlerJuice', 25:'SpaghettiCode',
  26:'JavaCookie', 27:'TensionBit', 28:'TensionGem', 29:'TensionMax',
  30:'ReviveDust', 31:'ReviveBrite', 32:'S. POISON', 33:'DogDollar',
  34:'TVDinner', 35:'Pipis', 36:'FlatSoda', 37:'TVSlop', 38:'ExecBuffet',
  39:'DeluxeDinner',
  60:'AncientSweet', 61:'Rhapsotea', 62:'Scarlixir', 63:'BitterTear',
};

export const KEY_ITEMS = {
  0:'Empty', 1:'Cell Phone', 2:'Egg', 3:'BrokenCake', 4:'Broken Key A',
  5:'Door Key', 6:'Broken Key B', 7:'Broken Key C', 8:'Lancer',
  9:'Rouxls Kaard', 10:'EmptyDisk', 11:'LoadedDisk', 12:'KeyGen',
  13:'ShadowCrystal', 14:'Starwalker', 15:'PureCrystal', 16:'OddController',
  17:'BackstagePass', 18:'TripTicket', 19:'LancerCon',
  30:'SheetMusic', 31:'ClaimbClaws',
};

export const LW_WEAPONS = {
  0:'Empty', 2:'Pencil', 6:'Halloween Pencil', 7:'Lucky Pencil',
  12:'Eraser', 13:'Mech. Pencil', 15:'Holiday Pencil', 16:'CactusNeedle',
  17:'BlackShard', 18:'QuillPen',
};
export const LW_ARMORS = {
  0:'Empty', 3:'Bandage', 14:'Wristwatch',
};

// ── Header field definitions (indices 0–15, shared V1 + V2) ──────────────────
export const HEADER_FIELDS = [
  { idx: 0,  key: 'playerName',   label: 'KRIS NAME',       type: 'text' },
  { idx: 1,  key: 'vesselName',   label: 'VESSEL NAME',     type: 'text' },
  // 2–6: unknown/skip
  { idx: 7,  key: 'party0',       label: 'PARTY SLOT 1',    type: 'charselect' },
  { idx: 8,  key: 'party1',       label: 'PARTY SLOT 2',    type: 'charselect' },
  { idx: 9,  key: 'party2',       label: 'PARTY SLOT 3',    type: 'charselect' },
  { idx: 10, key: 'money',        label: 'GOLD (G)',         type: 'number', min: 0 },
  { idx: 11, key: 'xp',           label: 'EXP',             type: 'number', min: 0 },
  { idx: 12, key: 'lv',           label: 'LV',              type: 'number', min: 1, max: 20 },
  { idx: 15, key: 'inDarkWorld',  label: 'IN DARK WORLD',   type: 'bool' },
];

// ── Character block layout (fields per character, relative offsets) ───────────
// V1 block: 8 base + 4×8 weapon stat sub-blocks + 12 spells = 52 fields per char
// V2 block: 8 base + 4×10 weapon stat sub-blocks + 12 spells = 60 fields per char
// We only edit the first 8 base fields (stats + equipment) per character.
export const CHAR_BASE_FIELDS = [
  { rel: 0, key: 'hp',            label: 'HP',              type: 'number', min: 0 },
  { rel: 1, key: 'maxhp',         label: 'MAX HP',          type: 'number', min: 0 },
  { rel: 2, key: 'at',            label: 'AT',              type: 'number', min: 0 },
  { rel: 3, key: 'def',           label: 'DF',              type: 'number', min: 0 },
  { rel: 4, key: 'magic',         label: 'MAGIC',           type: 'number', min: 0 },
  { rel: 5, key: 'guts',          label: 'GUTS',            type: 'number', min: 0 },
  { rel: 6, key: 'weapon',        label: 'WEAPON',          type: 'drweapon' },
  { rel: 7, key: 'primaryArmor',  label: 'ARMOR (1)',       type: 'drarmor' },
  { rel: 8, key: 'secondaryArmor',label: 'ARMOR (2)',       type: 'drarmor' },
];

// V1 per-char block size (base + 4×8 weapon stats + 12 spells)
const V1_CHAR_BLOCK = 9 + 4 * 8 + 12; // = 9 + 32 + 12 = 53
// V2 per-char block size (base + 4×10 weapon stats + 12 spells)
const V2_CHAR_BLOCK = 9 + 4 * 10 + 12; // = 9 + 40 + 12 = 61

const CHAR_COUNT_V1 = 4; // Kris, Susie, Ralsei, Noelle
const CHAR_COUNT_V2 = 5; // + extra

const HEADER_END = 16; // first character block starts here

// ── Version detection ─────────────────────────────────────────────────────────
function detectVersion(raw) {
  // V1 files have ~10,000+ lines; V2 have ~3,000
  return raw.length > 5000 ? 'v1' : 'v2';
}

function charBlockSize(version)  { return version === 'v1' ? V1_CHAR_BLOCK : V2_CHAR_BLOCK; }
function charCount(version)      { return version === 'v1' ? CHAR_COUNT_V1 : CHAR_COUNT_V2; }

function charBlockStart(version, charIndex) {
  return HEADER_END + charIndex * charBlockSize(version);
}

// After all character blocks: battle globals (3 lines), then inventory section
function inventoryStart(version) {
  return HEADER_END + charCount(version) * charBlockSize(version) + 3;
}

// After inventory (V1: 52 lines, V2: 26+96+72=194 lines): tension (2 lines), then light world
function lightWorldStart(version) {
  const invSize = version === 'v1' ? 52 : 194;
  return inventoryStart(version) + invSize + 2;
}

// Light world layout (15 fields)
const LW_FIELD_OFFSETS = [
  { rel: 0,  key: 'lw_weapon',  label: 'LW WEAPON',  type: 'lwweapon' },
  { rel: 1,  key: 'lw_armor',   label: 'LW ARMOR',   type: 'lwarmor' },
  { rel: 2,  key: 'lw_exp',     label: 'LW EXP',     type: 'number' },
  { rel: 3,  key: 'lw_lv',      label: 'LW LV',      type: 'number' },
  { rel: 4,  key: 'lw_gold',    label: 'LW GOLD',    type: 'number' },
  { rel: 5,  key: 'lw_hp',      label: 'LW HP',      type: 'number' },
  { rel: 6,  key: 'lw_maxhp',   label: 'LW MAX HP',  type: 'number' },
  { rel: 7,  key: 'lw_at',      label: 'LW AT',      type: 'number' },
  { rel: 8,  key: 'lw_def',     label: 'LW DEF',     type: 'number' },
];

// Flag section starts after light world (16 light-world lines including 8 item pairs)
function flagsStart(version) {
  return lightWorldStart(version) + 16;
}

// Tail section: after flags
function tailStart(version) {
  const flagCount = version === 'v1' ? 9999 : 2500;
  return flagsStart(version) + flagCount;
}

// ── Key flag indices (within the flags array, not absolute line numbers) ──────
export const KEY_FLAGS = {
  40:  { key: 'violenceCount', label: 'VIOLENCE COUNT',  type: 'number' },
  41:  { key: 'spareCount',    label: 'SPARE COUNT',     type: 'number' },
  44:  { key: 'killCount',     label: 'KILL COUNT',      type: 'number' },
  247: { key: 'sparedKing',    label: 'SPARED KING',     type: 'bool' },
  248: { key: 'violentEnd',    label: 'VIOLENT ENDING',  type: 'bool' },
  915: { key: 'snowgraveProgress', label: 'SNOWGRAVE PROGRESS', type: 'number' },
};

// ── Parser ────────────────────────────────────────────────────────────────────
export function parse(content) {
  const crlf = content.includes('\r\n');
  const raw  = content.split('\n').map(l => l.replace(/\r$/, '').replace(/\s+$/, ''));
  const ver  = detectVersion(raw);
  const data = { _raw: raw, _crlf: crlf, _ver: ver,
                 _trailingEol: crlf ? content.endsWith('\r\n') : content.endsWith('\n') };

  // Header
  for (const f of HEADER_FIELDS) {
    const v = raw[f.idx] ?? '';
    data[f.key] = f.type === 'number' ? (parseFloat(v) || 0)
                : f.type === 'bool'   ? (parseFloat(v) === 1)
                : f.type === 'charselect' ? (parseFloat(v) || 0)
                : v;
  }

  // Character blocks (named kris_*, susie_*, ralsei_*, noelle_*)
  const charNames = ['kris', 'susie', 'ralsei', 'noelle', 'extra'];
  for (let c = 0; c < charCount(ver); c++) {
    const base = charBlockStart(ver, c);
    const prefix = charNames[c] + '_';
    for (const f of CHAR_BASE_FIELDS) {
      const v = raw[base + f.rel] ?? '0';
      data[prefix + f.key] = f.type === 'bool' ? parseFloat(v) === 1 : (parseFloat(v) || 0);
    }
  }

  // Light world
  const lwBase = lightWorldStart(ver);
  for (const f of LW_FIELD_OFFSETS) {
    data[f.key] = parseFloat(raw[lwBase + f.rel] ?? '0') || 0;
  }

  // Key flags
  const fBase = flagsStart(ver);
  for (const [idx, f] of Object.entries(KEY_FLAGS)) {
    const v = parseFloat(raw[fBase + Number(idx)] ?? '0') || 0;
    data[f.key] = f.type === 'bool' ? v === 1 : v;
  }

  // Tail: plot, room, time
  const tBase = tailStart(ver);
  data.plot = parseFloat(raw[tBase]     ?? '0') || 0;
  data.room = parseFloat(raw[tBase + 1] ?? '0') || 0;
  data.time = parseFloat(raw[tBase + 2] ?? '0') || 0;

  return data;
}

export function serialize(data) {
  const raw = [...data._raw];
  const ver = data._ver;
  const eol = data._crlf ? '\r\n' : '\n';

  function set(idx, val) { if (idx < raw.length) raw[idx] = String(val); }

  // Header
  for (const f of HEADER_FIELDS) {
    set(f.idx, f.type === 'bool' ? (data[f.key] ? '1' : '0') : data[f.key] ?? '');
  }

  // Character blocks
  const charNames = ['kris', 'susie', 'ralsei', 'noelle', 'extra'];
  for (let c = 0; c < charCount(ver); c++) {
    const base = charBlockStart(ver, c);
    const prefix = charNames[c] + '_';
    for (const f of CHAR_BASE_FIELDS) {
      set(base + f.rel, f.type === 'bool' ? (data[prefix + f.key] ? '1' : '0') : (data[prefix + f.key] ?? 0));
    }
  }

  // Light world
  const lwBase = lightWorldStart(ver);
  for (const f of LW_FIELD_OFFSETS) {
    set(lwBase + f.rel, data[f.key] ?? 0);
  }

  // Key flags
  const fBase = flagsStart(ver);
  for (const [idx, f] of Object.entries(KEY_FLAGS)) {
    set(fBase + Number(idx), f.type === 'bool' ? (data[f.key] ? '1' : '0') : (data[f.key] ?? 0));
  }

  // Tail
  const tBase = tailStart(ver);
  set(tBase,     data.plot ?? 0);
  set(tBase + 1, data.room ?? 0);
  set(tBase + 2, data.time ?? 0);

  const rawLines = raw[raw.length - 1] === '' ? raw.slice(0, -1) : raw;
  const body = rawLines.map((v, i) => {
    if (v === '' || v === undefined) return eol;
    if (i === 0 || i === 1) return v + eol; // name strings
    const n = Number(v);
    return (!isNaN(n) && v.trim() !== '' ? v + ' ' : v) + eol;
  }).join('');

  if (!data._trailingEol) return body.replace(data._crlf ? /\r\n$/ : /\n$/, '');
  return body;
}

export function getSummary(data) {
  const ver = data._ver || 'v1';
  return {
    name:        data.playerName || 'Kris',
    vessel:      data.vesselName || '',
    lv:          data.lw_lv   || data.lv || 1,
    gold:        data.lw_gold || data.money || 0,
    hp:          data.kris_hp    || 0,
    maxhp:       data.kris_maxhp || 0,
    darkdollars: data.money || 0,
    time:        data.time  || 0,
    version:     ver,
  };
}
