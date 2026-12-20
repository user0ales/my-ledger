// ===== 1. Settings and HTML elements =====
const TX_KEY  = 'myledger.transactions';
const CAT_KEY = 'myledger.categories';            // NEW: categories have their own key
const KNOWN_KEY = 'myledger.knownDefaults';   // NEW: default categories the app has already offered
const VAULT_KEY         = 'myledger.vault';   // NEW: all data, encrypted, when a PIN is set
const PBKDF2_ITERATIONS = 600000;             // NEW: how slow it is to turn a PIN into a key
const LOCK_KEY        = 'myledger.lockAfter'; // chosen lock delay in ms (-1 = never)
const DEFAULT_LOCK_MS = 60 * 1000;            // 1 minute, if nothing has been chosen

// NEW: starting categories, used only the very first time the app runs.
// "id" never changes (entries point to it); "name" is what you see.
const DEFAULT_CATEGORIES = [
  { id: 'groceries',       name: 'Groceries',       type: 'out' },
  { id: 'house-groceries', name: 'House Groceries', type: 'out' },
  { id: 'rent',            name: 'Rent',            type: 'out' },
  { id: 'fuel',            name: 'Fuel',            type: 'out' },
  { id: 'shopping',        name: 'Shopping',        type: 'out' },
  { id: 'restaurant',      name: 'Restaurant',      type: 'out' },
  { id: 'bar',             name: 'Bar',             type: 'out' },
  { id: 'gifts',           name: 'Gifts',           type: 'out' },
  { id: 'mechanics',       name: 'Mechanics',       type: 'out' },
  { id: 'insurance',       name: 'Insurance',       type: 'out' },
  { id: 'highway',         name: 'Highway',         type: 'out' },
  { id: 'house-bills',     name: 'House Bills',     type: 'out' },
  { id: 'car-bills',       name: 'Car Bills',       type: 'out' },
  { id: 'transportation',  name: 'Transportation',  type: 'out' },
  { id: 'health',          name: 'Health',          type: 'out' },
  { id: 'sport',           name: 'Sport',           type: 'out' },
  { id: 'subscriptions',   name: 'Subscriptions',   type: 'out' },
  { id: 'duty-stamp',      name: 'Duty-Stamp',      type: 'out' }, 
  { id: 'other',           name: 'Other',           type: 'out' },
  { id: 'salary',          name: 'Salary',          type: 'in'  },
  { id: 'investing',       name: 'Investing',       type: 'in'  },
  { id: 'interests',       name: 'Interests',       type: 'in'  },
  { id: 'cash-gift',       name: 'Cash Gift',       type: 'in'  }
];

const form           = document.getElementById('tx-form');
const formTitle      = document.getElementById('form-title');
const typeInput      = document.getElementById('type');
const categoryInput  = document.getElementById('category');   // NEW
const amountInput    = document.getElementById('amount');
const descInput      = document.getElementById('desc');
const dateInput      = document.getElementById('date');
const submitBtn      = document.getElementById('submit-btn');
const cancelBtn      = document.getElementById('cancel-btn');
const deleteBtn      = document.getElementById('delete-btn');
const output         = document.getElementById('output');
const list           = document.getElementById('tx-list');
const emptyMsg       = document.getElementById('empty-msg');

const euro = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' });
const monthLabelEl = document.getElementById('month-label');
const prevMonthBtn = document.getElementById('prev-month');
const nextMonthBtn = document.getElementById('next-month');
const totalIn      = document.getElementById('total-in');
const totalOut     = document.getElementById('total-out');
const totalBal     = document.getElementById('total-bal');
const catOutList   = document.getElementById('cat-out');
const catInList    = document.getElementById('cat-in');
const outBlock     = document.getElementById('out-block');
const inBlock      = document.getElementById('in-block');
const allTitle = document.getElementById('all-title');
const allIn    = document.getElementById('all-in');
const allOut   = document.getElementById('all-out');
const allBal   = document.getElementById('all-bal');
const manageType  = document.getElementById('manage-type');
const manageList  = document.getElementById('manage-list');
const addCatForm  = document.getElementById('add-cat-form');
const newCatName  = document.getElementById('new-cat-name');
const lastBackupEl = document.getElementById('last-backup');
const exportBtn    = document.getElementById('export-btn');
const importBtn    = document.getElementById('import-btn');
const importFile   = document.getElementById('import-file');
const BACKUP_KEY   = 'myledger.lastBackup';      // date of the last export
const allCatOut   = document.getElementById('all-cat-out');
const allCatIn    = document.getElementById('all-cat-in');
const allOutBlock = document.getElementById('all-out-block');
const allInBlock  = document.getElementById('all-in-block');
const entriesTitle = document.getElementById('entries-title');
const totalInPct  = document.getElementById('total-in-pct');
const totalOutPct = document.getElementById('total-out-pct');
const totalBalPct = document.getElementById('total-bal-pct');
const allInPct    = document.getElementById('all-in-pct');
const allOutPct   = document.getElementById('all-out-pct');
const allBalPct   = document.getElementById('all-bal-pct');
const pinScreen      = document.getElementById('pin-screen');
const pinTitle       = document.getElementById('pin-title');
const pinInput       = document.getElementById('pin-input');
const pinConfirm     = document.getElementById('pin-confirm');
const pinError       = document.getElementById('pin-error');
const pinOk          = document.getElementById('pin-ok');
const pinCancel      = document.getElementById('pin-cancel');
const pinForgot      = document.getElementById('pin-forgot');
const securityStatus = document.getElementById('security-status');
const pinSetBtn      = document.getElementById('pin-set-btn');
const pinRemoveBtn   = document.getElementById('pin-remove-btn');
const lockBtn        = document.getElementById('lock-btn');
const lockAfterLabel  = document.getElementById('lock-after-label');
const lockAfterSelect = document.getElementById('lock-after');
const eyeBtn    = document.getElementById('eye-btn');
const eyeOpen   = document.getElementById('eye-open');
const eyeClosed = document.getElementById('eye-closed');
const HIDE_KEY  = 'myledger.hideAmounts';

