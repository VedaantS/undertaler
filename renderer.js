// ═══════════════════════════════════════════════════════
// UNDERTALER — renderer.js
// ═══════════════════════════════════════════════════════

import * as UTParser  from './parsers/undertale.js';
import * as UTYParser from './parsers/uty.js';
import * as DRParser  from './parsers/deltarune.js';

// ── State ─────────────────────────────────────────────
const state = {
  game: 'undertale',
  drChapter: '1',
  activeTab: 'slots',
  selectedSlotFile: null,
  loadedFiles: {},     // { filename: content }
  editorFile: null,
  editorData: null,
  editorTab: 'fields',
  vaultEntries: [],
  selectedVaultId: null,
  vaultFilter: 'all',
  // Library
  libTree: [],
  libSelectedGroup: null,
  libSelectedSave: null,   // { name, path, files }
};

// ── Helpers ───────────────────────────────────────────
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

function toast(msg, duration = 2000) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(el._timer);
  el._timer = setTimeout(() => el.classList.remove('show'), duration);
}

function setStatus(msg) { $('#status-msg').textContent = msg; }

function formatTime(seconds) {
  const s = Math.floor(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}h${String(m).padStart(2,'0')}m`;
  if (m > 0) return `${m}m${String(sec).padStart(2,'0')}s`;
  return `${sec}s`;
}

function formatDate(ts) {
  return new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

// ── Modal ─────────────────────────────────────────────
let modalResolve = null;
function showModal(title, desc, defaultVal = '') {
  return new Promise(resolve => {
    modalResolve = resolve;
    $('#modal-title').textContent = title;
    $('#modal-desc').textContent = desc;
    $('#modal-input').value = defaultVal;
    $('#modal-overlay').classList.add('show');
    setTimeout(() => $('#modal-input').focus(), 50);
  });
}
function closeModal(val) {
  $('#modal-overlay').classList.remove('show');
  if (modalResolve) { modalResolve(val); modalResolve = null; }
}
$('#modal-cancel').addEventListener('click', () => closeModal(null));
$('#modal-confirm').addEventListener('click', () => closeModal($('#modal-input').value.trim() || null));
$('#modal-input').addEventListener('keydown', e => {
  if (e.key === 'Enter') closeModal($('#modal-input').value.trim() || null);
  if (e.key === 'Escape') closeModal(null);
});

// ── Game-specific helpers ─────────────────────────────
const GAME_LABELS = { undertale: 'UNDERTALE', uty: 'UNDERTALE YELLOW', deltarune: 'DELTARUNE' };
const GAME_COLORS = { undertale: '#c0c0c0', uty: '#f5c542', deltarune: '#3498db' };

function getParser() {
  if (state.game === 'undertale') return UTParser;
  if (state.game === 'uty') return UTYParser;
  return DRParser;
}

function getSaveFiles() {
  if (state.game === 'undertale') return UTParser.SAVE_FILES;
  if (state.game === 'uty') return UTYParser.SAVE_FILES;
  return DRParser.getSaveFiles('ch' + state.drChapter);
}

function getSaveSlots() {
  if (state.game === 'undertale') {
    return [
      { filename: 'file0', label: 'SLOT 0' },
      { filename: 'file9', label: 'SLOT 9 (DEBUG)' },
    ];
  }
  if (state.game === 'uty') {
    return [{ filename: 'Save.sav', label: 'SLOT 1' }];
  }
  // Deltarune: slots 0-3 per chapter
  const ch = state.drChapter;
  return [0,1,2,3].map(i => ({
    filename: `filech${ch}_${i}`,
    label: `CH${ch} SLOT ${i}`,
  }));
}

function parseSave(filename, content) {
  if (state.game === 'undertale' && (filename === 'file0' || filename === 'file9')) {
    return UTParser.parse(content);
  }
  if (state.game === 'uty' && filename === 'Save.sav') {
    return UTYParser.parse(content);
  }
  if (state.game === 'deltarune' && filename.startsWith('filech')) {
    return DRParser.parse(content);
  }
  return null;
}

function getSummaryFromContent(filename, content) {
  const data = parseSave(filename, content);
  if (!data) return null;
  if (state.game === 'undertale') return UTParser.getSummary(data);
  if (state.game === 'uty') return UTYParser.getSummary(data);
  return DRParser.getSummary(data);
}

// ── Game selector ─────────────────────────────────────
$$('.game-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    $$('.game-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.game = btn.dataset.game;
    state.selectedSlotFile = null;
    state.loadedFiles = {};
    state.editorFile = null;
    state.editorData = null;
    state.libTree = [];
    state.libSelectedGroup = null;
    state.libSelectedSave = null;
    $('#dr-chapter-selector').style.display = state.game === 'deltarune' ? 'block' : 'none';
    $('#status-game').textContent = 'GAME: ' + GAME_LABELS[state.game];
    refreshAll();
    if (state.activeTab === 'library') refreshLibrary();
  });
});

// Deltarune chapter selector
$$('[data-chapter]').forEach(btn => {
  btn.addEventListener('click', () => {
    $$('[data-chapter]').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.drChapter = btn.dataset.chapter;
    state.selectedSlotFile = null;
    state.loadedFiles = {};
    refreshAll();
  });
});

// ── Tab switching ─────────────────────────────────────
$$('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    $$('.tab-btn').forEach(b => b.classList.remove('active'));
    $$('.panel').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    state.activeTab = btn.dataset.tab;
    $(`#panel-${state.activeTab}`).classList.add('active');
    if (state.activeTab === 'vault') refreshVault();
    if (state.activeTab === 'library') refreshLibrary();
  });
});

// ── Sidebar file list ─────────────────────────────────
async function refreshSidebarFiles() {
  const files = await window.api.listSaveFiles(state.game);
  const el = $('#sidebar-file-list');
  el.innerHTML = '';

  if (!Array.isArray(files) || files.length === 0) {
    el.innerHTML = '<div class="empty-state text-xs text-dim" style="padding:16px;">NO FILES FOUND</div>';
    return;
  }

  for (const f of files) {
    const btn = document.createElement('button');
    btn.className = 'file-entry';
    btn.dataset.filename = f.name;
    btn.innerHTML = `<span class="soul">♥</span>${f.name}`;
    btn.addEventListener('click', () => openEditorFile(f.name));
    el.appendChild(btn);
  }
}

