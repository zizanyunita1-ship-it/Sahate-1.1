/* ==========================================================================
   SAHATE — router, app shell, navigation, global bindings
   ========================================================================== */
window.SAHATE = window.SAHATE || {};

(function (S) {
  'use strict';

  const U = S.ui;
  const ROLE_LABEL = { pasien: 'Pasien', kader: 'Kader Kesehatan', perawat: 'Perawat' };
  const PATIENT_ONLY = ['obat', 'selfmanagement', 'skrining'];
  const STAFF_ONLY = ['pasien', 'followup', 'laporan'];
  const NURSE_ONLY = ['asuhan'];

  function isTrialMode() {
    if (S.runtime && typeof S.runtime.isTrial === 'boolean') return S.runtime.isTrial;
    const cfg = window.SAHATE_CONFIG || window.SAHATE_GAS || {};
    return String(cfg.environment || cfg.environmentMode || '').toLowerCase() === 'trial';
  }

  S.isTrialMode = isTrialMode;
  S.modeBanner = function () {
    return isTrialMode()
      ? '<div class="trial-mode-banner" role="status"><span>' + U.icon('alert-triangle') + '</span><strong>MODE UJI COBA</strong><span>Data hanya untuk pengujian dan tidak masuk ke dashboard produksi.</span></div>'
      : '';
  };

  function scrollTop() {
    const root = document.getElementById('sahate-root');
    if (root) root.scrollTop = 0;
    else window.scrollTo(0, 0);
  }

  /* ------------------------------------------------------------------------
   * Navigation configuration
   * ---------------------------------------------------------------------- */
  function navConfig(user) {
    if (user.role === 'pasien') {
      return [
        { label: 'Menu Utama', items: [
          { key: 'dashboard', href: '#/app/dashboard', icon: 'home', label: 'Dashboard' },
          { key: 'monitoring', href: '#/app/monitoring', icon: 'activity', label: 'Monitoring TD' },
          { key: 'skrining', href: '#/app/skrining', icon: 'clipboard-check', label: 'Skrining' },
          { key: 'obat', href: '#/app/obat', icon: 'pill', label: 'Obat & Kepatuhan' },
          { key: 'selfmanagement', href: '#/app/selfmanagement', icon: 'list-checks', label: 'Self-Management' },
          { key: 'edukasi', href: '#/app/edukasi', icon: 'book-open', label: 'Edukasi Kesehatan' }
        ] },
        { label: 'Akun', items: [
          { key: 'kesehatan', href: '#/app/kesehatan', icon: 'heart-pulse', label: 'Data Kesehatan' },
          { key: 'profil', href: '#/app/profil', icon: 'user', label: 'Profil Saya' },
          { key: 'notifikasi', href: '#/app/notifikasi', icon: 'bell', label: 'Notifikasi', badge: true }
        ] }
      ];
    }
    const items = [
      { key: 'dashboard', href: '#/app/dashboard', icon: 'home', label: 'Dashboard' },
      { key: 'pasien', href: '#/app/pasien', icon: 'users', label: 'Pasien Binaan' },
      { key: 'monitoring', href: '#/app/monitoring', icon: 'activity', label: 'Monitoring TD' }
    ];
    if (user.role === 'perawat') {
      items.push({ key: 'asuhan', href: '#/app/asuhan', icon: 'file-text', label: 'Asuhan Keperawatan' });
    }
    items.push({ key: 'followup', href: '#/app/followup', icon: 'clipboard-list', label: 'Tindak Lanjut' });
    items.push({ key: 'edukasi', href: '#/app/edukasi', icon: 'book-open', label: 'Edukasi Kesehatan' });
    items.push({ key: 'laporan', href: '#/app/laporan', icon: 'chart-line', label: 'Laporan' });
    items.push({ key: 'notifikasi', href: '#/app/notifikasi', icon: 'bell', label: 'Notifikasi', badge: true });

    return [
      { label: user.role === 'perawat' ? 'Asuhan & Pemantauan' : 'Pemantauan Komunitas', items: items },
      { label: 'Akun', items: [
        { key: 'kesehatan', href: '#/app/kesehatan', icon: 'heart-pulse', label: 'Data Kesehatan' },
        { key: 'akun', href: '#/app/akun', icon: 'shield', label: 'Akun Saya' }
      ] }
    ];
  }

  function bottomNav(user) {
    if (user.role === 'pasien') {
      return [
        { key: 'dashboard', href: '#/app/dashboard', icon: 'home', label: 'Beranda' },
        { key: 'monitoring', href: '#/app/monitoring', icon: 'activity', label: 'Monitoring' },
        { key: 'skrining', href: '#/app/skrining', icon: 'clipboard-check', label: 'Skrining' },
        { key: 'edukasi', href: '#/app/edukasi', icon: 'book-open', label: 'Edukasi' }
      ];
    }
    const list = [
      { key: 'dashboard', href: '#/app/dashboard', icon: 'home', label: 'Beranda' },
      { key: 'pasien', href: '#/app/pasien', icon: 'users', label: 'Pasien' },
      { key: 'monitoring', href: '#/app/monitoring', icon: 'activity', label: 'Monitoring' }
    ];
    list.push(user.role === 'perawat'
      ? { key: 'asuhan', href: '#/app/asuhan', icon: 'file-text', label: 'Asuhan' }
      : { key: 'followup', href: '#/app/followup', icon: 'clipboard-list', label: 'Tindak Lanjut' });
    return list;
  }

  function navHtml(user, opts) {
    opts = opts || {};
    const notifCount = S.store.notificationsFor(user).length;
    return navConfig(user).map(function (group) {
      return '<div class="nav-label">' + group.label + '</div>' +
        group.items.map(function (item) {
          const badge = item.badge && notifCount ? '<span class="nav-badge">' + (notifCount > 9 ? '9+' : notifCount) + '</span>' : '';
          return '<a href="' + item.href + '" data-nav="' + item.key + '">' + U.icon(item.icon) + '<span>' + item.label + '</span>' + badge + '</a>';
        }).join('');
    }).join('');
  }

  /* ------------------------------------------------------------------------
   * App shell
   * ---------------------------------------------------------------------- */
  function shellHtml(user, page, section) {
    const notifCount = S.store.notificationsFor(user).length;
    const profileHref = user.role === 'pasien' ? '#/app/profil' : '#/app/akun';
    const initials = S.initials(user.name);
    const roleLabel = ROLE_LABEL[user.role] || 'Pengguna';
    const musicOn = U.music.isPlaying();

    const connButton = S.sync
      ? '<button type="button" class="sidebar-conn" data-open-conn>' + U.icon('database') + '<span>Koneksi Database</span></button>'
      : '';
    const sidebar = '<aside class="sidebar">' +
      '<a class="sidebar-brand" href="#/app/dashboard"><img src="assets/logo.png" alt="Logo SAHATE"><div><strong>SAHATE</strong><span>Sadar Hipertensi</span></div></a>' +
      '<nav class="side-nav">' + navHtml(user) + '</nav>' +
      '<div class="sidebar-foot">' + connButton + '<div class="sidebar-sep"></div>' +
        '<div class="sidebar-user">' + U.avatar(user.name) +
          '<div class="grow" style="min-width:0"><div class="u-name">' + S.esc(user.name) + '</div><div class="u-role">' + roleLabel + '</div></div>' +
          '<button type="button" class="icon-btn" data-action="logout" aria-label="Keluar" title="Keluar">' + U.icon('log-out') + '</button>' +
        '</div>' +
      '</div>' +
    '</aside>';

    const topbar = '<header class="topbar">' +
      '<button type="button" class="icon-btn menu-toggle" data-drawer-toggle aria-label="Buka menu">' + U.icon('menu') + '</button>' +
      '<div class="topbar-title"><h1>' + S.esc(page.title || 'SAHATE') + '</h1><p>' + S.esc(page.subtitle || '') + '</p></div>' +
      '<div class="topbar-actions">' +
        (S.sync && S.sync.isPreview && S.sync.isPreview() ? '<button type="button" class="preview-pill" data-open-conn title="Mode Preview — klik untuk menghubungkan database">Preview</button>' : '') +
        '<button type="button" class="icon-btn js-music' + (musicOn ? ' active' : '') + '" aria-pressed="' + (musicOn ? 'true' : 'false') + '" aria-label="' + (musicOn ? 'Matikan lagu SAHATE' : 'Putar lagu SAHATE') + '" title="' + (musicOn ? 'Matikan lagu SAHATE' : 'Putar lagu SAHATE') + '">' + U.icon('music') + '</button>' +
        '<a class="icon-btn notif-btn" href="#/app/notifikasi" aria-label="Notifikasi" title="Notifikasi">' + U.icon('bell') +
          (notifCount ? '<span class="dot-count">' + (notifCount > 9 ? '9+' : notifCount) + '</span>' : '') + '</a>' +
        '<a href="' + profileHref + '" aria-label="Akun saya" title="Akun saya"><span class="avatar">' + S.esc(initials) + '</span></a>' +
      '</div>' +
    '</header>';

    const bottom = '<nav class="bottom-nav" aria-label="Navigasi utama">' +
      bottomNav(user).map(function (item) {
        return '<a href="' + item.href + '" data-nav="' + item.key + '">' + U.icon(item.icon) + '<span>' + item.label + '</span></a>';
      }).join('') +
      '<button type="button" data-drawer-toggle aria-label="Menu lainnya">' + U.icon('menu') + '<span>Menu</span></button>' +
    '</nav>';

    const drawer = '<div class="nav-drawer-overlay" data-drawer-close></div>' +
      '<aside class="nav-drawer" id="nav-drawer" aria-label="Menu aplikasi">' +
        '<div class="drawer-head">' + U.avatar(user.name) +
          '<div><h3>' + S.esc(user.name) + '</h3><p>' + roleLabel + '</p></div>' +
          '<button type="button" class="icon-btn" data-drawer-close aria-label="Tutup menu">' + U.icon('x') + '</button>' +
        '</div>' +
        '<nav class="drawer-nav">' + navHtml(user) + '</nav>' +
        '<div class="drawer-foot">' +
          (S.sync ? '<button type="button" class="btn btn-outline btn-block" data-open-conn>' + U.icon('database') + 'Koneksi Database</button>' : '') +
          '<button type="button" class="btn btn-outline btn-block" data-action="logout">' + U.icon('log-out') + 'Keluar</button>' +
        '</div>' +
      '</aside>';

    return S.modeBanner() + '<div class="app-shell">' + sidebar +
      '<div class="app-main">' + topbar +
        '<main class="page" id="page-content">' + page.content + '</main>' +
      '</div>' + bottom + drawer +
    '</div>';
  }

  function markActiveNav(section) {
    const map = {
      dashboard: 'dashboard', monitoring: 'monitoring', skrining: 'skrining', obat: 'obat',
      selfmanagement: 'selfmanagement', edukasi: 'edukasi', notifikasi: 'notifikasi',
      profil: 'profil', akun: 'akun', kesehatan: 'kesehatan', pasien: 'pasien',
      followup: 'followup', asuhan: 'asuhan', laporan: 'laporan'
    };
    const key = map[section] || section;
    document.querySelectorAll('[data-nav]').forEach(function (link) {
      link.classList.toggle('active', link.getAttribute('data-nav') === key);
    });
  }

  /* ------------------------------------------------------------------------
   * Routing
   * ---------------------------------------------------------------------- */
  function parseHash() {
    const raw = String(location.hash || '').replace(/^#\/?/, '');
    const parts = raw.split('?');
    const segments = parts[0].split('/').filter(Boolean).map(function (s) {
      try { return decodeURIComponent(s); } catch (e) { return s; }
    });
    const query = {};
    (parts[1] || '').split('&').filter(Boolean).forEach(function (pair) {
      const kv = pair.split('=');
      query[decodeURIComponent(kv[0] || '')] = decodeURIComponent((kv[1] || '').replace(/\+/g, ' '));
    });
    return { segments: segments, query: query };
  }

  function notFoundPage() {
    return {
      title: 'Halaman tidak ditemukan',
      subtitle: '',
      content: '<div class="empty" style="padding:60px 20px">' + U.icBox('search', '', 'lg') +
        '<h3>Halaman tidak ditemukan</h3><p>Tautan yang Anda buka tidak tersedia atau sudah berubah.</p>' +
        '<a class="btn btn-primary" href="#/app/dashboard">Kembali ke Dashboard</a></div>'
    };
  }

  function redirectTo(hash) {
    if (location.hash === hash) { render(); return; }
    location.hash = hash;
  }

  function resolvePage(user, segments, query) {
    const section = segments[0] || 'dashboard';

    if (user.role === 'pasien' && STAFF_ONLY.indexOf(section) >= 0) {
      U.toast('Halaman tersebut hanya tersedia untuk kader dan perawat.', 'info');
      redirectTo('#/app/dashboard');
      return null;
    }
    if (user.role !== 'pasien' && PATIENT_ONLY.indexOf(section) >= 0) {
      U.toast('Halaman tersebut khusus untuk pasien.', 'info');
      redirectTo('#/app/dashboard');
      return null;
    }
    if (section === 'asuhan' && user.role !== 'perawat') {
      U.toast('Dokumentasi asuhan hanya dapat diakses perawat.', 'info');
      redirectTo('#/app/dashboard');
      return null;
    }

    switch (section) {
      case 'dashboard':
        return user.role === 'pasien' ? S.pages.patientDashboard({}, user) : S.pages.staffDashboard({}, user);

      case 'profil':
        return user.role === 'pasien' ? S.pages.profile({}, user) : S.pages.account({}, user);

      case 'akun':
        return user.role === 'pasien' ? S.pages.profile({}, user) : S.pages.account({}, user);

      case 'kesehatan':
        return S.pages.health({}, user);

      case 'monitoring':
        return S.pages.monitoring({}, user);

      case 'obat':
        return S.pages.medicines({}, user);

      case 'selfmanagement':
        return S.pages.selfManagement({}, user);

      case 'skrining':
        if (segments[1] === 'ambil' && segments[2] && segments[3]) {
          return S.pages.screeningQuiz({ type: segments[2], phase: segments[3] }, user);
        }
        if (segments[1] === 'hasil' && segments[2]) {
          return S.pages.screeningResult({ id: segments[2] }, user);
        }
        return S.pages.screening({}, user);

      case 'edukasi':
        if (segments[1] === 'artikel' && segments[2]) {
          return S.pages.article({ slug: segments[2] }, user);
        }
        return S.pages.education({ tab: query.tab || '' }, user);

      case 'notifikasi':
        return S.pages.notifications({}, user);

      case 'pasien':
        if (segments[1]) {
          return S.pages.patientDetail({ id: segments[1], tab: query.tab || 'ringkasan' }, user);
        }
        return S.pages.patients({}, user);

      case 'followup':
        return S.pages.followup({}, user);

      case 'asuhan':
        return S.pages.nursing({}, user);

      case 'laporan':
        return S.pages.reports({}, user);

      default:
        return notFoundPage();
    }
  }

  /* ------------------------------------------------------------------------
   * Render
   * ---------------------------------------------------------------------- */
  let rendering = false;

  function render() {
    if (rendering) return;
    rendering = true;
    try {
      U.runCleanups();
      U.closeModal(true);

      const parsed = parseHash();
      const segments = parsed.segments;
      const query = parsed.query;
      const app = document.getElementById('app');
      const user = S.store.currentUser();

      if (!segments.length) {
        redirectTo(user ? '#/app/dashboard' : '#/landing');
        rendering = false;
        return;
      }

      if (segments[0] === 'landing') {
        const page = S.pages.landing();
        app.innerHTML = S.modeBanner() + page.html;
        document.title = 'SAHATE — Sadar Hipertensi dan Hidup Sehat';
        if (page.mount) page.mount();
        U.music.update();
        scrollTop();
        rendering = false;
        return;
      }

      if (segments[0] === 'login') {
        const role = segments[1] && S.CONST.ROLES[segments[1]] ? segments[1] : 'pasien';
        if (user) {
          redirectTo('#/app/dashboard');
          rendering = false;
          return;
        }
        const page = S.pages.login({ role: role, username: query.u || '' });
        app.innerHTML = S.modeBanner() + page.html;
        document.title = page.title + ' · SAHATE';
        if (page.mount) page.mount();
        U.music.update();
        scrollTop();
        rendering = false;
        return;
      }

      if (segments[0] === 'register') {
        const role = segments[1] && S.CONST.ROLES[segments[1]] ? segments[1] : 'pasien';
        if (user) {
          redirectTo('#/app/dashboard');
          rendering = false;
          return;
        }
        const page = S.pages.register({ role: role });
        app.innerHTML = S.modeBanner() + page.html;
        document.title = page.title + ' · SAHATE';
        if (page.mount) page.mount();
        U.music.update();
        scrollTop();
        rendering = false;
        return;
      }

      if (segments[0] !== 'app') {
        app.innerHTML = S.modeBanner() + '<div class="page">' + notFoundPage().content + '</div>';
        document.title = 'Halaman tidak ditemukan · SAHATE';
        rendering = false;
        return;
      }

      if (!user) {
        U.toast('Silakan masuk terlebih dahulu.', 'info');
        redirectTo('#/login/pasien');
        rendering = false;
        return;
      }

      const appSegments = segments.slice(1);
      const page = resolvePage(user, appSegments, query);
      if (!page) { rendering = false; return; }

      const section = appSegments[0] || 'dashboard';
      if (!page.content) { redirectTo('#/app/dashboard'); rendering = false; return; }

      app.innerHTML = shellHtml(user, page, section);
      const content = document.getElementById('page-content');
      if (content) content.innerHTML = page.content;
      document.title = (page.title || 'SAHATE') + ' · SAHATE';
      markActiveNav(section);
      U.music.update();
      if (page.mount) {
        try { page.mount(); } catch (err) {
          console.error('Mount error on ' + section, err);
          U.toast('Terjadi kesalahan saat memuat halaman. Silakan coba lagi.', 'error');
        }
      }
      closeDrawer();
      scrollTop();
    } finally {
      rendering = false;
    }
  }

  S.reload = function () { render(); };

  /* ------------------------------------------------------------------------
   * Drawer helpers
   * ---------------------------------------------------------------------- */
  function closeDrawer() {
    const drawer = document.getElementById('nav-drawer');
    const overlay = document.querySelector('.nav-drawer-overlay');
    if (drawer) drawer.classList.remove('open');
    if (overlay) overlay.classList.remove('open');
    document.body.classList.remove('drawer-open');
  }

  function openDrawer() {
    const drawer = document.getElementById('nav-drawer');
    const overlay = document.querySelector('.nav-drawer-overlay');
    if (drawer) drawer.classList.add('open');
    if (overlay) overlay.classList.add('open');
    document.body.classList.add('drawer-open');
  }

  /* ------------------------------------------------------------------------
   * Global bindings (once)
   * ---------------------------------------------------------------------- */
  document.addEventListener('click', function (e) {
    const logout = e.target.closest('[data-action="logout"]');
    if (logout) {
      e.preventDefault();
      S.store.logout();
      closeDrawer();
      U.toast('Anda telah keluar dari SAHATE.', 'info');
      location.hash = '#/landing';
      return;
    }

    const drawerToggle = e.target.closest('[data-drawer-toggle]');
    if (drawerToggle) {
      e.preventDefault();
      const drawer = document.getElementById('nav-drawer');
      if (drawer && drawer.classList.contains('open')) closeDrawer();
      else openDrawer();
      return;
    }

    const drawerClose = e.target.closest('[data-drawer-close]');
    if (drawerClose) {
      e.preventDefault();
      closeDrawer();
      return;
    }

    const musicBtn = e.target.closest('.js-music');
    if (musicBtn) {
      e.preventDefault();
      U.music.toggle();
      return;
    }

    const activeLink = e.target.closest('[data-set-active]');
    if (activeLink) {
      S.store.setActivePatientId(activeLink.getAttribute('data-set-active'));
    }
  });

  document.addEventListener('change', function (e) {
    const picker = e.target.closest('[data-patient-picker]');
    if (picker) {
      S.store.setActivePatientId(picker.value);
      U.toast('Pasien aktif: ' + (picker.options[picker.selectedIndex] || {}).text + '.', 'info');
      render();
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeDrawer();
  });

  window.addEventListener('hashchange', render);

  /* ------------------------------------------------------------------------
   * Boot
   * ---------------------------------------------------------------------- */
  function boot() {
    const user = S.store.currentUser();
    if (!location.hash) {
      try { history.replaceState(null, '', (user ? '#/app/dashboard' : '#/landing')); }
      catch (e) { location.hash = user ? '#/app/dashboard' : '#/landing'; }
    }
    render();
    U.music.autoStart();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

})(window.SAHATE);
