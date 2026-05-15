/* ============================================================
   Expense & Budget Visualizer — app.js
   ============================================================ */

'use strict';

// ── Constants ────────────────────────────────────────────────
const STORAGE_KEY = 'ebv_transactions';

const CATEGORY_COLORS = {
  Food:      '#a0ff97ff',
  Transport: '#8d94fcff',
  Fun:       '#ff9393ff',
};

const CATEGORY_ICONS = {
  Food:      '🍔',
  Transport: '🚌',
  Fun:       '🎉',
};

// ── State ────────────────────────────────────────────────────
let transactions = loadTransactions();
let chart = null;

// ── DOM References ───────────────────────────────────────────
const form            = document.getElementById('transactionForm');
const itemNameInput   = document.getElementById('itemName');
const amountInput     = document.getElementById('amount');
const categorySelect  = document.getElementById('category');
const itemNameError   = document.getElementById('itemNameError');
const amountError     = document.getElementById('amountError');
const categoryError   = document.getElementById('categoryError');
const transactionList = document.getElementById('transactionList');
const emptyState      = document.getElementById('emptyState');
const totalBalance    = document.getElementById('totalBalance');
const chartCanvas     = document.getElementById('spendingChart');
const chartEmpty      = document.getElementById('chartEmpty');

// ── Initialise ───────────────────────────────────────────────
function init() {
  renderAll();
  form.addEventListener('submit', handleSubmit);
}

// ── Storage ──────────────────────────────────────────────────
function loadTransactions() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveTransactions() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}

// ── Form Handling ────────────────────────────────────────────
function handleSubmit(e) {
  e.preventDefault();

  const name     = itemNameInput.value.trim();
  const amount   = parseFloat(amountInput.value);
  const category = categorySelect.value;

  if (!validate(name, amount, category)) return;

  const transaction = {
    id: Date.now(),
    name,
    amount,
    category,
    date: new Date().toLocaleDateString('id-ID', {
      day: '2-digit', month: 'short', year: 'numeric',
    }),
  };

  transactions.unshift(transaction);
  saveTransactions();
  renderAll();
  resetForm();
}

function validate(name, amount, category) {
  let valid = true;

  // Item name
  if (!name) {
    showError(itemNameInput, itemNameError, 'Item name is required.');
    valid = false;
  } else {
    clearError(itemNameInput, itemNameError);
  }

  // Amount
  if (!amountInput.value.trim()) {
    showError(amountInput, amountError, 'Amount is required.');
    valid = false;
  } else if (isNaN(amount) || amount <= 0) {
    showError(amountInput, amountError, 'Enter a valid positive amount.');
    valid = false;
  } else {
    clearError(amountInput, amountError);
  }

  // Category
  if (!category) {
    showError(categorySelect, categoryError, 'Please select a category.');
    valid = false;
  } else {
    clearError(categorySelect, categoryError);
  }

  return valid;
}

function showError(field, errorEl, message) {
  field.classList.add('invalid');
  errorEl.textContent = message;
}

function clearError(field, errorEl) {
  field.classList.remove('invalid');
  errorEl.textContent = '';
}

function resetForm() {
  form.reset();
  [itemNameInput, amountInput, categorySelect].forEach(f => f.classList.remove('invalid'));
  [itemNameError, amountError, categoryError].forEach(e => (e.textContent = ''));
}

// ── Delete ───────────────────────────────────────────────────
function deleteTransaction(id) {
  transactions = transactions.filter(t => t.id !== id);
  saveTransactions();
  renderAll();
}

// ── Render ───────────────────────────────────────────────────
function renderAll() {
  renderBalance();
  renderList();
  renderChart();
}

function renderBalance() {
  const total = transactions.reduce((sum, t) => sum + t.amount, 0);
  totalBalance.textContent = formatRupiah(total);
}

function renderList() {
  transactionList.innerHTML = '';

  if (transactions.length === 0) {
    emptyState.classList.remove('hidden');
    return;
  }

  emptyState.classList.add('hidden');

  transactions.forEach(t => {
    const li = document.createElement('li');
    li.className = 'transaction-item';
    li.dataset.id = t.id;

    li.innerHTML = `
      <span class="category-dot ${t.category}" aria-hidden="true"></span>
      <div class="item-info">
        <div class="item-name">${escapeHtml(t.name)}</div>
        <div class="item-meta">${CATEGORY_ICONS[t.category]} ${t.category} &middot; ${t.date}</div>
      </div>
      <span class="item-amount">${formatRupiah(t.amount)}</span>
      <button
        class="btn-delete"
        aria-label="Delete ${escapeHtml(t.name)}"
        data-id="${t.id}"
      >✕</button>
    `;

    li.querySelector('.btn-delete').addEventListener('click', () => deleteTransaction(t.id));
    transactionList.appendChild(li);
  });
}

// ── Chart ────────────────────────────────────────────────────
function renderChart() {
  const totals = getTotalsByCategory();
  const categories = Object.keys(totals);
  const hasData = categories.length > 0;

  // Toggle empty state
  chartEmpty.classList.toggle('hidden', hasData);

  if (!hasData) {
    if (chart) {
      chart.destroy();
      chart = null;
    }
    // Remove legend if present
    const existingLegend = document.querySelector('.legend');
    if (existingLegend) existingLegend.remove();
    return;
  }

  const data   = categories.map(c => totals[c]);
  const colors = categories.map(c => CATEGORY_COLORS[c]);
  const total  = data.reduce((s, v) => s + v, 0);

  if (chart) {
    // Update existing chart
    chart.data.labels  = categories;
    chart.data.datasets[0].data            = data;
    chart.data.datasets[0].backgroundColor = colors;
    chart.update();
  } else {
    chart = new Chart(chartCanvas, {
      type: 'doughnut',
      data: {
        labels: categories,
        datasets: [{
          data,
          backgroundColor: colors,
          borderWidth: 3,
          borderColor: '#ffffffff',
          hoverOffset: 8,
        }],
      },
      options: {
        responsive: true,
        cutout: '60%',
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label(ctx) {
                const pct = ((ctx.parsed / total) * 100).toFixed(1);
                return ` ${formatRupiah(ctx.parsed)} (${pct}%)`;
              },
            },
          },
        },
      },
    });
  }

  renderLegend(categories, data, total);
}

function renderLegend(categories, data, total) {
  // Remove old legend
  const old = document.querySelector('.legend');
  if (old) old.remove();

  const legend = document.createElement('div');
  legend.className = 'legend';
  legend.setAttribute('aria-label', 'Category legend');

  categories.forEach((cat, i) => {
    const pct = ((data[i] / total) * 100).toFixed(1);
    const item = document.createElement('div');
    item.className = 'legend-item';
    item.innerHTML = `
      <span class="legend-label">
        <span class="legend-dot" style="background:${CATEGORY_COLORS[cat]}"></span>
        ${CATEGORY_ICONS[cat]} ${cat}
      </span>
      <span class="legend-pct">${pct}%</span>
    `;
    legend.appendChild(item);
  });

  // Insert after chart wrapper
  const chartWrapper = document.querySelector('.chart-wrapper');
  chartWrapper.insertAdjacentElement('afterend', legend);
}

// ── Helpers ──────────────────────────────────────────────────
function getTotalsByCategory() {
  return transactions.reduce((acc, t) => {
    acc[t.category] = (acc[t.category] || 0) + t.amount;
    return acc;
  }, {});
}

function formatRupiah(amount) {
  return 'Rp ' + amount.toLocaleString('id-ID');
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// ── Boot ─────────────────────────────────────────────────────
init();