// ===== 2. Storage (CHANGED: one pair of functions for any list) =====
// Returns the saved array, or null if nothing is saved under that key.
function loadArray(key) {
  const text = localStorage.getItem(key);
  if (text === null) return null;
  try {
    const data = JSON.parse(text);
    return Array.isArray(data) ? data : null;
  } catch (e) {
    localStorage.setItem(key + '.corrupted', text);
    alert('Saved data "' + key + '" could not be read. A copy was kept.');
    return null;
  }
}

let cryptoKey = null, cryptoSalt = null;     // NEW: set only while unlocked with a PIN

function saveArray(key, array) {
  if (cryptoKey) {                           // PIN on: rewrite the whole encrypted vault instead
    scheduleVaultWrite();
    return true;
  }
  try {
    localStorage.setItem(key, JSON.stringify(array));
    return true;
  } catch (e) {
    alert('Could not save: ' + e.message);
    return false;
  }
}

function saveTransactions() { return saveArray(TX_KEY, transactions); }

let transactions = [];
let categories   = [];
let known        = [];

// Load the unencrypted data (used when no PIN is set)
function loadPlainData() {
  transactions = loadArray(TX_KEY) ?? [];
  categories = loadArray(CAT_KEY);
  if (categories === null) {                 // very first run
    categories = structuredClone(DEFAULT_CATEGORIES);
    saveArray(CAT_KEY, categories);
  }
  known = loadArray(KNOWN_KEY);
  if (known === null) {
    known = categories.map(c => c.id);
    saveArray(KNOWN_KEY, known);
  }
}

// Offer each default category once (same logic as before, now as a function)
function runMigration() {
  let categoriesChanged = false, knownChanged = false;
  for (const def of DEFAULT_CATEGORIES) {
    if (known.includes(def.id)) continue;
    known.push(def.id);
    knownChanged = true;
    if (!categories.some(c => c.id === def.id)) {
      const otherIndex = categories.findIndex(c => c.id === 'other');
      if (def.type === 'out' && otherIndex >= 0) categories.splice(otherIndex, 0, { ...def });
      else categories.push({ ...def });
      categoriesChanged = true;
    }
  }
  if (categoriesChanged) saveArray(CAT_KEY, categories);
  if (knownChanged)      saveArray(KNOWN_KEY, known);
}

let editingId = null;
let selectedMonth = todayString().slice(0, 7);   // "2026-12" (first 7 characters of the date)

// ===== 3. Small helpers =====
function todayString() {
  const d  = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return d.getFullYear() + '-' + mm + '-' + dd;
}

function formatDate(iso) {
  const [y, m, d] = iso.split('-');
  return d + '/' + m + '/' + y;
}

function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function parseCents(text) {
  const t = text.trim();
  if (!/^\d+([.,]\d{1,2})?$/.test(t)) return null;
  const cents = Math.round(parseFloat(t.replace(',', '.')) * 100);
  return cents > 0 ? cents : null;
}

// NEW: category id -> name shown on screen
function categoryName(id) {
  const c = categories.find(c => c.id === id);
  return c ? c.name : 'No category';
}

// NEW: fill the category <select> with the categories of the current type
function fillCategorySelect(selectedId) {
  categoryInput.replaceChildren();
  categoryInput.append(new Option('— choose —', ''));   // empty value = not chosen
  for (const c of categories) {
    if (c.type === typeInput.value) {
      categoryInput.append(new Option(c.name, c.id));    // new Option(text, value)
    }
  }
  // Select the given id if it's in the list, otherwise stay on "— choose —"
  categoryInput.value = selectedId ?? '';
  if (categoryInput.value !== (selectedId ?? '')) categoryInput.value = '';
}

