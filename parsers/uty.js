// Undertale Yellow save parser
// Format: Windows INI-style with sections (CRLF endings).
// Item lists compiled from scanning all library save files + DBox decoding.
// Route values: 1=Neutral, 2=Pacifist, 3=Genocide (confirmed from live saves).

export const SAVE_FILES = ['Save.sav', 'Save02.sav', 'Controls.sav', 'tempsave.sav'];
export const PRIMARY_FILE = 'Save.sav';

// ── Equipment lists (text values stored in [Save1]) ──────────────────────────
export const WEAPONS = [
  'Toy Gun', 'Air Pistol', 'Wild Revolver',
];

export const ARMORS = [
  'Worn Hat', 'Nice Hat', 'Safety Goggles',
];

// All ammo types confirmed from library saves
export const AMMOS = [
  'Rubber Ammo', 'Silver Ammo', 'Gunpowder', 'Pebble Ammo',
  'Nails', 'Flint', 'Ice Pellets', 'Glass Ammo',
  'Cff Bean Ammo', 'Friendliness Pellets', 'Super Ammo',
];

// Accessories confirmed from library saves
export const ACCESSORIES = [
  'Patch', 'Honeydew Pin', 'G. Bandana', 'Steel Buckle',
  'Safety Jacket', 'Feather', 'Silver Scarf', 'Band Merch Pin',
  'Fancy Holster', 'Necklace',
];

// All inventory items (consumables + key items) confirmed from library saves + DBox
export const ALL_ITEMS = [
  'Nothing',
  // Healing food
  'Monster Candy', 'Monster Candy+', 'Hndw Coffee', 'Hndw Pancake',
  'Spider Donut', 'Candy Corn', 'Corn Dog', 'Grassy Fries', 'G.B. Bear',
  'Gravity Granola', 'Feisty Slider', 'Trail Mix', 'Beef Jerky',
  'Moss Salad', 'Flower Stew', 'G. Cactus', 'G. Pear', 'G. Coffee',
  'Sponge Cake', 'Fruitcake', 'Cnm. Cookie', 'C-B Strudel', 'Floral Cupcake',
  'Hot Dog', 'Corn Chowder',
  // Drinks
  'Icewater', 'Dihydrogen Monoxide', 'Root Beer', 'Adult Soda',
  'Hot Pop', 'Cold Pop', 'Lukewarm Pop', 'Sea Tea', 'Green Tea', 'Ice Tea',
  'Oasis Latte', 'Lemonade',
  // Ammo items (can sit in inventory)
  'Rubber Ammo', 'Silver Ammo', 'Gunpowder', 'Pebble Ammo',
  'Nails', 'Flint', 'Ice Pellets', 'Glass Ammo', 'Cff Bean Ammo',
  // Equipment as items
  'Patch', 'Honeydew Pin', 'Steel Buckle', 'Feather', 'Safety Jacket',
  'Fancy Holster', 'Safety Goggles', 'Popato Chisps',
  // Key/story items
  'Delta Rune Patch', 'Missing Poster', 'Packing Peanuts', 'Videotape',
  'Band Merch Pin',
];

// ── Route options (confirmed: Route.00 = "2.000000" = Pacifist on pacifist save) ──
export const ROUTE_OPTIONS = { '1': 'Neutral', '2': 'Pacifist', '3': 'Genocide' };

// ── Field definitions ─────────────────────────────────────────────────────────
export const FIELDS = [
  // Core stats
  { section: 'Save1', key: 'HP',             label: 'HP',            type: 'number' },
  { section: 'Save1', key: 'MAXHP',          label: 'MAX HP',        type: 'number' },
  { section: 'Save1', key: 'Gold',           label: 'GOLD (G)',      type: 'number' },
  { section: 'Save1', key: 'LV',             label: 'LV',            type: 'number', min: 1, max: 20 },
  { section: 'Save1', key: 'EXP',            label: 'EXP',           type: 'number' },
  // Combat stats
  { section: 'Save1', key: 'AT - Primary',   label: 'AT (Primary)',  type: 'number' },
  { section: 'Save1', key: 'AT - Secondary', label: 'AT (Secondary)',type: 'number' },
  { section: 'Save1', key: 'DFP',            label: 'DF (Primary)',  type: 'number' },
  { section: 'Save1', key: 'DFS',            label: 'DF (Secondary)',type: 'number' },
  // Resources
  { section: 'Save1', key: 'SP',             label: 'SP',            type: 'number' },
  { section: 'Save1', key: 'MAXSP',          label: 'MAX SP',        type: 'number' },
  { section: 'Save1', key: 'RP',             label: 'RP',            type: 'number' },
  { section: 'Save1', key: 'MAXRP',          label: 'MAX RP',        type: 'number' },
  { section: 'Save1', key: 'PP',             label: 'PP',            type: 'number' },
  { section: 'Save1', key: 'MAXPP',          label: 'MAX PP',        type: 'number' },
  // Equipment
  { section: 'Save1', key: 'Weapon',         label: 'WEAPON',        type: 'eqselect', list: 'weapons' },
  { section: 'Save1', key: 'Armor',          label: 'ARMOR',         type: 'eqselect', list: 'armors' },
  { section: 'Save1', key: 'Ammo',           label: 'AMMO',          type: 'eqselect', list: 'ammos' },
  { section: 'Save1', key: 'Accessory',      label: 'ACCESSORY',     type: 'eqselect', list: 'accessories' },
  // Meta
  { section: 'Save1', key: 'FUN',            label: 'FUN VALUE',     type: 'number', min: 1, max: 100 },
  { section: 'Save1', key: 'rmName',         label: 'LOCATION',      type: 'text' },
  { section: 'Save1', key: 'playerCanRun',   label: 'CAN RUN',       type: 'bool' },
  { section: 'Save1', key: 'Satchel',        label: 'HAS SATCHEL',   type: 'bool' },
  { section: 'Save1', key: 'FTravel',        label: 'FAST TRAVEL',   type: 'bool' },
  // Route
  { section: 'Route', key: '00',             label: 'ROUTE',         type: 'routeselect' },
  // Playtime
  { section: 'Playtime', key: 'Seconds',     label: 'PLAY TIME (s)', type: 'number' },
];

