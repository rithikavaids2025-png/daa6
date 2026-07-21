'use strict';

/* ============================================================
 * Matrix Chain Multiplication — pure JavaScript port.
 *
 * The algorithm below is a direct, logic-preserving conversion of
 * the provided Python DP implementation. Indexing is kept 1-based
 * exactly like the original (index 0 of m/s is unused), so the
 * recurrence, loop bounds, and split table match the source 1:1.
 *
 *   def matrix_chain_order(dims):
 *       n = len(dims) - 1
 *       m = [[0] * (n + 1) for _ in range(n + 1)]
 *       s = [[0] * (n + 1) for _ in range(n + 1)]
 *       for l in range(2, n + 1):              # l = chain length
 *           for i in range(1, n - l + 2):
 *               j = i + l - 1
 *               m[i][j] = float('inf')
 *               for k in range(i, j):
 *                   cost = m[i][k] + m[k+1][j] + dims[i-1] * dims[k] * dims[j]
 *                   if cost < m[i][j]:
 *                       m[i][j] = cost
 *                       s[i][j] = k
 *       return m, s
 *
 *   def print_optimal_parens(s, i, j):
 *       if i == j:
 *           return f'A{i}'
 *       k = s[i][j]
 *       left  = print_optimal_parens(s, i, k)
 *       right = print_optimal_parens(s, k + 1, j)
 *       return f'({left} x {right})'
 * ============================================================ */

function matrixChainOrder(dims) {
  const n = dims.length - 1;

  // m[i][j] = minimum multiplications for matrices i..j  (1-indexed)
  // s[i][j] = split index k that achieved the minimum
  const m = Array.from({ length: n + 1 }, () => new Array(n + 1).fill(0));
  const s = Array.from({ length: n + 1 }, () => new Array(n + 1).fill(0));

  // l is the chain length
  for (let l = 2; l <= n; l++) {
    for (let i = 1; i <= n - l + 1; i++) {
      const j = i + l - 1;
      m[i][j] = Infinity;
      for (let k = i; k < j; k++) {
        const cost = m[i][k] + m[k + 1][j] + dims[i - 1] * dims[k] * dims[j];
        if (cost < m[i][j]) {
          m[i][j] = cost;
          s[i][j] = k;
        }
      }
    }
  }

  return { m, s, n };
}

function printOptimalParens(s, i, j) {
  if (i === j) {
    return 'A' + i;
  }
  const k = s[i][j];
  const left = printOptimalParens(s, i, k);
  const right = printOptimalParens(s, k + 1, j);
  return '(' + left + ' x ' + right + ')';
}

/* ============================================================
 * DOM wiring
 * ============================================================ */

const $ = (id) => document.getElementById(id);

const els = {
  input: $('dimsInput'),
  calcBtn: $('calculateBtn'),
  exampleBtn: $('exampleBtn'),
  clearBtn: $('clearBtn'),
  resetBtn: $('resetBtn'),
  copyBtn: $('copyBtn'),
  errorBox: $('errorMsg'),
  output: $('outputSection'),
  loading: $('loadingBox'),
  results: $('resultsBox'),
  statMatrices: $('statMatrices'),
  statMin: $('statMin'),
  statParens: $('statParens'),
  dimsList: $('dimsList'),
  dpTable: $('dpTable'),
  themeToggle: $('themeToggle'),
  toast: $('toast'),
};

const EXAMPLE = '10, 30, 5, 60, 10';
const MAX_MATRICES = 20; // cap for performance & table readability

/* ---------- Theme ---------- */
function initTheme() {
  const saved = localStorage.getItem('mcm-theme');
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const theme = saved || (prefersDark ? 'dark' : 'light');
  document.documentElement.setAttribute('data-theme', theme);
}
els.themeToggle.addEventListener('click', () => {
  const cur = document.documentElement.getAttribute('data-theme');
  const next = cur === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('mcm-theme', next);
});
initTheme();

/* ---------- Validation ---------- */
function showError(msg) {
  els.errorBox.textContent = msg;
  els.errorBox.hidden = false;
}
function clearError() {
  els.errorBox.hidden = true;
  els.errorBox.textContent = '';
}

function parseDimensions(raw) {
  if (!raw || !raw.trim()) {
    throw new Error('Please enter matrix dimensions.');
  }
  const parts = raw.split(',').map((p) => p.trim());

  // Reject empty tokens e.g. "10,,30" or trailing "10,30,"
  if (parts.some((p) => p === '')) {
    throw new Error('Incorrect format: empty value between commas. Use comma-separated integers like 10,30,5,60,10.');
  }

  const nums = [];
  for (const p of parts) {
    if (!/^-?\d+$/.test(p)) {
      throw new Error('Invalid number "' + p + '". Dimensions must be integers.');
    }
    const num = Number(p);
    if (!Number.isFinite(num)) {
      throw new Error('Invalid number "' + p + '".');
    }
    if (num < 0) {
      throw new Error('Negative value ' + num + ' is not allowed. Dimensions must be non-negative.');
    }
    nums.push(num);
  }

  if (nums.length < 3) {
    throw new Error('At least 3 dimensions are required (for 2 matrices). You provided ' + nums.length + '.');
  }
  if (nums.length - 1 > MAX_MATRICES) {
    throw new Error('Too many matrices. Up to ' + MAX_MATRICES + ' matrices (' + (MAX_MATRICES + 1) + ' dimensions) are supported.');
  }
  return nums;
}