let hideAmounts = localStorage.getItem(HIDE_KEY) === '1';   // remembered between openings

// Every amount on screen goes through here: either "1.234,56 €" or "*****"
function money(cents) {
  return hideAmounts ? '*****' : euro.format(cents / 100);
}

// ===== 4. Draw the list (CHANGED: shows the category) =====
function renderList() {
  list.replaceChildren();
  const sorted = txOfMonth().sort((a, b) => b.date.localeCompare(a.date));

  for (const tx of sorted) {
    const li = document.createElement('li');
    if (tx.id === editingId) li.classList.add('editing');

    const left = document.createElement('div');
    const desc = document.createElement('span');
    desc.className = 'desc';
    desc.textContent = tx.desc || categoryName(tx.cat);      // no description -> show category
    const info = document.createElement('span');
    info.className = 'date';
    info.textContent = formatDate(tx.date) + ' · ' + categoryName(tx.cat);
    left.append(desc, info);

    const amount = document.createElement('span');
    amount.className = 'amount ' + tx.type;
    amount.textContent = (tx.type === 'in' ? '+' : '−') + money(tx.cents);

    li.append(left, amount);
    li.addEventListener('click', () => startEdit(tx.id));
    list.append(li);
  }

  emptyMsg.hidden = sorted.length > 0;
  entriesTitle.textContent = 'Entries (' + sorted.length + ')';
  renderSummary();          // keep the summary in sync every time the list is redrawn
}

// ===== 4b. NEW: monthly summary =====
function monthLabel(ym) {                          // "2026-12" -> "December 2026"
  const [y, m] = ym.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
}

function shiftMonth(delta) {                       // delta = -1 (previous) or +1 (next)
  let [y, m] = selectedMonth.split('-').map(Number);
  m += delta;
  if (m < 1)  { m = 12; y--; }
  if (m > 12) { m = 1;  y++; }
  selectedMonth = y + '-' + String(m).padStart(2, '0');
  renderList();
}

function txOfMonth() {                             // entries whose date starts with "YYYY-MM"
  return transactions.filter(t => t.date.startsWith(selectedMonth));
}

// Sums income and expenses (in cents) of any list of entries
function sumTotals(list) {
  let inCents = 0, outCents = 0;
  for (const t of list) {
    if (t.type === 'in') inCents += t.cents;
    else                 outCents += t.cents;
  }
  return { inCents, outCents, balance: inCents - outCents };
}

// Percentage of income, as text: "45%", "-12%", or "—" when there's no income
function pctOfIncome(cents, incomeCents) {
  if (incomeCents <= 0) return '—';
  return Math.round(cents / incomeCents * 100) + '%';
}

// Fill the three percentage lines from a sumTotals() result
function showPercents(totals, inEl, outEl, balEl) {
  inEl.textContent  = pctOfIncome(totals.inCents,  totals.inCents);   // 100% (or — if no income)
  outEl.textContent = pctOfIncome(totals.outCents, totals.inCents);
  balEl.textContent = pctOfIncome(totals.balance,  totals.inCents);
}

function renderSummary() {
  monthLabelEl.textContent = monthLabel(selectedMonth);
  const monthTx = txOfMonth();

  // --- Selected month ---
  const m = sumTotals(monthTx);
  totalIn.textContent  = money(m.inCents);
  totalOut.textContent = money(m.outCents);
  totalBal.textContent = money(m.balance);
  totalBal.className   = 'v ' + (m.balance < 0 ? 'out' : 'in');
  showPercents(m, totalInPct, totalOutPct, totalBalPct);

  // --- All time (every entry, any month) ---
  const a = sumTotals(transactions);
  allIn.textContent  = money(a.inCents);
  allOut.textContent = money(a.outCents);
  allBal.textContent = money(a.balance);
  allBal.className   = 'v ' + (a.balance < 0 ? 'out' : 'in');
  showPercents(a, allInPct, allOutPct, allBalPct);
    fillBreakdown(allCatOut, allOutBlock, 'out', transactions, a.outCents);   // all entries
  fillBreakdown(allCatIn,  allInBlock,  'in',  transactions, a.inCents);

  // Title shows since when: the earliest date among all entries
  if (transactions.length > 0) {
    const first = transactions.reduce((min, t) => (t.date < min ? t.date : min), transactions[0].date);
    allTitle.textContent = 'All time (since ' + formatDate(first) + ')';
  } else {
    allTitle.textContent = 'All time';
  }

  fillBreakdown(catOutList, outBlock, 'out', monthTx, m.outCents);
  fillBreakdown(catInList,  inBlock,  'in',  monthTx, m.inCents);
}