// ── Slots panel ───────────────────────────────────────
async function refreshSlots() {
  $('#slots-game-label').textContent = GAME_LABELS[state.game] + ' SAVES';
  const files = await window.api.listSaveFiles(state.game);
  const slots = getSaveSlots();
  const grid = $('#slot-grid');
  grid.innerHTML = '';

  const fileMap = {};
  if (Array.isArray(files)) files.forEach(f => fileMap[f.name] = f);

  for (const slot of slots) {
    const card = document.createElement('div');
    card.className = 'slot-card';
    card.dataset.filename = slot.filename;

    const fileInfo = fileMap[slot.filename];
    if (!fileInfo) {
      card.classList.add('empty');
      card.innerHTML = `
        <div class="slot-label">${slot.label}</div>
        <div class="slot-name text-dim">— EMPTY —</div>`;
    } else {
      let summary = null;
      if (!state.loadedFiles[slot.filename]) {
        const res = await window.api.readSaveFile(state.game, slot.filename);
        if (!res.error) state.loadedFiles[slot.filename] = res.content;
      }
      if (state.loadedFiles[slot.filename]) {
        summary = getSummaryFromContent(slot.filename, state.loadedFiles[slot.filename]);
      }

      if (summary) {
        const pct = summary.maxhp > 0 ? Math.min(100, (summary.hp / summary.maxhp) * 100) : 0;
        card.innerHTML = `
          <span class="soul-cursor">♥</span>
          <div class="slot-label">${slot.label}</div>
          <div class="slot-name">${summary.name || 'Unknown'}</div>
          <div class="slot-stats text-dim">
            LV ${summary.lv || 1} &nbsp;|&nbsp;
            ${summary.gold ?? 0}G &nbsp;|&nbsp;
            HP ${summary.hp ?? '?'}/${summary.maxhp ?? '?'}
          </div>
          <div class="hp-bar-wrap" style="margin-top:6px;">
            <div class="hp-bar" style="flex:1;"><div class="hp-bar-fill" style="width:${pct}%"></div></div>
          </div>
          ${summary.location ? `<div class="slot-time text-xs">${summary.location}</div>` : ''}`;
      } else {
        card.innerHTML = `
          <span class="soul-cursor">♥</span>
          <div class="slot-label">${slot.label}</div>
          <div class="slot-name">${slot.filename}</div>
          <div class="slot-stats text-dim">${fileInfo ? fileInfo.size + ' bytes' : ''}</div>`;
      }

      card.addEventListener('click', () => selectSlot(slot.filename, card));
    }
    grid.appendChild(card);
  }
}

function selectSlot(filename, card) {
  $$('.slot-card').forEach(c => c.classList.remove('selected'));
  card.classList.add('selected');
  state.selectedSlotFile = filename;
  updateSlotActions();
}

function updateSlotActions() {
  const hasFile = !!state.selectedSlotFile;
  $('#btn-slot-edit').disabled = !hasFile;
  $('#btn-slot-backup').disabled = !hasFile;
  $('#btn-slot-inject').disabled = !hasFile;
  $('#btn-slot-delete').disabled = !hasFile;
}

$('#btn-refresh-slots').addEventListener('click', () => {
  state.loadedFiles = {};
  refreshSlots();
});

$('#btn-slot-edit').addEventListener('click', () => {
  if (!state.selectedSlotFile) return;
  // Switch to editor and open the file
  $$('.tab-btn').forEach(b => b.classList.remove('active'));
  $$('.panel').forEach(p => p.classList.remove('active'));
  $('[data-tab="editor"]').classList.add('active');
  state.activeTab = 'editor';
  $('#panel-editor').classList.add('active');
  openEditorFile(state.selectedSlotFile);
});

$('#btn-slot-backup').addEventListener('click', async () => {
  if (!state.selectedSlotFile) return;
  const slot = getSaveSlots().find(s => s.filename === state.selectedSlotFile);
  let summary = null;
  if (state.loadedFiles[state.selectedSlotFile]) {
    summary = getSummaryFromContent(state.selectedSlotFile, state.loadedFiles[state.selectedSlotFile]);
  }
  const defaultName = summary ? `${summary.name} LV${summary.lv}` : state.selectedSlotFile;
  const name = await showModal('BACKUP SAVE', 'Enter a name for this vault entry:', defaultName);
  if (!name) return;
  const files = [{ filename: state.selectedSlotFile }];
  // Also include companion files
  if (state.game === 'undertale') files.push({ filename: 'undertale.ini' });
  if (state.game === 'deltarune') files.push({ filename: 'dr.ini' });
  await window.api.vaultBackup({ game: state.game, name, files });
  toast('BACKED UP: ' + name);
  setStatus('backed up to vault');
});

$('#btn-slot-inject').addEventListener('click', async () => {
  if (!state.selectedSlotFile) return;
  // Show vault picker
  showVaultInjectPicker(state.selectedSlotFile);
});

$('#btn-slot-delete').addEventListener('click', async () => {
  const f = state.selectedSlotFile;
  if (!f || !confirm(`Delete ${f}? This cannot be undone.`)) return;
  await window.api.writeSaveFile(state.game, f, '');
  state.loadedFiles = {};
  state.selectedSlotFile = null;
  updateSlotActions();
  refreshSlots();
  toast('FILE CLEARED');
});

// ── Quick backup from sidebar ─────────────────────────
$('#btn-quick-backup').addEventListener('click', async () => {
  if (!state.selectedSlotFile) {
    toast('SELECT A SLOT FIRST');
    return;
  }
  const name = await showModal('BACKUP', 'Enter vault entry name:',
    state.game + '_' + new Date().toISOString().slice(0,10));
  if (!name) return;
  await window.api.vaultBackup({ game: state.game, name, files: [{ filename: state.selectedSlotFile }] });
  toast('SAVED TO VAULT');
  refreshVault();
});

// ── Editor ────────────────────────────────────────────
$$('.editor-tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    $$('.editor-tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.editorTab = btn.dataset.etab;
    if (state.editorData) renderEditor();
  });
});

async function openEditorFile(filename) {
  // Highlight in sidebar
  $$('.file-entry').forEach(e => {
    e.classList.toggle('selected', e.dataset.filename === filename);
    e.querySelector('.soul').style.opacity = e.dataset.filename === filename ? '1' : '0';
  });

  setStatus('loading ' + filename + '...');

  const res = await window.api.readSaveFile(state.game, filename);
  if (res.error) {
    $('#editor-body').innerHTML = `<div class="empty-state text-red">ERROR: ${res.error}</div>`;
    setStatus('error loading file');
    return;
  }

  state.editorFile = filename;
  state.loadedFiles[filename] = res.content;
  state.editorData = parseSave(filename, res.content);

  $('#editor-status').textContent = filename + ' loaded';
  $('#btn-save-edit').disabled = false;
  $('#btn-reload-edit').disabled = false;
  setStatus(filename + ' ready');
  renderEditor();
}