/* ---------- Rendering ---------- */
function renderDimensions(dims) {
  const n = dims.length - 1;
  els.dimsList.innerHTML = '';
  for (let i = 0; i < n; i++) {
    const chip = document.createElement('span');
    chip.className = 'dim-chip';
    chip.style.animationDelay = (i * 50) + 'ms';
    chip.innerHTML = '<span class="ax">A' + (i + 1) + '</span>: ' + dims[i] + ' x ' + dims[i + 1];
    els.dimsList.appendChild(chip);
  }
}

function renderDPTable(m, n) {
  // Mirrors print_dp_table(m, n) from the Python source:
  //   header: blank | A1 | A2 | ... | An
  //   row Ai:  Ai | (j<i: "---") | (j>=i: m[i][j])
  const tbl = els.dpTable;
  tbl.innerHTML = '';

  const thead = document.createElement('thead');
  const hrow = document.createElement('tr');
  const corner = document.createElement('th');
  corner.textContent = '';
  hrow.appendChild(corner);
  for (let j = 1; j <= n; j++) {
    const th = document.createElement('th');
    th.textContent = 'A' + j;
    hrow.appendChild(th);
  }
  thead.appendChild(hrow);
  tbl.appendChild(thead);

  const tbody = document.createElement('tbody');
  for (let i = 1; i <= n; i++) {
    const tr = document.createElement('tr');
    const rh = document.createElement('td');
    rh.className = 'row-head';
    rh.textContent = 'A' + i;
    tr.appendChild(rh);

    for (let j = 1; j <= n; j++) {
      const td = document.createElement('td');
      if (j < i) {
        td.className = 'invalid';
        td.textContent = '—';
      } else if (i === j) {
        td.className = 'diag';
        td.textContent = '0';
      } else {
        td.className = 'computed';
        if (i === 1 && j === n) td.classList.add('optimal');
        td.textContent = m[i][j].toLocaleString();
      }
      tr.appendChild(td);
    }
    tbody.appendChild(tr);
  }
  tbl.appendChild(tbody);
}

function showResults(dims) {
  const { m, s, n } = matrixChainOrder(dims);
  const minCost = m[1][n];
  const parens = printOptimalParens(s, 1, n);

  els.statMatrices.textContent = String(n);
  els.statMin.textContent = minCost.toLocaleString();
  els.statParens.textContent = parens;

  renderDimensions(dims);
  renderDPTable(m, n);
}

/* ---------- Toast ---------- */
let toastTimer = null;
function toast(msg) {
  els.toast.textContent = msg;
  els.toast.hidden = false;
  requestAnimationFrame(() => els.toast.classList.add('show'));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toast.classList.remove('show');
    setTimeout(() => { els.toast.hidden = true; }, 240);
  }, 1800);
}

/* ---------- Actions ---------- */
function calculate() {
  clearError();
  let dims;
  try {
    dims = parseDimensions(els.input.value);
  } catch (e) {
    showError(e.message);
    els.output.hidden = true;
    return;
  }

  // Show loading, then reveal results (short delay for animation)
  els.output.hidden = false;
  els.loading.hidden = false;
  els.results.hidden = true;
  els.calcBtn.disabled = true;

  setTimeout(() => {
    try {
      showResults(dims);
      els.loading.hidden = true;
      els.results.hidden = false;
      els.output.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } finally {
      els.calcBtn.disabled = false;
    }
  }, 450);
}

function clearAll() {
  els.input.value = '';
  clearError();
  els.output.hidden = true;
  els.loading.hidden = true;
  els.results.hidden = true;
  els.input.focus();
}

function resetAll() {
  clearAll();
  els.input.value = EXAMPLE;
  toast('Reset to example');
}

function copyResult() {
  if (els.results.hidden) {
    toast('Nothing to copy yet');
    return;
  }
  const text = [
    'Matrix Chain Multiplication',
    'Dimensions: ' + els.input.value.trim(),
    'Matrices: ' + els.statMatrices.textContent,
    'Minimum scalar multiplications: ' + els.statMin.textContent,
    'Optimal parenthesization: ' + els.statParens.textContent,
  ].join('\n');

  const done = () => toast('Result copied to clipboard');
  const fail = () => toast('Copy failed — select manually');

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, done, fail));
  } else {
    fallbackCopy(text, done, fail);
  }
}

function fallbackCopy(text, onDone, onFail) {
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    onDone();
  } catch {
    onFail();
  }
}

/* ---------- Bind ---------- */
els.calcBtn.addEventListener('click', calculate);
els.exampleBtn.addEventListener('click', () => { els.input.value = EXAMPLE; clearError(); els.input.focus(); });
els.clearBtn.addEventListener('click', clearAll);
els.resetBtn.addEventListener('click', resetAll);
els.copyBtn.addEventListener('click', copyResult);
els.input.addEventListener('keydown', (e) => { if (e.key === 'Enter') calculate(); });
els.input.addEventListener('input', () => { if (!els.errorBox.hidden) clearError(); });

// Preload the example so the app demonstrates itself on first open.
els.input.value = EXAMPLE;
