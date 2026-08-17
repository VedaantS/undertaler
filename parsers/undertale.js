// Undertale save file parser (file0 .. file9)
// Field indices verified against Cofeiini/UndertaleSaveEditor (C++ source).
// Cofeiini uses 1-based line numbers — subtract 1 for our 0-indexed array.
// Line endings: CRLF on all platforms (GameMaker 1.x behaviour).

export const SAVE_FILES = ['file0', 'file9', 'undertale.ini'];
export const PRIMARY_FILE = 'file0';

// ── Item tables ───────────────────────────────────────────────────────────────
// Stored value in weapon/armor lines is the item's index in the global item list.
export const WEAPONS = [
  { id: 3,  name: 'Stick',         at: 0  },
  { id: 13, name: 'Toy Knife',     at: 3  },
  { id: 14, name: 'Tough Glove',   at: 5  },
  { id: 25, name: 'Ballet Shoes',  at: 7  },
  { id: 45, name: 'Torn Notebook', at: 2  },
  { id: 47, name: 'Burnt Pan',     at: 10 },
  { id: 49, name: 'Empty Gun',     at: 12 },
  { id: 51, name: 'Worn Dagger',   at: 15 },
  { id: 52, name: 'Real Knife',    at: 99 },
];

export const ARMORS = [
  { id: 4,  name: 'Bandage',         df: 0  },
  { id: 12, name: 'Faded Ribbon',    df: 3  },
  { id: 15, name: 'Manly Bandanna',  df: 7  },
  { id: 24, name: 'Old Tutu',        df: 10 },
  { id: 44, name: 'Cloudy Glasses',  df: 5  },
  { id: 46, name: 'Stained Apron',   df: 11 },
  { id: 48, name: 'Cowboy Hat',      df: 12 },
  { id: 50, name: 'Heart Locket',    df: 15 },
  { id: 53, name: 'The Locket',      df: 99 },
  { id: 64, name: 'Temmie Armor',    df: 20 },
];

export const ITEMS = [
  'None',                   // 0
  'Monster Candy',          // 1
  'Croquet Roll',           // 2
  'Stick',                  // 3
  'Bandage',                // 4
  'Rock Candy',             // 5
  'Pumpkin Rings',          // 6
  'Spider Donut',           // 7
  'Stoic Onion',            // 8
  'Ghost Fruit',            // 9
  'Spider Cider',           // 10
  'Butterscotch Pie',       // 11
  'Faded Ribbon',           // 12
  'Toy Knife',              // 13
  'Tough Glove',            // 14
  'Manly Bandanna',         // 15
  'Snowman Piece',          // 16
  'Nice Cream',             // 17
  'Puppydough Ice Cream',   // 18
  'Bisicle',                // 19
  'Unisicle',               // 20
  'Cinnamon Bunny',         // 21
  'Temmie Flakes',          // 22
  'Abandoned Quiche',       // 23
  'Old Tutu',               // 24
  'Ballet Shoes',           // 25
  'Punch Card',             // 26
  'Annoying Dog',           // 27
  'Dog Salad',              // 28
  'Dog Residue (1)',        // 29
  'Dog Residue (2)',        // 30
  'Dog Residue (3)',        // 31
  'Dog Residue (4)',        // 32
  'Dog Residue (5)',        // 33
  'Dog Residue (6)',        // 34
  'Astronaut Food',         // 35
  'Instant Noodles',        // 36
  'Crab Apple',             // 37
  'Hot Dog...?',            // 38
  'Hot Cat',                // 39
  'Glamburger',             // 40
  'Sea Tea',                // 41
  'Starfait',               // 42
  'Legendary Hero',         // 43
  'Cloudy Glasses',         // 44
  'Torn Notebook',          // 45
  'Stained Apron',          // 46
  'Burnt Pan',              // 47
  'Cowboy Hat',             // 48
  'Empty Gun',              // 49
  'Heart Locket',           // 50
  'Worn Dagger',            // 51
  'Real Knife',             // 52
  'The Locket',             // 53
  'Bad Memory',             // 54
  'Dream',                  // 55
  'Undyne Letter',          // 56
  'Undyne Letter EX',       // 57
  'Potato Chisps',          // 58
  'Junk Food',              // 59
  'Mystery Key',            // 60
  'Face Steak',             // 61
  'Hush Puppy',             // 62
  'Snail Pie',              // 63
  'temy armor',             // 64
];

