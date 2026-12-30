
(function () {
  'use strict';

  const header = document.getElementById('siteHeader');
  const navToggle = document.getElementById('navToggle');
  const mobileDrawer = document.getElementById('mobileDrawer');
  const toastEl = document.getElementById('landingToast');
  let toastTimer = null;

  /* -------------------------------------------------------------------
     1. PENYESUAIAN TAUTAN /member-area UNTUK MODE file:// LOKAL
     ------------------------------------------------------------------- */
  if (window.location.protocol === 'file:') {
    document.querySelectorAll('a[data-member-link]').forEach((link) => {
      const raw = link.getAttribute('href') || '/member-area';
      // Contoh: "/member-area?tab=register" -> "./member-area/index.html?tab=register"
      //         "/member-area#wallets"      -> "./member-area/index.html#wallets"
      const suffix = raw.replace(/^\/member-area\/?/, '');
      link.setAttribute('href', './member-area/index.html' + suffix);
    });
  }

  /* -------------------------------------------------------------------
     2. TOAST & SALIN HASHTAG SEKSI
     ------------------------------------------------------------------- */
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
  }

  document.querySelectorAll('[data-copy-hash]').forEach((pill) => {
    pill.addEventListener('click', (e) => {
      const hash = pill.getAttribute('data-copy-hash');
      if (!hash) return;
      const target = document.querySelector(hash);
      if (target) {
        e.preventDefault();
        history.replaceState(null, '', hash);
        target.scrollIntoView({ behavior: 'smooth' });
      }
      const fullUrl = window.location.href.split('#')[0] + hash;
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(fullUrl).then(
          () => showToast(`Tautan seksi ${hash} disalin!`),
          () => showToast(`Menuju seksi ${hash}`)
        );
      } else {
        showToast(`Menuju seksi ${hash}`);
      }
    });
  });

  /* -------------------------------------------------------------------
     3. HEADER SCROLL & DRAWER MOBILE
     ------------------------------------------------------------------- */
  window.addEventListener('scroll', () => {
    header.classList.toggle('scrolled', window.scrollY > 12);
  }, { passive: true });

  navToggle.addEventListener('click', () => {
    const isHidden = mobileDrawer.classList.toggle('hidden');
    navToggle.setAttribute('aria-expanded', String(!isHidden));
  });

  document.querySelectorAll('[data-drawer-link]').forEach((a) => {
    a.addEventListener('click', () => {
      mobileDrawer.classList.add('hidden');
      navToggle.setAttribute('aria-expanded', 'false');
    });
  });

  /* -------------------------------------------------------------------
     4. ACTIVE NAV HASHTAG TRACKER (SCROLL SPY)
     ------------------------------------------------------------------- */
  const trackedSections = ['beranda', 'fitur', 'cara-kerja', 'dompet', 'tips-pintar', 'pratinjau', 'faq', 'mulai']
    .map((id) => document.getElementById(id))
    .filter(Boolean);
  const navLinks = Array.from(document.querySelectorAll('.nav-links a[data-nav-link]'));

  if ('IntersectionObserver' in window) {
    const spy = new IntersectionObserver((entries) => {
      const visible = entries
        .filter((en) => en.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!visible) return;
      const id = visible.target.id;
      navLinks.forEach((a) => a.classList.toggle('active', a.dataset.navLink === id));
    }, { rootMargin: '-28% 0px -56% 0px', threshold: [0.1, 0.35, 0.6] });
    trackedSections.forEach((sec) => spy.observe(sec));

    // Animasi reveal elemen saat masuk viewport
    const revealObs = new IntersectionObserver((entries, obs) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add('in-view');
          obs.unobserve(en.target);
        }
      });
    }, { threshold: 0.14 });
    document.querySelectorAll('.reveal').forEach((el) => revealObs.observe(el));
  } else {
    document.querySelectorAll('.reveal').forEach((el) => el.classList.add('in-view'));
  }

  /* -------------------------------------------------------------------
     5. SIMULATOR POP-UP TIPS PINTAR (BOROS / WASPADA / MENABUNG)
     ------------------------------------------------------------------- */
  const SALARY = 6500000;
  const BUDGET = 3500000;
  const TARGET_PCT = 20;

  const simCard = document.getElementById('simAdvisorCard');
  const simBadge = document.getElementById('simBadge');
  const simTitle = document.getElementById('simTitle');
  const simSubtitle = document.getElementById('simSubtitle');
  const simSpent = document.getElementById('simSpent');
  const simBudget = document.getElementById('simBudget');
  const simRate = document.getElementById('simRate');
  const simTipsList = document.getElementById('simTipsList');
  const simSlider = document.getElementById('simExpenseSlider');
  const simSliderVal = document.getElementById('simSliderValue');
  const tipTabs = Array.from(document.querySelectorAll('.tips-tab'));

  function formatRp(num) {
    const abs = Math.abs(Math.round(Number(num) || 0));
    return (num < 0 ? '-' : '') + 'Rp ' + abs.toLocaleString('id-ID');
  }

  function updateSimulator(expense) {
    const net = SALARY - expense;
    const rate = Math.round((net / SALARY) * 100);
    const budgetPct = Math.round((expense / BUDGET) * 100);

    simSliderVal.textContent = formatRp(expense);
    simSpent.textContent = formatRp(expense);
    simBudget.textContent = formatRp(BUDGET);
    simRate.textContent = `${rate}%`;

    let mode = 'saver';
    if (expense > SALARY || expense > BUDGET) {
      mode = 'danger';
      const isDeficit = expense > SALARY;
      const gap = isDeficit
        ? `pengeluaran melebihi gaji sebesar ${formatRp(expense - SALARY)}`
        : `pengeluaran melewati batas anggaran sebesar ${formatRp(expense - BUDGET)}`;
      simCard.className = 'sim-advisor-card is-danger';
      simBadge.textContent = 'Pengingat Ramah • Otomatis';
      simTitle.textContent = 'Pelan-pelan ya! Mulai boros nih';
      simSubtitle.textContent = `Di bulan ini, ${gap}. Belum terlambat untuk mengerem di sisa hari.`;
      simTipsList.innerHTML = [
        '<strong>Makan &amp; Minum</strong>: Batasi jajan kopi/delivery maksimal 2–3 kali seminggu dan coba meal prep sederhana.',
        'Terapkan mode <strong>hemat ketat</strong> untuk belanja keinginan sampai awal bulan berikutnya.',
        'Sisihkan nominal tabungan di awal gajian (<em>pay yourself first</em>) agar kas tetap aman.'
      ].map((t) => `<li>${t}</li>`).join('');
    } else if (budgetPct >= 75 || rate < TARGET_PCT) {
      mode = 'warn';
      simCard.className = 'sim-advisor-card is-warn';
      simBadge.textContent = 'Pengingat Dini • Otomatis';
      simTitle.textContent = 'Hampir sampai batas nih!';
      simSubtitle.textContent = `Pengeluaranmu sudah menyentuh ${budgetPct}% dari batas bulanan. Yuk jaga ritme supaya tetap aman.`;
      simTipsList.innerHTML = [
        `Sisa batas anggaran yang aman dipakai: <strong>${formatRp(Math.max(0, BUDGET - expense))}</strong>.`,
        'Tunda transaksi konsumtif yang masih bisa menunggu bulan depan.',
        'Cek ulang pos terbesar di halaman <strong>Rekap Bulanan</strong> untuk memangkas kebocoran kecil.'
      ].map((t) => `<li>${t}</li>`).join('');
    } else {
      mode = 'saver';
      simCard.className = 'sim-advisor-card is-good';
      simBadge.textContent = 'Apresiasi & Pujian • Otomatis';
      simTitle.textContent = 'Mantap banget! Kamu hemat & disiplin';
      simSubtitle.textContent = `Rasio tabunganmu mencapai ${rate}% (melampaui target ${TARGET_PCT}%) dengan surplus ${formatRp(net)}. Pertahankan!`;
      simTipsList.innerHTML = [
        'Pindahkan sebagian surplus ke dompet <strong>Tabungan / Dana Darurat</strong> agar tidak terpakai tanpa sengaja.',
        `Pengeluaranmu terkendali di <strong>${budgetPct}%</strong> dari batas bulanan.`,
        'Kebiasaan ini sangat bagus untuk mencapai tujuan finansial jangka panjangmu!'
      ].map((t) => `<li>${t}</li>`).join('');
    }

    tipTabs.forEach((t) => {
      const active = t.dataset.tipMode === mode;
      t.classList.toggle('active', active);
      t.setAttribute('aria-selected', String(active));
    });
  }

  tipTabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      const presets = { saver: 1920000, warn: 3000000, danger: 4120000 };
      const val = presets[btn.dataset.tipMode] || 1920000;
      simSlider.value = val;
      updateSimulator(val);
    });
  });

  simSlider.addEventListener('input', (e) => {
    updateSimulator(Number(e.target.value));
  });

  /* -------------------------------------------------------------------
     6. PRATINJAU 4 HALAMAN /member-area
     ------------------------------------------------------------------- */
  const PREVIEWS = {
    dashboard: {
      route: '/member-area#dashboard',
      title: 'Dashboard Ringkasan Arus Kas',
      desc: 'Lihat total saldo semua dompet, pemasukan, pengeluaran, selisih bersih bulan aktif, progres batas pengeluaran, dua grafik utama, serta lima transaksi terbaru dalam satu layar.',
      bullets: [
        'Filter bulan & tahun global di header atas',
        'Tombol cepat catat transaksi, transfer saldo & cek tips',
        'Grafik arus kas & doughnut kategori pengeluaran'
      ],
      visual: `
        <div class="pv-row"><span>Total Saldo Gabungan</span><strong class="text-income">Rp 8.450.000</strong></div>
        <div class="pv-row"><span>Pemasukan Bulan Ini</span><strong>Rp 6.500.000</strong></div>
        <div class="pv-row"><span>Pengeluaran Bulan Ini</span><strong class="text-expense">Rp 2.390.000</strong></div>
        <div class="pv-bar-wrap">
          <div class="pv-bar-label"><span>Batas Anggaran Terpakai</span><span>68%</span></div>
          <div class="pv-bar"><span style="width:68%;background:#10b981"></span></div>
        </div>`
    },
    wallets: {
      route: '/member-area#wallets',
      title: 'Saldo & Manajemen Multi-Dompet',
      desc: 'Atur dompet tunai, rekening bank, e-wallet, maupun tabungan investasi lengkap dengan pilihan warna kartu, transfer antar dompet, dan grafik distribusi saldo.',
      bullets: [
        'Tambah, edit, atau hapus dompet dengan saldo awal fleksibel',
        'Transfer antar dompet tanpa mengganggu arus kas bulanan',
        'Riwayat transfer tercatat rapi di panel terpisah'
      ],
      visual: `
        <div class="pv-row"><span>Tunai • Dompet Harian</span><strong>Rp 450.000</strong></div>
        <div class="pv-row"><span>Bank • Tabungan Utama</span><strong>Rp 6.800.000</strong></div>
        <div class="pv-row"><span>E-Wallet • Dompet Digital</span><strong>Rp 1.200.000</strong></div>
        <div class="pv-row"><span>Transfer: Bank &rarr; E-Wallet</span><strong>Rp 500.000</strong></div>`
    },
    recap: {
      route: '/member-area#recap',
      title: 'Rekap Keuangan Bulanan & Ekspor CSV',
      desc: 'Analisis penuh periode pilihanmu lengkap dengan tren 6 bulan terakhir, peringkat kategori pengeluaran terbesar, insight otomatis, pencarian tabel, edit/hapus, dan ekspor CSV.',
      bullets: [
        'Perbandingan naik/turun dibanding bulan sebelumnya',
        'Pencarian catatan, filter jenis & filter kategori',
        'Unduh file CSV ber-BOM UTF-8 yang rapi di Excel'
      ],
      visual: `
        <div class="pv-bar-wrap">
          <div class="pv-bar-label"><span>Makan &amp; Minum</span><span>40%</span></div>
          <div class="pv-bar"><span style="width:40%;background:#ea580c"></span></div>
        </div>
        <div class="pv-bar-wrap">
          <div class="pv-bar-label"><span>Tagihan &amp; Utilitas</span><span>28%</span></div>
          <div class="pv-bar"><span style="width:28%;background:#ca8a04"></span></div>
        </div>
        <div class="pv-bar-wrap">
          <div class="pv-bar-label"><span>Belanja</span><span>18%</span></div>
          <div class="pv-bar"><span style="width:18%;background:#db2777"></span></div>
        </div>
        <div class="pv-bar-wrap">
          <div class="pv-bar-label"><span>Transportasi</span><span>14%</span></div>
          <div class="pv-bar"><span style="width:14%;background:#0284c7"></span></div>
        </div>`
    },
    profile: {
      route: '/member-area#profile',
      title: 'Profil, Target Anggaran & Lencana',
      desc: 'Sesuaikan nama tampilan, batas maksimal pengeluaran bulanan, target rasio tabungan (%), tombol aktif/nonaktif pop-up tips otomatis, serta kumpulkan 6 lencana kebiasaan sehat.',
      bullets: [
        'Toggle pop-up tips otomatis sesuai preferensimu',
        'Tombol Muat Contoh Transaksi untuk langsung uji grafik',
        '6 lencana pencapaian seperti Juara Menabung & Bebas Defisit'
      ],
      visual: `
        <div class="pv-row"><span>Batas Pengeluaran</span><strong>Rp 3.500.000 / bln</strong></div>
        <div class="pv-row"><span>Target Rasio Tabungan</span><strong class="text-income">20%</strong></div>
        <div class="pv-row"><span>Pop-up Tips Otomatis</span><strong class="text-income">Aktif</strong></div>
        <div class="pv-row"><span>Lencana Terbuka</span><strong>4 dari 6 Lencana</strong></div>`
    }
  };

  const prevTabs = Array.from(document.querySelectorAll('.preview-tab'));
  const prevRouteBadge = document.getElementById('prevRouteBadge');
  const prevTitle = document.getElementById('prevTitle');
  const prevDesc = document.getElementById('prevDesc');
  const prevBullets = document.getElementById('prevBullets');
  const prevVisual = document.getElementById('prevVisual');
  const prevCtaLink = document.getElementById('prevCtaLink');

  function renderPreview(key) {
    const data = PREVIEWS[key] || PREVIEWS.dashboard;
    prevRouteBadge.textContent = data.route;
    prevTitle.textContent = data.title;
    prevDesc.textContent = data.desc;
    prevBullets.innerHTML = data.bullets.map((b) => `<li>${b}</li>`).join('');
    prevVisual.innerHTML = data.visual;
    prevCtaLink.setAttribute(
      'href',
      window.location.protocol === 'file:'
        ? `./member-area/index.html#${key}`
        : data.route
    );
    prevTabs.forEach((t) => {
      const active = t.dataset.preview === key;
      t.classList.toggle('active', active);
      t.setAttribute('aria-selected', String(active));
    });
  }

  prevTabs.forEach((t) => t.addEventListener('click', () => renderPreview(t.dataset.preview)));
  renderPreview('dashboard');

  /* -------------------------------------------------------------------
     7. FAQ ACCORDION
     ------------------------------------------------------------------- */
  document.querySelectorAll('.faq-q').forEach((btn) => {
    btn.addEventListener('click', () => {
      const expanded = btn.getAttribute('aria-expanded') === 'true';
      document.querySelectorAll('.faq-q').forEach((other) => {
        other.setAttribute('aria-expanded', 'false');
        other.nextElementSibling.classList.add('hidden');
      });
      if (!expanded) {
        btn.setAttribute('aria-expanded', 'true');
        btn.nextElementSibling.classList.remove('hidden');
      }
    });
  });

  // Inisialisasi awal simulator
  updateSimulator(Number(simSlider.value));
})();
