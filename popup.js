'use strict';

// ── Constants ────────────────────────────────────────────────────────────────
const STATUSES = ['Applied', 'Screening', 'Interview', 'Offer', 'Rejected'];
const STATUS_STYLE = {
  Applied:   { bar: '#8A8FA3', sbg: '#EEF0F4', sink: '#4A5066' },
  Screening: { bar: '#D99A2B', sbg: '#FBF1DD', sink: '#8A6310' },
  Interview: { bar: '#2F6FED', sbg: '#E6EEFD', sink: '#1C49AC' },
  Offer:     { bar: '#1E9E6A', sbg: '#E1F4EB', sink: '#106A45' },
  Rejected:  { bar: '#C0563E', sbg: '#F7E6E1', sink: '#8A3622' },
};

// ── State ────────────────────────────────────────────────────────────────────
let apps = [];
let activeFilter = 'All';

// ── Init ─────────────────────────────────────────────────────────────────────
function init() {
  loadApps();

  // React to changes from content script (new auto-logged application)
  chrome.storage.onChanged.addListener((changes) => {
    if (changes.jobApplications) {
      apps = changes.jobApplications.newValue || [];
      renderAll();
    }
  });

  // Manual add toggle
  document.getElementById('add-toggle').addEventListener('click', () => {
    const form = document.getElementById('add-form');
    const isOpen = form.classList.toggle('open');
    document.getElementById('add-toggle').textContent = isOpen
      ? '✕ Cancel'
      : '＋ Log manually (for mobile applies)';
    if (isOpen) {
      document.getElementById('f-date').value = todayISO();
      document.getElementById('f-company').focus();
    }
  });

  // Enable submit only when company + role filled
  ['f-company', 'f-role'].forEach(id => {
    document.getElementById(id).addEventListener('input', () => {
      const c = document.getElementById('f-company').value.trim();
      const r = document.getElementById('f-role').value.trim();
      document.getElementById('add-submit').disabled = !(c && r);
    });
  });

  document.getElementById('add-submit').addEventListener('click', submitManual);
}

function loadApps() {
  chrome.storage.local.get(['jobApplications'], (data) => {
    apps = data.jobApplications || [];
    renderAll();
  });
}

// ── Render ───────────────────────────────────────────────────────────────────
function renderAll() {
  renderHead();
  renderStats();
  renderFilters();
  renderList();
}

function renderHead() {
  const total = apps.length;
  const responded = apps.filter(a => a.status !== 'Applied').length;
  const rate = total ? Math.round(responded / total * 100) : 0;
  document.getElementById('hd-total').innerHTML = `<b>${total}</b> applied`;
  document.getElementById('hd-rate').innerHTML = `<b>${rate}%</b> response rate`;
}

function renderStats() {
  const total = apps.length;
  const interviews = apps.filter(a => a.status === 'Interview').length;
  const offers = apps.filter(a => a.status === 'Offer').length;
  const responded = apps.filter(a => a.status !== 'Applied').length;
  const rate = total ? Math.round(responded / total * 100) : 0;

  document.getElementById('s-total').textContent = total;
  document.getElementById('s-int').textContent = interviews;
  document.getElementById('s-off').textContent = offers;
  document.getElementById('s-rate').textContent = rate + '%';
}

function renderFilters() {
  const counts = {};
  STATUSES.forEach(s => { counts[s] = apps.filter(a => a.status === s).length; });

  const container = document.getElementById('filters');
  container.innerHTML = '';

  const allBtn = makeEl('button', 'filter-btn' + (activeFilter === 'All' ? ' active' : ''),
    `All (${apps.length})`);
  allBtn.addEventListener('click', () => { activeFilter = 'All'; renderAll(); });
  container.appendChild(allBtn);

  STATUSES.forEach(s => {
    const st = STATUS_STYLE[s];
    const btn = makeEl('button', 'filter-btn' + (activeFilter === s ? ' status-active' : ''),
      `${s} (${counts[s]})`);
    btn.style.setProperty('--c', st.bar);
    btn.style.setProperty('--bg', st.sbg);
    btn.style.setProperty('--ink', st.sink);
    btn.addEventListener('click', () => { activeFilter = s; renderAll(); });
    container.appendChild(btn);
  });
}

