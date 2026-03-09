/**
 * FinFlow – script.js
 * ═══════════════════════════════════════════════════════════
 * CO3: JavaScript Programming Essentials
 *   – Variables (let/const), Functions, Arrays, Objects,
 *     Template Literals, Arrow Functions, Array Methods
 *
 * CO4: JavaScript Interactivity & DOM Manipulation
 *   – getElementById, querySelector, addEventListener,
 *     innerHTML, classList, createElement, dataset
 *
 * CO5: Advanced Web Development & Deployment
 *   – localStorage Persistence, Chart.js Integration,
 *     Modular Code Architecture, Event Delegation,
 *     Dynamic Currency Conversion, Real-time Search
 *
 * Architecture: Module-like IIFE to avoid polluting global scope.
 * All sections are clearly labelled for presentation.
 * ═══════════════════════════════════════════════════════════
 */

/* ─────────────────────────────────────────────────────────────
   §0  WAIT FOR DOM + CHART.JS TO LOAD
───────────────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {

  // Check if Chart.js loaded from CDN (CO5: External library usage)
  if (typeof Chart === 'undefined') {
    console.warn('Chart.js not loaded – charts will be skipped.');
  }

  FinFlow.init();
});

/* ─────────────────────────────────────────────────────────────
   §1  GLOBAL STATE OBJECT  (CO3: Objects & Variables)
───────────────────────────────────────────────────────────── */
const FinFlow = {

  /* ── State Properties ── */
  currentUser:     null,       // Logged-in user object
  transactions:    [],         // Array of all transaction objects
  budgets:         {},         // Object: { category: limitAmount }
  currency:        { code: 'INR', symbol: '₹', rate: 1 }, // Active currency
  editingId:       null,       // ID of transaction being edited
  deletePendingId: null,       // ID of transaction pending deletion
  searchQuery:     '',         // Current search string
  filterCat:       '',         // Current category filter
  filterIncomeCat: '',         // Filter for income category
  sortKey:         'date-desc',// Current sort mode
  isIncomeMode:    false,      // Flag for income modal mode
  charts:          {},         // Holds Chart.js instances

  /* ── LocalStorage Keys (CO5: Persistence) ── */
  LS_TRANSACTIONS: 'finflow_transactions',
  LS_BUDGETS:      'finflow_budgets',
  LS_CURRENCY:     'finflow_currency',
  LS_CATEGORIES:   'finflow_categories',
  LS_PAYMENTS:     'finflow_payments',
  LS_CURRENCIES:   'finflow_currencies',

  /* ── Default Configurations (loaded from storage or defaults) ── */
  CATEGORIES:      {},  // Loaded from localStorage
  PAYMENTS:        [],  // Loaded from localStorage
  CURRENCIES:      [],  // Loaded from localStorage

  /* ════════════════════════════════════════════════════════
     §2  INITIALISATION  (CO4: DOM Entry Point)
  ════════════════════════════════════════════════════════ */
  init() {
    this.loadFromStorage();          // CO5: localStorage
    this.loadConfigurations();       // Load dynamic configs
    this.bindLoginEvents();          // CO4: DOM Events
    this.bindAppEvents();            // CO4: DOM Events
    this.setTodayDate();             // CO3: Date handling
    this.applyStoredCurrency();      // CO5: Restore preferences
  },

  /**
   * Load categories, currencies, and payment methods from storage
   * If not found, initialize with defaults
   */
  loadConfigurations() {
    // Load categories
    const catRaw = localStorage.getItem(this.LS_CATEGORIES);
    this.CATEGORIES = catRaw ? JSON.parse(catRaw) : this.getDefaultCategories();
    if (!catRaw) localStorage.setItem(this.LS_CATEGORIES, JSON.stringify(this.CATEGORIES));

    // Load currencies
    const currRaw = localStorage.getItem(this.LS_CURRENCIES);
    this.CURRENCIES = currRaw ? JSON.parse(currRaw) : this.getDefaultCurrencies();
    if (!currRaw) localStorage.setItem(this.LS_CURRENCIES, JSON.stringify(this.CURRENCIES));

    // Load payment methods
    const payRaw = localStorage.getItem(this.LS_PAYMENTS);
    this.PAYMENTS = payRaw ? JSON.parse(payRaw) : this.getDefaultPayments();
    if (!payRaw) localStorage.setItem(this.LS_PAYMENTS, JSON.stringify(this.PAYMENTS));
  },

  /**
   * Default categories configuration
   */
  getDefaultCategories() {
    return {
      food:          { label: 'Food & Dining',  icon: '🍕', color: '#f56565' },
      transport:     { label: 'Transport',       icon: '🚗', color: '#48cae4' },
      shopping:      { label: 'Shopping',        icon: '🛍',  color: '#ffd166' },
      health:        { label: 'Health',          icon: '🏥', color: '#00e5a0' },
      entertainment: { label: 'Entertainment',   icon: '🎬', color: '#9b5de5' },
      utilities:     { label: 'Utilities',       icon: '💡', color: '#f77f00' },
      education:     { label: 'Education',       icon: '📚', color: '#4cc9f0' },
      rent:          { label: 'Rent',            icon: '🏠', color: '#ef476f' },
      income:        { label: 'Income',          icon: '💰', color: '#63d7be' },
      other:         { label: 'Other',           icon: '📦', color: '#adb5bd' },
    };
  },

  /**
   * Default currencies configuration
   */
  getDefaultCurrencies() {
    return [
      { code: 'INR', symbol: '₹', rate: 1, label: '₹ INR – Rupee' },
      { code: 'USD', symbol: '$', rate: 0.012, label: '$ USD – Dollar' },
      { code: 'EUR', symbol: '€', rate: 0.011, label: '€ EUR – Euro' },
      { code: 'GBP', symbol: '£', rate: 0.0094, label: '£ GBP – Pound' },
    ];
  },

  /**
   * Default payment methods
   */
  getDefaultPayments() {
    return ['UPI', 'Cash', 'Card', 'Net Banking', 'Wallet'];
  },

  /* ════════════════════════════════════════════════════════
     §3  AUTHENTICATION  (CO2: Forms + CO3: Validation)
  ════════════════════════════════════════════════════════ */
  bindLoginEvents() {
    const form       = document.getElementById('login-form');
    const toggleBtn  = document.getElementById('toggle-pass');
    const passInput  = document.getElementById('login-pass');

    /* Toggle password visibility – CO4: DOM classList */
    toggleBtn.addEventListener('click', () => {
      const type = passInput.type === 'password' ? 'text' : 'password';
      passInput.type = type;
      toggleBtn.textContent = type === 'password' ? '👁' : '🙈';
    });

    /* Form submit – CO2: Form handling + CO3: Validation */
    form.addEventListener('submit', (e) => {
      e.preventDefault(); // Prevent default page refresh
      this.handleLogin();
    });
  },

  handleLogin() {
    const email    = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-pass').value;
    const errEl    = document.getElementById('login-error');

    // Simple validation: any email + password "1234" (demo)
    if (!email || !email.includes('@')) {
      this.showLoginError('Please enter a valid email address.');
      return;
    }
    if (password !== '1234') {
      this.showLoginError('Invalid credentials. Use password: 1234');
      return;
    }

    // Store user info
    this.currentUser = {
      name:  email.split('@')[0].charAt(0).toUpperCase() + email.split('@')[0].slice(1),
      email: email,
    };

    // Do NOT seed demo data - start with empty list
    // Users will add data themselves

    errEl.classList.add('hidden');
    this.launchApp();
  },

  showLoginError(msg) {
    const errEl = document.getElementById('login-error');
    errEl.textContent = '⚠ ' + msg;
    errEl.classList.remove('hidden');
  },

  launchApp() {
    /* Hide login, show app – CO4: classList DOM */
    document.getElementById('login-page').classList.add('hidden');
    const app = document.getElementById('app');
    app.classList.remove('hidden');

    // Populate sidebar user info
    document.getElementById('user-avatar').textContent =
      this.currentUser.name.charAt(0).toUpperCase();
    document.getElementById('user-name-display').textContent = this.currentUser.name;
    document.getElementById('user-email-display').textContent = this.currentUser.email;

    // Set today's date in topbar chip
    document.getElementById('today-chip').textContent =
      new Date().toLocaleDateString('en-GB', { weekday:'short', day:'numeric', month:'short', year:'numeric' });

    // Populate all select dropdowns with dynamic data
    this.populateSelectDropdowns();

    // Render initial dashboard
    this.renderDashboard();
    this.renderBudgetPage();
  },

  /* ════════════════════════════════════════════════════════
     §4  APP EVENT BINDING  (CO4: DOM Events & Interactions)
  ════════════════════════════════════════════════════════ */
  bindAppEvents() {
    /* ── Navigation (CO4: event delegation) ── */
    document.querySelectorAll('.nav-link').forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const tab = link.dataset.tab;
        this.switchTab(tab);
        // Close sidebar on mobile
        document.getElementById('sidebar').classList.remove('open');
        document.getElementById('sidebar-backdrop')?.classList.remove('visible');
      });
    });

    /* "View All" link on dashboard → go to transactions */
    document.querySelectorAll('[data-goto]').forEach(el => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        this.switchTab(el.dataset.goto);
      });
    });

    /* ── Hamburger menu (CO4: classList toggle) ── */
    const hamburger = document.getElementById('hamburger');
    const sidebar   = document.getElementById('sidebar');
    // Create backdrop dynamically
    const backdrop  = document.createElement('div');
    backdrop.id = 'sidebar-backdrop';
    document.body.appendChild(backdrop);

    hamburger.addEventListener('click', () => {
      sidebar.classList.toggle('open');
      backdrop.classList.toggle('visible');
      hamburger.setAttribute('aria-expanded', sidebar.classList.contains('open'));
    });
    document.getElementById('sidebar-close').addEventListener('click', () => {
      sidebar.classList.remove('open');
      backdrop.classList.remove('visible');
    });
    backdrop.addEventListener('click', () => {
      sidebar.classList.remove('open');
      backdrop.classList.remove('visible');
    });

    /* ── Logout ── */
    document.getElementById('logout-btn').addEventListener('click', () => {
      this.currentUser = null;
      this.destroyAllCharts();
      document.getElementById('app').classList.add('hidden');
      document.getElementById('login-page').classList.remove('hidden');
      document.getElementById('login-form').reset();
      this.showToast('Signed out successfully', 'info');
    });

    /* ── Modal: Open / Close ── */
    document.getElementById('open-add-modal').addEventListener('click', () => this.openModal(null, false));
    document.getElementById('modal-close').addEventListener('click',    () => this.closeModal());
    document.getElementById('cancel-modal').addEventListener('click',   () => this.closeModal());
    document.getElementById('modal-overlay').addEventListener('click',  (e) => {
      if (e.target === document.getElementById('modal-overlay')) this.closeModal();
    });

    /* ── Income Modal: Open / Close ── */
    document.getElementById('open-add-income-btn').addEventListener('click', () => this.openIncomeModal(null));
    document.getElementById('income-modal-close').addEventListener('click', () => this.closeIncomeModal());
    document.getElementById('income-cancel-btn').addEventListener('click', () => this.closeIncomeModal());
    document.getElementById('income-modal-overlay').addEventListener('click', (e) => {
      if (e.target === document.getElementById('income-modal-overlay')) this.closeIncomeModal();
    });

    /* ── Expense Form Submit (CO2: Forms + CO3: Validation) ── */
    document.getElementById('expense-form').addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleSaveExpense();
    });

    /* ── Income Form Submit ── */
    document.getElementById('income-form').addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleSaveIncome();
    });

    /* ── Delete Modal ── */
    document.getElementById('cancel-delete').addEventListener('click', () => {
      document.getElementById('delete-overlay').classList.add('hidden');
      this.deletePendingId = null;
    });
    document.getElementById('confirm-delete').addEventListener('click', () => {
      if (this.deletePendingId !== null) {
        this.deleteTransaction(this.deletePendingId);
        document.getElementById('delete-overlay').classList.add('hidden');
        this.deletePendingId = null;
      }
    });

    /* ── Real-time Search (CO4: Input Events) ── */
    document.getElementById('search-input').addEventListener('input', (e) => {
      this.searchQuery = e.target.value.toLowerCase().trim();
      // Only filter the transactions table if on that tab
      this.renderTransactionsTable();
    });

    /* ── Transaction Filters & Sort ── */
    document.getElementById('filter-cat').addEventListener('change', (e) => {
      this.filterCat = e.target.value;
      this.renderTransactionsTable();
    });
    document.getElementById('sort-tx').addEventListener('change', (e) => {
      this.sortKey = e.target.value;
      this.renderTransactionsTable();
    });

    /* ── Income Category Filter ── */
    const filterIncomeEl = document.getElementById('filter-income-cat');
    if (filterIncomeEl) {
      filterIncomeEl.addEventListener('change', (e) => {
        this.filterIncomeCat = e.target.value;
        this.renderIncomeTable();
      });
    }

    /* ── Currency Switcher (CO4: DOM + CO5: Dynamic update) ── */
    document.getElementById('currency-select').addEventListener('change', (e) => {
      const selectedCode = e.target.value;
      const currencyObj = this.CURRENCIES.find(c => c.code === selectedCode);
      if (currencyObj) {
        this.currency = {
          code:   currencyObj.code,
          symbol: currencyObj.symbol,
          rate:   currencyObj.rate,
        };
        // Save preference (CO5: localStorage)
        localStorage.setItem(this.LS_CURRENCY, JSON.stringify(this.currency));
        // Update modal prefixes
        document.getElementById('currency-prefix').textContent = this.currency.symbol;
        document.getElementById('income-currency-prefix').textContent = this.currency.symbol;
        // Re-render everything with new currency
        this.refreshAllViews();
        this.showToast(`Currency switched to ${this.currency.symbol} ${this.currency.code}`, 'info');
      }
    });

    // Populate dropdowns
    this.populateSelectDropdowns();
  },

  /**
   * Dynamically populate all select dropdowns with categories, payments, currencies
   */
  populateSelectDropdowns() {
    // Populate currency selector
    const currSelect = document.getElementById('currency-select');
    currSelect.innerHTML = this.CURRENCIES.map(c =>
      `<option value="${c.code}">${c.label}</option>`
    ).join('');

    // Set current currency
    const currentCat = currSelect.querySelector(`option[value="${this.currency.code}"]`);
    if(currentCat) currentCat.selected = true;

    // Populate category filter (transactions page)
    const filterCat = document.getElementById('filter-cat');
    if (filterCat) {
      const existing = filterCat.innerHTML.split('\n')[0]; // Keep "All Categories"
      filterCat.innerHTML = existing + Object.entries(this.CATEGORIES).map(([key, cat]) =>
        `<option value="${key}">${cat.icon} ${cat.label}</option>`
      ).join('');
    }

    // Populate category select (modal form)
    const expCat = document.getElementById('exp-cat');
    if (expCat) {
      const existing = expCat.innerHTML.split('\n')[0]; // Keep "Select category"
      expCat.innerHTML = existing + Object.entries(this.CATEGORIES).map(([key, cat]) =>
        `<option value="${key}">${cat.icon} ${cat.label}</option>`
      ).join('');
    }

    // Populate income category filter
    const filterIncomeCat = document.getElementById('filter-income-cat');
    if (filterIncomeCat) {
      const existing = filterIncomeCat.innerHTML.split('\n')[0]; // Keep "All Categories"
      filterIncomeCat.innerHTML = existing + Object.entries(this.CATEGORIES).map(([key, cat]) =>
        `<option value="${key}">${cat.icon} ${cat.label}</option>`
      ).join('');
    }

    // Populate payment method select (modal form)
    const expPay = document.getElementById('exp-payment');
    if (expPay) {
      expPay.innerHTML = this.PAYMENTS.map(p =>
        `<option value="${p}">${p}</option>`
      ).join('');
    }

    // Populate income category select (income modal form)
    const incCat = document.getElementById('inc-cat');
    if (incCat) {
      const existing = incCat.innerHTML.split('\n')[0]; // Keep "Select category"
      incCat.innerHTML = existing + Object.entries(this.CATEGORIES).map(([key, cat]) =>
        `<option value="${key}">${cat.icon} ${cat.label}</option>`
      ).join('');
    }

    // Populate income payment method select (income modal form)
    const incPay = document.getElementById('inc-payment');
    if (incPay) {
      incPay.innerHTML = this.PAYMENTS.map(p =>
        `<option value="${p}">${p}</option>`
      ).join('');
    }
  },

  /* ════════════════════════════════════════════════════════
     §5  TAB NAVIGATION  (CO4: DOM classList)
  ════════════════════════════════════════════════════════ */
  switchTab(tabName) {
    // Remove active from all nav links
    document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
    // Add active to clicked
    const activeLink = document.querySelector(`.nav-link[data-tab="${tabName}"]`);
    if (activeLink) {
      activeLink.classList.add('active');
      activeLink.setAttribute('aria-current', 'page');
    }

    // Hide all tab content panels
    document.querySelectorAll('.tab-content').forEach(panel => {
      panel.classList.remove('active');
      panel.hidden = true;
    });

    // Show the target panel
    const target = document.getElementById(`tab-${tabName}`);
    if (target) {
      target.classList.add('active');
      target.hidden = false;
    }

    // Update topbar title
    const titles = {
      dashboard:    'Dashboard',
      transactions: 'Transactions',
      budget:       'Budget Planner',
      analytics:    'Analytics',
      income:       'Income',
    };
    document.getElementById('topbar-title').textContent = titles[tabName] || tabName;

    // Refresh relevant view
    if (tabName === 'dashboard')    this.renderDashboard();
    if (tabName === 'transactions') this.renderTransactionsTable();
    if (tabName === 'budget')       this.renderBudgetPage();
    if (tabName === 'analytics')    this.renderAnalytics();
    if (tabName === 'income')       this.renderIncomeTable();
  },

  /* ════════════════════════════════════════════════════════
     §6  LOCALE STORAGE PERSISTENCE  (CO5: localStorage)
  ════════════════════════════════════════════════════════ */
  loadFromStorage() {
    // Load transactions array
    const txRaw = localStorage.getItem(this.LS_TRANSACTIONS);
    this.transactions = txRaw ? JSON.parse(txRaw) : [];

    // Load budgets object
    const budRaw = localStorage.getItem(this.LS_BUDGETS);
    this.budgets = budRaw ? JSON.parse(budRaw) : {};
  },

  saveToStorage() {
    // Serialise to JSON string and persist (CO5: localStorage.setItem)
    localStorage.setItem(this.LS_TRANSACTIONS, JSON.stringify(this.transactions));
    localStorage.setItem(this.LS_BUDGETS,      JSON.stringify(this.budgets));
  },

  applyStoredCurrency() {
    const currRaw = localStorage.getItem(this.LS_CURRENCY);
    if (currRaw) {
      this.currency = JSON.parse(currRaw);
      // Sync the select dropdown
      const sel = document.getElementById('currency-select');
      for (let option of sel.options) {
        if (option.value === this.currency.code) {
          option.selected = true;
          break;
        }
      }
      document.getElementById('currency-prefix').textContent = this.currency.symbol;
      document.getElementById('income-currency-prefix').textContent = this.currency.symbol;
    }
  },

  /* ════════════════════════════════════════════════════════
     §7  CURRENCY HELPER  (CO3: Functions + CO5: Dynamic)
  ════════════════════════════════════════════════════════ */

  /**
   * Converts a base INR amount to current currency and formats it.
   * @param {number} amtInr – Amount in INR (base)
   * @returns {string}      – e.g. "$12.50" or "₹1,050"
   */
  fmt(amtInr) {
    const converted = amtInr * this.currency.rate;
    // Determine decimal places based on magnitude
    const decimals = this.currency.code === 'INR' ? 0 : 2;
    return this.currency.symbol + converted.toLocaleString('en-IN', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  },

  /* ════════════════════════════════════════════════════════
     §8  CRUD – TRANSACTIONS  (CO3: Array Methods + CO4: DOM)
  ════════════════════════════════════════════════════════ */
  openModal(txId = null, isIncome = false) {
    this.editingId = txId;
    this.isIncomeMode = isIncome;
    const modal = document.getElementById('modal-overlay');
    const title = document.getElementById('modal-title');
    const form  = document.getElementById('expense-form');
    const typeSelect = document.getElementById('exp-type');

    form.reset();
    document.getElementById('form-error').classList.add('hidden');

    if (txId !== null) {
      // Edit mode – populate form with existing data
      title.textContent = 'Edit Transaction';
      const tx = this.transactions.find(t => t.id === txId);
      if (tx) {
        document.getElementById('exp-desc').value    = tx.desc;
        document.getElementById('exp-amount').value  = tx.amount;
        document.getElementById('exp-cat').value     = tx.cat;
        document.getElementById('exp-type').value    = tx.type;
        document.getElementById('exp-date').value    = tx.date;
        document.getElementById('exp-payment').value = tx.payment;
        document.getElementById('exp-note').value    = tx.note || '';
      }
    } else {
      title.textContent = isIncome ? 'Add Income' : 'Add Transaction';
      typeSelect.value = isIncome ? 'income' : 'expense';
      document.getElementById('exp-date').value = new Date().toISOString().slice(0, 10);
    }

    modal.classList.remove('hidden');
  },

  closeModal() {
    document.getElementById('modal-overlay').classList.add('hidden');
    this.editingId = null;
    this.isIncomeMode = false;
  },

  handleSaveExpense() {
    /* Collect form values – CO2: HTML Forms */
    const desc    = document.getElementById('exp-desc').value.trim();
    const amount  = parseFloat(document.getElementById('exp-amount').value);
    const cat     = document.getElementById('exp-cat').value;
    const type    = document.getElementById('exp-type').value;
    const date    = document.getElementById('exp-date').value;
    const payment = document.getElementById('exp-payment').value;
    const note    = document.getElementById('exp-note').value.trim();

    /* Validation – CO3: Conditional logic */
    if (!desc || isNaN(amount) || amount <= 0 || !cat || !date) {
      document.getElementById('form-error').classList.remove('hidden');
      return;
    }
    document.getElementById('form-error').classList.add('hidden');

    if (this.editingId !== null) {
      /* UPDATE existing transaction – CO3: Array.findIndex */
      const idx = this.transactions.findIndex(t => t.id === this.editingId);
      if (idx > -1) {
        this.transactions[idx] = { ...this.transactions[idx], desc, amount, cat, type, date, payment, note };
      }
      this.showToast('Transaction updated ✓', 'success');
    } else {
      /* CREATE new transaction – CO3: Array.push + spread */
      const newTx = {
        id:      Date.now(),   // Unique ID using timestamp
        desc, amount, cat, type, date, payment, note,
        createdAt: new Date().toISOString(),
      };
      this.transactions.push(newTx);
      this.showToast('Transaction saved ✓', 'success');
    }

    this.saveToStorage();   // CO5: Persist
    this.closeModal();
    this.refreshAllViews();
  },

  deleteTransaction(id) {
    /* CO3: Array.filter – returns new array without the deleted item */
    this.transactions = this.transactions.filter(t => t.id !== id);
    this.saveToStorage();
    this.refreshAllViews();
    this.showToast('Transaction deleted', 'danger');
  },

  confirmDelete(id) {
    this.deletePendingId = id;
    document.getElementById('delete-overlay').classList.remove('hidden');
  },

  /**
   * Open income modal for adding or editing income entries
   */
  openIncomeModal(incomeId = null) {
    const modal = document.getElementById('income-modal-overlay');
    const title = document.getElementById('income-modal-title');
    const form = document.getElementById('income-form');

    form.reset();
    document.getElementById('income-form-error').classList.add('hidden');

    if (incomeId !== null) {
      // Edit mode – populate form with existing data
      title.textContent = 'Edit Income';
      const tx = this.transactions.find(t => t.id === incomeId && t.type === 'income');
      if (tx) {
        document.getElementById('inc-desc').value = tx.desc;
        document.getElementById('inc-amount').value = tx.amount;
        document.getElementById('inc-cat').value = tx.cat;
        document.getElementById('inc-date').value = tx.date;
        document.getElementById('inc-payment').value = tx.payment;
        document.getElementById('inc-note').value = tx.note || '';
        document.getElementById('income-edit-id').value = incomeId;
      }
    } else {
      // Add mode
      title.textContent = 'Add Income';
      document.getElementById('income-edit-id').value = '';
      document.getElementById('inc-date').value = new Date().toISOString().slice(0, 10);
    }

    modal.classList.remove('hidden');
  },

  closeIncomeModal() {
    document.getElementById('income-modal-overlay').classList.add('hidden');
  },

  handleSaveIncome() {
    /* Collect form values */
    const desc = document.getElementById('inc-desc').value.trim();
    const amount = parseFloat(document.getElementById('inc-amount').value);
    const cat = document.getElementById('inc-cat').value;
    const date = document.getElementById('inc-date').value;
    const payment = document.getElementById('inc-payment').value;
    const note = document.getElementById('inc-note').value.trim();
    const editId = document.getElementById('income-edit-id').value;

    /* Validation */
    if (!desc || isNaN(amount) || amount <= 0 || !cat || !date) {
      document.getElementById('income-form-error').classList.remove('hidden');
      return;
    }
    document.getElementById('income-form-error').classList.add('hidden');

    if (editId) {
      /* UPDATE existing income */
      const idx = this.transactions.findIndex(t => t.id === parseInt(editId));
      if (idx > -1) {
        this.transactions[idx] = {
          ...this.transactions[idx],
          desc,
          amount,
          cat,
          date,
          payment,
          note,
        };
      }
      this.showToast('Income updated ✓', 'success');
    } else {
      /* CREATE new income */
      const newIncome = {
        id: Date.now(),
        desc,
        amount,
        cat,
        type: 'income',
        date,
        payment,
        note,
        createdAt: new Date().toISOString(),
      };
      this.transactions.push(newIncome);
      this.showToast('Income saved ✓', 'success');
    }

    this.saveToStorage();
    this.closeIncomeModal();
    this.refreshAllViews();
  },

  /* ════════════════════════════════════════════════════════
     §9  DATA HELPERS  (CO3: Array Methods – map, filter, reduce)
  ════════════════════════════════════════════════════════ */

  /**
   * Returns only expense transactions (not income).
   */
  getExpenses() {
    return this.transactions.filter(t => t.type === 'expense');
  },

  /**
   * Returns only income transactions.
   */
  getIncomes() {
    return this.transactions.filter(t => t.type === 'income');
  },

  /**
   * Sums up the amount field of an array of transactions.
   * @param {Array} arr
   * @returns {number}
   */
  sumAmount(arr) {
    // CO3: Array.reduce to accumulate total
    return arr.reduce((acc, t) => acc + t.amount, 0);
  },

  /**
   * Returns transactions for the current calendar month.
   */
  getThisMonthTx() {
    const now   = new Date();
    const year  = now.getFullYear();
    const month = now.getMonth();
    return this.transactions.filter(t => {
      const d = new Date(t.date);
      return d.getFullYear() === year && d.getMonth() === month;
    });
  },

  /**
   * Groups transactions by category and sums amounts.
   * @param {Array} txArr
   * @returns {Object} { food: 2400, transport: 500, ... }
   */
  groupByCategory(txArr) {
    // CO3: Array.reduce building an object
    return txArr.reduce((acc, t) => {
      acc[t.cat] = (acc[t.cat] || 0) + t.amount;
      return acc;
    }, {});
  },

  /**
   * Groups expenses by date string and sums amounts.
   * @param {number} days – how many past days to include
   * @returns {Object} { '2024-01-10': 450, ... }
   */
  groupByDate(days = 30) {
    const result = {};
    // Initialise all days to 0
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      result[d.toISOString().slice(0, 10)] = 0;
    }
    // Sum expenses per day
    this.getExpenses().forEach(t => {
      if (result[t.date] !== undefined) {
        result[t.date] += t.amount;
      }
    });
    return result;
  },

  /* ════════════════════════════════════════════════════════
     §10  DASHBOARD RENDER  (CO4: DOM innerHTML)
  ════════════════════════════════════════════════════════ */
  renderDashboard() {
    const thisMonth  = this.getThisMonthTx();
    const expenses   = thisMonth.filter(t => t.type === 'expense');
    const incomes    = thisMonth.filter(t => t.type === 'income');
    const totalExp   = this.sumAmount(expenses);
    const totalInc   = this.sumAmount(incomes);
    const netSavings = totalInc - totalExp;
    const savPct     = totalInc > 0 ? Math.round(netSavings / totalInc * 100) : 0;

    /* ── KPI Cards (CO4: DOM textContent) ── */
    document.getElementById('kpi-income').textContent      = this.fmt(totalInc);
    document.getElementById('kpi-expense').textContent     = this.fmt(totalExp);
    document.getElementById('kpi-savings').textContent     = this.fmt(netSavings);
    document.getElementById('kpi-txcount').textContent     = this.transactions.length;
    document.getElementById('kpi-savings-sub').textContent = `${savPct}% savings rate`;

    // Update transaction badge in sidebar
    document.getElementById('tx-count-badge').textContent = this.transactions.length;
    
    // Update income count badge in sidebar
    const incomeCount = this.transactions.filter(t => t.type === 'income').length;
    document.getElementById('income-count-badge').textContent = incomeCount;

    /* ── Smart Advice Banner (CO3: Conditional logic) ── */
    let advice = '';
    if (this.transactions.length === 0) {
      advice = 'Welcome to <strong>FinFlow</strong>! Add your first transaction to start tracking your finances.';
    } else if (netSavings < 0) {
      advice = `⚠️ <strong>Overspending Alert!</strong> You have spent <strong>${this.fmt(Math.abs(netSavings))}</strong> more than your income this month. Consider cutting discretionary expenses.`;
    } else if (savPct < 10) {
      advice = `Your savings rate is only <strong>${savPct}%</strong> this month. Financial experts recommend saving at least <strong>20%</strong> of income. Try trimming Food and Entertainment.`;
    } else if (savPct >= 20) {
      advice = `🎉 Excellent! You are saving <strong>${savPct}%</strong> of your income — above the 20% golden rule! Consider investing your surplus in an SIP or fixed deposit.`;
    } else {
      advice = `You are saving <strong>${savPct}%</strong> this month. Keep it up! Small increases toward 20% can significantly build wealth over time.`;
    }
    document.getElementById('advice-text').innerHTML = advice;

    /* ── Doughnut Chart total overlay ── */
    document.getElementById('doughnut-total').textContent = this.fmt(totalExp);

    /* ── Recent Transactions (last 5) ── */
    const recent = [...this.transactions]
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 5);
    const recentEl = document.getElementById('recent-tx-list');
    recentEl.innerHTML = recent.length
      ? recent.map(t => this.buildTxItemHTML(t)).join('')
      : '<p style="padding:1.5rem;text-align:center;color:var(--text-muted);font-size:0.85rem;">📭 No transactions yet. Add one!</p>';

    /* ── Charts ── */
    this.renderDoughnutChart(expenses);
    this.renderLineChart();
  },

  /* ════════════════════════════════════════════════════════
     §11  TRANSACTION ITEM HTML BUILDER  (CO3: Template Literals)
  ════════════════════════════════════════════════════════ */
  buildTxItemHTML(tx) {
    const cat       = this.CATEGORIES[tx.cat] || this.CATEGORIES.other;
    const isExpense = tx.type === 'expense';
    const amountStr = (isExpense ? '−' : '+') + this.fmt(tx.amount);
    const amtClass  = isExpense ? 'text-danger' : 'text-success';

    // CO3: Template Literals for HTML generation
    return `
      <div class="tx-item" data-id="${tx.id}">
        <div class="tx-cat-icon" style="background: ${cat.color}22;" title="${cat.label}">
          ${cat.icon}
        </div>
        <div class="tx-info">
          <p class="tx-desc" title="${tx.desc}">${tx.desc}</p>
          <p class="tx-meta">${cat.label} · ${tx.date} · ${tx.payment}</p>
        </div>
        <span class="tx-amount ${amtClass}">${amountStr}</span>
        <div class="tx-actions">
          <button class="btn btn-ghost btn-icon" onclick="FinFlow.openModal(${tx.id})" title="Edit" aria-label="Edit transaction">✏</button>
          <button class="btn btn-ghost btn-icon" onclick="FinFlow.confirmDelete(${tx.id})" title="Delete" aria-label="Delete transaction">🗑</button>
        </div>
      </div>
    `;
  },

  /* ════════════════════════════════════════════════════════
     §12  TRANSACTIONS TABLE  (CO4: DOM + CO3: Array Methods)
  ════════════════════════════════════════════════════════ */
  renderTransactionsTable() {
    let filtered = [...this.transactions];

    /* CO5: Real-time Search – filter by search query */
    if (this.searchQuery) {
      filtered = filtered.filter(t =>
        t.desc.toLowerCase().includes(this.searchQuery) ||
        t.cat.toLowerCase().includes(this.searchQuery) ||
        (t.note && t.note.toLowerCase().includes(this.searchQuery))
      );
    }

    /* Filter by category */
    if (this.filterCat) {
      filtered = filtered.filter(t => t.cat === this.filterCat);
    }

    /* CO3: Array.sort – multiple sort modes */
    switch (this.sortKey) {
      case 'date-desc': filtered.sort((a, b) => new Date(b.date) - new Date(a.date)); break;
      case 'date-asc':  filtered.sort((a, b) => new Date(a.date) - new Date(b.date)); break;
      case 'amt-desc':  filtered.sort((a, b) => b.amount - a.amount);                break;
      case 'amt-asc':   filtered.sort((a, b) => a.amount - b.amount);                break;
    }

    const tbody   = document.getElementById('tx-table-body');
    const emptyEl = document.getElementById('table-empty');

    if (filtered.length === 0) {
      tbody.innerHTML = '';
      emptyEl.classList.remove('hidden');
      return;
    }
    emptyEl.classList.add('hidden');

    // Build table rows using template literals (CO3)
    tbody.innerHTML = filtered.map(tx => {
      const cat = this.CATEGORIES[tx.cat] || this.CATEGORIES.other;
      const isExp = tx.type === 'expense';
      return `
        <tr>
          <td>
            <div style="display:flex;align-items:center;gap:0.6rem;">
              <span style="font-size:1rem;">${cat.icon}</span>
              <div>
                <div style="font-weight:600;font-size:0.88rem;">${tx.desc}</div>
                ${tx.note ? `<div style="font-size:0.72rem;color:var(--text-muted);">${tx.note}</div>` : ''}
              </div>
            </div>
          </td>
          <td><span class="cat-chip">${cat.icon} ${cat.label}</span></td>
          <td style="color:var(--text-muted);font-size:0.85rem;">${tx.date}</td>
          <td>
            <span style="font-family:var(--font-display);font-weight:700;" class="${isExp ? 'text-danger' : 'text-success'}">
              ${isExp ? '−' : '+'}${this.fmt(tx.amount)}
            </span>
          </td>
          <td><span class="type-badge ${tx.type}">${tx.type}</span></td>
          <td>
            <div style="display:flex;gap:0.35rem;">
              <button class="btn btn-ghost btn-icon" onclick="FinFlow.openModal(${tx.id})" title="Edit" aria-label="Edit">✏</button>
              <button class="btn btn-ghost btn-icon" onclick="FinFlow.confirmDelete(${tx.id})" title="Delete" aria-label="Delete">🗑</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  },

  /**
   * Render Income Table – shows all income entries with filtering
   */
  renderIncomeTable() {
    // Filter only income transactions
    let filtered = this.transactions.filter(t => t.type === 'income');

    // Filter by category
    if (this.filterIncomeCat) {
      filtered = filtered.filter(t => t.cat === this.filterIncomeCat);
    }

    // Sort by date descending
    filtered.sort((a, b) => new Date(b.date) - new Date(a.date));

    const tbody   = document.getElementById('income-table-body');
    const emptyEl = document.getElementById('income-table-empty');

    if (filtered.length === 0) {
      tbody.innerHTML = '';
      emptyEl.classList.remove('hidden');
      // Update summary
      document.getElementById('total-income').textContent = this.fmt(0);
      document.getElementById('avg-income').textContent = this.fmt(0);
      document.getElementById('count-income').textContent = '0';
      return;
    }
    emptyEl.classList.add('hidden');

    // Build table rows
    tbody.innerHTML = filtered.map(tx => {
      const cat = this.CATEGORIES[tx.cat] || this.CATEGORIES.other;
      return `
        <tr>
          <td>
            <div style="display:flex;align-items:center;gap:0.6rem;">
              <span style="font-size:1rem;">${cat.icon}</span>
              <div>
                <div style="font-weight:600;font-size:0.88rem;">${tx.desc}</div>
                ${tx.note ? `<div style="font-size:0.72rem;color:var(--text-muted);">${tx.note}</div>` : ''}
              </div>
            </div>
          </td>
          <td><span class="cat-chip">${cat.icon} ${cat.label}</span></td>
          <td style="color:var(--text-muted);font-size:0.85rem;">${tx.date}</td>
          <td>
            <span style="font-family:var(--font-display);font-weight:700;color:var(--success);">
              +${this.fmt(tx.amount)}
            </span>
          </td>
          <td style="color:var(--text-muted);font-size:0.85rem;">${tx.payment}</td>
          <td>
            <div style="display:flex;gap:0.35rem;">
              <button class="btn btn-ghost btn-icon" onclick="FinFlow.openIncomeModal(${tx.id})" title="Edit" aria-label="Edit">✏</button>
              <button class="btn btn-ghost btn-icon" onclick="FinFlow.confirmDelete(${tx.id})" title="Delete" aria-label="Delete">🗑</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');

    // Update summary statistics
    const totalIncome = this.sumAmount(filtered);
    const avgIncome = filtered.length > 0 ? totalIncome / filtered.length : 0;
    document.getElementById('total-income').textContent = this.fmt(totalIncome);
    document.getElementById('avg-income').textContent = this.fmt(avgIncome);
    document.getElementById('count-income').textContent = filtered.length;
  },

  /* ════════════════════════════════════════════════════════
     §13  BUDGET PAGE  (Smart Budgeting – CO4: DOM)
  ════════════════════════════════════════════════════════ */
  renderBudgetPage() {
    const expenses   = this.getExpenses();
    const catSpend   = this.groupByCategory(expenses);
    const budgetGrid = document.getElementById('budget-grid');

    // CO3: Object.keys to iterate categories
    budgetGrid.innerHTML = Object.keys(this.CATEGORIES).map(key => {
      const cat    = this.CATEGORIES[key];
      const spent  = catSpend[key] || 0;
      const limit  = this.budgets[key] || 0;
      const pct    = limit > 0 ? Math.min((spent / limit) * 100, 100) : 0;

      /* Smart color logic: Green → Yellow → Red (CO3: Conditionals) */
      let colorClass = 'green';
      if (pct >= 80) colorClass = 'yellow';
      if (pct >= 100) colorClass = 'red';

      return `
        <div class="budget-card">
          <div class="budget-card-header">
            <div class="budget-cat-icon">${cat.icon}</div>
            <span class="budget-cat-name">${cat.label}</span>
          </div>
          <div class="budget-limit-wrap">
            <label for="bud-${key}">${this.currency.symbol}</label>
            <input
              type="number"
              id="bud-${key}"
              value="${limit || ''}"
              placeholder="Set limit"
              min="0"
              data-cat="${key}"
              onchange="FinFlow.updateBudget('${key}', this.value)"
            />
          </div>
          <div class="budget-progress-wrap">
            <div class="budget-progress-meta">
              <span>Spent: <strong>${this.fmt(spent)}</strong></span>
              <span>${limit > 0 ? `${Math.round(pct)}%  of ${this.fmt(limit)}` : 'No limit set'}</span>
            </div>
            <div class="progress-track" aria-label="${cat.label} spending progress">
              <div
                class="progress-fill ${colorClass}"
                style="width: ${pct}%"
                role="progressbar"
                aria-valuenow="${Math.round(pct)}"
                aria-valuemin="0"
                aria-valuemax="100"
              ></div>
            </div>
          </div>
        </div>
      `;
    }).join('');

    /* Summary row */
    const totalBudget  = Object.values(this.budgets).reduce((a, b) => a + (b || 0), 0);
    const totalSpent   = this.sumAmount(this.getExpenses());
    const totalRem     = totalBudget - totalSpent;

    document.getElementById('total-budget-set').textContent       = this.fmt(totalBudget);
    document.getElementById('total-budget-spent').textContent     = this.fmt(totalSpent);
    document.getElementById('total-budget-remaining').textContent = this.fmt(Math.max(0, totalRem));
    document.getElementById('total-budget-remaining').className   =
      totalRem >= 0 ? 'text-success' : 'text-danger';
  },

  updateBudget(cat, value) {
    /* CO3: Object property update + CO5: localStorage */
    this.budgets[cat] = parseFloat(value) || 0;
    this.saveToStorage();
    // Re-render only budget summary to avoid losing focus
    this.renderBudgetSummary();
    this.showToast(`Budget for ${this.CATEGORIES[cat].label} updated`, 'success');
  },

  renderBudgetSummary() {
    const totalBudget = Object.values(this.budgets).reduce((a, b) => a + (b || 0), 0);
    const totalSpent  = this.sumAmount(this.getExpenses());
    const totalRem    = totalBudget - totalSpent;
    document.getElementById('total-budget-set').textContent       = this.fmt(totalBudget);
    document.getElementById('total-budget-spent').textContent     = this.fmt(totalSpent);
    document.getElementById('total-budget-remaining').textContent = this.fmt(Math.max(0, totalRem));
  },

  /* ════════════════════════════════════════════════════════
     §14  ANALYTICS PAGE
  ════════════════════════════════════════════════════════ */
  renderAnalytics() {
    this.renderWeeklyBarChart();
    this.renderCategoryBarChart();
    this.renderRuleAnalysis();
  },

  renderRuleAnalysis() {
    const totalInc = this.sumAmount(this.getIncomes()) || this.sumAmount(this.getExpenses()) * 1.2;
    const totalExp = this.sumAmount(this.getExpenses());

    const needs50 = totalInc * 0.5;
    const wants30 = totalInc * 0.3;
    const savs20  = totalInc * 0.2;

    const actualNeeds = ['rent', 'utilities', 'health', 'food'].reduce((a, k) =>
      a + (this.groupByCategory(this.getExpenses())[k] || 0), 0);
    const actualWants = ['entertainment', 'shopping', 'education', 'transport'].reduce((a, k) =>
      a + (this.groupByCategory(this.getExpenses())[k] || 0), 0);
    const actualSavs  = Math.max(0, totalInc - totalExp);

    const bars = [
      { label: '50% Needs',   target: needs50, actual: actualNeeds, color: '#f56565' },
      { label: '30% Wants',   target: wants30, actual: actualWants, color: '#ffd166' },
      { label: '20% Savings', target: savs20,  actual: actualSavs,  color: '#63d7be' },
    ];

    document.getElementById('rule-bars').innerHTML = bars.map(b => {
      const pct = b.target > 0 ? Math.min((b.actual / b.target) * 100, 100) : 0;
      return `
        <div class="rule-bar-item">
          <div class="rule-bar-meta">
            <span><strong>${b.label}</strong></span>
            <span>${this.fmt(b.actual)} / ${this.fmt(b.target)}</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width:${pct}%;background:${b.color};"></div>
          </div>
        </div>
      `;
    }).join('');
  },

  /* ════════════════════════════════════════════════════════
     §15  CHART.JS INTEGRATION  (CO5: External Library)
  ════════════════════════════════════════════════════════ */

  /** Destroy a chart instance before re-creating */
  destroyChart(key) {
    if (this.charts[key]) {
      this.charts[key].destroy();
      delete this.charts[key];
    }
  },

  destroyAllCharts() {
    Object.keys(this.charts).forEach(k => this.destroyChart(k));
  },

  /** Shared Chart.js defaults for dark theme */
  getChartDefaults() {
    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: {
            color: '#6b7a9a',
            font: { family: "'Plus Jakarta Sans', sans-serif", size: 11 },
            boxWidth: 12,
            padding: 14,
          }
        },
        tooltip: {
          backgroundColor: '#161e2e',
          borderColor: 'rgba(255,255,255,0.1)',
          borderWidth: 1,
          titleColor: '#e8edf5',
          bodyColor: '#6b7a9a',
          padding: 10,
          callbacks: {
            // Format tooltip values with current currency symbol
            label: (context) => {
              const val = context.parsed.y ?? context.parsed;
              return ` ${this.fmt(val)}`;
            }
          }
        }
      },
      scales: {
        x: {
          ticks: { color: '#6b7a9a', font: { size: 10 } },
          grid:  { color: 'rgba(255,255,255,0.04)' }
        },
        y: {
          ticks: {
            color: '#6b7a9a',
            font: { size: 10 },
            callback: (v) => this.currency.symbol + v.toLocaleString(),
          },
          grid: { color: 'rgba(255,255,255,0.04)' }
        }
      }
    };
  },

  /**
   * Doughnut Chart – Spending Breakdown by Category (CO5: Chart.js)
   */
  renderDoughnutChart(expenseArr) {
    if (typeof Chart === 'undefined') return;
    this.destroyChart('doughnut');

    const grouped = this.groupByCategory(expenseArr);
    const cats    = Object.keys(this.CATEGORIES).filter(k => grouped[k] > 0);
    if (cats.length === 0) return;

    const ctx = document.getElementById('doughnutChart').getContext('2d');
    this.charts['doughnut'] = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: cats.map(k => `${this.CATEGORIES[k].icon} ${this.CATEGORIES[k].label}`),
        datasets: [{
          data:            cats.map(k => grouped[k]),
          backgroundColor: cats.map(k => this.CATEGORIES[k].color + 'cc'),
          borderColor:     cats.map(k => this.CATEGORIES[k].color),
          borderWidth:     2,
          hoverOffset:     6,
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '70%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: '#6b7a9a',
              font: { family: "'Plus Jakarta Sans', sans-serif", size: 10 },
              padding: 10,
              boxWidth: 10,
            }
          },
          tooltip: {
            backgroundColor: '#161e2e',
            borderColor: 'rgba(255,255,255,0.1)',
            borderWidth: 1,
            titleColor: '#e8edf5',
            bodyColor: '#6b7a9a',
            callbacks: {
              label: (ctx) => ` ${this.fmt(ctx.parsed)} (${Math.round(ctx.parsed / this.sumAmount(expenseArr) * 100)}%)`
            }
          }
        }
      }
    });
  },

  /**
   * Line Chart – Monthly Spending Trend over 30 days (CO5: Chart.js)
   */
  renderLineChart() {
    if (typeof Chart === 'undefined') return;
    this.destroyChart('line');

    const dailyData = this.groupByDate(30);
    const labels    = Object.keys(dailyData).map(d => {
      const dt = new Date(d);
      return dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
    });
    const values = Object.values(dailyData);

    const ctx = document.getElementById('lineChart').getContext('2d');

    // Gradient fill for the line chart
    const gradient = ctx.createLinearGradient(0, 0, 0, 220);
    gradient.addColorStop(0, 'rgba(99,215,190,0.25)');
    gradient.addColorStop(1, 'rgba(99,215,190,0)');

    this.charts['line'] = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label:           'Daily Spend',
          data:            values,
          borderColor:     '#63d7be',
          backgroundColor: gradient,
          fill:            true,
          tension:         0.4,
          pointRadius:     3,
          pointBackgroundColor: '#63d7be',
          pointHoverRadius: 5,
        }]
      },
      options: {
        ...this.getChartDefaults(),
        plugins: {
          ...this.getChartDefaults().plugins,
          legend: { display: false },
        }
      }
    });
  },

  /**
   * Weekly Bar Chart – Last 7 days
   */
  renderWeeklyBarChart() {
    if (typeof Chart === 'undefined') return;
    this.destroyChart('weeklyBar');

    const daily  = this.groupByDate(7);
    const labels = Object.keys(daily).map(d => new Date(d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric' }));
    const vals   = Object.values(daily);

    const ctx = document.getElementById('weeklyBarChart').getContext('2d');
    this.charts['weeklyBar'] = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Spent',
          data: vals,
          backgroundColor: vals.map((v, i) =>
            i === vals.length - 1 ? '#63d7be' : 'rgba(99,215,190,0.35)'
          ),
          borderRadius:    6,
          borderSkipped:   false,
        }]
      },
      options: {
        ...this.getChartDefaults(),
        plugins: { ...this.getChartDefaults().plugins, legend: { display: false } },
      }
    });
  },

  /**
   * Category Horizontal Bar Chart
   */
  renderCategoryBarChart() {
    if (typeof Chart === 'undefined') return;
    this.destroyChart('catBar');

    const catSpend = this.groupByCategory(this.getExpenses());
    const sorted   = Object.entries(catSpend)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6); // Top 6 categories

    if (sorted.length === 0) return;

    const labels = sorted.map(([k]) => `${this.CATEGORIES[k]?.icon || ''} ${this.CATEGORIES[k]?.label || k}`);
    const vals   = sorted.map(([, v]) => v);
    const colors = sorted.map(([k]) => this.CATEGORIES[k]?.color || '#adb5bd');

    const ctx = document.getElementById('catBarChart').getContext('2d');
    this.charts['catBar'] = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Amount Spent',
          data: vals,
          backgroundColor: colors.map(c => c + '99'),
          borderColor: colors,
          borderWidth: 1.5,
          borderRadius: 5,
        }]
      },
      options: {
        indexAxis: 'y',   // Horizontal bars
        ...this.getChartDefaults(),
        plugins: { ...this.getChartDefaults().plugins, legend: { display: false } },
        scales: {
          x: {
            ticks: {
              color: '#6b7a9a',
              font: { size: 10 },
              callback: (v) => this.currency.symbol + v.toLocaleString()
            },
            grid: { color: 'rgba(255,255,255,0.04)' }
          },
          y: {
            ticks: { color: '#6b7a9a', font: { size: 10 } },
            grid:  { color: 'rgba(255,255,255,0.04)' }
          }
        }
      }
    });
  },

  /* ════════════════════════════════════════════════════════
     §16  REFRESH ALL VIEWS  (CO5: Coordinated re-render)
  ════════════════════════════════════════════════════════ */
  refreshAllViews() {
    const activeTab = document.querySelector('.tab-content.active')?.id?.replace('tab-', '') || 'dashboard';
    this.renderDashboard();
    if (activeTab === 'transactions') this.renderTransactionsTable();
    if (activeTab === 'budget')       this.renderBudgetPage();
    if (activeTab === 'analytics')    this.renderAnalytics();
    if (activeTab === 'income')       this.renderIncomeTable();
    this.renderBudgetPage(); // Always update budget to keep progress bars fresh
  },

  /* ════════════════════════════════════════════════════════
     §17  TOAST NOTIFICATION  (CO4: DOM + CSS Transitions)
  ════════════════════════════════════════════════════════ */
  showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    const icons = { success: '✅', danger: '🗑', info: 'ℹ️', warning: '⚠️' };

    toast.textContent = '';
    toast.className   = `toast toast-${type}`;
    toast.textContent = `${icons[type] || ''} ${message}`;
    toast.classList.remove('hidden');

    // Auto-dismiss after 3 seconds
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      toast.classList.add('fade-out');
      setTimeout(() => toast.classList.add('hidden'), 350);
    }, 3000);
  },

  /* ════════════════════════════════════════════════════════
     §18  DATE HELPER  (CO3: Date Object)
  ════════════════════════════════════════════════════════ */
  setTodayDate() {
    document.getElementById('exp-date').value = new Date().toISOString().slice(0, 10);
  },



};
/* ── End of FinFlow object ── */