function fillBreakdown(ul, block, type, monthTx, total) {
  // 1. Add up cents per category:  { "fuel": 6200, "groceries": 4530, ... }
  const sums = {};
  for (const t of monthTx) {
    if (t.type !== type) continue;
    sums[t.cat] = (sums[t.cat] ?? 0) + t.cents;
  }

  // 2. Turn into [["fuel", 6200], ["groceries", 4530], ...], biggest first
  const rows = Object.entries(sums).sort((a, b) => b[1] - a[1]);

  ul.replaceChildren();
  block.hidden = rows.length === 0;                // hide the section if empty
  if (rows.length === 0) return;
  const max = rows[0][1];                          // the biggest category = full-width bar

  // 3. One line per category: name, amount, %, and a bar
  for (const [cat, cents] of rows) {
    const li = document.createElement('li');

    const name = document.createElement('span');
    name.textContent = categoryName(cat);

    const value = document.createElement('span');
    value.className = 'cat-value';
    value.textContent = money(cents) + ' · ' + Math.round(cents / total * 100) + '%';

    const track = document.createElement('div');
    track.className = 'bar';
    const fill = document.createElement('div');
    fill.className = 'bar-fill';
    fill.style.width = (cents / max * 100) + '%';
    track.append(fill);

    li.append(name, value, track);
    ul.append(li);
  }
}

prevMonthBtn.addEventListener('click', () => shiftMonth(-1));
nextMonthBtn.addEventListener('click', () => shiftMonth(+1));

// ===== 5. Add / edit mode =====
function startEdit(id) {
  const tx = transactions.find(t => t.id === id);
  if (!tx) return;

  editingId = id;
  typeInput.value   = tx.type;
  fillCategorySelect(tx.cat);                     // NEW (after setting the type!)
  amountInput.value = (tx.cents / 100).toFixed(2).replace('.', ',');
  descInput.value   = tx.desc;
  dateInput.value   = tx.date;

  formTitle.textContent = 'Edit entry';
  submitBtn.textContent = 'Save changes';
  cancelBtn.hidden = false;
  deleteBtn.hidden = false;
  output.textContent = '';

  renderList();
  form.scrollIntoView({ behavior: 'smooth' });
}

function stopEdit() {
  editingId = null;
  form.reset();                                   // type goes back to "Expense"
  fillCategorySelect(null);                       // NEW: so the list matches the type
  dateInput.value = todayString();

  formTitle.textContent = 'New entry';
  submitBtn.textContent = 'Add';
  cancelBtn.hidden = true;
  deleteBtn.hidden = true;

  renderList();
}

// NEW: when the type changes, show that type's categories
typeInput.addEventListener('change', () => fillCategorySelect(null));

// ===== 6. Submit: add or update =====
form.addEventListener('submit', function (event) {
  event.preventDefault();

  const cents = parseCents(amountInput.value);
  if (cents === null) {
    output.textContent = 'Please enter a valid amount, e.g. 12 or 12,50.';
    return;
  }

  const fields = {
    type:  typeInput.value,
    cat:   categoryInput.value,                   // NEW: the category's id
    cents: cents,
    desc:  descInput.value.trim(),
    date:  dateInput.value
  };

  if (editingId === null) {
    transactions.push({ id: newId(), ...fields });
    if (!saveTransactions()) { transactions.pop(); return; }
    output.textContent = 'Saved.';
  } else {
    const i = transactions.findIndex(t => t.id === editingId);
    const old = transactions[i];
    transactions[i] = { ...old, ...fields };
    if (!saveTransactions()) { transactions[i] = old; return; }
    output.textContent = 'Changes saved.';
  }

  selectedMonth = fields.date.slice(0, 7);   // first change month...
  stopEdit();                                // ...then redraw
  amountInput.focus();
});

// ===== 7. Cancel and Delete =====
cancelBtn.addEventListener('click', function () {
  output.textContent = '';
  stopEdit();
});

deleteBtn.addEventListener('click', function () {
  if (!confirm('Delete this entry? This cannot be undone.')) return;
  const i = transactions.findIndex(t => t.id === editingId);
  const removed = transactions.splice(i, 1)[0];
  if (!saveTransactions()) { transactions.splice(i, 0, removed); return; }
  output.textContent = 'Deleted.';
  stopEdit();
});

// ===== 7b. NEW: manage categories =====

// Redraw everything that shows category names, after any category change
function refreshCategories() {
  const current = categoryInput.value;       // keep the form's current choice if it still exists
  renderManage();
  fillCategorySelect(current || null);
  renderList();                              // also redraws the summary
}