export const PHONE_CONTACTS = {
  0:   'None',
  201: 'Say Hello (Toriel)',
  202: 'Puzzle Help (Toriel)',
  203: 'About Yourself (Toriel)',
  204: 'Call Her "Mom" (Toriel)',
  205: 'Flirt (Toriel)',
  206: "Toriel's Phone",
  210: "Papyrus's Phone",
  220: 'Dimensional Box A',
  221: 'Dimensional Box B',
};

export const FUN_EVENTS = [
  { range: [2,  39],  event: 'Wrong Number Song' },
  { range: [40, 45],  event: "sans's call" },
  { range: [46, 50],  event: "Alphys's call" },
  { range: [56, 57],  event: 'Nightmare Mode' },
  { range: [61, 61],  event: 'Gaster Follower #2' },
  { range: [62, 62],  event: 'Gaster Follower #1' },
  { range: [63, 63],  event: 'Gaster Follower #3' },
  { range: [65, 65],  event: 'Sound Test Room' },
  { range: [66, 66],  event: 'Fake Hallway' },
  { range: [80, 89],  event: 'Clam Girl' },
  { range: [91, 100], event: 'Goner Kid' },
];

// ── Field definitions (0-indexed) ─────────────────────────────────────────────
// Source: Cofeiini/UndertaleSaveEditor pages.cpp + tools.cpp (1-based → -1)
export const FIELDS = [
  // Core stats
  { idx: 0,  key: 'name',     label: 'NAME',            type: 'text' },
  { idx: 1,  key: 'love',     label: 'LV',              type: 'number', min: 1, max: 20 },
  { idx: 2,  key: 'maxhp',    label: 'MAX HP',          type: 'number', min: 0, max: 99 },
  // idx 3: current HP (same slot, not separately edited — game recalculates)
  { idx: 4,  key: 'atk',      label: 'AT (base)',       type: 'number', min: 0 },
  { idx: 5,  key: 'weaponat', label: 'AT (weapon)',     type: 'number', min: 0 },
  { idx: 6,  key: 'def',      label: 'DF (base)',       type: 'number', min: 0 },
  { idx: 7,  key: 'armordf',  label: 'DF (armor)',      type: 'number', min: 0 },
  { idx: 9,  key: 'exp',      label: 'EXP',             type: 'number', min: 0 },
  { idx: 10, key: 'gold',     label: 'GOLD (G)',        type: 'number', min: 0 },
  { idx: 11, key: 'kills',    label: 'KILLS (current area)', type: 'number', min: 0 },
  // Equipment
  { idx: 28, key: 'weapon',   label: 'WEAPON',          type: 'weapon' },
  { idx: 29, key: 'armor',    label: 'ARMOR',           type: 'armor' },
  // Meta
  { idx: 35, key: 'fun',      label: 'FUN VALUE',       type: 'number', min: 1, max: 100 },
  { idx: 36, key: 'hardMode', label: 'HARD MODE',       type: 'bool' },
  // Kill tracking per area (for genocide route)
  { idx: 232, key: 'totalKills',     label: 'KILLS (total)',     type: 'number', min: 0 },
  { idx: 233, key: 'killsRuins',     label: 'KILLS (Ruins)',     type: 'number', min: 0 },
  { idx: 234, key: 'killsSnowdin',   label: 'KILLS (Snowdin)',   type: 'number', min: 0 },
  { idx: 235, key: 'killsWaterfall', label: 'KILLS (Waterfall)', type: 'number', min: 0 },
  { idx: 236, key: 'killsHotland',   label: 'KILLS (Hotland)',   type: 'number', min: 0 },
  // Genocide flags
  { idx: 252, key: 'genocideRuins',     label: 'GENO: Ruins',     type: 'bool' },
  { idx: 253, key: 'genocideSnowdin',   label: 'GENO: Snowdin',   type: 'bool' },
  { idx: 254, key: 'genocideWaterfall', label: 'GENO: Waterfall', type: 'bool' },
  { idx: 255, key: 'genocideHotland',   label: 'GENO: Hotland',   type: 'bool' },
];