function renderList() {
  const filtered = (activeFilter === 'All'
    ? apps
    : apps.filter(a => a.status === activeFilter)
  ).slice().sort((a, b) => (b.appliedDate || '').localeCompare(a.appliedDate || ''));

  const container = document.getElementById('list');
  container.innerHTML = '';

  if (filtered.length === 0) {
    const msg = apps.length === 0
      ? 'No applications yet.\nBrowse to Naukri, Monster, LinkedIn etc.\nand click Apply — it tracks automatically.'
      : `Nothing in "${activeFilter}" yet.`;
    const p = makeEl('p', 'empty', msg.replace(/\n/g, '<br>'));
    p.innerHTML = msg.replace(/\n/g, '<br>');
    container.appendChild(p);
    return;
  }

  filtered.forEach(app => {
    const st = STATUS_STYLE[app.status] || STATUS_STYLE.Applied;
    const card = document.createElement('div');
    card.className = 'card';
    card.style.setProperty('--bar', st.bar);

    // Main info
    const main = document.createElement('div');
    main.className = 'card-main';

    const top = document.createElement('div');
    top.className = 'card-top';
    const co = makeEl('span', 'company', '');
    co.textContent = app.company;
    co.title = app.company;
    const badge = makeEl('span', 'portal-badge', app.portal);
    top.append(co, badge);

    const role = makeEl('div', 'role', '');
    role.textContent = app.role;
    role.title = app.role;

    const meta = document.createElement('div');
    meta.className = 'meta';
    let metaHtml = fmt(app.appliedDate);
    if (app.interviewDate) metaHtml += ` · <b>Interview ${fmt(app.interviewDate)}</b>`;
    meta.innerHTML = metaHtml;

    main.append(top, role, meta);

    if (app.notes) {
      const notes = makeEl('div', 'notes', '');
      notes.textContent = app.notes;
      notes.title = app.notes;
      main.appendChild(notes);
    }
    if (app.url) {
      const link = makeEl('a', 'job-link', 'View job ↗');
      link.href = app.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      main.appendChild(link);
    }

    // Side controls
    const side = document.createElement('div');
    side.className = 'card-side';

    const sel = document.createElement('select');
    sel.className = 'status-sel';
    sel.style.setProperty('--sbg', st.sbg);
    sel.style.setProperty('--sink', st.sink);
    STATUSES.forEach(s => {
      const o = document.createElement('option');
      o.value = s; o.textContent = s;
      if (s === app.status) o.selected = true;
      sel.appendChild(o);
    });
    sel.addEventListener('change', () => {
      const newSt = STATUS_STYLE[sel.value] || STATUS_STYLE.Applied;
      sel.style.setProperty('--sbg', newSt.sbg);
      sel.style.setProperty('--sink', newSt.sink);
      card.style.setProperty('--bar', newSt.bar);
      updateApp(app.id, { status: sel.value });
    });

    const del = makeEl('button', 'del-btn', '×');
    del.title = 'Remove';
    del.addEventListener('click', () => deleteApp(app.id));

    side.append(sel, del);
    card.append(main, side);
    container.appendChild(card);
  });

  document.getElementById('foot').textContent =
    `${apps.length} record${apps.length === 1 ? '' : 's'} · auto-tracking on 14 portals`;
}

// ── CRUD ─────────────────────────────────────────────────────────────────────
function updateApp(id, changes) {
  apps = apps.map(a => a.id === id ? { ...a, ...changes } : a);
  chrome.storage.local.set({ jobApplications: apps }, renderAll);
}

function deleteApp(id) {
  apps = apps.filter(a => a.id !== id);
  chrome.storage.local.set({ jobApplications: apps }, renderAll);
}

function submitManual() {
  const company = document.getElementById('f-company').value.trim();
  const role    = document.getElementById('f-role').value.trim();
  const portal  = document.getElementById('f-portal').value;
  const date    = document.getElementById('f-date').value || todayISO();
  if (!company || !role) return;

  const today = new Date().toISOString().slice(0, 10);
  const exists = apps.some(a =>
    a.company.toLowerCase() === company.toLowerCase() &&
    a.role.toLowerCase() === role.toLowerCase() &&
    a.appliedDate === date
  );
  if (!exists) {
    apps.unshift({
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      company, role, portal,
      appliedDate: date,
      status: 'Applied',
      interviewDate: '', notes: '', url: '',
    });
    chrome.storage.local.set({ jobApplications: apps });
  }

  // Reset form
  document.getElementById('f-company').value = '';
  document.getElementById('f-role').value = '';
  document.getElementById('f-date').value = todayISO();
  document.getElementById('add-submit').disabled = true;
  document.getElementById('add-form').classList.remove('open');
  document.getElementById('add-toggle').textContent = '＋ Log manually (for mobile applies)';
  renderAll();
}

// ── Utils ────────────────────────────────────────────────────────────────────
function makeEl(tag, cls, text) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text) el.textContent = text;
  return el;
}

function fmt(iso) {
  if (!iso) return '';
  const d = new Date(iso + 'T00:00:00');
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

// ── Boot ─────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', init);