// Save categories; if saving fails, restore the previous state
function changeCategories(change) {
  const backup = structuredClone(categories);
  change();
  if (!saveArray(CAT_KEY, categories)) { categories = backup; return; }
  refreshCategories();
}

// "Car Wash" -> "car-wash" (and "car-wash-2" if that id already exists)
function makeCategoryId(name) {
  const base = name.toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')   // remove accents: "è" -> "e"
    .replace(/[^a-z0-9]+/g, '-')                        // spaces and symbols -> "-"
    .replace(/^-|-$/g, '') || 'category';
  let id = base, n = 2;
  while (categories.some(c => c.id === id)) id = base + '-' + n++;
  return id;
}

// Is there already a category of this type with this name (ignoring capitals)?
function nameTaken(name, type, exceptId) {
  return categories.some(c => c.type === type && c.id !== exceptId &&
                              c.name.toLowerCase() === name.toLowerCase());
}

function smallButton(text, label, onClick, disabled) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'manage-btn';
  b.textContent = text;
  b.setAttribute('aria-label', label);       // read aloud by VoiceOver
  b.disabled = disabled;
  b.addEventListener('click', onClick);
  return b;
}

function renderManage() {
  manageList.replaceChildren();
  const ofType = categories.filter(c => c.type === manageType.value);

  ofType.forEach((c, i) => {
    const used = transactions.filter(t => t.cat === c.id).length;

    const li = document.createElement('li');
    const name = document.createElement('span');
    name.className = 'manage-name';
    name.textContent = c.name;
    const count = document.createElement('span');
    count.className = 'date';
    count.textContent = used + (used === 1 ? ' entry' : ' entries');
    name.append(count);

    li.append(
      name,
      smallButton('↑', 'Move up',   () => moveCategory(c.id, ofType[i - 1]), i === 0),
      smallButton('↓', 'Move down', () => moveCategory(c.id, ofType[i + 1]), i === ofType.length - 1),
      smallButton('✎', 'Rename',    () => renameCategory(c.id), false),
      smallButton('✕', 'Delete',    () => deleteCategory(c.id), false)
    );
    manageList.append(li);
  });
}

// Swap a category with its neighbour of the same type
function moveCategory(id, neighbour) {
  changeCategories(() => {
    const a = categories.findIndex(c => c.id === id);
    const b = categories.findIndex(c => c.id === neighbour.id);
    [categories[a], categories[b]] = [categories[b], categories[a]];   // swap in one line
  });
}

function renameCategory(id) {
  const c = categories.find(c => c.id === id);
  const input = prompt('New name for "' + c.name + '":', c.name);
  if (input === null) return;                         // pressed Cancel
  const name = input.trim();
  if (name === '')                    { alert('The name cannot be empty.'); return; }
  if (nameTaken(name, c.type, c.id))  { alert('A category with this name already exists.'); return; }
  changeCategories(() => {
    categories.find(x => x.id === id).name = name;    // only the name changes; the id stays
  });
}

function deleteCategory(id) {
  const c = categories.find(c => c.id === id);
  const used = transactions.filter(t => t.cat === id).length;
  const message = used === 0
    ? 'Delete "' + c.name + '"?'
    : 'Delete "' + c.name + '"? ' + used + ' entries use it: they will show "No category" ' +
      'until you edit them and pick a new one.';
  if (!confirm(message)) return;

  const backupTx = structuredClone(transactions);
  const backupCat = structuredClone(categories);
  for (const t of transactions) if (t.cat === id) t.cat = '';
  categories = categories.filter(x => x.id !== id);

  if (!saveArray(TX_KEY, transactions) || !saveArray(CAT_KEY, categories)) {
    transactions = backupTx;                 // something failed: put both lists back
    categories = backupCat;
    saveArray(TX_KEY, transactions);
    saveArray(CAT_KEY, categories);
    return;
  }
  refreshCategories();
}

addCatForm.addEventListener('submit', function (event) {
  event.preventDefault();
  const name = newCatName.value.trim();
  const type = manageType.value;
  if (name === '')              { alert('Enter a name.'); return; }
  if (nameTaken(name, type))    { alert('A category with this name already exists.'); return; }
  changeCategories(() => {
    categories.push({ id: makeCategoryId(name), name: name, type: type });
  });
  newCatName.value = '';
});

manageType.addEventListener('change', renderManage);

// ===== 7c. NEW: backup and restore =====

function renderBackupInfo() {
  const last = localStorage.getItem(BACKUP_KEY);           // e.g. "2026-12-19"
  if (last === null) {
    lastBackupEl.textContent = 'No backup yet.';
    return;
  }
  const days = Math.floor((new Date(todayString()) - new Date(last)) / 86400000);  // ms per day
  lastBackupEl.textContent = 'Last backup: ' + formatDate(last) +
    (days > 30 ? ' (over a month ago — time for a new one)' : '');
}