function renderEditor() {
  const body = $('#editor-body');
  if (!state.editorData) {
    body.innerHTML = '<div class="empty-state">SELECT A FILE TO EDIT</div>';
    return;
  }

  if (state.editorTab === 'raw') {
    renderRawEditor(body);
  } else {
    renderFieldEditor(body);
  }
}

function renderRawEditor(body) {
  const content = state.loadedFiles[state.editorFile] || '';
  body.innerHTML = `
    <div class="section-hdr">RAW EDITOR — ${state.editorFile}</div>
    <textarea id="raw-textarea" spellcheck="false" style="width:100%;min-height:400px;
      background:#030303;border:1px solid #333;color:#aaa;font-family:var(--font);
      font-size:12px;padding:10px;resize:vertical;outline:none;">${escapeHtml(content)}</textarea>`;
  const ta = body.querySelector('#raw-textarea');
  ta.addEventListener('input', () => {
    state.loadedFiles[state.editorFile] = ta.value;
    state.editorData = parseSave(state.editorFile, ta.value) || state.editorData;
  });
}

function renderFieldEditor(body) {
  const data = state.editorData;
  const file = state.editorFile;

  if (state.game === 'undertale' && (file === 'file0' || file === 'file9')) {
    body.innerHTML = buildUTEditor(data);
  } else if (state.game === 'uty' && file === 'Save.sav') {
    body.innerHTML = buildUTYEditor(data);
  } else if (state.game === 'deltarune' && file.startsWith('filech')) {
    body.innerHTML = buildDREditor(data);
  } else {
    body.innerHTML = `<div class="empty-state text-dim">NO STRUCTURED EDITOR FOR THIS FILE<br><br>USE THE RAW TAB</div>`;
    return;
  }

  attachFieldListeners(body, data);
}

// ── Generic field input builder ────────────────────────────────────────────────
function fieldInput(fkey, type, val, f) {
  const minAttr = f?.min !== undefined ? ` min="${f.min}"` : '';
  const maxAttr = f?.max !== undefined ? ` max="${f.max}"` : '';
  switch (type) {
    case 'weapon': {
      const opts = UTParser.WEAPONS.map(w =>
        `<option value="${w.id}" ${w.id === val ? 'selected' : ''}>${escapeHtml(w.name)} (AT+${w.at})</option>`).join('');
      return `<select class="field-select" data-fkey="${fkey}" data-ftype="weapon">${opts}</select>`;
    }
    case 'armor': {
      const opts = UTParser.ARMORS.map(a =>
        `<option value="${a.id}" ${a.id === val ? 'selected' : ''}>${escapeHtml(a.name)} (DF+${a.df})</option>`).join('');
      return `<select class="field-select" data-fkey="${fkey}" data-ftype="armor">${opts}</select>`;
    }
    case 'drweapon': {
      const opts = Object.entries(DRParser.WEAPONS).map(([id, name]) =>
        `<option value="${id}" ${String(id) === String(val) ? 'selected' : ''}>${escapeHtml(name)}</option>`).join('');
      return `<select class="field-select" data-fkey="${fkey}">${opts}</select>`;
    }
    case 'drarmor': {
      const opts = Object.entries(DRParser.ARMORS).map(([id, name]) =>
        `<option value="${id}" ${String(id) === String(val) ? 'selected' : ''}>${escapeHtml(name)}</option>`).join('');
      return `<select class="field-select" data-fkey="${fkey}">${opts}</select>`;
    }
    case 'charselect': {
      const opts = Object.entries(DRParser.CHARACTERS).map(([id, name]) =>
        `<option value="${id}" ${String(id) === String(val) ? 'selected' : ''}>${escapeHtml(name)}</option>`).join('');
      return `<select class="field-select" data-fkey="${fkey}">${opts}</select>`;
    }
    case 'lwweapon': {
      const opts = Object.entries(DRParser.LW_WEAPONS).map(([id, name]) =>
        `<option value="${id}" ${String(id) === String(val) ? 'selected' : ''}>${escapeHtml(name)}</option>`).join('');
      return `<select class="field-select" data-fkey="${fkey}">${opts}</select>`;
    }
    case 'lwarmor': {
      const opts = Object.entries(DRParser.LW_ARMORS).map(([id, name]) =>
        `<option value="${id}" ${String(id) === String(val) ? 'selected' : ''}>${escapeHtml(name)}</option>`).join('');
      return `<select class="field-select" data-fkey="${fkey}">${opts}</select>`;
    }
    case 'bool':
      return `<select class="field-select" data-fkey="${fkey}" data-ftype="bool">
        <option value="0" ${!val ? 'selected' : ''}>NO</option>
        <option value="1" ${val  ? 'selected' : ''}>YES</option>
      </select>`;
    case 'number':
      return `<input class="field-input" type="number" data-fkey="${fkey}" value="${val}"${minAttr}${maxAttr} />`;
    default:
      return `<input class="field-input" type="text" data-fkey="${fkey}" value="${escapeHtml(String(val))}" />`;
  }
}

function fieldRow(label, fkey, type, val, f) {
  return `<div class="field-item">
    <label class="field-label">${label}</label>
    ${fieldInput(fkey, type, val, f)}
  </div>`;
}