// ── INI parser ────────────────────────────────────────────────────────────────
export function parseINI(content) {
  const lines = content.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  const result = {};
  let section = null;
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    if (line.startsWith('[') && line.endsWith(']')) {
      section = line.slice(1, -1);
      if (!result[section]) result[section] = {};
    } else if (section && line.includes('=')) {
      const eq = line.indexOf('=');
      const k = line.slice(0, eq).trim();
      let v = line.slice(eq + 1).trim();
      if (v.startsWith('"') && v.endsWith('"')) v = v.slice(1, -1);
      result[section][k] = v;
    }
  }
  return result;
}

function serializeINI(ini, originalContent) {
  const lines = originalContent.replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let section = null;
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (line.startsWith('[') && line.endsWith(']')) {
      section = line.slice(1, -1);
      out.push(rawLine);
    } else if (section && line.includes('=') && ini[section]) {
      const eq = line.indexOf('=');
      const k = line.slice(0, eq).trim();
      if (ini[section][k] !== undefined) {
        const origVal = line.slice(eq + 1).trim();
        const newVal  = String(ini[section][k]);
        const wasQuoted = origVal.startsWith('"');
        const isNum     = !isNaN(parseFloat(newVal)) && isFinite(newVal);
        if (wasQuoted && isNum) out.push(`${k}="${parseFloat(newVal).toFixed(6)}"`);
        else if (wasQuoted)     out.push(`${k}="${newVal}"`);
        else                    out.push(`${k}=${newVal}`);
      } else {
        out.push(rawLine);
      }
    } else {
      out.push(rawLine);
    }
  }
  return out.join('\r\n');
}

// ── Parse / serialize ─────────────────────────────────────────────────────────
export function parse(content) {
  const ini  = parseINI(content);
  const data = { _ini: ini, _raw: content };

  for (const f of FIELDS) {
    const raw = (ini[f.section] || {})[f.key] ?? '';
    const key = f.section + '.' + f.key;
    if (f.type === 'number') {
      data[key] = parseFloat(raw) || 0;
    } else if (f.type === 'bool') {
      data[key] = parseFloat(raw) === 1;
    } else {
      data[key] = raw; // text, eqselect, routeselect
    }
  }

  // Inventory items (slots 00–07, stored as item name strings)
  data.inventory = [];
  const items = ini['Items'] || {};
  for (let i = 0; i <= 7; i++) {
    const padded = String(i).padStart(2, '0');
    data.inventory.push(items[padded] ?? 'Nothing');
  }

  return data;
}

export function serialize(data) {
  const ini = JSON.parse(JSON.stringify(data._ini));

  for (const f of FIELDS) {
    const key = f.section + '.' + f.key;
    if (!ini[f.section]) ini[f.section] = {};
    const val = data[key];
    if (f.type === 'number') {
      ini[f.section][f.key] = String(parseFloat(val) || 0);
    } else if (f.type === 'bool') {
      ini[f.section][f.key] = val ? '1' : '0';
    } else {
      ini[f.section][f.key] = String(val ?? '');
    }
  }

  // Write inventory back
  if (!ini['Items']) ini['Items'] = {};
  for (let i = 0; i <= 7; i++) {
    ini['Items'][String(i).padStart(2, '0')] = data.inventory[i] ?? 'Nothing';
  }

  return serializeINI(ini, data._raw);
}

export function getSummary(data) {
  return {
    name:     'Clover',
    lv:       data['Save1.LV']    || 1,
    gold:     data['Save1.Gold']  || 0,
    hp:       data['Save1.HP']    || 0,
    maxhp:    data['Save1.MAXHP'] || 0,
    location: data['Save1.rmName'] || '',
    weapon:   data['Save1.Weapon'] || '',
    armor:    data['Save1.Armor']  || '',
  };
}