function markBackupDone() {
  localStorage.setItem(BACKUP_KEY, todayString());
  renderBackupInfo();
}

// ---- EXPORT ----
async function exportBackup() {
  // Everything needed to rebuild the app's data, in one object
  const data = {
    app: 'myledger',                       // lets Restore recognise our own files
    format: 1,                             // in case the file structure changes in the future
    exportedAt: new Date().toISOString(),
    transactions: transactions,
    categories: categories,
    knownDefaults: known
  };
  let text;
  if (cryptoKey) {                           // PIN on: the file contains only encrypted data
    const box = await encryptObject(data, cryptoKey, cryptoSalt);
    text = JSON.stringify({ app: 'myledger', format: 2, encrypted: true, ...box });
  } else {
    text = JSON.stringify(data, null, 2);
  }
  const fileName = 'myledger-backup-' + todayString() + (cryptoKey ? '-encrypted' : '') + '.json';
  const file = new File([text], fileName, { type: 'application/json' });

  // iPhone: open the system share sheet -> "Save to Files"
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      markBackupDone();
    } catch (e) {
      if (e.name !== 'AbortError') alert('Export failed: ' + e.message);   // AbortError = you cancelled
    }
    return;
  }

  // PC browsers without share: a normal download to the Downloads folder
  const url = URL.createObjectURL(file);                   // a temporary local address for the file
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);       // free the memory afterwards
  markBackupDone();
}

// ---- RESTORE: check the file before trusting it ----
// Returns null if the file is valid, or a message explaining what's wrong
function validateBackup(data) {
  if (typeof data !== 'object' || data === null || data.app !== 'myledger')
    return 'it is not a My Ledger backup.';
  if (!Array.isArray(data.transactions) || !Array.isArray(data.categories))
    return 'the data lists are missing.';

  for (const t of data.transactions) {
    if (typeof t.id !== 'string' ||
        (t.type !== 'in' && t.type !== 'out') ||
        !Number.isInteger(t.cents) || t.cents <= 0 ||
        !/^\d{4}-\d{2}-\d{2}$/.test(t.date) ||
        typeof t.desc !== 'string' ||
        (t.cat !== undefined && typeof t.cat !== 'string'))
      return 'an entry is damaged (' + JSON.stringify(t).slice(0, 80) + ').';
  }
  for (const c of data.categories) {
    if (typeof c.id !== 'string' || typeof c.name !== 'string' ||
        (c.type !== 'in' && c.type !== 'out'))
      return 'a category is damaged.';
  }
  return null;
}

async function restoreBackup() {
  const file = importFile.files[0];
  importFile.value = '';                   // so choosing the same file again still triggers "change"
  if (!file) return;

  let data;
  try {
    data = JSON.parse(await file.text());  // read the file as text, then parse
  } catch (e) {
    alert('This is not a valid backup file.');
    return;
  }

  if (data && data.encrypted === true) {     // encrypted backup: ask for ITS PIN
    const pin = await askPin({ title: 'PIN of this backup', allowCancel: true });
    if (pin === null) return;
    try {
      const key = await deriveKey(pin, fromB64(data.salt));
      data = await decryptObject(data, key); // now it's a normal backup object
      closePin();
    } catch (e) {
      closePin();
      alert('Wrong PIN for this backup, or the file is damaged.');
      return;
    }
  }

  const error = validateBackup(data);
  if (error) { alert('This file cannot be restored: ' + error); return; }

  const when = data.exportedAt ? formatDate(data.exportedAt.slice(0, 10)) : 'unknown date';
  if (!confirm('Replace ALL current data (' + transactions.length + ' entries) with the backup from ' +
               when + ' (' + data.transactions.length + ' entries)? This cannot be undone.')) return;

  const old = { t: transactions, c: categories, k: known };
  transactions = data.transactions;
  categories   = data.categories;
  known        = Array.isArray(data.knownDefaults) ? data.knownDefaults : categories.map(c => c.id);

  if (!saveArray(TX_KEY, transactions) || !saveArray(CAT_KEY, categories) || !saveArray(KNOWN_KEY, known)) {
    transactions = old.t; categories = old.c; known = old.k;      // put the old data back
    saveArray(TX_KEY, transactions); saveArray(CAT_KEY, categories); saveArray(KNOWN_KEY, known);
    alert('Restore failed. Your previous data was kept.');
    return;
  }

  stopEdit();
  refreshCategories();
  output.textContent = 'Backup restored: ' + transactions.length + ' entries.';
}

exportBtn.addEventListener('click', exportBackup);
importBtn.addEventListener('click', () => importFile.click());   // open the file chooser
importFile.addEventListener('change', restoreBackup);

// ===== 7d. NEW: PIN and encryption =====