// ── Undertale editor ────────────────────────────────────────────────────────
function buildUTEditor(data) {
  const maxhp = data.maxhp || 20;
  const pct   = 100; // HP is always shown at max (game recalculates current HP)
  const funEvent = UTParser.getFunEvent?.(data.fun);

  // Core stats section
  let coreRows = '';
  for (const f of UTParser.FIELDS) {
    coreRows += fieldRow(f.label, f.key, f.type, data[f.key] ?? '', f);
  }

  // Inventory (8 slots, using corrected ITEMS array — values are item indices)
  const ITEMS = UTParser.ITEMS;
  const itemOpts = ITEMS.map((name, i) => `<option value="${i}">${i > 0 ? escapeHtml(name) : '(empty)'}</option>`).join('');
  let invHtml = `<div class="section-hdr" style="margin-top:14px;">INVENTORY</div><div class="inv-grid" style="margin-bottom:12px;">`;
  const inv = data.inventory || Array(8).fill(0);
  for (let i = 0; i < 8; i++) {
    const sel = itemOpts.replace(`value="${inv[i]}"`, `value="${inv[i]}" selected`);
    invHtml += `<div class="inv-slot"><div class="inv-slot-label">SLOT ${i+1}</div>
      <select data-inv="${i}">${sel}</select></div>`;
  }
  invHtml += `</div>`;

  // Dimensional Box A & B
  const dboxOpts = itemOpts;
  let dboxHtml = `<div class="section-hdr" style="margin-top:14px;">DIMENSIONAL BOX A</div><div class="inv-grid" style="margin-bottom:8px;">`;
  const dboxA = data.dboxA || Array(10).fill(0);
  for (let i = 0; i < 10; i++) {
    const sel = dboxOpts.replace(`value="${dboxA[i]}"`, `value="${dboxA[i]}" selected`);
    dboxHtml += `<div class="inv-slot"><div class="inv-slot-label">A${i+1}</div><select data-dboxa="${i}">${sel}</select></div>`;
  }
  dboxHtml += `</div><div class="section-hdr" style="margin-top:8px;">DIMENSIONAL BOX B</div><div class="inv-grid" style="margin-bottom:8px;">`;
  const dboxB = data.dboxB || Array(10).fill(0);
  for (let i = 0; i < 10; i++) {
    const sel = dboxOpts.replace(`value="${dboxB[i]}"`, `value="${dboxB[i]}" selected`);
    dboxHtml += `<div class="inv-slot"><div class="inv-slot-label">B${i+1}</div><select data-dboxb="${i}">${sel}</select></div>`;
  }
  dboxHtml += `</div>`;

  return `
    <div class="section-hdr mb8">UNDERTALE — ${escapeHtml(data.name || 'Unknown')}</div>
    <div class="hp-bar-wrap mb12">
      <div class="hp-label">HP</div>
      <div class="hp-bar" style="flex:1;"><div class="hp-bar-fill" id="hp-bar-fill" style="width:${pct}%"></div></div>
      <div class="hp-val">${maxhp} / ${maxhp}</div>
    </div>
    ${funEvent ? `<div class="mb8 text-xs" style="color:#888;">FUN EVENT: ${escapeHtml(funEvent)}</div>` : ''}
    <div class="field-grid mb12">${coreRows}</div>
    ${invHtml}
    ${dboxHtml}`;
}

// ── UTY editor ──────────────────────────────────────────────────────────────
function buildUTYEditor(data) {
  const hp    = parseFloat(data['Save1.HP'])    || 0;
  const maxhp = parseFloat(data['Save1.MAXHP']) || 20;
  const pct   = maxhp > 0 ? Math.min(100, (hp / maxhp) * 100) : 0;

  const LIST_MAP = {
    weapons:     UTYParser.WEAPONS,
    armors:      UTYParser.ARMORS,
    ammos:       UTYParser.AMMOS,
    accessories: UTYParser.ACCESSORIES,
  };

  let rows = '';
  for (const f of UTYParser.FIELDS) {
    const key = f.section + '.' + f.key;
    const val = data[key] ?? '';

    if (f.type === 'eqselect') {
      const list = LIST_MAP[f.list] || [];
      const opts = list.map(name =>
        `<option value="${escapeHtml(name)}" ${name === String(val) ? 'selected' : ''}>${escapeHtml(name)}</option>`
      ).join('');
      rows += `<div class="field-item"><label class="field-label">${f.label}</label>
        <select class="field-select" data-fkey="${key}" data-ftype="text">${opts}</select></div>`;

    } else if (f.type === 'routeselect') {
      const opts = Object.entries(UTYParser.ROUTE_OPTIONS).map(([k, v]) =>
        `<option value="${k}" ${k === String(Math.round(parseFloat(String(val)) || 0)) ? 'selected' : ''}>${escapeHtml(v)}</option>`
      ).join('');
      rows += `<div class="field-item"><label class="field-label">${f.label}</label>
        <select class="field-select" data-fkey="${key}" data-ftype="routenum">${opts}</select></div>`;

    } else if (f.type === 'bool') {
      rows += fieldRow(f.label, key, 'bool', parseFloat(String(val)) === 1, f);

    } else if (f.type === 'number') {
      rows += `<div class="field-item"><label class="field-label">${f.label}</label>
        <input class="field-input" type="number" data-fkey="${key}" value="${parseFloat(String(val)) || 0}"
          ${f.min !== undefined ? `min="${f.min}"` : ''} ${f.max !== undefined ? `max="${f.max}"` : ''}/></div>`;

    } else {
      rows += `<div class="field-item"><label class="field-label">${f.label}</label>
        <input class="field-input" type="text" data-fkey="${key}" value="${escapeHtml(String(val))}" /></div>`;
    }
  }

  // Inventory (8 slots — text item names)
  const inv = data.inventory || Array(8).fill('Nothing');
  const itemOpts = UTYParser.ALL_ITEMS.map(name =>
    `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`
  ).join('');

  let invHtml = `<div class="section-hdr" style="margin-top:14px;">INVENTORY</div><div class="inv-grid" style="margin-bottom:12px;">`;
  for (let i = 0; i < 8; i++) {
    const sel = itemOpts.replace(`value="${escapeHtml(inv[i])}"`, `value="${escapeHtml(inv[i])}" selected`);
    invHtml += `<div class="inv-slot"><div class="inv-slot-label">SLOT ${i+1}</div>
      <select data-utyinv="${i}">${sel}</select></div>`;
  }
  invHtml += `</div>`;

  return `
    <div class="section-hdr mb8">UNDERTALE YELLOW — CLOVER</div>
    <div class="hp-bar-wrap mb12">
      <div class="hp-label">HP</div>
      <div class="hp-bar" style="flex:1;"><div class="hp-bar-fill" id="hp-bar-fill" style="width:${pct}%"></div></div>
      <div class="hp-val">${hp} / ${maxhp}</div>
    </div>
    <div class="field-grid">${rows}</div>
    ${invHtml}`;
}