// Inventory: 8 slots at odd indices 12,14,16,18,20,22,24,26 (interleaved with phone contacts)
export const INVENTORY_INDICES = [12, 14, 16, 18, 20, 22, 24, 26];
// Phone contacts at even indices 13,15,17,19,21,23,25,27
export const PHONE_INDICES    = [13, 15, 17, 19, 21, 23, 25, 27];
// Dimensional Box A: indices 330-339; B: 342-351
export const DBOX_A_START = 330;
export const DBOX_B_START = 342;
export const DBOX_SIZE    = 10;

// ── Parser ────────────────────────────────────────────────────────────────────
export function parse(content) {
  const crlf = content.includes('\r\n');
  const raw  = content.split('\n').map(l => l.replace(/\r$/, '').replace(/\s+$/, ''));
  const data = {};

  for (const f of FIELDS) {
    const v = raw[f.idx] ?? '';
    if (f.type === 'number' || f.type === 'weapon' || f.type === 'armor') {
      data[f.key] = parseFloat(v) || 0;
    } else if (f.type === 'bool') {
      data[f.key] = v === '1' || v === 'true' || parseFloat(v) === 1;
    } else {
      data[f.key] = v;
    }
  }

  data.inventory = INVENTORY_INDICES.map(i => parseFloat(raw[i] ?? '0') || 0);
  data.phone     = PHONE_INDICES.map(i => parseFloat(raw[i] ?? '0') || 0);
  data.dboxA     = Array.from({ length: DBOX_SIZE }, (_, i) => parseFloat(raw[DBOX_A_START + i] ?? '0') || 0);
  data.dboxB     = Array.from({ length: DBOX_SIZE }, (_, i) => parseFloat(raw[DBOX_B_START + i] ?? '0') || 0);

  data._raw         = raw;
  data._crlf        = crlf;
  data._trailingEol = crlf ? content.endsWith('\r\n') : content.endsWith('\n');
  return data;
}

export function serialize(data) {
  const raw = [...data._raw];
  const eol = data._crlf ? '\r\n' : '\n';

  for (const f of FIELDS) {
    if (f.type === 'bool') {
      raw[f.idx] = data[f.key] ? '1' : '0';
    } else if (f.type === 'number' || f.type === 'weapon' || f.type === 'armor') {
      raw[f.idx] = String(data[f.key] ?? 0);
    } else {
      raw[f.idx] = String(data[f.key] ?? '');
    }
  }

  INVENTORY_INDICES.forEach((idx, i) => { raw[idx] = String(data.inventory[i] ?? 0); });
  PHONE_INDICES.forEach((idx, i)      => { raw[idx] = String(data.phone[i] ?? 0); });
  data.dboxA.forEach((v, i) => { raw[DBOX_A_START + i] = String(v); });
  data.dboxB.forEach((v, i) => { raw[DBOX_B_START + i] = String(v); });

  // Sync current HP to maxHP (keeps HP bar full; game recalculates anyway)
  raw[3] = raw[2];

  const rawLines = raw[raw.length - 1] === '' ? raw.slice(0, -1) : raw;
  const body = rawLines.map((v, i) => {
    if (v === '' || v === undefined) return eol;
    if (i === 0) return v + eol;
    const n = Number(v);
    return (!isNaN(n) && v.trim() !== '' ? v + ' ' : v) + eol;
  }).join('');

  if (!data._trailingEol) return body.replace(data._crlf ? /\r\n$/ : /\n$/, '');
  return body;
}

export function getFunEvent(funVal) {
  return FUN_EVENTS.find(e => funVal >= e.range[0] && funVal <= e.range[1])?.event ?? null;
}

export function getSummary(data) {
  const weaponName = WEAPONS.find(w => w.id === data.weapon)?.name ?? `ID ${data.weapon}`;
  const armorName  = ARMORS.find(a => a.id === data.armor)?.name  ?? `ID ${data.armor}`;
  const totalAt    = (data.atk || 0) + (data.weaponat || 0);
  const totalDf    = (data.def || 0) + (data.armordf || 0);
  return {
    name:   data.name,
    lv:     data.love,
    maxhp:  data.maxhp,
    hp:     data.maxhp, // shown as full; actual current HP is idx 3
    gold:   data.gold,
    exp:    data.exp,
    at:     totalAt,
    df:     totalDf,
    weapon: weaponName,
    armor:  armorName,
    fun:    data.fun,
    funEvent: getFunEvent(data.fun),
  };
}