// ---- The PIN screen: askPin() shows it and waits for OK or Cancel ----
let pinResolve = null;

function askPin(opts) {                      // returns a promise: the PIN, or null if cancelled
  return new Promise(resolve => {
    pinResolve = resolve;
    pinTitle.textContent = opts.title;
    pinInput.value = '';
    pinConfirm.value = '';
    pinConfirm.hidden = !opts.confirm;       // "repeat it" field only when choosing a new PIN
    pinCancel.hidden  = !opts.allowCancel;
    pinForgot.hidden  = !opts.showForgot;
    pinError.textContent = opts.error || '';
    pinOk.disabled = false;
    pinScreen.hidden = false;
    pinInput.focus();
  });
}

function closePin() {
  pinScreen.hidden = true;
  pinOk.disabled = false;
  pinError.textContent = '';
}

pinOk.addEventListener('click', () => {
  const pin = pinInput.value;
  if (!pinConfirm.hidden) {                  // choosing a new PIN: check it
    if (pin.length < 6)            { pinError.textContent = 'Use at least 6 characters.'; return; }
    if (pin !== pinConfirm.value)  { pinError.textContent = 'The two entries do not match.'; return; }
  } else if (pin === '') return;
  pinOk.disabled = true;                     // avoid double taps during the slow key derivation
  pinError.textContent = 'Please wait…';
  const resolve = pinResolve; pinResolve = null;
  if (resolve) resolve(pin);
});

pinCancel.addEventListener('click', () => {
  closePin();
  const resolve = pinResolve; pinResolve = null;
  if (resolve) resolve(null);
});

for (const el of [pinInput, pinConfirm]) {
  el.addEventListener('keydown', e => { if (e.key === 'Enter') pinOk.click(); });
}

// ---- Crypto helpers (Web Crypto API: built into the browser) ----
const textEnc = new TextEncoder(), textDec = new TextDecoder();

function toB64(bytes) {                      // bytes -> text, to store in localStorage
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
function fromB64(text) {                     // text -> bytes
  const s = atob(text), bytes = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i);
  return bytes;
}

async function deriveKey(pin, salt) {        // PIN + salt -> 256-bit AES key (slow on purpose)
  const base = await crypto.subtle.importKey('raw', textEnc.encode(pin), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

async function encryptObject(obj, key, salt) {
  const iv = crypto.getRandomValues(new Uint8Array(12));     // new random IV for every encryption
  const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key,
                                             textEnc.encode(JSON.stringify(obj)));
  return { salt: toB64(salt), iv: toB64(iv), data: toB64(new Uint8Array(cipher)) };
}

async function decryptObject(box, key) {     // throws an error if the key is wrong
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(box.iv) }, key, fromB64(box.data));
  return JSON.parse(textDec.decode(plain));
}

// ---- The encrypted vault ----
async function writeVault() {
  try {
    const box = await encryptObject({ transactions, categories, knownDefaults: known }, cryptoKey, cryptoSalt);
    localStorage.setItem(VAULT_KEY, JSON.stringify({ v: 1, ...box }));
    return true;
  } catch (e) {
    alert('Could not save encrypted data: ' + e.message);
    return false;
  }
}

// Saves are queued one after another, so an older save can never overwrite a newer one
let writeChain = Promise.resolve();
function scheduleVaultWrite() { writeChain = writeChain.then(writeVault); }

// ---- Set / change / remove / forgot ----
async function setPin() {
  const pin = await askPin({ title: cryptoKey ? 'Choose a new PIN' : 'Choose a PIN',
                             confirm: true, allowCancel: true });
  if (pin === null) return;
  await writeChain;                          // let any pending save finish first

  const oldKey = cryptoKey, oldSalt = cryptoSalt;
  cryptoSalt = crypto.getRandomValues(new Uint8Array(16));
  cryptoKey  = await deriveKey(pin, cryptoSalt);
  if (!(await writeVault())) {               // failed: keep everything as it was
    cryptoKey = oldKey; cryptoSalt = oldSalt;
    closePin();
    return;
  }
  // The encrypted copy is safely written: now delete the readable copies
  for (const k of [TX_KEY, CAT_KEY, KNOWN_KEY]) {
    localStorage.removeItem(k);
    localStorage.removeItem(k + '.corrupted');
  }
  closePin();
  renderSecurity();
  output.textContent = 'PIN set. Your data is now encrypted.';
}