// ── Deltarune editor ────────────────────────────────────────────────────────
function buildDREditor(data) {
  const ver = data._ver || 'v1';

  // Header fields
  let headerRows = '';
  for (const f of DRParser.HEADER_FIELDS) {
    headerRows += fieldRow(f.label, f.key, f.type, data[f.key] ?? '', f);
  }

  // Party character stats
  const charNames = ['kris', 'susie', 'ralsei', 'noelle'];
  const charLabels = { kris: 'KRIS', susie: 'SUSIE', ralsei: 'RALSEI', noelle: 'NOELLE' };
  let charHtml = '';
  const count = ver === 'v1' ? 4 : 4;
  for (let c = 0; c < count; c++) {
    const prefix = charNames[c] + '_';
    const charDef = DRParser.CHAR_BASE_FIELDS || [];
    const relFields = [
      { rel:0, key:'hp',             label:'HP',       type:'number' },
      { rel:1, key:'maxhp',          label:'MAX HP',   type:'number' },
      { rel:2, key:'at',             label:'AT',       type:'number' },
      { rel:3, key:'def',            label:'DF',       type:'number' },
      { rel:4, key:'magic',          label:'MAGIC',    type:'number' },
      { rel:6, key:'weapon',         label:'WEAPON',   type:'drweapon' },
      { rel:7, key:'primaryArmor',   label:'ARMOR 1',  type:'drarmor' },
      { rel:8, key:'secondaryArmor', label:'ARMOR 2',  type:'drarmor' },
    ];
    let cRows = relFields.map(rf =>
      fieldRow(rf.label, prefix + rf.key, rf.type, data[prefix + rf.key] ?? 0, {})
    ).join('');
    charHtml += `<div class="section-hdr" style="margin-top:14px;">${charLabels[charNames[c]] || charNames[c].toUpperCase()}</div>
      <div class="field-grid" style="margin-bottom:6px;">${cRows}</div>`;
  }

  // Light world
  const lwFields = [
    { key:'lw_lv',    label:'LW LV',      type:'number' },
    { key:'lw_gold',  label:'LW GOLD',    type:'number' },
    { key:'lw_exp',   label:'LW EXP',     type:'number' },
    { key:'lw_hp',    label:'LW HP',      type:'number' },
    { key:'lw_maxhp', label:'LW MAX HP',  type:'number' },
    { key:'lw_at',    label:'LW AT',      type:'number' },
    { key:'lw_def',   label:'LW DEF',     type:'number' },
    { key:'lw_weapon',label:'LW WEAPON',  type:'lwweapon' },
    { key:'lw_armor', label:'LW ARMOR',   type:'lwarmor' },
  ];
  let lwRows = lwFields.map(f => fieldRow(f.label, f.key, f.type, data[f.key] ?? 0, {})).join('');

  // Key flags
  const flagFields = [
    { key:'killCount',       label:'KILL COUNT',      type:'number' },
    { key:'spareCount',      label:'SPARE COUNT',     type:'number' },
    { key:'violenceCount',   label:'VIOLENCE COUNT',  type:'number' },
    { key:'snowgraveProgress', label:'SNOWGRAVE PROGRESS', type:'number' },
    { key:'sparedKing',      label:'SPARED KING',     type:'bool' },
    { key:'violentEnd',      label:'VIOLENT ENDING',  type:'bool' },
  ];
  let flagRows = flagFields.map(f => fieldRow(f.label, f.key, f.type, data[f.key] ?? 0, {})).join('');

  const krisHp    = data.kris_hp    || 0;
  const krisMaxhp = data.kris_maxhp || 1;
  const pct = Math.min(100, (krisHp / krisMaxhp) * 100);
  const timeStr = formatTime(data.time || 0);

  return `
    <div class="section-hdr mb8">DELTARUNE (${ver.toUpperCase()}) — ${escapeHtml(data.playerName || 'KRIS')}</div>
    <div class="mb8 text-xs text-dim">PLAY TIME: ${timeStr} &nbsp;|&nbsp; FORMAT: ${ver.toUpperCase()}</div>
    <div class="hp-bar-wrap mb12" style="margin-bottom:12px;">
      <div class="hp-label">KRIS</div>
      <div class="hp-bar" style="flex:1;"><div class="hp-bar-fill" id="hp-bar-fill" style="width:${pct}%"></div></div>
      <div class="hp-val">${krisHp} / ${krisMaxhp}</div>
    </div>
    <div class="section-hdr mb8">HEADER</div>
    <div class="field-grid mb12">${headerRows}</div>
    ${charHtml}
    <div class="section-hdr" style="margin-top:14px;">LIGHT WORLD (KRIS)</div>
    <div class="field-grid" style="margin-bottom:12px;">${lwRows}</div>
    <div class="section-hdr" style="margin-top:14px;">KEY FLAGS</div>
    <div class="field-grid" style="margin-bottom:12px;">${flagRows}</div>`;
}


function attachFieldListeners(body, data) {
  body.querySelectorAll('[data-fkey]').forEach(el => {
    el.addEventListener('change', () => {
      const key   = el.dataset.fkey;
      const ftype = el.dataset.ftype;
      let val;
      if (el.tagName === 'SELECT') {
        if (ftype === 'bool')     val = el.value === '1';
        else if (ftype === 'weapon' || ftype === 'armor') val = parseFloat(el.value) || 0;
        else if (ftype === 'text')    val = el.value;           // UTY eqselect — keep as string
        else if (ftype === 'routenum') val = el.value;          // UTY route — keep as string "1"/"2"/"3"
        else val = isNaN(Number(el.value)) ? el.value : (parseFloat(el.value) || 0);
      } else {
        val = el.type === 'number' ? (parseFloat(el.value) || 0) : el.value;
      }
      data[key] = val;
      updateHpBar(data);
      syncDataToRaw(data);
    });
  });

  // UTY inventory (text item names)
  body.querySelectorAll('[data-utyinv]').forEach(sel => {
    sel.addEventListener('change', () => {
      if (!data.inventory) data.inventory = Array(8).fill('Nothing');
      data.inventory[parseInt(sel.dataset.utyinv)] = sel.value;
      syncDataToRaw(data);
    });
  });

  body.querySelectorAll('[data-inv]').forEach(sel => {
    sel.addEventListener('change', () => {
      if (!data.inventory) data.inventory = Array(8).fill(0);
      data.inventory[parseInt(sel.dataset.inv)] = parseInt(sel.value) || 0;
      syncDataToRaw(data);
    });
  });

  body.querySelectorAll('[data-dboxa]').forEach(sel => {
    sel.addEventListener('change', () => {
      if (!data.dboxA) data.dboxA = Array(10).fill(0);
      data.dboxA[parseInt(sel.dataset.dboxa)] = parseInt(sel.value) || 0;
      syncDataToRaw(data);
    });
  });

  body.querySelectorAll('[data-dboxb]').forEach(sel => {
    sel.addEventListener('change', () => {
      if (!data.dboxB) data.dboxB = Array(10).fill(0);
      data.dboxB[parseInt(sel.dataset.dboxb)] = parseInt(sel.value) || 0;
      syncDataToRaw(data);
    });
  });
}

