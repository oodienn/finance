
(function () {
  'use strict';

  /* -------------------------------------------------------------------
     1. KONFIGURASI & KONSTANTA
     ------------------------------------------------------------------- */
  const FIREBASE_CONFIG = {
  apiKey: "AIzaSyCU5r8ZmQgPDdEc7XFHPORgNrnG73stecI",
  authDomain: "oodienn-tools.firebaseapp.com",
  projectId: "oodienn-tools",
  storageBucket: "oodienn-tools.firebasestorage.app",
  messagingSenderId: "269834070340",
  appId: "1:269834070340:web:73767800c205b6b0d20f11"
  };

  const MONTHS_ID = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];

  const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

  const CATEGORIES = {
    income: [
      { id: 'Gaji', color: '#059669' },
      { id: 'Bonus & THR', color: '#10b981' },
      { id: 'Usaha / Freelance', color: '#0d9488' },
      { id: 'Investasi', color: '#2563eb' },
      { id: 'Hadiah / Pemberian', color: '#7c3aed' },
      { id: 'Pemasukan Lain', color: '#475569' }
    ],
    expense: [
      { id: 'Makan & Minum', color: '#ea580c' },
      { id: 'Transportasi', color: '#0284c7' },
      { id: 'Belanja', color: '#db2777' },
      { id: 'Tagihan & Utilitas', color: '#ca8a04' },
      { id: 'Hiburan', color: '#7c3aed' },
      { id: 'Kesehatan', color: '#dc2626' },
      { id: 'Pendidikan', color: '#0d9488' },
      { id: 'Cicilan / Hutang', color: '#991b1b' },
      { id: 'Pengeluaran Lain', color: '#64748b' }
    ]
  };

  const WALLET_GRADIENTS = [
    { id: 'emerald', label: 'Emerald', css: 'linear-gradient(135deg, #0b4f4a, #10b981)', color: '#0f766e' },
    { id: 'ocean', label: 'Samudra', css: 'linear-gradient(135deg, #1e3a8a, #0ea5e9)', color: '#0284c7' },
    { id: 'plum', label: 'Ungu', css: 'linear-gradient(135deg, #4c1d95, #a855f7)', color: '#7c3aed' },
    { id: 'sunset', label: 'Senja', css: 'linear-gradient(135deg, #9a3412, #f97316)', color: '#ea580c' },
    { id: 'rose', label: 'Rose', css: 'linear-gradient(135deg, #881337, #f43f5e)', color: '#e11d48' },
    { id: 'slate', label: 'Arang', css: 'linear-gradient(135deg, #1e293b, #475569)', color: '#334155' }
  ];

  const CATEGORY_TIPS = {
    'Makan & Minum': 'Coba batasi jajan kopi/delivery maksimal 2–3 kali seminggu dan siapkan meal prep sederhana untuk hari kerja.',
    'Belanja': 'Terapkan aturan jeda 48 jam sebelum checkout barang non-esensial agar belanja impulsif berkurang.',
    'Hiburan': 'Audit langganan aplikasi/streaming yang jarang dipakai dan ganti sebagian dengan aktivitas santai hemat biaya.',
    'Transportasi': 'Pertimbangkan rute efisien, paket langganan transportasi umum, atau jadwalkan perjalanan sekaligus.',
    'Tagihan & Utilitas': 'Pantau pemakaian listrik/AC dan bandingkan paket internet bulanan yang lebih sesuai kebutuhan.',
    'Cicilan / Hutang': 'Prioritaskan melunasi cicilan berbunga tertinggi lebih dulu dan tahan menambah utang konsumtif baru.',
    'Kesehatan': 'Sisihkan anggaran khusus dana kesehatan rutin agar biaya tak terduga tidak mengganggu kas utama.',
    'Pendidikan': 'Manfaatkan kursus atau buku diskon/komunitas untuk tetap belajar tanpa membebani anggaran.',
    'Pengeluaran Lain': 'Catat lebih detail sub-pengeluaran kecil agar kebocoran anggaran mudah terlihat bulan depan.'
  };

  const LOCAL_ACCOUNTS_KEY = 'catatuang_accounts_v1';
  const LOCAL_SESSION_KEY = 'catatuang_session_v1';
  const LOCAL_DATA_PREFIX = 'catatuang_user_data_v1_';

  /* -------------------------------------------------------------------
     2. STATE APLIKASI
     ------------------------------------------------------------------- */
  const now = new Date();
  const state = {
    mode: 'local', // 'firebase' | 'local'
    fbAuth: null,
    fbDb: null,
    user: null, // { uid, email, displayName }
    data: {
      settings: {
        monthlyBudget: 3500000,
        savingsTargetPct: 20,
        autoTips: true
      },
      wallets: [],
      transactions: []
    },
    currentPage: 'dashboard',
    selectedMonth: now.getMonth(), // 0-11
    selectedYear: now.getFullYear(),
    txModalType: 'expense',
    selectedWalletColor: 'emerald',
    charts: {
      dashFlow: null,
      dashCategory: null,
      walletDist: null,
      recapTrend: null
    },
    confirmCallback: null,
    lastAdvisorSignature: null
  };

  /* -------------------------------------------------------------------
     3. UTILITAS UMUM
     ------------------------------------------------------------------- */
  const $ = (id) => document.getElementById(id);

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatRp(amount, withSign = false) {
    const num = Number(amount) || 0;
    const abs = Math.abs(Math.round(num));
    const formatted = 'Rp ' + abs.toLocaleString('id-ID');
    if (withSign && num > 0) return '+' + formatted;
    if (num < 0) return '-' + formatted;
    return formatted;
  }

  function formatDateID(isoDate) {
    if (!isoDate) return '-';
    const parts = isoDate.split('-');
    if (parts.length !== 3) return isoDate;
    const y = Number(parts[0]);
    const m = Number(parts[1]) - 1;
    const d = Number(parts[2]);
    return `${d} ${MONTHS_SHORT[m] || ''} ${y}`;
  }

  function todayISO() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function uid(prefix = 'id') {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  }

  function getCategoryColor(type, catId) {
    const list = CATEGORIES[type] || CATEGORIES.expense;
    const found = list.find((c) => c.id === catId);
    return found ? found.color : '#64748b';
  }

  function getWalletGradient(colorId) {
    return WALLET_GRADIENTS.find((g) => g.id === colorId) || WALLET_GRADIENTS[0];
  }

  function getWalletName(walletId) {
    const w = state.data.wallets.find((item) => item.id === walletId);
    return w ? w.name : 'Dompet Terhapus';
  }

  function csvCell(value) {
    let s = String(value ?? '');
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return `"${s.replace(/"/g, '""')}"`;
  }

  function showToast(message, type = 'default') {
    const container = $('toastContainer');
    const el = document.createElement('div');
    el.className = `toast ${type !== 'default' ? 'toast--' + type : ''}`;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.25s';
      setTimeout(() => el.remove(), 260);
    }, 3200);
  }

  function setLoading(visible, text = 'Memuat CatatUang...') {
    $('loadingText').textContent = text;
    $('loadingOverlay').classList.toggle('hidden', !visible);
  }

  async function hashPassword(password) {
    try {
      if (window.crypto && window.crypto.subtle) {
        const enc = new TextEncoder().encode('catatuang_salt_' + password);
        const buf = await window.crypto.subtle.digest('SHA-256', enc);
        return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
      }
    } catch (_) { /* Fallback non-secure context (file://) */ }
    let h = 5381;
    const str = 'catatuang_salt_' + password;
    for (let i = 0; i < str.length; i++) {
      h = ((h << 5) + h) ^ str.charCodeAt(i);
    }
    return 'fb_' + (h >>> 0).toString(16);
  }

  /* -------------------------------------------------------------------
     4. DEFAULT DATA & ADAPTER PENYIMPANAN (FIREBASE / LOCAL)
     ------------------------------------------------------------------- */
  function createDefaultData(budgetOverride) {
    const budget = Number(budgetOverride) > 0 ? Number(budgetOverride) : 3500000;
    return {
      settings: {
        monthlyBudget: budget,
        savingsTargetPct: 20,
        autoTips: true
      },
      wallets: [
        { id: uid('w'), name: 'Tunai', type: 'Tunai', initialBalance: 0, color: 'emerald' },
        { id: uid('w'), name: 'Rekening Bank', type: 'Bank', initialBalance: 0, color: 'ocean' },
        { id: uid('w'), name: 'E-Wallet', type: 'E-Wallet', initialBalance: 0, color: 'plum' }
      ],
      transactions: []
    };
  }

  function isFirebaseConfigured() {
    return (
      typeof firebase !== 'undefined' &&
      FIREBASE_CONFIG.apiKey &&
      !FIREBASE_CONFIG.apiKey.startsWith('YOUR_') &&
      FIREBASE_CONFIG.projectId &&
      !FIREBASE_CONFIG.projectId.startsWith('YOUR_')
    );
  }

  function getLocalAccounts() {
    try {
      return JSON.parse(localStorage.getItem(LOCAL_ACCOUNTS_KEY) || '[]');
    } catch (_) {
      return [];
    }
  }

  function saveLocalAccounts(accounts) {
    localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify(accounts));
  }

  function loadLocalUserData(userId) {
    try {
      const raw = localStorage.getItem(LOCAL_DATA_PREFIX + userId);
      if (raw) {
        const parsed = JSON.parse(raw);
        return normalizeUserData(parsed);
      }
    } catch (_) { /* ignore */ }
    return createDefaultData();
  }

  function normalizeUserData(raw) {
    const base = createDefaultData();
    return {
      settings: {
        monthlyBudget: Number(raw?.settings?.monthlyBudget) >= 0 ? Number(raw.settings.monthlyBudget) : base.settings.monthlyBudget,
        savingsTargetPct: Number(raw?.settings?.savingsTargetPct) > 0 ? Number(raw.settings.savingsTargetPct) : base.settings.savingsTargetPct,
        autoTips: typeof raw?.settings?.autoTips === 'boolean' ? raw.settings.autoTips : true
      },
      wallets: Array.isArray(raw?.wallets) && raw.wallets.length ? raw.wallets : base.wallets,
      transactions: Array.isArray(raw?.transactions) ? raw.transactions : []
    };
  }

  async function persistAllData() {
    if (!state.user) return;
    if (state.mode === 'firebase' && state.fbDb) {
      const userRef = state.fbDb.collection('users').doc(state.user.uid);
      await userRef.set({
        displayName: state.user.displayName,
        email: state.user.email,
        settings: state.data.settings,
        wallets: state.data.wallets,
        transactions: state.data.transactions,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      }, { merge: true });
    } else {
      localStorage.setItem(LOCAL_DATA_PREFIX + state.user.uid, JSON.stringify(state.data));
    }
  }

  async function fetchUserDataFromCloud(fbUser, defaultBudget) {
    const userRef = state.fbDb.collection('users').doc(fbUser.uid);
    const snap = await userRef.get();
    if (snap.exists) {
      const d = snap.data();
      if (d.displayName) state.user.displayName = d.displayName;
      return normalizeUserData(d);
    }
    const fresh = createDefaultData(defaultBudget);
    await userRef.set({
      displayName: state.user.displayName,
      email: state.user.email,
      settings: fresh.settings,
      wallets: fresh.wallets,
      transactions: fresh.transactions,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    return fresh;
  }

  async function initBackend() {
    if (isFirebaseConfigured()) {
      try {
        if (!firebase.apps.length) firebase.initializeApp(FIREBASE_CONFIG);
        state.fbAuth = firebase.auth();
        state.fbDb = firebase.firestore();
        state.mode = 'firebase';

        $('authModeBadge').textContent = 'Firebase Cloud Aktif';
        $('authFootnote').textContent = 'Seluruh transaksi tersinkronisasi aman di Cloud Firestore per akun.';
        $('sidebarSyncBadge').textContent = 'Cloud Aktif';
        $('storageExplainText').textContent = 'Data akunmu tersinkronisasi otomatis ke Firebase Cloud Firestore.';

        state.fbAuth.onAuthStateChanged(async (fbUser) => {
          if (fbUser) {
            setLoading(true, 'Menyinkronkan data cloud...');
            state.user = {
              uid: fbUser.uid,
              email: fbUser.email || '',
              displayName: fbUser.displayName || (fbUser.email ? fbUser.email.split('@')[0] : 'Pengguna')
            };
            try {
              state.data = await fetchUserDataFromCloud(fbUser);
              enterApp();
            } catch (err) {
              console.error(err);
              showToast('Gagal memuat data cloud: ' + err.message, 'error');
              showAuthView();
            } finally {
              setLoading(false);
            }
          } else {
            state.user = null;
            showAuthView();
            setLoading(false);
          }
        });
        return;
      } catch (err) {
        console.warn('Firebase init fallback ke lokal:', err);
      }
    }

    // Mode Lokal (LocalStorage multi-akun)
    state.mode = 'local';
    $('authModeBadge').textContent = 'Mode Akun Lokal (Siap Pakai)';
    $('sidebarSyncBadge').textContent = 'Lokal';
    const sessionUid = localStorage.getItem(LOCAL_SESSION_KEY);
    if (sessionUid) {
      const acc = getLocalAccounts().find((a) => a.uid === sessionUid);
      if (acc) {
        state.user = { uid: acc.uid, email: acc.email, displayName: acc.displayName };
        state.data = loadLocalUserData(acc.uid);
        enterApp();
        setLoading(false);
        return;
      }
    }
    showAuthView();
    setLoading(false);
  }

  /* -------------------------------------------------------------------
     5. KALKULASI KEUANGAN
     ------------------------------------------------------------------- */
  function getMonthTransactions(year, month) {
    const prefix = `${year}-${String(month + 1).padStart(2, '0')}-`;
    return state.data.transactions
      .filter((t) => t.date && t.date.startsWith(prefix))
      .sort((a, b) => (b.date.localeCompare(a.date)) || ((b.createdAt || 0) - (a.createdAt || 0)));
  }

  function computeWalletBalance(walletId) {
    const w = state.data.wallets.find((item) => item.id === walletId);
    if (!w) return 0;
    let balance = Number(w.initialBalance) || 0;
    for (const tx of state.data.transactions) {
      const amt = Number(tx.amount) || 0;
      if (tx.type === 'income' && tx.walletId === walletId) balance += amt;
      else if (tx.type === 'expense' && tx.walletId === walletId) balance -= amt;
      else if (tx.type === 'transfer') {
        if (tx.walletId === walletId) balance -= amt;
        if (tx.toWalletId === walletId) balance += amt;
      }
    }
    return balance;
  }

  function computeTotalBalance() {
    return state.data.wallets.reduce((sum, w) => sum + computeWalletBalance(w.id), 0);
  }

  function computeMonthSummary(year, month) {
    const txs = getMonthTransactions(year, month);
    let income = 0;
    let expense = 0;
    let incomeCount = 0;
    let expenseCount = 0;
    const categoryTotals = {};

    for (const tx of txs) {
      const amt = Number(tx.amount) || 0;
      if (tx.type === 'income') {
        income += amt;
        incomeCount++;
      } else if (tx.type === 'expense') {
        expense += amt;
        expenseCount++;
        categoryTotals[tx.category] = (categoryTotals[tx.category] || 0) + amt;
      }
    }

    const net = income - expense;
    const savingsRate = income > 0 ? Math.round((net / income) * 100) : (expense > 0 ? -100 : 0);
    const budget = Number(state.data.settings.monthlyBudget) || 0;
    const budgetPct = budget > 0 ? Math.round((expense / budget) * 100) : 0;

    const sortedCategories = Object.entries(categoryTotals)
      .map(([name, amount]) => ({ name, amount, pct: expense > 0 ? Math.round((amount / expense) * 100) : 0 }))
      .sort((a, b) => b.amount - a.amount);

    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const isCurrentMonth = year === now.getFullYear() && month === now.getMonth();
    const divisor = isCurrentMonth ? Math.max(1, now.getDate()) : daysInMonth;
    const dailyAvg = expense / divisor;

    return {
      txs,
      income,
      expense,
      net,
      incomeCount,
      expenseCount,
      savingsRate,
      budget,
      budgetPct,
      sortedCategories,
      topCategory: sortedCategories[0] || null,
      dailyAvg
    };
  }

  function evaluateFinancialHealth(summary) {
    const targetPct = Number(state.data.settings.savingsTargetPct) || 20;
    const name = state.user?.displayName || 'Kamu';

    if (summary.income === 0 && summary.expense === 0) {
      return {
        status: 'neutral',
        pillText: 'Belum Ada Data',
        badge: 'Mulai Mencatat',
        title: `Halo ${name}, yuk mulai catat bulan ini!`,
        subtitle: `Belum ada pemasukan atau pengeluaran yang tercatat di ${MONTHS_ID[state.selectedMonth]} ${state.selectedYear}.`,
        tips: [
          'Mulai dari mencatat <strong>pemasukan utama</strong> seperti gaji atau uang saku.',
          'Biasakan catat pengeluaran kecil harian agar arus kas tetap transparan.',
          `Target tabunganmu saat ini <strong>${targetPct}%</strong> dari pemasukan.`
        ],
        confetti: false
      };
    }

    const isDeficit = summary.expense > summary.income && summary.income > 0;
    const isOverBudget = summary.budget > 0 && summary.expense > summary.budget;
    const isWarnBudget = summary.budget > 0 && summary.budgetPct >= 75 && summary.budgetPct <= 100;
    const isGreatSaver = summary.net > 0 && summary.savingsRate >= targetPct && !isOverBudget;

    if (isDeficit || isOverBudget) {
      const gap = isDeficit
        ? `pengeluaran melebihi pemasukan sebesar ${formatRp(summary.expense - summary.income)}`
        : `pengeluaran melewati batas anggaran sebesar ${formatRp(summary.expense - summary.budget)}`;
      const topTip = summary.topCategory
        ? `<strong>${escapeHtml(summary.topCategory.name)}</strong> (${summary.topCategory.pct}%): ${CATEGORY_TIPS[summary.topCategory.name] || 'Tinjau ulang pengeluaran di kategori ini.'}`
        : 'Tinjau ulang pengeluaran tidak wajib minggu ini.';
      return {
        status: 'danger',
        pillText: isDeficit ? 'Defisit' : 'Melewati Batas',
        badge: 'Pengingat Ramah',
        title: `Pelan-pelan ya, ${name}! Mulai boros nih`,
        subtitle: `Di ${MONTHS_ID[state.selectedMonth]}, ${gap}. Belum terlambat untuk mengerem di sisa hari bulan ini.`,
        tips: [
          topTip,
          'Terapkan mode <strong>hemat ketat</strong> untuk belanja keinginan sampai awal bulan berikutnya.',
          'Sisihkan nominal tabungan di awal gajian (<em>pay yourself first</em>) agar lebih aman.'
        ],
        confetti: false
      };
    }

    if (isGreatSaver) {
      return {
        status: 'good',
        pillText: 'Rajin Menabung',
        badge: 'Apresiasi & Pujian',
        title: `Mantap banget, ${name}! Kamu hemat & disiplin`,
        subtitle: `Rasio tabunganmu mencapai ${summary.savingsRate}% (melampaui target ${targetPct}%) dengan surplus ${formatRp(summary.net)}. Pertahankan!`,
        tips: [
          'Pindahkan sebagian surplus ke dompet <strong>Tabungan / Dana Darurat</strong> agar tidak terpakai tanpa sengaja.',
          `Pengeluaranmu terkendali di <strong>${summary.budgetPct}%</strong> dari batas bulanan.`,
          'Kebiasaan ini sangat bagus untuk mencapai tujuan finansial jangka panjangmu!'
        ],
        confetti: true
      };
    }

    if (isWarnBudget || (summary.income > 0 && summary.savingsRate < targetPct)) {
      const topTip = summary.topCategory
        ? `Pos terbesar ada di <strong>${escapeHtml(summary.topCategory.name)}</strong> (${formatRp(summary.topCategory.amount)}). ${CATEGORY_TIPS[summary.topCategory.name] || ''}`
        : 'Pantau terus transaksi harian agar tidak melonjak mendadak.';
      return {
        status: 'warn',
        pillText: isWarnBudget ? 'Mendekati Batas' : 'Perlu Ditingkatkan',
        badge: 'Pengingat Dini',
        title: `Hampir sampai batas nih, ${name}`,
        subtitle: isWarnBudget
          ? `Pengeluaranmu sudah menyentuh ${summary.budgetPct}% dari batas bulanan. Yuk jaga ritme supaya tetap aman!`
          : `Kamu masih surplus ${formatRp(summary.net)}, tetapi rasio tabungan (${summary.savingsRate}%) masih di bawah target ${targetPct}%.`,
        tips: [
          topTip,
          `Sisa batas anggaran yang aman dipakai: <strong>${formatRp(Math.max(0, summary.budget - summary.expense))}</strong>.`,
          'Tunda transaksi konsumtif yang masih bisa menunggu bulan depan.'
        ],
        confetti: false
      };
    }

    return {
      status: 'good',
      pillText: 'Terkendali',
      badge: 'Status Sehat',
      title: `Kerja bagus, ${name}! Keuangan terkendali`,
      subtitle: `Pengeluaranmu masih di bawah batas anggaran bulan ${MONTHS_ID[state.selectedMonth]}.`,
      tips: [
        'Teruskan disiplin mencatat setiap transaksi agar data selalu akurat.',
        `Usahakan menambah porsi tabungan mendekati target <strong>${targetPct}%</strong>.`
      ],
      confetti: false
    };
  }

  /* -------------------------------------------------------------------
     6. RENDER UI: AUTH, NAVIGASI, & HEADER
     ------------------------------------------------------------------- */
  function showAuthView() {
    $('authView').classList.remove('hidden');
    $('appShell').classList.add('hidden');
    $('authError').classList.add('hidden');
  }

  function enterApp() {
    $('authView').classList.add('hidden');
    $('appShell').classList.remove('hidden');
    initPeriodSelectors();
    updateUserLabels();
    switchPage(state.currentPage, false);
    renderAll();

    // Tampilkan evaluasi otomatis sekali saat login jika diaktifkan & ada data
    if (state.data.settings.autoTips) {
      const summary = computeMonthSummary(state.selectedYear, state.selectedMonth);
      if (summary.txs.length > 0) {
        const health = evaluateFinancialHealth(summary);
        const sig = `${state.selectedYear}-${state.selectedMonth}-${health.status}-${summary.budgetPct}`;
        if (state.lastAdvisorSignature !== sig && (health.status === 'danger' || health.confetti)) {
          state.lastAdvisorSignature = sig;
          setTimeout(() => openAdvisorModal(true), 450);
        }
      }
    }
  }

  function initPeriodSelectors() {
    const mSel = $('globalMonthSelect');
    const ySel = $('globalYearSelect');
    if (!mSel.options.length) {
      MONTHS_ID.forEach((mName, idx) => {
        const opt = document.createElement('option');
        opt.value = idx;
        opt.textContent = mName;
        mSel.appendChild(opt);
      });
    }
    if (!ySel.options.length) {
      const curY = now.getFullYear();
      for (let y = curY - 4; y <= curY + 2; y++) {
        const opt = document.createElement('option');
        opt.value = y;
        opt.textContent = y;
        ySel.appendChild(opt);
      }
    }
    mSel.value = state.selectedMonth;
    ySel.value = state.selectedYear;
  }

  function updateUserLabels() {
    const name = state.user?.displayName || 'Pengguna';
    const email = state.user?.email || '';
    const initial = name.trim().charAt(0).toUpperCase() || 'U';
    $('sideAvatar').textContent = initial;
    $('sideUserName').textContent = name;
    $('sideUserEmail').textContent = email;
    $('profileAvatar').textContent = initial;
    $('profileDisplayName').textContent = name;
    $('profileEmail').textContent = email;
    $('profileSyncPill').textContent = state.mode === 'firebase' ? 'Cloud Firestore Aktif' : 'Akun Lokal Aktif';
    $('profileSyncPill').className = 'status-pill status-pill--good';
  }

  const PAGE_META = {
    dashboard: { title: 'Ringkasan Keuangan', subtitle: () => `Halo ${state.user?.displayName || ''}! Pantau kondisi ${MONTHS_ID[state.selectedMonth]} ${state.selectedYear}.` },
    wallets: { title: 'Saldo & Dompet', subtitle: () => 'Kelola rekening, uang tunai, e-wallet, dan transfer saldo.' },
    recap: { title: 'Rekap Bulanan', subtitle: () => `Analisis lengkap arus kas periode ${MONTHS_ID[state.selectedMonth]} ${state.selectedYear}.` },
    profile: { title: 'Profil & Target', subtitle: () => 'Atur batas pengeluaran, target tabungan, dan data akun.' }
  };

  function switchPage(pageId, scrollTop = true) {
    state.currentPage = pageId;
    document.querySelectorAll('.page').forEach((p) => p.classList.toggle('active', p.id === `page-${pageId}`));
    document.querySelectorAll('.nav-item, .bottom-nav-item').forEach((b) => {
      b.classList.toggle('active', b.dataset.page === pageId);
    });
    const meta = PAGE_META[pageId] || PAGE_META.dashboard;
    $('pageTitle').textContent = meta.title;
    $('pageSubtitle').textContent = meta.subtitle();
    if (scrollTop) window.scrollTo({ top: 0, behavior: 'smooth' });
    renderAll();
  }

  /* -------------------------------------------------------------------
     7. RENDER GRAFIK (CHART.JS + FALLBACK OFFLINE)
     ------------------------------------------------------------------- */
  function destroyChart(key) {
    if (state.charts[key]) {
      state.charts[key].destroy();
      state.charts[key] = null;
    }
  }

  function resetCanvasWrap(wrapId, canvasId, emptyMsg) {
    const wrap = $(wrapId);
    if (emptyMsg) {
      wrap.innerHTML = `<div class="chart-empty">${escapeHtml(emptyMsg)}</div>`;
      return null;
    }
    wrap.innerHTML = `<canvas id="${canvasId}"></canvas>`;
    return $(canvasId);
  }

  function renderDashboardCharts(summary) {
    if (typeof Chart === 'undefined') {
      resetCanvasWrap('dashFlowChartWrap', 'dashFlowChart', 'Grafik membutuhkan koneksi CDN Chart.js.');
      resetCanvasWrap('dashCategoryChartWrap', 'dashCategoryChart', 'Grafik membutuhkan koneksi CDN Chart.js.');
      return;
    }

    // 1. Bar chart pemasukan vs pengeluaran
    destroyChart('dashFlow');
    if (summary.income === 0 && summary.expense === 0) {
      resetCanvasWrap('dashFlowChartWrap', 'dashFlowChart', 'Belum ada transaksi di bulan ini.');
    } else {
      const c1 = resetCanvasWrap('dashFlowChartWrap', 'dashFlowChart');
      state.charts.dashFlow = new Chart(c1, {
        type: 'bar',
        data: {
          labels: ['Pemasukan', 'Pengeluaran', 'Selisih'],
          datasets: [{
            data: [summary.income, summary.expense, Math.max(0, summary.net)],
            backgroundColor: ['#10b981', '#ef4444', '#0284c7'],
            borderRadius: 10,
            maxBarThickness: 58
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: { label: (ctx) => formatRp(ctx.raw) }
            }
          },
          scales: {
            y: {
              beginAtZero: true,
              ticks: { callback: (v) => v >= 1e6 ? `Rp ${(v / 1e6).toFixed(1)}jt` : v >= 1e3 ? `Rp ${Math.round(v / 1e3)}rb` : v }
            }
          }
        }
      });
    }

    // 2. Doughnut kategori pengeluaran
    destroyChart('dashCategory');
    if (!summary.sortedCategories.length) {
      resetCanvasWrap('dashCategoryChartWrap', 'dashCategoryChart', 'Belum ada pengeluaran untuk dirinci.');
    } else {
      const c2 = resetCanvasWrap('dashCategoryChartWrap', 'dashCategoryChart');
      state.charts.dashCategory = new Chart(c2, {
        type: 'doughnut',
        data: {
          labels: summary.sortedCategories.map((c) => c.name),
          datasets: [{
            data: summary.sortedCategories.map((c) => c.amount),
            backgroundColor: summary.sortedCategories.map((c) => getCategoryColor('expense', c.name)),
            borderWidth: 2,
            borderColor: '#ffffff'
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '62%',
          plugins: {
            legend: { position: 'bottom', labels: { boxWidth: 11, font: { size: 11 } } },
            tooltip: {
              callbacks: {
                label: (ctx) => {
                  const pct = summary.expense > 0 ? Math.round((ctx.raw / summary.expense) * 100) : 0;
                  return `${ctx.label}: ${formatRp(ctx.raw)} (${pct}%)`;
                }
              }
            }
          }
        }
      });
    }
  }

  function renderWalletChart(walletBalances) {
    if (typeof Chart === 'undefined') {
      resetCanvasWrap('walletChartWrap', 'walletDistributionChart', 'Grafik membutuhkan koneksi CDN Chart.js.');
      return;
    }
    destroyChart('walletDist');
    const positives = walletBalances.filter((w) => w.balance > 0);
    if (!positives.length) {
      resetCanvasWrap('walletChartWrap', 'walletDistributionChart', 'Isi saldo awal atau catat pemasukan untuk melihat distribusi.');
      return;
    }
    const c = resetCanvasWrap('walletChartWrap', 'walletDistributionChart');
    state.charts.walletDist = new Chart(c, {
      type: 'doughnut',
      data: {
        labels: positives.map((w) => w.name),
        datasets: [{
          data: positives.map((w) => w.balance),
          backgroundColor: positives.map((w) => getWalletGradient(w.color).color),
          borderWidth: 2,
          borderColor: '#ffffff'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '60%',
        plugins: {
          legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 11 } } },
          tooltip: { callbacks: { label: (ctx) => `${ctx.label}: ${formatRp(ctx.raw)}` } }
        }
      }
    });
  }

  function renderRecapTrendChart() {
    if (typeof Chart === 'undefined') {
      resetCanvasWrap('recapTrendWrap', 'recapTrendChart', 'Grafik membutuhkan koneksi CDN Chart.js.');
      return;
    }
    destroyChart('recapTrend');
    const labels = [];
    const incomes = [];
    const expenses = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(state.selectedYear, state.selectedMonth - i, 1);
      const s = computeMonthSummary(d.getFullYear(), d.getMonth());
      labels.push(`${MONTHS_SHORT[d.getMonth()]} ${String(d.getFullYear()).slice(-2)}`);
      incomes.push(s.income);
      expenses.push(s.expense);
    }
    const c = resetCanvasWrap('recapTrendWrap', 'recapTrendChart');
    state.charts.recapTrend = new Chart(c, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          { label: 'Pemasukan', data: incomes, backgroundColor: '#10b981', borderRadius: 6 },
          { label: 'Pengeluaran', data: expenses, backgroundColor: '#ef4444', borderRadius: 6 }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom' },
          tooltip: { callbacks: { label: (ctx) => `${ctx.dataset.label}: ${formatRp(ctx.raw)}` } }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: { callback: (v) => v >= 1e6 ? `${(v / 1e6).toFixed(1)}jt` : v >= 1e3 ? `${Math.round(v / 1e3)}rb` : v }
          }
        }
      }
    });
  }

  /* -------------------------------------------------------------------
     8. RENDER SETIAP HALAMAN
     ------------------------------------------------------------------- */
  function renderAll() {
    if (!state.user) return;
    $('pageSubtitle').textContent = (PAGE_META[state.currentPage] || PAGE_META.dashboard).subtitle();
    if (state.currentPage === 'dashboard') renderDashboard();
    else if (state.currentPage === 'wallets') renderWalletsPage();
    else if (state.currentPage === 'recap') renderRecapPage();
    else if (state.currentPage === 'profile') renderProfilePage();
  }

  function renderDashboard() {
    const summary = computeMonthSummary(state.selectedYear, state.selectedMonth);
    const totalBal = computeTotalBalance();
    const health = evaluateFinancialHealth(summary);

    $('dashTotalBalance').textContent = formatRp(totalBal);
    $('dashWalletCount').textContent = `Tersebar di ${state.data.wallets.length} dompet aktif`;
    $('dashIncome').textContent = formatRp(summary.income);
    $('dashIncomeCount').textContent = `${summary.incomeCount} transaksi masuk`;
    $('dashExpense').textContent = formatRp(summary.expense);
    $('dashExpenseCount').textContent = `${summary.expenseCount} transaksi keluar`;

    $('dashNet').textContent = formatRp(summary.net, true);
    $('dashNet').className = 'kpi-value ' + (summary.net > 0 ? 'text-income' : summary.net < 0 ? 'text-expense' : '');
    $('dashSavingsRate').textContent = `Rasio tabungan: ${summary.savingsRate}% (target ${state.data.settings.savingsTargetPct}%)`;

    // Banner anggaran
    const pill = $('dashHealthPill');
    pill.textContent = health.pillText;
    pill.className = 'status-pill ' + (health.status === 'good' ? 'status-pill--good' : health.status === 'warn' ? 'status-pill--warn' : health.status === 'danger' ? 'status-pill--danger' : '');
    $('dashBudgetText').textContent = `${formatRp(summary.expense)} terpakai dari batas ${formatRp(summary.budget)} (${summary.budgetPct}%)`;

    const bar = $('dashBudgetBar');
    bar.style.width = `${Math.min(100, Math.max(0, summary.budgetPct))}%`;
    bar.className = 'progress-fill ' + (summary.budgetPct > 100 ? 'danger' : summary.budgetPct >= 75 ? 'warn' : '');

    renderDashboardCharts(summary);

    // 5 Transaksi terbaru
    const recent = summary.txs.slice(0, 5);
    const container = $('dashRecentList');
    if (!recent.length) {
      container.innerHTML = `<div class="empty-state">Belum ada transaksi di ${MONTHS_ID[state.selectedMonth]} ${state.selectedYear}. Tekan <strong>Catat Transaksi</strong> untuk memulai.</div>`;
      return;
    }
    container.innerHTML = recent.map((tx) => {
      const isIncome = tx.type === 'income';
      const isTransfer = tx.type === 'transfer';
      const color = isTransfer ? '#2563eb' : getCategoryColor(tx.type, tx.category);
      const badgeLetter = isTransfer ? 'TR' : (tx.category || 'T').slice(0, 2).toUpperCase();
      const walletLabel = isTransfer
        ? `${escapeHtml(getWalletName(tx.walletId))} → ${escapeHtml(getWalletName(tx.toWalletId))}`
        : escapeHtml(getWalletName(tx.walletId));
      const amtClass = isTransfer ? '' : (isIncome ? 'text-income' : 'text-expense');
      const amtStr = isTransfer ? formatRp(tx.amount) : formatRp(isIncome ? tx.amount : -tx.amount, true);
      return `
        <div class="tx-compact-item">
          <div class="tx-cat-icon" style="background:${color}">${escapeHtml(badgeLetter)}</div>
          <div class="tx-compact-body">
            <div class="tx-compact-title">${escapeHtml(tx.note || tx.category)}</div>
            <div class="tx-compact-sub">${escapeHtml(tx.category || 'Transfer')} • ${walletLabel} • ${formatDateID(tx.date)}</div>
          </div>
          <div class="tx-compact-amount ${amtClass}">${amtStr}</div>
        </div>`;
    }).join('');
  }

  function renderWalletsPage() {
    const walletsWithBal = state.data.wallets.map((w) => ({ ...w, balance: computeWalletBalance(w.id) }));
    const total = walletsWithBal.reduce((s, w) => s + w.balance, 0);
    $('walletTotalWealth').textContent = formatRp(total);
    $('walletSummaryDesc').textContent = `${walletsWithBal.length} dompet terdaftar • Dihitung otomatis dari saldo awal, transaksi, dan transfer.`;

    $('walletsGrid').innerHTML = walletsWithBal.map((w) => {
      const grad = getWalletGradient(w.color);
      return `
        <article class="wallet-card" style="background:${grad.css}">
          <div class="wallet-card-top">
            <span class="wallet-type-tag">${escapeHtml(w.type)}</span>
            <div class="wallet-card-actions">
              <button type="button" class="wallet-action-btn" data-edit-wallet="${escapeHtml(w.id)}" title="Edit Dompet" aria-label="Edit Dompet">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
              </button>
              <button type="button" class="wallet-action-btn" data-delete-wallet="${escapeHtml(w.id)}" title="Hapus Dompet" aria-label="Hapus Dompet">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
              </button>
            </div>
          </div>
          <div>
            <div class="wallet-card-name">${escapeHtml(w.name)}</div>
            <div class="wallet-card-balance">${formatRp(w.balance)}</div>
            <div class="wallet-card-meta">Saldo awal: ${formatRp(w.initialBalance)}</div>
          </div>
        </article>`;
    }).join('');

    renderWalletChart(walletsWithBal);

    // Riwayat transfer
    const transfers = state.data.transactions
      .filter((t) => t.type === 'transfer')
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 8);
    const trList = $('transferHistoryList');
    if (!transfers.length) {
      trList.innerHTML = `<div class="empty-state">Belum ada riwayat transfer antar dompet.</div>`;
    } else {
      trList.innerHTML = transfers.map((t) => `
        <div class="tx-compact-item">
          <div class="tx-cat-icon" style="background:#2563eb">TR</div>
          <div class="tx-compact-body">
            <div class="tx-compact-title">${escapeHtml(getWalletName(t.walletId))} → ${escapeHtml(getWalletName(t.toWalletId))}</div>
            <div class="tx-compact-sub">${escapeHtml(t.note || 'Transfer saldo')} • ${formatDateID(t.date)}</div>
          </div>
          <div class="tx-compact-amount">${formatRp(t.amount)}</div>
          <button type="button" class="btn-icon-ghost danger" data-delete-tx="${escapeHtml(t.id)}" title="Hapus Transfer" aria-label="Hapus Transfer">&times;</button>
        </div>`).join('');
    }
  }

  function renderRecapPage() {
    const summary = computeMonthSummary(state.selectedYear, state.selectedMonth);
    const prevDate = new Date(state.selectedYear, state.selectedMonth - 1, 1);
    const prevSummary = computeMonthSummary(prevDate.getFullYear(), prevDate.getMonth());

    $('recapIncome').textContent = formatRp(summary.income);
    $('recapExpense').textContent = formatRp(summary.expense);
    $('recapSavingsRate').textContent = `${summary.savingsRate}%`;
    $('recapSavingsRate').className = 'kpi-value ' + (summary.savingsRate >= state.data.settings.savingsTargetPct ? 'text-income' : summary.savingsRate < 0 ? 'text-expense' : 'text-warn');
    $('recapSavingsTargetMeta').textContent = `Target tabungan: ${state.data.settings.savingsTargetPct}%`;
    $('recapDailyAvg').textContent = formatRp(summary.dailyAvg);
    $('recapTopCategoryMeta').textContent = summary.topCategory ? `Terbesar: ${summary.topCategory.name}` : 'Terbesar: -';

    const incDiff = summary.income - prevSummary.income;
    const expDiff = summary.expense - prevSummary.expense;
    $('recapIncomeDelta').textContent = prevSummary.income > 0 ? `${incDiff >= 0 ? 'Naik' : 'Turun'} ${formatRp(Math.abs(incDiff))} vs bln lalu` : 'Belum ada pembanding bln lalu';
    $('recapExpenseDelta').textContent = prevSummary.expense > 0 ? `${expDiff >= 0 ? 'Naik' : 'Turun'} ${formatRp(Math.abs(expDiff))} vs bln lalu` : 'Belum ada pembanding bln lalu';

    // Insight Otomatis
    const health = evaluateFinancialHealth(summary);
    $('recapInsightBox').innerHTML = `
      <h3>Insight Otomatis — ${escapeHtml(health.pillText)}</h3>
      <p>${escapeHtml(health.subtitle)} ${summary.topCategory ? `Pengeluaran terbesar saat ini ada pada <strong>${escapeHtml(summary.topCategory.name)}</strong> sebesar <strong>${formatRp(summary.topCategory.amount)}</strong> (${summary.topCategory.pct}% dari total pengeluaran).` : ''}</p>
    `;

    renderRecapTrendChart();

    // Category Breakdown Bars
    const catWrap = $('recapCategoryBreakdown');
    if (!summary.sortedCategories.length) {
      catWrap.innerHTML = `<div class="empty-state">Belum ada pengeluaran di bulan ini.</div>`;
    } else {
      catWrap.innerHTML = summary.sortedCategories.map((c) => `
        <div class="cat-bar-item">
          <div class="cat-bar-top">
            <span class="cat-bar-name"><span class="cat-dot" style="background:${getCategoryColor('expense', c.name)}"></span>${escapeHtml(c.name)}</span>
            <span>${formatRp(c.amount)} (${c.pct}%)</span>
          </div>
          <div class="cat-bar-track">
            <div class="cat-bar-fill" style="width:${c.pct}%;background:${getCategoryColor('expense', c.name)}"></div>
          </div>
        </div>`).join('');
    }

    // Populate filter kategori dropdown
    const catSelect = $('recapFilterCategory');
    const prevVal = catSelect.value || 'all';
    const allCats = [...CATEGORIES.income, ...CATEGORIES.expense].map((c) => c.id);
    catSelect.innerHTML = `<option value="all">Semua Kategori</option>` + allCats.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
    catSelect.value = allCats.includes(prevVal) ? prevVal : 'all';

    renderRecapTable(summary.txs);
  }

  function renderRecapTable(monthTxs) {
    const query = ($('recapSearch').value || '').trim().toLowerCase();
    const filterType = $('recapFilterType').value || 'all';
    const filterCat = $('recapFilterCategory').value || 'all';

    const filtered = monthTxs.filter((tx) => {
      if (filterType !== 'all' && tx.type !== filterType) return false;
      if (filterCat !== 'all' && tx.category !== filterCat) return false;
      if (query) {
        const hay = `${tx.note || ''} ${tx.category || ''} ${getWalletName(tx.walletId)} ${getWalletName(tx.toWalletId)}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    $('recapTxCount').textContent = `${filtered.length} transaksi ditampilkan`;
    const tbody = $('recapTableBody');
    if (!filtered.length) {
      tbody.innerHTML = `<tr><td colspan="6"><div class="empty-state">Tidak ada transaksi yang cocok dengan filter.</div></td></tr>`;
      return;
    }

    tbody.innerHTML = filtered.map((tx) => {
      const isIncome = tx.type === 'income';
      const isTransfer = tx.type === 'transfer';
      const badgeClass = isTransfer ? 'type-badge--transfer' : (isIncome ? 'type-badge--income' : 'type-badge--expense');
      const badgeText = isTransfer ? 'Transfer' : (isIncome ? 'Pemasukan' : 'Pengeluaran');
      const amtClass = isTransfer ? '' : (isIncome ? 'text-income' : 'text-expense');
      const amtStr = isTransfer ? formatRp(tx.amount) : formatRp(isIncome ? tx.amount : -tx.amount, true);
      const walletText = isTransfer
        ? `${escapeHtml(getWalletName(tx.walletId))} → ${escapeHtml(getWalletName(tx.toWalletId))}`
        : escapeHtml(getWalletName(tx.walletId));
      return `
        <tr>
          <td>${formatDateID(tx.date)}</td>
          <td>
            <div class="tx-note-main">${escapeHtml(tx.note || tx.category)}</div>
            <div class="tx-note-cat">${escapeHtml(tx.category || 'Transfer Antar Dompet')}</div>
          </td>
          <td>${walletText}</td>
          <td><span class="type-badge ${badgeClass}">${badgeText}</span></td>
          <td class="text-right ${amtClass}"><strong>${amtStr}</strong></td>
          <td class="text-right">
            <div class="tx-actions">
              ${!isTransfer ? `<button type="button" class="btn-icon-ghost" data-edit-tx="${escapeHtml(tx.id)}" title="Edit" aria-label="Edit"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg></button>` : ''}
              <button type="button" class="btn-icon-ghost danger" data-delete-tx="${escapeHtml(tx.id)}" title="Hapus" aria-label="Hapus"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg></button>
            </div>
          </td>
        </tr>`;
    }).join('');
  }

  function renderProfilePage() {
    updateUserLabels();
    $('profNameInput').value = state.user?.displayName || '';
    $('profBudgetInput').value = state.data.settings.monthlyBudget;
    $('profSavingsTargetInput').value = state.data.settings.savingsTargetPct;
    $('profAutoTipsInput').checked = !!state.data.settings.autoTips;

    const summary = computeMonthSummary(state.selectedYear, state.selectedMonth);
    const totalTx = state.data.transactions.length;
    const totalBal = computeTotalBalance();
    const badges = [
      {
        title: 'Pencatat Aktif',
        sub: 'Minimal 5 transaksi tercatat',
        unlocked: totalTx >= 5,
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>'
      },
      {
        title: 'Juara Menabung',
        sub: `Rasio tabungan ≥ ${state.data.settings.savingsTargetPct}%`,
        unlocked: summary.income > 0 && summary.savingsRate >= state.data.settings.savingsTargetPct,
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>'
      },
      {
        title: 'Disiplin Anggaran',
        sub: 'Pengeluaran ≤ batas bulan ini',
        unlocked: summary.expense > 0 && summary.budget > 0 && summary.expense <= summary.budget,
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>'
      },
      {
        title: 'Multi Dompet',
        sub: 'Kelola minimal 3 dompet',
        unlocked: state.data.wallets.length >= 3,
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/></svg>'
      },
      {
        title: 'Bebas Defisit',
        sub: 'Arus kas bulan ini positif',
        unlocked: summary.net > 0,
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>'
      },
      {
        title: 'Saldo Positif',
        sub: 'Total saldo gabungan > Rp 0',
        unlocked: totalBal > 0,
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 6v12M15 9.5c-.5-1-1.5-1.5-3-1.5-1.7 0-3 .9-3 2s1.3 1.7 3 2 3 .9 3 2-1.3 2-3 2c-1.5 0-2.5-.5-3-1.5"/></svg>'
      }
    ];

    $('badgesGrid').innerHTML = badges.map((b) => `
      <div class="badge-item ${b.unlocked ? 'unlocked' : ''}">
        <div class="badge-icon">${b.icon}</div>
        <div>
          <span class="badge-title">${b.title}</span>
          <span class="badge-sub">${b.sub}</span>
        </div>
      </div>`).join('');
  }

  /* -------------------------------------------------------------------
     9. MODALS: TRANSAKSI, DOMPET, TRANSFER, TIPS & KONFIRMASI
     ------------------------------------------------------------------- */
  function openModal(id) { $(id).classList.remove('hidden'); }
  function closeModal(id) { $(id).classList.add('hidden'); }

  function openConfirm(title, message, onConfirm) {
    $('confirmTitle').textContent = title;
    $('confirmMessage').textContent = message;
    state.confirmCallback = onConfirm;
    openModal('confirmModal');
  }

  function populateCategorySelect(type, selectedValue) {
    const list = CATEGORIES[type] || CATEGORIES.expense;
    const sel = $('txCategoryInput');
    sel.innerHTML = list.map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.id)}</option>`).join('');
    if (selectedValue && list.some((c) => c.id === selectedValue)) sel.value = selectedValue;
  }

  function populateWalletSelects(selectIds, preferredVal) {
    const opts = state.data.wallets.map((w) => `<option value="${escapeHtml(w.id)}">${escapeHtml(w.name)} (${formatRp(computeWalletBalance(w.id))})</option>`).join('');
    selectIds.forEach((id) => {
      const el = $(id);
      if (!el) return;
      el.innerHTML = opts;
      if (preferredVal && state.data.wallets.some((w) => w.id === preferredVal)) el.value = preferredVal;
    });
  }

  function setTxModalType(type) {
    state.txModalType = type;
    document.querySelectorAll('.segment-btn').forEach((btn) => btn.classList.toggle('active', btn.dataset.txType === type));
    populateCategorySelect(type);
  }

  function openTxModal(editTx = null) {
    if (!state.data.wallets.length) {
      showToast('Tambahkan minimal satu dompet terlebih dahulu.', 'warn');
      switchPage('wallets');
      return;
    }
    populateWalletSelects(['txWalletInput']);
    if (editTx) {
      $('txModalTitle').textContent = 'Edit Transaksi';
      $('txSubmitBtn').textContent = 'Simpan Perubahan';
      $('txIdInput').value = editTx.id;
      setTxModalType(editTx.type);
      $('txCategoryInput').value = editTx.category;
      $('txWalletInput').value = editTx.walletId;
      $('txAmountInput').value = editTx.amount;
      $('txAmountPreview').textContent = formatRp(editTx.amount);
      $('txDateInput').value = editTx.date;
      $('txNoteInput').value = editTx.note || '';
    } else {
      $('txModalTitle').textContent = 'Catat Transaksi Baru';
      $('txSubmitBtn').textContent = 'Simpan Transaksi';
      $('txIdInput').value = '';
      setTxModalType('expense');
      $('txAmountInput').value = '';
      $('txAmountPreview').textContent = 'Rp 0';
      const defaultDate = (state.selectedYear === now.getFullYear() && state.selectedMonth === now.getMonth())
        ? todayISO()
        : `${state.selectedYear}-${String(state.selectedMonth + 1).padStart(2, '0')}-01`;
      $('txDateInput').value = defaultDate;
      $('txNoteInput').value = '';
    }
    openModal('txModal');
  }

  function renderWalletColorSwatches() {
    $('walletColorPicker').innerHTML = WALLET_GRADIENTS.map((g) => `
      <button type="button" class="color-swatch ${state.selectedWalletColor === g.id ? 'selected' : ''}" data-wallet-color="${g.id}" style="background:${g.css}" title="${g.label}" aria-label="${g.label}"></button>`).join('');
  }

  function openWalletModal(editWallet = null) {
    if (editWallet) {
      $('walletModalTitle').textContent = 'Edit Dompet';
      $('walletIdInput').value = editWallet.id;
      $('walletNameInput').value = editWallet.name;
      $('walletTypeInput').value = editWallet.type;
      $('walletInitialInput').value = editWallet.initialBalance || 0;
      state.selectedWalletColor = editWallet.color || 'emerald';
    } else {
      $('walletModalTitle').textContent = 'Tambah Dompet Baru';
      $('walletIdInput').value = '';
      $('walletNameInput').value = '';
      $('walletTypeInput').value = 'Tabungan';
      $('walletInitialInput').value = '0';
      state.selectedWalletColor = 'ocean';
    }
    renderWalletColorSwatches();
    openModal('walletModal');
  }

  function openTransferModal() {
    if (state.data.wallets.length < 2) {
      showToast('Minimal dibutuhkan 2 dompet untuk melakukan transfer.', 'warn');
      return;
    }
    populateWalletSelects(['trFromWallet', 'trToWallet']);
    $('trFromWallet').value = state.data.wallets[0].id;
    $('trToWallet').value = state.data.wallets[1].id;
    $('trAmountInput').value = '';
    $('trAmountPreview').textContent = 'Rp 0';
    $('trDateInput').value = todayISO();
    $('trNoteInput').value = '';
    openModal('transferModal');
  }

  function spawnConfetti() {
    const layer = $('confettiLayer');
    layer.innerHTML = '';
    const colors = ['#fde047', '#ffffff', '#6ee7b7', '#93c5fd', '#fca5a5', '#c4b5fd'];
    for (let i = 0; i < 32; i++) {
      const piece = document.createElement('span');
      piece.className = 'confetti-piece';
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.background = colors[i % colors.length];
      piece.style.animationDelay = `${Math.random() * 0.6}s`;
      piece.style.animationDuration = `${1.9 + Math.random() * 1.1}s`;
      layer.appendChild(piece);
    }
    setTimeout(() => { layer.innerHTML = ''; }, 3400);
  }

  function openAdvisorModal(isAuto = false) {
    const summary = computeMonthSummary(state.selectedYear, state.selectedMonth);
    const health = evaluateFinancialHealth(summary);
    const header = $('advisorHeader');
    header.className = 'advisor-header ' + (health.status === 'danger' ? 'is-danger' : health.status === 'warn' ? 'is-warn' : health.status === 'neutral' ? 'is-neutral' : '');

    const icons = {
      good: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>',
      warn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>',
      danger: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 9v4"/><path d="M12 17h.01"/><circle cx="12" cy="12" r="10"/></svg>',
      neutral: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6M10 22h4"/></svg>'
    };
    $('advisorIcon').innerHTML = icons[health.status] || icons.neutral;
    $('advisorBadge').textContent = isAuto ? `${health.badge} • Otomatis` : health.badge;
    $('advisorTitle').textContent = health.title;
    $('advisorSubtitle').textContent = health.subtitle;
    $('advisorStatSpent').textContent = formatRp(summary.expense);
    $('advisorStatBudget').textContent = formatRp(summary.budget);
    $('advisorStatRate').textContent = `${summary.savingsRate}%`;
    $('advisorTipsHeading').textContent = health.status === 'good' ? 'Cara Mempertahankan Momentum' : 'Tips Praktis Untukmu';
    $('advisorTipsList').innerHTML = health.tips.map((t) => `<li>${t}</li>`).join('');

    openModal('advisorModal');
    if (health.confetti) spawnConfetti();
    else $('confettiLayer').innerHTML = '';
  }

  /* -------------------------------------------------------------------
     10. EKSPOR CSV & CONTOH DATA
     ------------------------------------------------------------------- */
  function exportMonthlyCsv() {
    const summary = computeMonthSummary(state.selectedYear, state.selectedMonth);
    if (!summary.txs.length) {
      showToast('Tidak ada data untuk diekspor pada bulan ini.', 'warn');
      return;
    }
    const headers = ['Tanggal', 'Jenis', 'Kategori', 'Catatan', 'Dompet', 'Nominal (Rp)'];
    const rows = summary.txs.map((tx) => {
      const jenis = tx.type === 'income' ? 'Pemasukan' : tx.type === 'expense' ? 'Pengeluaran' : 'Transfer';
      const dompet = tx.type === 'transfer' ? `${getWalletName(tx.walletId)} -> ${getWalletName(tx.toWalletId)}` : getWalletName(tx.walletId);
      return [tx.date, jenis, tx.category || 'Transfer', tx.note || '', dompet, tx.amount].map(csvCell).join(',');
    });
    const csvContent = '\uFEFF' + [headers.map(csvCell).join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rekap-keuangan-${state.selectedYear}-${String(state.selectedMonth + 1).padStart(2, '0')}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('File CSV rekap bulanan berhasil diunduh!', 'success');
  }

  async function loadDemoTransactions() {
    if (!state.data.wallets.length) state.data.wallets = createDefaultData().wallets;
    const wCash = state.data.wallets[0].id;
    const wBank = (state.data.wallets[1] || state.data.wallets[0]).id;
    const wEwal = (state.data.wallets[2] || state.data.wallets[0]).id;

    const mkDate = (monthOffset, day) => {
      const d = new Date(state.selectedYear, state.selectedMonth + monthOffset, Math.min(day, 28));
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    };

    const samples = [
      { id: uid('tx'), type: 'income', category: 'Gaji', amount: 6500000, walletId: wBank, date: mkDate(0, 1), note: 'Gaji Bulanan', createdAt: Date.now() - 9000 },
      { id: uid('tx'), type: 'income', category: 'Usaha / Freelance', amount: 1200000, walletId: wEwal, date: mkDate(0, 10), note: 'Proyek Desain Web', createdAt: Date.now() - 8000 },
      { id: uid('tx'), type: 'expense', category: 'Tagihan & Utilitas', amount: 680000, walletId: wBank, date: mkDate(0, 5), note: 'Listrik, Air & Internet', createdAt: Date.now() - 7000 },
      { id: uid('tx'), type: 'expense', category: 'Makan & Minum', amount: 950000, walletId: wEwal, date: mkDate(0, 12), note: 'Belanja dapur & makan siang', createdAt: Date.now() - 6000 },
      { id: uid('tx'), type: 'expense', category: 'Transportasi', amount: 340000, walletId: wCash, date: mkDate(0, 14), note: 'BBM & parkir bulanan', createdAt: Date.now() - 5000 },
      { id: uid('tx'), type: 'expense', category: 'Belanja', amount: 420000, walletId: wEwal, date: mkDate(0, 18), note: 'Perlengkapan rumah', createdAt: Date.now() - 4000 },
      { id: uid('tx'), type: 'transfer', category: 'Transfer', amount: 500000, walletId: wBank, toWalletId: wEwal, date: mkDate(0, 6), note: 'Top up e-wallet', createdAt: Date.now() - 3500 },
      { id: uid('tx'), type: 'income', category: 'Gaji', amount: 6500000, walletId: wBank, date: mkDate(-1, 1), note: 'Gaji Bulan Lalu', createdAt: Date.now() - 3000 },
      { id: uid('tx'), type: 'expense', category: 'Makan & Minum', amount: 1150000, walletId: wCash, date: mkDate(-1, 15), note: 'Kuliner & belanja', createdAt: Date.now() - 2500 },
      { id: uid('tx'), type: 'expense', category: 'Hiburan', amount: 450000, walletId: wEwal, date: mkDate(-1, 20), note: 'Nonton & langganan musik', createdAt: Date.now() - 2000 },
      { id: uid('tx'), type: 'income', category: 'Gaji', amount: 6200000, walletId: wBank, date: mkDate(-2, 1), note: 'Gaji Bulanan', createdAt: Date.now() - 1500 },
      { id: uid('tx'), type: 'expense', category: 'Belanja', amount: 2100000, walletId: wBank, date: mkDate(-2, 11), note: 'Kebutuhan bulanan', createdAt: Date.now() - 1000 }
    ];

    state.data.transactions = [...samples, ...state.data.transactions];
    await persistAllData();
    renderAll();
    showToast('Contoh transaksi berhasil ditambahkan!', 'success');
    if (state.data.settings.autoTips) openAdvisorModal(true);
  }

  /* -------------------------------------------------------------------
     11. EVENT LISTENERS
     ------------------------------------------------------------------- */
  function bindEvents() {
    // Auth tabs
    document.querySelectorAll('.auth-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        const mode = tab.dataset.authTab;
        document.querySelectorAll('.auth-tab').forEach((t) => {
          const active = t.dataset.authTab === mode;
          t.classList.toggle('active', active);
          t.setAttribute('aria-selected', String(active));
        });
        $('loginForm').classList.toggle('hidden', mode !== 'login');
        $('registerForm').classList.toggle('hidden', mode !== 'register');
        $('authError').classList.add('hidden');
      });
    });

    // Toggle lihat password
    document.querySelectorAll('[data-toggle-pass]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const input = $(btn.dataset.togglePass);
        input.type = input.type === 'password' ? 'text' : 'password';
      });
    });

    // Login Form
    $('loginForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      $('authError').classList.add('hidden');
      const email = $('loginEmail').value.trim().toLowerCase();
      const pass = $('loginPassword').value;
      if (!email || !pass) return showAuthError('Mohon isi email dan kata sandi.');

      setLoading(true, 'Sedang masuk...');
      try {
        if (state.mode === 'firebase' && state.fbAuth) {
          await state.fbAuth.signInWithEmailAndPassword(email, pass);
          // onAuthStateChanged akan menangani perpindahan
        } else {
          const accounts = getLocalAccounts();
          const hash = await hashPassword(pass);
          const acc = accounts.find((a) => a.email === email && a.passwordHash === hash);
          if (!acc) throw new Error('Email atau kata sandi salah.');
          state.user = { uid: acc.uid, email: acc.email, displayName: acc.displayName };
          state.data = loadLocalUserData(acc.uid);
          localStorage.setItem(LOCAL_SESSION_KEY, acc.uid);
          enterApp();
          showToast(`Selamat datang kembali, ${acc.displayName}!`, 'success');
        }
      } catch (err) {
        showAuthError(friendlyAuthError(err));
      } finally {
        if (state.mode !== 'firebase') setLoading(false);
        else setLoading(false);
      }
    });

    // Register Form
    $('registerForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      $('authError').classList.add('hidden');
      const name = $('regName').value.trim();
      const email = $('regEmail').value.trim().toLowerCase();
      const pass = $('regPassword').value;
      const budget = Number($('regBudget').value) || 3500000;
      if (!name) return showAuthError('Nama lengkap wajib diisi.');
      if (!email || !email.includes('@')) return showAuthError('Format email tidak valid.');
      if (pass.length < 6) return showAuthError('Kata sandi minimal 6 karakter.');

      setLoading(true, 'Membuat akun baru...');
      try {
        if (state.mode === 'firebase' && state.fbAuth) {
          const cred = await state.fbAuth.createUserWithEmailAndPassword(email, pass);
          await cred.user.updateProfile({ displayName: name });
          state.user = { uid: cred.user.uid, email, displayName: name };
          state.data = await fetchUserDataFromCloud(cred.user, budget);
          enterApp();
          showToast('Akun cloud berhasil dibuat!', 'success');
        } else {
          const accounts = getLocalAccounts();
          if (accounts.some((a) => a.email === email)) throw new Error('Email ini sudah terdaftar. Silakan masuk.');
          const newAcc = {
            uid: uid('u'),
            displayName: name,
            email,
            passwordHash: await hashPassword(pass)
          };
          accounts.push(newAcc);
          saveLocalAccounts(accounts);
          state.user = { uid: newAcc.uid, email, displayName: name };
          state.data = createDefaultData(budget);
          await persistAllData();
          localStorage.setItem(LOCAL_SESSION_KEY, newAcc.uid);
          enterApp();
          showToast(`Akun berhasil dibuat! Halo, ${name}!`, 'success');
        }
      } catch (err) {
        showAuthError(friendlyAuthError(err));
      } finally {
        setLoading(false);
      }
    });

    // Google Sign-In
    $('btnGoogleAuth').addEventListener('click', async () => {
      if (state.mode !== 'firebase' || !state.fbAuth) {
        showAuthError('Login Google aktif otomatis setelah FIREBASE_CONFIG diisi di app.js. Untuk mencoba sekarang, silakan daftar dengan email lokal di atas.');
        return;
      }
      setLoading(true, 'Menghubungkan ke Google...');
      try {
        const provider = new firebase.auth.GoogleAuthProvider();
        await state.fbAuth.signInWithPopup(provider);
      } catch (err) {
        showAuthError(friendlyAuthError(err));
        setLoading(false);
      }
    });

    // Navigation
    document.querySelectorAll('.nav-item, .bottom-nav-item').forEach((btn) => {
      btn.addEventListener('click', () => switchPage(btn.dataset.page));
    });
    document.querySelectorAll('[data-goto]').forEach((btn) => {
      btn.addEventListener('click', () => switchPage(btn.dataset.goto));
    });

    // Period Picker
    $('globalMonthSelect').addEventListener('change', (e) => {
      state.selectedMonth = Number(e.target.value);
      renderAll();
    });
    $('globalYearSelect').addEventListener('change', (e) => {
      state.selectedYear = Number(e.target.value);
      renderAll();
    });

    // Quick Action Buttons
    ['btnQuickAddSide', 'btnQuickAddTop', 'btnAddTxRecap'].forEach((id) => {
      $(id).addEventListener('click', () => openTxModal(null));
    });
    ['btnOpenTipsSide', 'btnOpenTipsTop', 'btnOpenTipsDash', 'btnOpenTipsProfile'].forEach((id) => {
      $(id).addEventListener('click', () => openAdvisorModal(false));
    });
    ['btnOpenTransferModal', 'btnOpenTransferDash'].forEach((id) => {
      $(id).addEventListener('click', openTransferModal);
    });
    $('btnAddWallet').addEventListener('click', () => openWalletModal(null));
    $('btnExportCsv').addEventListener('click', exportMonthlyCsv);
    $('advisorActionBtn').addEventListener('click', () => {
      closeModal('advisorModal');
      switchPage('recap');
    });

    // Logout
    ['btnLogoutSide', 'btnLogoutProfile'].forEach((id) => {
      $(id).addEventListener('click', () => {
        openConfirm('Keluar dari Akun?', 'Sesi aktif akan ditutup. Data akunmu tetap tersimpan dengan aman.', async () => {
          if (state.mode === 'firebase' && state.fbAuth) {
            await state.fbAuth.signOut();
          } else {
            localStorage.removeItem(LOCAL_SESSION_KEY);
            state.user = null;
            state.lastAdvisorSignature = null;
            showAuthView();
          }
          showToast('Berhasil keluar dari akun.');
        });
      });
    });

    // Close modals
    document.querySelectorAll('[data-close-modal]').forEach((el) => {
      el.addEventListener('click', () => closeModal(el.dataset.closeModal));
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal:not(.hidden)').forEach((m) => m.classList.add('hidden'));
      }
    });

    // Confirm modal Yes
    $('confirmYesBtn').addEventListener('click', async () => {
      const cb = state.confirmCallback;
      state.confirmCallback = null;
      closeModal('confirmModal');
      if (typeof cb === 'function') await cb();
    });

    // Tx modal segment buttons & amount preview
    document.querySelectorAll('.segment-btn').forEach((btn) => {
      btn.addEventListener('click', () => setTxModalType(btn.dataset.txType));
    });
    $('txAmountInput').addEventListener('input', (e) => {
      $('txAmountPreview').textContent = formatRp(Number(e.target.value) || 0);
    });
    $('trAmountInput').addEventListener('input', (e) => {
      $('trAmountPreview').textContent = formatRp(Number(e.target.value) || 0);
    });

    // Submit Transaksi
    $('txForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = $('txIdInput').value;
      const amount = Number($('txAmountInput').value);
      const date = $('txDateInput').value;
      const walletId = $('txWalletInput').value;
      const category = $('txCategoryInput').value;
      const note = $('txNoteInput').value.trim();

      if (!amount || amount <= 0) return showToast('Nominal transaksi harus lebih dari 0.', 'error');
      if (!date) return showToast('Tanggal wajib dipilih.', 'error');

      if (id) {
        const idx = state.data.transactions.findIndex((t) => t.id === id);
        if (idx !== -1) {
          state.data.transactions[idx] = {
            ...state.data.transactions[idx],
            type: state.txModalType,
            amount,
            date,
            walletId,
            category,
            note: note || category
          };
        }
        showToast('Transaksi berhasil diperbarui!', 'success');
      } else {
        state.data.transactions.push({
          id: uid('tx'),
          type: state.txModalType,
          amount,
          date,
          walletId,
          category,
          note: note || category,
          createdAt: Date.now()
        });
        showToast('Transaksi berhasil dicatat!', 'success');
      }

      // Sinkronkan filter bulan ke tanggal transaksi yang baru dicatat
      const [y, m] = date.split('-').map(Number);
      if (y && m) {
        state.selectedYear = y;
        state.selectedMonth = m - 1;
        $('globalYearSelect').value = state.selectedYear;
        $('globalMonthSelect').value = state.selectedMonth;
      }

      await persistAllData();
      closeModal('txModal');
      renderAll();

      // Cek apakah kondisi berubah menuju boros/hemat untuk pop-up tips
      if (state.data.settings.autoTips && !id) {
        const summary = computeMonthSummary(state.selectedYear, state.selectedMonth);
        const health = evaluateFinancialHealth(summary);
        const sig = `${state.selectedYear}-${state.selectedMonth}-${health.status}-${Math.floor(summary.budgetPct / 10)}`;
        if (state.lastAdvisorSignature !== sig && (health.status === 'danger' || (state.txModalType === 'income' && health.confetti) || (health.status === 'warn' && summary.budgetPct >= 85))) {
          state.lastAdvisorSignature = sig;
          setTimeout(() => openAdvisorModal(true), 280);
        }
      }
    });

    // Wallet color picker delegation
    $('walletColorPicker').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-wallet-color]');
      if (!btn) return;
      state.selectedWalletColor = btn.dataset.walletColor;
      renderWalletColorSwatches();
    });

    // Submit Dompet
    $('walletForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = $('walletIdInput').value;
      const name = $('walletNameInput').value.trim();
      const type = $('walletTypeInput').value;
      const initialBalance = Number($('walletInitialInput').value) || 0;
      if (!name) return showToast('Nama dompet tidak boleh kosong.', 'error');

      if (id) {
        const idx = state.data.wallets.findIndex((w) => w.id === id);
        if (idx !== -1) {
          state.data.wallets[idx] = { ...state.data.wallets[idx], name, type, initialBalance, color: state.selectedWalletColor };
        }
        showToast('Dompet diperbarui!', 'success');
      } else {
        state.data.wallets.push({ id: uid('w'), name, type, initialBalance, color: state.selectedWalletColor });
        showToast('Dompet baru berhasil ditambahkan!', 'success');
      }
      await persistAllData();
      closeModal('walletModal');
      renderAll();
    });

    // Submit Transfer
    $('transferForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fromId = $('trFromWallet').value;
      const toId = $('trToWallet').value;
      const amount = Number($('trAmountInput').value);
      const date = $('trDateInput').value;
      const note = $('trNoteInput').value.trim();
      if (fromId === toId) return showToast('Dompet asal dan tujuan harus berbeda.', 'error');
      if (!amount || amount <= 0) return showToast('Nominal transfer harus lebih dari 0.', 'error');

      state.data.transactions.push({
        id: uid('tr'),
        type: 'transfer',
        walletId: fromId,
        toWalletId: toId,
        category: 'Transfer',
        amount,
        date,
        note: note || 'Transfer antar dompet',
        createdAt: Date.now()
      });
      await persistAllData();
      closeModal('transferModal');
      renderAll();
      showToast('Transfer antar dompet berhasil dicatat!', 'success');
    });

    // Delegation edit/delete dompet & transaksi
    document.body.addEventListener('click', (e) => {
      const editW = e.target.closest('[data-edit-wallet]');
      if (editW) {
        const w = state.data.wallets.find((item) => item.id === editW.dataset.editWallet);
        if (w) openWalletModal(w);
        return;
      }
      const delW = e.target.closest('[data-delete-wallet]');
      if (delW) {
        if (state.data.wallets.length <= 1) return showToast('Minimal harus ada 1 dompet aktif.', 'warn');
        const wid = delW.dataset.deleteWallet;
        openConfirm('Hapus Dompet?', 'Riwayat transaksi yang mengacu ke dompet ini akan tetap ada namun tampil sebagai "Dompet Terhapus".', async () => {
          state.data.wallets = state.data.wallets.filter((w) => w.id !== wid);
          await persistAllData();
          renderAll();
          showToast('Dompet berhasil dihapus.');
        });
        return;
      }
      const editTx = e.target.closest('[data-edit-tx]');
      if (editTx) {
        const tx = state.data.transactions.find((t) => t.id === editTx.dataset.editTx);
        if (tx) openTxModal(tx);
        return;
      }
      const delTx = e.target.closest('[data-delete-tx]');
      if (delTx) {
        const tid = delTx.dataset.deleteTx;
        openConfirm('Hapus Transaksi?', 'Tindakan ini tidak dapat dibatalkan.', async () => {
          state.data.transactions = state.data.transactions.filter((t) => t.id !== tid);
          await persistAllData();
          renderAll();
          showToast('Transaksi telah dihapus.');
        });
      }
    });

    // Filter Rekap
    ['recapSearch', 'recapFilterType', 'recapFilterCategory'].forEach((id) => {
      $(id).addEventListener('input', () => renderRecapTable(computeMonthSummary(state.selectedYear, state.selectedMonth).txs));
      $(id).addEventListener('change', () => renderRecapTable(computeMonthSummary(state.selectedYear, state.selectedMonth).txs));
    });

    // Form Profil & Target
    $('profileForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const newName = $('profNameInput').value.trim();
      const budget = Number($('profBudgetInput').value);
      const targetPct = Number($('profSavingsTargetInput').value);
      const autoTips = $('profAutoTipsInput').checked;

      if (!newName) return showToast('Nama tampilan tidak boleh kosong.', 'error');
      if (budget < 0 || Number.isNaN(budget)) return showToast('Batas pengeluaran tidak valid.', 'error');
      if (targetPct < 1 || targetPct > 90) return showToast('Target rasio tabungan harus antara 1% - 90%.', 'error');

      state.user.displayName = newName;
      state.data.settings = { monthlyBudget: budget, savingsTargetPct: targetPct, autoTips };

      if (state.mode === 'local') {
        const accounts = getLocalAccounts();
        const idx = accounts.findIndex((a) => a.uid === state.user.uid);
        if (idx !== -1) {
          accounts[idx].displayName = newName;
          saveLocalAccounts(accounts);
        }
      } else if (state.fbAuth?.currentUser) {
        try { await state.fbAuth.currentUser.updateProfile({ displayName: newName }); } catch (_) { /* ignore */ }
      }

      await persistAllData();
      updateUserLabels();
      renderAll();
      showToast('Profil & target keuangan disimpan!', 'success');
    });

    // Demo Data & Reset
    $('btnLoadDemoData').addEventListener('click', () => {
      openConfirm('Muat Contoh Transaksi?', 'Beberapa transaksi contoh untuk 3 bulan terakhir akan ditambahkan ke akunmu untuk mencoba grafik dan tips.', loadDemoTransactions);
    });

    $('btnResetUserData').addEventListener('click', () => {
      openConfirm('Reset Semua Transaksi?', 'Seluruh catatan pemasukan, pengeluaran, dan transfer akun ini akan dihapus permanen. Dompet tetap disimpan.', async () => {
        state.data.transactions = [];
        state.lastAdvisorSignature = null;
        await persistAllData();
        renderAll();
        showToast('Seluruh transaksi berhasil direset.');
      });
    });
  }

  function showAuthError(msg) {
    const el = $('authError');
    el.textContent = msg;
    el.classList.remove('hidden');
  }

  function friendlyAuthError(err) {
    const code = err?.code || '';
    if (code === 'auth/email-already-in-use') return 'Email ini sudah terdaftar. Silakan masuk.';
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') return 'Email atau kata sandi tidak sesuai.';
    if (code === 'auth/weak-password') return 'Kata sandi terlalu lemah (minimal 6 karakter).';
    if (code === 'auth/popup-closed-by-user') return 'Jendela login Google ditutup sebelum selesai.';
    return err?.message || 'Terjadi kesalahan. Silakan coba lagi.';
  }

  /* -------------------------------------------------------------------
     12. INISIALISASI
     ------------------------------------------------------------------- */
  bindEvents();
  initBackend();
})();