async function removePin() {
  if (!confirm('Remove the PIN? Your data will be stored unencrypted on this device.')) return;
  await writeChain;
  const oldKey = cryptoKey;
  cryptoKey = null;                          // from now on saveArray writes readable data
  if (!saveArray(TX_KEY, transactions) || !saveArray(CAT_KEY, categories) || !saveArray(KNOWN_KEY, known)) {
    for (const k of [TX_KEY, CAT_KEY, KNOWN_KEY]) localStorage.removeItem(k);   // clean up
    cryptoKey = oldKey;
    alert('Could not remove the PIN. Nothing was changed.');
    return;
  }
  cryptoSalt = null;
  localStorage.removeItem(VAULT_KEY);
  renderSecurity();
  output.textContent = 'PIN removed.';
}

function forgotPin() {
  if (!confirm('Without the PIN nobody can decrypt your data. Erase ALL data on this device ' +
               'and start again? You can then restore a backup whose PIN you remember.')) return;
  if (!confirm('Really erase everything?')) return;
  localStorage.removeItem(VAULT_KEY);
  location.reload();
}

// ---- Unlock at start-up ----
async function unlockAndStart() {
  const vault = JSON.parse(localStorage.getItem(VAULT_KEY));
  const salt = fromB64(vault.salt);
  let error = '';
  while (true) {                             // keep asking until the PIN is right
    const pin = await askPin({ title: 'Enter PIN', showForgot: true, error: error });
    try {
      const key  = await deriveKey(pin, salt);
      const data = await decryptObject(vault, key);   // fails here if the PIN is wrong
      cryptoKey = key;
      cryptoSalt = salt;
      transactions = data.transactions ?? [];
      categories   = data.categories ?? [];
      known        = data.knownDefaults ?? categories.map(c => c.id);
      closePin();
      runMigration();
      startApp();
      return;
    } catch (e) {
      error = 'Wrong PIN. Try again.';
    }
  }
}

// Read the saved lock delay; fall back to the default if missing or not one of the options
function getLockAfterMs() {
  const saved = localStorage.getItem(LOCK_KEY);
  const allowed = [...lockAfterSelect.options].map(o => o.value);   // values offered in the HTML
  return (saved !== null && allowed.includes(saved)) ? Number(saved) : DEFAULT_LOCK_MS;
}

function renderSecurity() {
  const on = cryptoKey !== null;
  const ms = getLockAfterMs();
  lockAfterSelect.value = String(ms);

  let when;
  if (ms < 0)        when = 'only when you press "Lock now" or close the app.';
  else if (ms === 0) when = 'as soon as you leave it.';
  else               when = 'after ' + lockAfterSelect.selectedOptions[0].textContent + ' in the background.';

  securityStatus.textContent = on
    ? 'PIN is on: your data and backups are encrypted. The app locks ' + when
    : 'No PIN: your data is stored unencrypted on this device.';
  pinSetBtn.textContent = on ? 'Change PIN' : 'Set PIN';
  pinRemoveBtn.hidden   = !on;
  lockBtn.hidden        = !on;
  lockAfterLabel.hidden = !on;               // the setting only matters with a PIN
}

function renderEye() {
  // SVG elements don't have a .hidden property, so set the attribute directly
  eyeOpen.toggleAttribute('hidden', hideAmounts);
  eyeClosed.toggleAttribute('hidden', !hideAmounts);
  const label = hideAmounts ? 'Show amounts' : 'Hide amounts';
  eyeBtn.setAttribute('aria-label', label);
  eyeBtn.title = label;
}

eyeBtn.addEventListener('click', () => {
  hideAmounts = !hideAmounts;
  localStorage.setItem(HIDE_KEY, hideAmounts ? '1' : '0');
  renderEye();
  renderList();                              // redraws the list AND the summary with the new setting
});

lockAfterSelect.addEventListener('change', () => {
  localStorage.setItem(LOCK_KEY, lockAfterSelect.value);
  renderSecurity();
});

pinSetBtn.addEventListener('click', setPin);
pinRemoveBtn.addEventListener('click', removePin);
pinForgot.addEventListener('click', forgotPin);
lockBtn.addEventListener('click', () => location.reload());   // reload = forget the key from memory

// Auto-lock: if the app was in the background for over a minute, reload (back to the PIN screen)
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenAt = Date.now(); return; }
  const limit = getLockAfterMs();
  if (cryptoKey && limit >= 0 && Date.now() - hiddenAt >= limit) location.reload();
});

// ===== 8. Start-up: draw everything (called once the data is loaded) =====
function startApp() {
  fillCategorySelect(null);
  dateInput.value = todayString();
  renderList();
  renderManage();
  renderBackupInfo();
  renderSecurity();
  renderEye();
}

// ===== 9. NEW: install the service worker (offline mode) =====
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js')
    .catch(err => console.error('Service worker registration failed:', err));
}

// ===== 10. NEW: start: ask for the PIN first if the data is encrypted =====
if (localStorage.getItem(VAULT_KEY) !== null) {
  unlockAndStart();
} else {
  loadPlainData();
  runMigration();
  startApp();
}