function updateHpBar(data) {
  const bar = document.querySelector('#hp-bar-fill');
  if (!bar) return;
  let hp, maxhp;
  if (state.game === 'undertale') { hp = data.hp; maxhp = data.maxhp; }
  else if (state.game === 'uty') { hp = data['Save1.HP']; maxhp = data['Save1.MAXHP']; }
  else return;
  const pct = maxhp > 0 ? Math.min(100, (hp / maxhp) * 100) : 0;
  bar.style.width = pct + '%';
}

function syncDataToRaw(data) {
  let content;
  if (state.game === 'undertale') content = UTParser.serialize(data);
  else if (state.game === 'uty') content = UTYParser.serialize(data);
  else content = DRParser.serialize(data);
  state.loadedFiles[state.editorFile] = content;
}

$('#btn-save-edit').addEventListener('click', async () => {
  if (!state.editorFile || !state.editorData) return;

  // If raw tab is active, get content from textarea directly
  if (state.editorTab === 'raw') {
    const ta = document.querySelector('#raw-textarea');
    if (ta) state.loadedFiles[state.editorFile] = ta.value;
  } else {
    syncDataToRaw(state.editorData);
  }

  const content = state.loadedFiles[state.editorFile];
  const res = await window.api.writeSaveFile(state.game, state.editorFile, content);
  if (res.ok) {
    toast('SAVED: ' + state.editorFile);
    setStatus('file saved');
  } else {
    toast('ERROR SAVING');
  }
});

$('#btn-reload-edit').addEventListener('click', async () => {
  if (!state.editorFile) return;
  delete state.loadedFiles[state.editorFile];
  await openEditorFile(state.editorFile);
  toast('RELOADED');
});

// ── Vault ─────────────────────────────────────────────
async function refreshVault() {
  state.vaultEntries = await window.api.listVault() || [];
  renderVaultList();
}

function renderVaultList() {
  const container = $('#vault-entries');
  container.innerHTML = '';
  const filtered = state.vaultFilter === 'all'
    ? state.vaultEntries
    : state.vaultEntries.filter(e => e.game === state.vaultFilter);

  if (filtered.length === 0) {
    container.innerHTML = '<div class="empty-state text-xs text-dim" style="padding:24px;">NO ENTRIES</div>';
    return;
  }

  for (const entry of filtered) {
    const el = document.createElement('div');
    el.className = 'vault-entry' + (state.selectedVaultId === entry.id ? ' selected' : '');
    el.dataset.id = entry.id;
    const color = GAME_COLORS[entry.game] || '#888';
    el.innerHTML = `
      <div class="vault-game-dot" style="background:${color};"></div>
      <div>
        <div class="vault-entry-name">${escapeHtml(entry.name)}</div>
        <div class="vault-entry-meta">${GAME_LABELS[entry.game]} &nbsp;·&nbsp; ${formatDate(entry.ts)}</div>
      </div>`;
    el.addEventListener('click', () => selectVaultEntry(entry.id, el));
    container.appendChild(el);
  }
}

async function selectVaultEntry(id, el) {
  $$('.vault-entry').forEach(e => e.classList.remove('selected'));
  el.classList.add('selected');
  state.selectedVaultId = id;
  await renderVaultDetail(id);
}

async function renderVaultDetail(id) {
  const entry = state.vaultEntries.find(e => e.id === id);
  const detail = $('#vault-detail-pane');
  if (!entry) { detail.innerHTML = '<div class="empty-state">NOT FOUND</div>'; return; }

  // Try to get save summary from the primary file
  let summaryHtml = '';
  const parser = { undertale: UTParser, uty: UTYParser, deltarune: DRParser }[entry.game];
  const primaryFile = parser?.PRIMARY_FILE;
  if (primaryFile && entry.files.includes(primaryFile)) {
    const res = await window.api.vaultReadFile(id, primaryFile);
    if (!res.error && res.content) {
      try {
        const data = parser.parse(res.content);
        const s = parser.getSummary(data);
        summaryHtml = `
          <div class="ut-box" style="margin-bottom:12px;">
            <div class="ut-box-title">CHARACTER</div>
            <div class="vault-stat-row"><span class="k">NAME</span><span class="v">${escapeHtml(s.name||'')}</span></div>
            <div class="vault-stat-row"><span class="k">LOVE</span><span class="v">${s.lv||1}</span></div>
            <div class="vault-stat-row"><span class="k">GOLD</span><span class="v">${s.gold||0}G</span></div>
            <div class="vault-stat-row"><span class="k">HP</span><span class="v">${s.hp||0}/${s.maxhp||0}</span></div>
            ${s.time ? `<div class="vault-stat-row"><span class="k">TIME</span><span class="v">${formatTime(s.time)}</span></div>` : ''}
            ${s.location ? `<div class="vault-stat-row"><span class="k">LOCATION</span><span class="v">${escapeHtml(s.location)}</span></div>` : ''}
          </div>`;
      } catch(e) {}
    }
  }

  const filesHtml = entry.files.map(f =>
    `<div style="font-size:10px;color:#888;">▸ ${escapeHtml(f)}</div>`
  ).join('');

  // Build slot map for injection
  const slots = state.game === entry.game ? getSaveSlots() : null;
  let injectHtml = '';
  if (slots) {
    const opts = slots.map(s => `<option value="${s.filename}">${s.label} (${s.filename})</option>`).join('');
    injectHtml = `
      <div class="section-hdr">INJECT INTO SLOT</div>
      <div style="display:flex;gap:8px;align-items:center;margin-bottom:8px;">
        <select id="inject-target-select" class="field-select" style="flex:1;">
          ${opts}
        </select>
      </div>`;
  }

  detail.innerHTML = `
    <div class="flex items-center justify-between mb12">
      <div>
        <div style="font-size:var(--font-size-sm);color:var(--yellow);">${escapeHtml(entry.name)}</div>
        <div class="text-xs text-dim">${GAME_LABELS[entry.game]} &nbsp;·&nbsp; ${formatDate(entry.ts)}</div>
      </div>
      <button class="ut-btn sm red" id="btn-vault-del-entry">✕ DELETE</button>
    </div>
    ${summaryHtml}
    <div class="section-hdr mb8">FILES</div>
    <div style="margin-bottom:12px;">${filesHtml}</div>
    ${injectHtml}
    <div style="display:flex;gap:8px;flex-wrap:wrap;">
      ${slots ? `<button class="ut-btn sm yellow" id="btn-vault-inject">▼ INJECT</button>` : ''}
      <button class="ut-btn sm blue" id="btn-vault-restore-current">→ RESTORE TO CURRENT GAME</button>
    </div>`;

  document.querySelector('#btn-vault-del-entry')?.addEventListener('click', async () => {
    if (!confirm('Delete vault entry "' + entry.name + '"?')) return;
    await window.api.vaultDelete(id);
    state.selectedVaultId = null;
    $('#vault-detail-pane').innerHTML = '<div class="empty-state"><div class="big">✦</div>SELECT AN ENTRY</div>';
    refreshVault();
    toast('DELETED');
  });

  document.querySelector('#btn-vault-inject')?.addEventListener('click', async () => {
    const sel = document.querySelector('#inject-target-select');
    const destFile = sel?.value;
    if (!destFile) return;

    // Map primary file from vault to dest slot
    const fileMap = {};
    if (primaryFile && entry.files.includes(primaryFile)) {
      fileMap[primaryFile] = destFile;
    }
    // Also copy companion files
    for (const f of entry.files) {
      if (f !== primaryFile) fileMap[f] = f;
    }

    const results = await window.api.vaultInject({ id, game: entry.game, fileMap });
    const ok = results.every(r => r.ok);
    toast(ok ? 'INJECTED TO ' + destFile : 'INJECT ERROR');
    state.loadedFiles = {};
    refreshSlots();
  });

  document.querySelector('#btn-vault-restore-current')?.addEventListener('click', async () => {
    if (entry.game !== state.game) {
      toast('WRONG GAME — SWITCH TO ' + GAME_LABELS[entry.game]);
      return;
    }
    const fileMap = {};
    for (const f of entry.files) fileMap[f] = f;
    const results = await window.api.vaultInject({ id, game: entry.game, fileMap });
    const ok = results.every(r => r.ok);
    toast(ok ? 'RESTORED' : 'RESTORE ERROR');
    state.loadedFiles = {};
    refreshSlots();
  });
}

// Vault filter buttons
$$('[data-vfilter]').forEach(btn => {
  btn.addEventListener('click', () => {
    $$('[data-vfilter]').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.vaultFilter = btn.dataset.vfilter;
    renderVaultList();
  });
});

$('#btn-vault-refresh').addEventListener('click', refreshVault);

// ── Vault inject picker (from slot action bar) ────────
async function showVaultInjectPicker(destFile) {
  const entries = await window.api.listVault();
  const compatible = entries.filter(e => e.game === state.game);
  if (compatible.length === 0) {
    toast('NO VAULT ENTRIES FOR THIS GAME');
    return;
  }
  // Switch to vault tab and show
  $$('.tab-btn').forEach(b => b.classList.remove('active'));
  $$('.panel').forEach(p => p.classList.remove('active'));
  $('[data-tab="vault"]').classList.add('active');
  state.activeTab = 'vault';
  $('#panel-vault').classList.add('active');
  await refreshVault();
  toast('SELECT A VAULT ENTRY, THEN INJECT');
}

// ── Editor file list sync with sidebar ────────────────
async function refreshEditorFileList() {
  const files = await window.api.listSaveFiles(state.game);
  const el = $('#editor-file-list');
  el.innerHTML = '';

  if (!Array.isArray(files)) return;

  for (const f of files) {
    const btn = document.createElement('button');
    btn.className = 'file-entry' + (state.editorFile === f.name ? ' selected' : '');
    btn.dataset.filename = f.name;
    btn.innerHTML = `<span class="soul">♥</span>${f.name}`;
    btn.addEventListener('click', () => openEditorFile(f.name));
    el.appendChild(btn);
  }
}

// ── Global refresh ────────────────────────────────────
async function refreshAll() {
  await Promise.all([
    refreshSidebarFiles(),
    refreshSlots(),
    refreshEditorFileList(),
  ]);
  updateSlotActions();
}

// ── Escape HTML ───────────────────────────────────────
function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ── Library ───────────────────────────────────────────

async function refreshLibrary() {
  const result = await window.api.listLibrary(state.game);
  if (result.error) {
    $('#lib-tree').innerHTML = `<div class="empty-state text-xs text-dim" style="padding:16px;">NO LIBRARY FOUND</div>`;
    return;
  }
  state.libTree = result;
  state.libSelectedGroup = null;
  state.libSelectedSave = null;
  renderLibTree();
  $('#lib-saves').innerHTML = '<div class="file-list-hdr">SELECT A ROUTE</div>';
  $('#lib-preview').innerHTML = '<div class="empty-state"><div class="big">♥</div>SELECT A SAVE</div>';
  $('#btn-lib-inject').disabled = true;
  $('#btn-lib-edit').disabled = true;
  $('#lib-status').textContent = 'no save selected';
}

function renderLibTree() {
  const el = $('#lib-tree');
  el.innerHTML = '<div class="file-list-hdr">ROUTES</div>';
  renderTreeLevel(state.libTree, el, 0);
}

function renderTreeLevel(nodes, container, depth) {
  for (const node of nodes) {
    if (node.type === 'save') continue; // only show group nodes in tree

    const btn = document.createElement('button');
    btn.className = 'file-entry' + (state.libSelectedGroup === node.name ? ' selected' : '');
    btn.style.paddingLeft = (14 + depth * 12) + 'px';
    btn.innerHTML = `<span class="soul">♥</span>${escapeHtml(node.name)}`;
    btn.addEventListener('click', () => selectLibGroup(node));
    container.appendChild(btn);

    // If this group only contains save leaves, clicking shows them directly.
    // If it has sub-groups, show a sub-level.
    const hasSubGroups = node.children && node.children.some(c => c.type === 'group');
    if (hasSubGroups && state.libSelectedGroup === node.name) {
      renderTreeLevel(node.children, container, depth + 1);
    }
  }
}

function selectLibGroup(node) {
  state.libSelectedGroup = node.name;
  state.libSelectedSave = null;
  renderLibTree();
  renderLibSaveList(node.children || []);
  $('#lib-preview').innerHTML = '<div class="empty-state"><div class="big">♥</div>SELECT A SAVE</div>';
  $('#btn-lib-inject').disabled = true;
  $('#btn-lib-edit').disabled = true;
  $('#lib-status').textContent = 'no save selected';
}

function renderLibSaveList(nodes) {
  const el = $('#lib-saves');
  el.innerHTML = '<div class="file-list-hdr">' + escapeHtml(state.libSelectedGroup || '') + '</div>';

  // Collect all saves (recursing into nested groups)
  function collectSaves(nodes) {
    const saves = [];
    for (const n of nodes) {
      if (n.type === 'save') saves.push(n);
      else if (n.children) saves.push(...collectSaves(n.children));
    }
    return saves;
  }

  // Collect groups with their saves for rendering sub-sections
  function renderNodes(nodes, container, depth) {
    for (const n of nodes) {
      if (n.type === 'group') {
        // sub-section header
        const hdr = document.createElement('div');
        hdr.style.cssText = `padding:6px ${14 + depth*10}px 3px;font-family:var(--font-px);font-size:7px;color:#666;letter-spacing:1px;border-top:1px solid #111;margin-top:4px;`;
        hdr.textContent = n.name.toUpperCase();
        container.appendChild(hdr);
        renderNodes(n.children || [], container, depth + 1);
      } else {
        // Save entry
        const btn = document.createElement('button');
        const isSelected = state.libSelectedSave && state.libSelectedSave.path === n.path;
        btn.className = 'file-entry' + (isSelected ? ' selected' : '');
        btn.style.paddingLeft = (14 + depth * 10) + 'px';
        btn.innerHTML = `<span class="soul">♥</span>${escapeHtml(n.name)}`;
        btn.addEventListener('click', () => selectLibSave(n, btn));
        container.appendChild(btn);
      }
    }
  }

  renderNodes(nodes, el, 0);
}

async function selectLibSave(node, btn) {
  state.libSelectedSave = node;

  // Highlight selected
  $$('#lib-saves .file-entry').forEach(b => b.classList.remove('selected'));
  btn.classList.add('selected');

  $('#lib-status').textContent = escapeHtml(node.name);
  $('#btn-lib-inject').disabled = false;
  $('#btn-lib-edit').disabled = false;

  // Preview
  await renderLibPreview(node);
}

async function renderLibPreview(node) {
  const preview = $('#lib-preview');
  preview.innerHTML = `
    <div class="section-hdr mb8">${escapeHtml(node.name)}</div>
    <div class="mb8 text-xs text-dim">FILES: ${node.files.map(f => escapeHtml(f)).join(' · ')}</div>
    <div id="lib-stat-area"><div class="text-xs text-dim">Loading...</div></div>`;

  // Try to parse the primary save file and show stats
  const parser = { undertale: UTParser, uty: UTYParser, deltarune: DRParser }[state.game];
  const primaryFile = parser?.PRIMARY_FILE;
  const fileToLoad = primaryFile && node.files.includes(primaryFile)
    ? primaryFile
    : node.files.find(f => f.match(/^file(ch\d+_\d+|\d)$|^Save\.sav$/i));

  if (!fileToLoad) {
    $('#lib-stat-area').innerHTML = '<div class="text-xs text-dim">No parseable save found — raw files only.</div>';
    return;
  }

  const res = await window.api.readLibraryFile(node.path, fileToLoad);
  if (res.error) {
    $('#lib-stat-area').innerHTML = `<div class="text-xs text-red">Error reading ${fileToLoad}</div>`;
    return;
  }

  let summary = null;
  try {
    const data = parser.parse(res.content);
    summary = parser.getSummary(data);
  } catch (e) {}

  if (!summary) {
    $('#lib-stat-area').innerHTML = '<div class="text-xs text-dim">Could not parse stats.</div>';
    return;
  }

  const pct = summary.maxhp > 0 ? Math.min(100, (summary.hp / summary.maxhp) * 100) : 100;
  $('#lib-stat-area').innerHTML = `
    <div style="margin-bottom:12px;">
      <div class="hp-bar-wrap">
        <div class="hp-label">HP</div>
        <div class="hp-bar" style="flex:1;"><div class="hp-bar-fill" style="width:${pct}%"></div></div>
        <div class="hp-val">${summary.hp ?? '?'}/${summary.maxhp ?? '?'}</div>
      </div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
      <div class="vault-stat-row"><span class="k">NAME</span><span class="v">${escapeHtml(String(summary.name || ''))}</span></div>
      <div class="vault-stat-row"><span class="k">LV</span><span class="v">${summary.lv ?? 1}</span></div>
      <div class="vault-stat-row"><span class="k">GOLD</span><span class="v">${summary.gold ?? 0}G</span></div>
      ${summary.location ? `<div class="vault-stat-row" style="grid-column:1/-1"><span class="k">LOCATION</span><span class="v">${escapeHtml(summary.location)}</span></div>` : ''}
      ${summary.time ? `<div class="vault-stat-row"><span class="k">TIME</span><span class="v">${formatTime(summary.time)}</span></div>` : ''}
    </div>
    <div class="mt8" style="margin-top:10px;font-size:9px;color:#444;font-family:var(--font-px);">
      FROM: ${escapeHtml(fileToLoad)}
    </div>`;
}

$('#btn-lib-inject').addEventListener('click', async () => {
  const node = state.libSelectedSave;
  if (!node) return;
  const res = await window.api.injectLibrary({ savePath: node.path, game: state.game });
  if (res.ok) {
    const count = res.results.filter(r => r.ok).length;
    toast(`INJECTED: ${node.name} (${count} files)`);
    setStatus('injected from library');
    state.loadedFiles = {};
    refreshSlots();
  } else {
    toast('INJECT FAILED: ' + (res.error || 'unknown error'));
  }
});

$('#btn-lib-edit').addEventListener('click', async () => {
  const node = state.libSelectedSave;
  if (!node) return;
  // Find the parseable file and open it in the editor via the game's save dir
  // First inject, then open in editor
  const res = await window.api.injectLibrary({ savePath: node.path, game: state.game });
  if (!res.ok) { toast('INJECT FAILED'); return; }
  state.loadedFiles = {};

  // Switch to editor
  $$('.tab-btn').forEach(b => b.classList.remove('active'));
  $$('.panel').forEach(p => p.classList.remove('active'));
  $('[data-tab="editor"]').classList.add('active');
  state.activeTab = 'editor';
  $('#panel-editor').classList.add('active');

  const parser = { undertale: UTParser, uty: UTYParser, deltarune: DRParser }[state.game];
  const primary = parser?.PRIMARY_FILE || node.files[0];
  await refreshEditorFileList();
  await openEditorFile(primary);
  toast('LOADED: ' + node.name);
});

// ── Boot ──────────────────────────────────────────────
(async function boot() {
  await refreshAll();
  await refreshVault();
  setStatus('ready');
})();
