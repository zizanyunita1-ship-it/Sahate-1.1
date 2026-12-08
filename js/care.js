/* ==========================================================================
   SAHATE — staff dashboard, patient management, patient detail, account
   ========================================================================== */
window.SAHATE = window.SAHATE || {};
window.SAHATE.pages = window.SAHATE.pages || {};

(function (S) {
  'use strict';

  const U = S.ui;
  const H = S.ui.helpers;
  const ROLE_LABEL = { kader: 'Kader Kesehatan', perawat: 'Perawat' };

  function greeting() {
    const h = new Date().getHours();
    if (h < 11) return 'Selamat pagi';
    if (h < 15) return 'Selamat siang';
    if (h < 18) return 'Selamat sore';
    return 'Selamat malam';
  }

  function staffName(user) {
    return String(user.name || '').replace(/^Ns\.\s*/, '').split(' ')[0];
  }

  function riskRank(cls) {
    if (!cls) return 3;
    if (cls.tone === 'red') return 0;
    if (cls.tone === 'amber') return 1;
    if (cls.tone === 'blue') return 2;
    return 2;
  }

  function toneOf(cls) {
    if (!cls) return 'gray';
    return cls.tone === 'blue' ? 'navy' : cls.tone;
  }

  function patientEntries(user) {
    return S.store.scopePatients(user).map(function (p) {
      const latest = S.store.latestReading(p.id);
      const activity = S.store.activityFor ? S.store.activityFor(p.id) : null;
      return { p: p, latest: latest, activity: activity, cls: latest ? S.store.classify(latest.systolic, latest.diastolic) : null };
    }).sort(function (a, b) {
      const r = riskRank(a.cls) - riskRank(b.cls);
      if (r !== 0) return r;
      return (b.latest ? b.latest.date + b.latest.time : '').localeCompare(a.latest ? a.latest.date + a.latest.time : '');
    });
  }

  function isMine(user, patientId) {
    return S.store.scopePatients(user).some(function (p) { return p.id === patientId; });
  }

  function emptyStaffPage(user, title, subtitle) {
    return H.pageHead(user.role === 'perawat' ? 'stethoscope' : 'users', ROLE_LABEL[user.role] || 'Petugas', title, subtitle || '') +
      U.empty('user-plus', 'Belum ada pasien binaan',
        'Tambahkan pasien terlebih dahulu untuk mulai memantau tekanan darah, tindak lanjut, dan asuhan.',
        '<button type="button" class="btn btn-primary" data-action="add-patient">' + U.icon('plus') + 'Tambah Pasien</button>');
  }

  function bindStaffRefresh() {
    const btn = document.getElementById('refresh-staff-data');
    if (!btn || !S.sync || !S.sync.refresh) return;
    btn.addEventListener('click', function () {
      btn.disabled = true;
      btn.innerHTML = U.icon('refresh') + 'Memuat…';
      S.sync.refresh().then(function () {
        U.toast('Data pasien terbaru berhasil dimuat.', 'success');
      }).catch(function () {
        U.toast('Data pasien gagal dimuat. Periksa koneksi database.', 'error');
      }).finally(function () {
        btn.disabled = false;
        btn.innerHTML = U.icon('refresh') + 'Segarkan data';
      });
    });
  }

  /* ========================================================================
   * STAFF DASHBOARD
   * ====================================================================== */
  S.pages.staffDashboard = function (params, user) {
    const isNurse = user.role === 'perawat';
    const entries = patientEntries(user);
    if (!entries.length) {
      return {
        title: 'Dashboard', subtitle: isNurse ? 'Ringkasan asuhan keperawatan' : 'Ringkasan pasien binaan',
        content: emptyStaffPage(user, 'Dashboard ' + (ROLE_LABEL[user.role] || ''))
      };
    }

    const ids = {};
    entries.forEach(function (e) { ids[e.p.id] = true; });
    const red = entries.filter(function (e) { return e.cls && e.cls.tone === 'red'; });
    const amber = entries.filter(function (e) { return e.cls && e.cls.tone === 'amber'; });
    const noData = entries.filter(function (e) { return !e.latest; });
    const pending = S.store.followupsFor().filter(function (f) { return f.status === 'pending' && ids[f.patientId]; });
    const myNursing = isNurse ? S.store.nursingFor().filter(function (n) { return ids[n.patientId]; }) : [];
    const activeNursing = myNursing.filter(function (n) { return n.status !== 'Selesai'; });
    const doneNursing = myNursing.filter(function (n) { return n.status === 'Selesai'; });
    const notifs = S.store.notificationsFor(user);
    const highNotifs = notifs.filter(function (n) { return n.severity === 'high'; }).length;

    const welcome = '<section class="welcome-card">' +
      '<div class="welcome-copy">' +
        '<span class="eyebrow">' + U.icon(isNurse ? 'stethoscope' : 'users') + 'Dashboard ' + (ROLE_LABEL[user.role] || '') + '</span>' +
        '<h2>' + greeting() + ', ' + S.esc(staffName(user)) + ' 👋</h2>' +
        '<p>' + (isNurse
          ? 'Pantau tanda vital, kelola dokumentasi asuhan keperawatan, dan pastikan tindak lanjut pasien berjalan.'
          : 'Pantau kondisi pasien binaan, catat kunjungan komunitas, dan dampingi pasien mengelola hipertensi.') + '</p>' +
        '<div class="hero-actions">' +
          '<button type="button" class="btn btn-white btn-sm" data-action="add-patient">' + U.icon('plus') + 'Tambah Pasien</button>' +
          '<a class="btn btn-outline-white btn-sm" href="#/app/monitoring">' + U.icon('activity') + 'Catat Tekanan Darah</a>' +
        '</div>' +
      '</div>' +
      '<div class="bp-hero' + (red.length ? ' alert' : '') + '">' +
        '<div class="label">' + (isNurse ? 'Asuhan aktif' : 'Pasien perlu perhatian') + '</div>' +
        '<div class="value">' + (isNurse ? activeNursing.length : red.length) + '<small>' + (isNurse ? 'asuhan' : 'pasien') + '</small></div>' +
        '<div class="meta">' + (isNurse
          ? doneNursing.length + ' asuhan selesai · ' + myNursing.length + ' total'
          : red.length + ' TD tinggi · ' + amber.length + ' perlu pemantauan') + '</div>' +
        '<span class="badge badge-white">' + U.icon(red.length ? 'alert-triangle' : 'circle-check', 'icon-sm') + (red.length ? 'Perlu tindak lanjut' : 'Terkendali') + '</span>' +
      '</div>' +
    '</section>';

    let banner = '';
    if (red.length) {
      banner = '<div class="alert-banner">' + U.icBox('siren', 'red') +
        '<div><strong>' + red.length + ' pasien dengan tekanan darah tinggi</strong><p>' + red.slice(0, 3).map(function (e) { return S.esc(e.p.name) + ' (' + e.latest.systolic + '/' + e.latest.diastolic + ')'; }).join(', ') +
        (red.length > 3 ? ', dan ' + (red.length - 3) + ' lainnya' : '') + '. Segera tindak lanjuti sesuai kewenangan.</p></div>' +
        '<a class="btn btn-red btn-sm" href="#/app/pasien">Lihat pasien</a></div>';
    } else if (pending.length) {
      banner = '<div class="alert-banner warn">' + U.icBox('calendar-x', 'amber') +
        '<div><strong>' + pending.length + ' kunjungan belum diselesaikan</strong><p>Lengkapi hasil kunjungan agar catatan tindak lanjut pasien tetap mutakhir.</p></div>' +
        '<a class="btn btn-soft btn-sm" href="#/app/followup">Buka tindak lanjut</a></div>';
    }

    const stats = '<div class="stat-grid">' +
      '<a class="stat-card" href="#/app/pasien"><div class="stat-top"><span class="stat-label">Total Pasien</span>' + U.icBox('users', '', 'sm') + '</div>' +
        '<div class="stat-value">' + entries.length + ' <small>pasien</small></div><div class="stat-hint">' + new Set(entries.map(function (e) { return e.p.region || '—'; })).size + ' wilayah binaan</div></a>' +
      '<a class="stat-card" href="#/app/pasien"><div class="stat-top"><span class="stat-label">TD Tinggi</span>' + U.icBox('heart-pulse', 'red', 'sm') + '</div>' +
        '<div class="stat-value text-red">' + red.length + ' <small>pasien</small></div><div class="stat-hint">TD ≥140/90 mmHg</div></a>' +
      '<a class="stat-card" href="#/app/followup"><div class="stat-top"><span class="stat-label">Kunjungan Pending</span>' + U.icBox('calendar-x', 'amber', 'sm') + '</div>' +
        '<div class="stat-value">' + pending.length + '</div><div class="stat-hint">Belum diselesaikan</div></a>' +
      (isNurse
        ? '<a class="stat-card" href="#/app/asuhan"><div class="stat-top"><span class="stat-label">Asuhan Aktif</span>' + U.icBox('clipboard-list', 'green', 'sm') + '</div>' +
          '<div class="stat-value">' + activeNursing.length + '</div><div class="stat-hint">Dokumentasi dalam proses</div></a>'
        : '<a class="stat-card" href="#/app/notifikasi"><div class="stat-top"><span class="stat-label">Notifikasi</span>' + U.icBox('bell', highNotifs ? 'red' : 'green', 'sm') + '</div>' +
          '<div class="stat-value">' + notifs.length + '</div><div class="stat-hint">' + (highNotifs ? highNotifs + ' prioritas tinggi' : 'Tidak ada prioritas tinggi') + '</div></a>') +
    '</div>';

    const quick = '<div class="quick-grid">' +
      '<button type="button" class="quick-action" data-action="add-patient" style="text-align:left;width:100%">' + U.icBox('user-plus', '') + '<span>Tambah Pasien<small>Daftarkan pasien baru</small></span></button>' +
      '<a class="quick-action" href="#/app/monitoring">' + U.icBox('activity', 'red') + '<span>Monitoring TD<small>Catat tanda vital</small></span></a>' +
      '<a class="quick-action" href="#/app/followup">' + U.icBox('clipboard-list', 'green') + '<span>Tindak Lanjut<small>Kunjungan komunitas</small></span></a>' +
      '<a class="quick-action" href="#/app/laporan">' + U.icBox('chart-line', 'amber') + '<span>Laporan<small>Rekap &amp; unduh CSV</small></span></a>' +
    '</div>';

    const watchRows = entries.slice(0, 6).map(function (e) {
      const l = e.latest;
      return '<a class="list-row" href="#/app/pasien/' + e.p.id + '">' + U.avatar(e.p.name) +
        '<div class="grow"><strong>' + S.esc(e.p.name) + '</strong><p>' + S.esc(S.ageLabel(e.p.age)) + ' · ' + S.esc(e.p.region || 'Wilayah belum diisi') + '</p></div>' +
        '<div class="trailing">' +
          (l ? '<b class="' + (e.cls.tone === 'red' ? 'text-red' : '') + '" style="font-family:var(--font-display)">' + l.systolic + '/' + l.diastolic + '</b>' + U.badge(e.cls.label, toneOf(e.cls)) : U.badge('Belum ada data', 'gray')) +
          U.icon('chevron-right', 'icon-sm') +
        '</div></a>';
    }).join('');

    const watchList = '<div class="card"><div class="card-head"><div><h2>Pasien Prioritas</h2><p>Berdasarkan tekanan darah terakhir</p></div>' +
      '<a class="link-btn" href="#/app/pasien">Semua pasien ' + U.icon('arrow-right', 'icon-sm') + '</a></div>' +
      '<div class="card-body"><div class="list-stack">' + watchRows + '</div></div></div>';

    const pendingList = pending.length ? pending.slice(0, 4).map(function (f) {
      const p = S.store.getPatient(f.patientId) || { name: 'Pasien' };
      return '<a class="list-row" href="#/app/followup">' + U.icBox('calendar-x', 'amber', 'sm') +
        '<div class="grow"><strong>' + S.esc(p.name) + '</strong><p>' + S.fmtDate(f.date) + ' · ' + S.esc((f.plans || []).join(', ') || 'Kunjungan') + '</p></div>' +
        '<span class="badge badge-amber">Belum selesai</span></a>';
    }).join('') : '<p class="muted small">Tidak ada kunjungan yang menunggu penyelesaian.</p>';

    const followCard = '<div class="card"><div class="card-head"><div><h2>Tindak Lanjut Terbaru</h2><p>' + pending.length + ' kunjungan belum selesai</p></div>' +
      '<a class="link-btn" href="#/app/followup">Kelola ' + U.icon('arrow-right', 'icon-sm') + '</a></div><div class="card-body"><div class="list-stack">' + pendingList + '</div></div></div>';

    const nursingCard = isNurse ? '<div class="card"><div class="card-head"><div><h2>Rencana Asuhan</h2><p>Dokumentasi yang perlu diperbarui</p></div>' +
      '<a class="link-btn" href="#/app/asuhan">Buka ' + U.icon('arrow-right', 'icon-sm') + '</a></div><div class="card-body">' +
      (activeNursing.length ? '<div class="list-stack">' + activeNursing.slice(0, 3).map(function (n) {
        const p = S.store.getPatient(n.patientId) || { name: 'Pasien' };
        return '<a class="list-row" href="#/app/asuhan">' + U.icBox('clipboard-list', 'green', 'sm') +
          '<div class="grow"><strong>' + S.esc(p.name) + '</strong><p style="max-width:330px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + S.esc((n.diagnosis || '').split(';')[0]) + '</p></div>' +
          U.statusBadge(n.status) + '</a>';
      }).join('') + '</div>' : '<p class="muted small">Tidak ada asuhan yang masih aktif.</p>') +
      '</div></div>' : '';

    const coverage = entries.length ? Math.round(((entries.length - noData.length) / entries.length) * 100) : 0;
    const coverageCard = '<div class="card"><div class="card-body"><div class="ring-card">' +
      U.progressRing(coverage, { size: 94, stroke: 8, tone: coverage >= 80 ? 'green' : coverage >= 50 ? 'amber' : 'red', label: 'terpantau' }) +
      '<div class="ring-copy"><strong>Cakupan pemantauan</strong><p>' + (entries.length - noData.length) + ' dari ' + entries.length + ' pasien memiliki data tekanan darah.</p>' +
      (noData.length ? '<a class="btn btn-soft btn-sm" href="#/app/monitoring">Catat pengukuran</a>' : '<a class="btn btn-soft btn-sm" href="#/app/laporan">Lihat laporan</a>') + '</div></div></div></div>';

    const activityEntries = entries.filter(function (e) { return e.activity && e.activity.lastActivityAt; }).sort(function (a, b) {
      return String(b.activity.lastActivityAt).localeCompare(String(a.activity.lastActivityAt));
    });
    const activityRows = activityEntries.slice(0, 6).map(function (e) {
      const a = e.activity;
      const status = a.status === 'online' ? 'Sudah login' : 'Menunggu verifikasi';
      return '<a class="list-row" href="#/app/pasien/' + e.p.id + '">' + U.avatar(e.p.name) +
        '<div class="grow"><strong>' + S.esc(e.p.name) + '</strong><p>' + S.esc(a.lastEventLabel || 'Aktivitas pasien') + ' · ' + S.esc(S.fmtDateTime(a.lastActivityAt)) + '</p></div>' +
        '<span class="badge badge-' + (a.status === 'online' ? 'green' : 'amber') + '">' + status + '</span>' + U.icon('chevron-right', 'icon-sm') + '</a>';
    }).join('');
    const activityCard = '<div class="card"><div class="card-head"><div><h2>Aktivitas Pasien Terbaru</h2><p>' + activityEntries.length + ' pasien sudah login atau mengirim data</p></div>' +
      '<a class="link-btn" href="#/app/pasien">Kelola semua ' + U.icon('arrow-right', 'icon-sm') + '</a></div><div class="card-body"><div class="list-stack">' +
      (activityRows || '<p class="muted small">Belum ada aktivitas pasien yang tersinkron.</p>') + '</div></div></div>';

    return {
      title: 'Dashboard',
      subtitle: greeting() + ', ' + user.name,
      content: welcome + banner + '<div class="mt-3">' + stats + '</div>' +
        '<div class="mt-3">' + quick + '</div>' +
        '<div class="mt-3">' + activityCard + '</div>' +
        '<div class="dashboard-grid mt-3"><div class="dash-stack">' + watchList + '</div>' +
        '<div class="dash-stack">' + followCard + nursingCard + coverageCard + '</div></div>',
       mount: function () { bindAddPatient(user); bindStaffRefresh(); }
    };
  };

  /* ========================================================================
   * PATIENT MANAGEMENT
   * ====================================================================== */
  function patientCard(p) {
    const latest = S.store.latestReading(p.id);
    const cls = latest ? S.store.classify(latest.systolic, latest.diastolic) : null;
    const lastFollow = S.store.followupsFor(p.id)[0];
    const h = S.store.healthFor(p.id);
    const bmi = h.weight && h.height ? h.weight / Math.pow(h.height / 100, 2) : null;
    const activity = S.store.activityFor ? S.store.activityFor(p.id) : null;
    const activityText = activity && activity.lastActivityAt ? S.fmtDateTime(activity.lastActivityAt) : 'Belum ada aktivitas';
    const activityStatus = activity ? (activity.status === 'online' ? 'Sudah login' : 'Menunggu verifikasi') : 'Belum masuk';
    return '<article class="patient-card" data-patient-card data-activity="' + S.esc(activity && activity.lastActivityAt || '') + '" data-search="' + S.esc((p.name + ' ' + (p.region || '') + ' ' + (p.gender || '')).toLowerCase()) + '">' +
      '<div class="pc-head">' + U.avatar(p.name) +
        '<div class="pc-info"><h3>' + S.esc(p.name) + '</h3><div class="pc-sub">' + S.esc(S.ageLabel(p.age)) + ' · ' + S.esc(p.gender || '—') + ' · ' + S.esc(p.region || 'Wilayah belum diisi') + '</div></div>' +
        (cls ? U.badge(cls.label, toneOf(cls)) : U.badge('Belum ada TD', 'gray')) +
      '</div>' +
      '<div class="pc-stats">' +
        '<div class="pc-stat"><div class="k">Tekanan Darah</div><div class="v">' + (latest ? latest.systolic + '/' + latest.diastolic + ' <small style="font-size:.62rem;color:var(--muted)">mmHg</small>' : '—') + '</div></div>' +
        '<div class="pc-stat"><div class="k">BMI</div><div class="v">' + (bmi ? bmi.toFixed(1) : '—') + '</div></div>' +
      '</div>' +
      '<div class="small muted mt-2">' + U.icon('calendar', 'icon-sm') + ' ' + (lastFollow ? 'Kunjungan terakhir ' + S.fmtDate(lastFollow.date) : 'Belum ada kunjungan') + '</div>' +
      '<div class="small mt-2"><span class="badge badge-' + (activity ? (activity.status === 'online' ? 'green' : 'amber') : 'gray') + '">' + activityStatus + '</span> <span class="muted">' + S.esc(activityText) + '</span></div>' +
      '<div class="pc-actions">' +
        '<a class="btn btn-soft btn-sm" href="#/app/pasien/' + p.id + '">' + U.icon('user') + 'Detail</a>' +
        '<a class="btn btn-outline btn-sm" href="#/app/monitoring" data-set-active="' + p.id + '">' + U.icon('activity') + 'Monitoring</a>' +
      '</div></article>';
  }

  S.pages.patients = function (params, user) {
    const patients = S.store.scopePatients(user);
    const entries = patientEntries(user);
    const alerts = entries.filter(function (e) { return e.cls && e.cls.tone === 'red'; }).length;
    const noData = entries.filter(function (e) { return !e.latest; }).length;

    const head = H.pageHead('users', 'Manajemen Pasien', 'Pasien Binaan',
      'Kelola data pasien, pantau tekanan darah, dan buka riwayat kunjungan.',
       '<div class="row"><button type="button" class="btn btn-outline" id="refresh-staff-data">' + U.icon('refresh') + 'Segarkan data</button><button type="button" class="btn btn-primary" data-action="add-patient">' + U.icon('plus') + 'Tambah Pasien</button></div>');

    if (!patients.length) {
      return { title: 'Pasien', subtitle: 'Manajemen pasien binaan', content: emptyStaffPage(user, 'Pasien Binaan', 'Belum ada pasien yang terdaftar dalam binaan Anda.'), mount: function () { bindAddPatient(user); bindStaffRefresh(); } };
    }

    const stats = '<div class="stat-grid">' +
      '<div class="stat-card"><div class="stat-top"><span class="stat-label">Total Pasien</span>' + U.icBox('users', '', 'sm') + '</div><div class="stat-value">' + patients.length + '</div><div class="stat-hint">Terdaftar dalam binaan</div></div>' +
      '<div class="stat-card"><div class="stat-top"><span class="stat-label">TD Tinggi</span>' + U.icBox('heart-pulse', 'red', 'sm') + '</div><div class="stat-value text-red">' + alerts + '</div><div class="stat-hint">Perlu perhatian</div></div>' +
      '<div class="stat-card"><div class="stat-top"><span class="stat-label">Belum Ada TD</span>' + U.icBox('gauge', 'amber', 'sm') + '</div><div class="stat-value">' + noData + '</div><div class="stat-hint">Ajak lakukan pengukuran</div></div>' +
      '<div class="stat-card"><div class="stat-top"><span class="stat-label">Wilayah</span>' + U.icBox('map-pin', 'green', 'sm') + '</div><div class="stat-value">' + new Set(patients.map(function (p) { return p.region || '—'; })).size + '</div><div class="stat-hint">Kelurahan binaan</div></div>' +
    '</div>';

      const toolbar = '<div class="patient-toolbar">' +
      '<div class="inline-search">' + U.icon('search') + '<input class="input" type="search" id="patient-search" placeholder="Cari nama, wilayah, atau jenis kelamin…" aria-label="Cari pasien"></div>' +
      '<select class="select" id="patient-status-filter" aria-label="Filter status pasien"><option value="all">Semua status</option><option value="active">Sudah login</option><option value="pending">Menunggu verifikasi</option><option value="latest">Aktivitas terbaru</option><option value="none">Belum masuk</option></select>' +
      '<span class="badge badge-navy" id="patient-count">' + patients.length + ' pasien</span>' +
    '</div>';

    const grid = '<div class="patient-grid" id="patient-grid">' + patients.map(patientCard).join('') + '</div>' +
      '<div class="empty" id="patient-empty" style="display:none">' + U.icBox('search', '', 'lg') + '<h3>Pasien tidak ditemukan</h3><p>Coba gunakan kata kunci lain.</p></div>';

    function mount() {
      bindAddPatient(user);
      bindStaffRefresh();
      const input = document.getElementById('patient-search');
      const cards = Array.prototype.slice.call(document.querySelectorAll('[data-patient-card]'));
      const count = document.getElementById('patient-count');
      const empty = document.getElementById('patient-empty');
      const statusFilter = document.getElementById('patient-status-filter');
      function applyFilters() {
          const q = input ? input.value.trim().toLowerCase() : '';
          const status = statusFilter ? statusFilter.value : 'all';
          if (status === 'latest') {
            cards.sort(function (a, b) { return (b.getAttribute('data-activity') || '').localeCompare(a.getAttribute('data-activity') || ''); }).forEach(function (card) { document.getElementById('patient-grid').appendChild(card); });
          }
          let shown = 0;
          cards.forEach(function (card) {
            const hitText = !q || (card.getAttribute('data-search') || '').indexOf(q) >= 0;
            const badge = card.querySelector('.badge');
            const cardText = card.textContent || '';
            const hitStatus = status === 'all' ||
              (status === 'active' && cardText.indexOf('Sudah login') >= 0) ||
              (status === 'pending' && cardText.indexOf('Menunggu verifikasi') >= 0) ||
              (status === 'latest' && !!card.getAttribute('data-activity')) ||
              (status === 'none' && cardText.indexOf('Belum masuk') >= 0);
            const hit = hitText && hitStatus;
            card.style.display = hit ? '' : 'none';
            if (hit) shown++;
          });
          count.textContent = shown + ' pasien';
          empty.style.display = shown ? 'none' : '';
      }
      if (input) {
        input.addEventListener('input', applyFilters);
      }
      if (statusFilter) statusFilter.addEventListener('change', applyFilters);
    }

    return {
      title: 'Pasien',
      subtitle: 'Manajemen pasien binaan',
      content: head + stats + '<div class="mt-3">' + toolbar + grid + '</div>',
      mount: mount
    };
  };

  /* ------------------------------------------------------------------------
   * Add / edit patient modal
   * ---------------------------------------------------------------------- */
  function patientFormHtml(p) {
    p = p || {};
    return '<form id="patient-form" class="grid gap-sm" novalidate>' +
      '<div id="patient-form-error" class="auth-alert" role="alert"></div>' +
      '<div class="form-grid">' +
        '<div class="field span-2"><label for="pat-name">Nama Lengkap <span class="req">*</span></label><input class="input" id="pat-name" type="text" value="' + S.esc(p.name || '') + '" placeholder="Nama pasien" required></div>' +
        '<div class="field"><label for="pat-birth">Tanggal Lahir</label><input class="input" id="pat-birth" type="date" value="' + S.esc(p.birthDate || '') + '" max="' + S.today() + '"></div>' +
        '<div class="field"><label for="pat-age">Usia</label><input class="input" id="pat-age" type="number" min="1" max="120" value="' + (p.age || '') + '" placeholder="Contoh: 58"></div>' +
        '<div class="field span-2"><label for="pat-nik">NIK</label><input class="input" id="pat-nik" type="text" inputmode="numeric" maxlength="16" value="' + S.esc(p.nik || '') + '" placeholder="16 digit sesuai KTP"><span class="hint">Nomor Induk Kependudukan, opsional.</span></div>' +
        '<div class="field"><label for="pat-region">Wilayah (Kelurahan)</label><input class="input" id="pat-region" type="text" value="' + S.esc(p.region || '') + '" placeholder="Contoh: Sukajadi"></div>' +
        '<div class="field"><label>Jenis Kelamin</label>' + U.optionPills('pat_gender', S.CONST.GENDERS, p.gender || '') + '</div>' +
        '<div class="field"><label for="pat-phone">Nomor Telepon</label><input class="input" id="pat-phone" type="tel" value="' + S.esc(p.phone || '') + '" placeholder="0812-xxxx-xxxx"></div>' +
        '<div class="field span-2"><label for="pat-duration">Lama Menderita Hipertensi</label><select class="select" id="pat-duration">' + H.optionList(S.CONST.HYPERTENSION_DURATIONS, p.duration || '') + '</select></div>' +
      '</div>' +
    '</form>';
  }

  function openPatientModal(user, patient) {
    const editing = !!patient;
    U.modal({
      title: editing ? 'Edit Data Pasien' : 'Tambah Pasien',
      subtitle: editing ? 'Perbarui data identitas pasien.' : 'Daftarkan pasien baru ke dalam binaan Anda.',
      size: 'md',
      body: patientFormHtml(patient),
      footer: '<button type="button" class="btn btn-outline" data-modal-close>Batal</button>' +
        '<button type="submit" form="patient-form" class="btn btn-primary">' + U.icon('check') + (editing ? 'Simpan Perubahan' : 'Simpan Pasien') + '</button>',
      onMount: function (dialog, close) {
        const form = dialog.querySelector('#patient-form');
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          const name = dialog.querySelector('#pat-name').value.trim();
          if (!name) {
            const al = dialog.querySelector('#patient-form-error');
            al.innerHTML = U.icon('alert-circle') + '<span>Nama pasien wajib diisi.</span>';
            al.classList.add('show');
            return;
          }
          const data = {
            name: name,
            birthDate: dialog.querySelector('#pat-birth').value || null,
            age: Number(dialog.querySelector('#pat-age').value) || null,
            nik: dialog.querySelector('#pat-nik').value.trim() || null,
            region: dialog.querySelector('#pat-region').value.trim(),
            gender: (dialog.querySelector('input[name="pat_gender"]:checked') || {}).value || null,
            phone: dialog.querySelector('#pat-phone').value.trim(),
            duration: dialog.querySelector('#pat-duration').value || null
          };
          if (data.birthDate) data.age = S.store.ageFromBirth(data.birthDate) || data.age;
          if (editing) {
            const result = S.store.updatePatient(patient.id, data);
            if (!result.ok) { U.toast(result.error, 'error'); return; }
            close();
            U.toast('Data pasien berhasil diperbarui.', 'success');
            S.reload();
          } else {
            const result = S.store.addPatient(data, user.name);
            if (!result.ok) { U.toast(result.error, 'error'); return; }
            S.store.setActivePatientId(result.patient.id);
            close();
            U.toast('Pasien ' + result.patient.name + ' berhasil ditambahkan.', 'success');
            location.hash = '#/app/pasien/' + result.patient.id;
          }
        });
      }
    });
  }

  function bindAddPatient(user) {
    document.querySelectorAll('[data-action="add-patient"]').forEach(function (btn) {
      btn.addEventListener('click', function () { openPatientModal(user, null); });
    });
  }

  /* ========================================================================
   * PATIENT DETAIL
   * ====================================================================== */
  S.pages.patientDetail = function (params, user) {
    const p = S.store.getPatient(params.id);
    if (!p || !isMine(user, p.id)) {
      return {
        title: 'Pasien', subtitle: '',
        content: H.pageHead('users', 'Manajemen Pasien', 'Pasien tidak ditemukan', '') +
          U.empty('alert-circle', 'Data pasien tidak ditemukan', 'Pasien mungkin sudah dihapus atau tidak termasuk dalam binaan Anda.', '<a class="btn btn-primary" href="#/app/pasien">Kembali ke daftar pasien</a>')
      };
    }
    S.store.setActivePatientId(p.id);

    const tab = ['ringkasan', 'td', 'kunjungan', 'asuhan'].indexOf(params.tab) >= 0 ? params.tab : 'ringkasan';
    const isNurse = user.role === 'perawat';
    const h = S.store.healthFor(p.id);
    const readings = S.store.readingsFor(p.id);
    const latest = readings.length ? readings[readings.length - 1] : null;
    const cls = latest ? S.store.classify(latest.systolic, latest.diastolic) : null;
    const followups = S.store.followupsFor(p.id);
    const pending = followups.filter(function (f) { return f.status === 'pending'; });
    const nursing = S.store.nursingFor(p.id);
    const bmi = h.weight && h.height ? h.weight / Math.pow(h.height / 100, 2) : null;
    const bmiCat = S.store.bmiCategory(bmi);
    const last7 = readings.filter(function (r) { return r.date >= S.dateOffset(-6); });
    const avgSys = last7.length ? Math.round(S.avg(last7.map(function (r) { return r.systolic; }))) : null;
    const avgDia = last7.length ? Math.round(S.avg(last7.map(function (r) { return r.diastolic; }))) : null;

    const actions = '<div class="page-head-actions">' +
      '<a class="btn btn-soft btn-sm" href="#/app/monitoring" data-set-active="' + p.id + '">' + U.icon('activity') + 'Monitoring</a>' +
      '<a class="btn btn-outline btn-sm" href="#/app/kesehatan" data-set-active="' + p.id + '">' + U.icon('heart-pulse') + 'Data Kesehatan</a>' +
      '<button type="button" class="btn btn-outline btn-sm" id="edit-patient-btn">' + U.icon('edit') + 'Edit</button>' +
      (!p.userId ? '<button type="button" class="btn btn-ghost btn-sm" id="delete-patient-btn" style="color:var(--red)">' + U.icon('trash') + 'Hapus</button>' : '') +
    '</div>';

    const hero = '<div class="patient-banner">' + U.avatar(p.name, 'lg') +
      '<div class="info"><h2>' + S.esc(p.name) + '</h2><div class="meta">' +
        '<span>' + U.icon('user') + S.esc(S.ageLabel(p.age)) + '</span>' +
        '<span>' + U.icon('users') + S.esc(p.gender || 'Belum diisi') + '</span>' +
        '<span>' + U.icon('map-pin') + S.esc(p.region || 'Wilayah belum diisi') + '</span>' +
        '<span>' + U.icon('phone') + S.esc(p.phone || 'Telepon belum diisi') + '</span>' +
      '</div></div>' +
      '<div class="right"><div class="small muted">Tekanan darah terakhir</div>' +
        '<div style="font-family:var(--font-display);font-size:1.5rem;color:' + (cls && cls.tone === 'red' ? 'var(--red)' : 'var(--navy)') + '">' + (latest ? latest.systolic + '/' + latest.diastolic : '—') + ' <small style="font-size:.7rem;color:var(--muted)">mmHg</small></div>' +
        (cls ? U.badge(cls.label, toneOf(cls)) : U.badge('Belum ada data', 'gray')) + '</div>' +
    '</div>';

    const tabs = '<div class="detail-tabs">' +
      [['ringkasan', 'Ringkasan', 'user'], ['td', 'Tekanan Darah', 'activity'], ['kunjungan', 'Kunjungan (' + followups.length + ')', 'clipboard-list']]
        .concat(isNurse ? [['asuhan', 'Asuhan (' + nursing.length + ')', 'file-text']] : [])
        .map(function (t) {
          return '<a class="detail-tab' + (tab === t[0] ? ' active' : '') + '" href="#/app/pasien/' + p.id + '?tab=' + t[0] + '">' + U.icon(t[2], 'icon-sm') + t[1] + '</a>';
        }).join('') +
    '</div>';

    let body = '';

    if (tab === 'ringkasan') {
      const healthCard = '<div class="card"><div class="card-head"><div><h2>Ringkasan Kesehatan</h2><p>Data antropometri dan pola hidup</p></div>' +
        '<a class="link-btn" href="#/app/kesehatan" data-set-active="' + p.id + '">Lengkapi ' + U.icon('arrow-right', 'icon-sm') + '</a></div><div class="card-body">' +
        '<div class="mini-stats">' +
          '<div class="pc-stat"><div class="k">Berat / Tinggi</div><div class="v">' + (h.weight || '—') + ' kg / ' + (h.height || '—') + ' cm</div></div>' +
          '<div class="pc-stat"><div class="k">BMI</div><div class="v">' + (bmi ? bmi.toFixed(1) : '—') + ' ' + (bmi ? U.badge(bmiCat.label, bmiCat.tone) : '') + '</div></div>' +
          '<div class="pc-stat"><div class="k">Lama Hipertensi</div><div class="v">' + S.esc(h.duration || p.duration || '—') + '</div></div>' +
        '</div>' +
        '<div class="grid grid-2 mt-3" style="gap:16px">' +
          '<div><div class="small muted">Gejala yang dirasakan</div><div class="row wrap mt-1">' + ((h.symptoms && h.symptoms.length ? h.symptoms : p.symptoms || []).map(function (x) { return U.chip(x, 'red'); }).join('') || '<span class="muted small">Belum diisi</span>') + '</div></div>' +
          '<div><div class="small muted">Riwayat penyakit</div><div class="row wrap mt-1">' + ((h.comorbidities || []).map(function (x) { return U.chip(x, 'amber'); }).join('') || '<span class="muted small">Belum diisi</span>') + '</div></div>' +
        '</div>' +
        '<div class="divider-line"></div>' +
        '<div class="grid grid-2" style="gap:14px">' +
          '<div class="list-row" style="cursor:default"><span class="ic-box sm">' + U.icon('utensils') + '</span><div class="grow"><strong>Makanan sering dikonsumsi</strong><p>' + S.esc(h.foods || 'Belum diisi') + '</p></div></div>' +
          '<div class="list-row" style="cursor:default"><span class="ic-box sm">' + U.icon('droplet') + '</span><div class="grow"><strong>Konsumsi garam</strong><p>' + S.esc(h.salt || 'Belum diisi') + '</p></div></div>' +
          '<div class="list-row" style="cursor:default"><span class="ic-box sm">' + U.icon('footprints') + '</span><div class="grow"><strong>Aktivitas fisik</strong><p>' + S.esc(h.activity || 'Belum diisi') + '</p></div></div>' +
          '<div class="list-row" style="cursor:default"><span class="ic-box sm">' + U.icon('smile') + '</span><div class="grow"><strong>Merokok / tidur</strong><p>' + S.esc(h.smoking || '—') + ' · ' + S.esc(h.sleep || '—') + '</p></div></div>' +
        '</div></div></div>';

      const screenRows = ['knowledge', 'adherence', 'self'].map(function (type) {
        const meta = S.QUESTIONS.SCREENING[type];
        const pre = S.store.lastScreening(p.id, type, 'pre');
        const post = S.store.lastScreening(p.id, type, 'post');
        const cell = function (r) { return r ? '<b>' + r.score + '</b><span class="muted small">/' + r.max + '</span> <span class="badge badge-' + r.category.tone + '">' + r.category.label + '</span>' : '<span class="muted small">Belum</span>'; };
        return '<tr><td><b>' + S.esc(meta.title) + '</b></td><td>' + cell(pre) + '</td><td>' + cell(post) + '</td></tr>';
      }).join('');

      const screenCard = '<div class="card"><div class="card-head"><div><h2>Hasil Skrining</h2><p>Pre test dan post test</p></div></div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>Instrumen</th><th>Pre Test</th><th>Post Test</th></tr></thead><tbody>' + screenRows + '</tbody></table></div></div>';

      const readingCard = '<div class="card"><div class="card-head"><div><h2>Tekanan Darah Terakhir</h2><p>' + readings.length + ' pengukuran tercatat</p></div>' +
        '<a class="link-btn" href="#/app/pasien/' + p.id + '?tab=td">Lihat semua ' + U.icon('arrow-right', 'icon-sm') + '</a></div>' +
        '<div class="card-body">' + U.bpChart(readings, { limit: 10 }) +
        '<div class="chart-summary"><div>Rata-rata 7 hari<strong>' + (avgSys ? avgSys + '/' + avgDia : '—') + '</strong></div><div>Status<strong class="' + (cls && cls.tone === 'red' ? 'text-red' : '') + '">' + (cls ? S.esc(cls.label) : '—') + '</strong></div><div>Kunjungan pending<strong>' + pending.length + '</strong></div></div></div></div>';

      body = '<div class="detail-summary-grid"><div class="dash-stack">' + healthCard + readingCard + '</div><div class="dash-stack">' + screenCard +
        '<div class="card"><div class="card-head"><div><h2>Kunjungan Terakhir</h2></div><a class="link-btn" href="#/app/pasien/' + p.id + '?tab=kunjungan">Semua ' + U.icon('arrow-right', 'icon-sm') + '</a></div><div class="card-body">' +
        (followups.length ? '<div class="list-stack">' + followups.slice(0, 3).map(function (f) {
          return '<div class="list-row" style="cursor:default"><span class="ic-box sm ' + (f.status === 'pending' ? 'amber' : 'green') + '">' + U.icon('calendar-check') + '</span><div class="grow"><strong>' + S.fmtDate(f.date) + '</strong><p>' + S.esc((f.plans || []).join(', ') || 'Kunjungan') + '</p></div>' + U.statusBadge(f.status) + '</div>';
        }).join('') + '</div>' : '<p class="muted small">Belum ada kunjungan.</p>') +
        '<button type="button" class="btn btn-soft btn-sm btn-block mt-2" id="detail-add-followup">' + U.icon('plus') + 'Catat Kunjungan</button></div></div>' +
        (isNurse ? '<div class="card"><div class="card-head"><div><h2>Asuhan Keperawatan</h2><p>' + nursing.length + ' dokumentasi</p></div></div><div class="card-body">' +
          (nursing.length ? '<div class="list-stack">' + nursing.slice(0, 2).map(function (n) {
            return '<div class="list-row" style="cursor:default"><span class="ic-box sm">' + U.icon('file-text') + '</span><div class="grow"><strong>' + S.fmtDate(n.date) + '</strong><p style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:240px">' + S.esc(n.diagnosis) + '</p></div>' + U.statusBadge(n.status) + '</div>';
          }).join('') + '</div>' : '<p class="muted small">Belum ada dokumentasi asuhan.</p>') +
          '<button type="button" class="btn btn-soft btn-sm btn-block mt-2" id="detail-add-nursing">' + U.icon('plus') + 'Tambah Asuhan</button></div></div>' : '') +
      '</div></div>';
    }

    if (tab === 'td') {
      const stats = '<div class="stat-grid">' +
        '<div class="stat-card"><div class="stat-top"><span class="stat-label">Terakhir</span>' + U.icBox('heart-pulse', cls && cls.tone === 'red' ? 'red' : '', 'sm') + '</div><div class="stat-value">' + (latest ? latest.systolic + '/' + latest.diastolic : '—') + ' <small>mmHg</small></div><div class="stat-hint">' + (latest ? S.fmtDate(latest.date) + ' · ' + latest.time : 'Belum ada') + '</div></div>' +
        '<div class="stat-card"><div class="stat-top"><span class="stat-label">Rata-rata 7 Hari</span>' + U.icBox('chart-line', '', 'sm') + '</div><div class="stat-value">' + (avgSys ? avgSys + '/' + avgDia : '—') + ' <small>mmHg</small></div><div class="stat-hint">' + last7.length + ' pengukuran</div></div>' +
        '<div class="stat-card"><div class="stat-top"><span class="stat-label">Total</span>' + U.icBox('clipboard-list', 'green', 'sm') + '</div><div class="stat-value">' + readings.length + ' <small>kali</small></div><div class="stat-hint">Seluruh riwayat</div></div>' +
        '<div class="stat-card"><div class="stat-top"><span class="stat-label">Klasifikasi</span>' + U.icBox('gauge', 'amber', 'sm') + '</div><div class="stat-value" style="font-size:1.1rem">' + (cls ? S.esc(cls.label) : '—') + '</div><div class="stat-hint">Berdasarkan pengukuran terakhir</div></div>' +
      '</div>';
      const rows = readings.slice().reverse().map(function (r) {
        const c = S.store.classify(r.systolic, r.diastolic);
        return '<tr><td><b>' + S.fmtDate(r.date) + '</b><div class="small muted">' + r.time + '</div></td><td><b class="' + (c.tone === 'red' ? 'text-red' : '') + '">' + r.systolic + '/' + r.diastolic + '</b> <span class="small muted">mmHg</span></td>' +
          '<td>' + U.badge(c.label, toneOf(c)) + '</td><td class="small muted">Nadi ' + (r.pulse || '—') + ' · RR ' + (r.rr || '—') + ' · SpO₂ ' + (r.spo2 || '—') + '% · Suhu ' + (r.temp || '—') + '°C</td>' +
          '<td class="small muted">' + S.esc(r.recordedBy || '—') + '</td></tr>';
      }).join('');
      body = stats + '<div class="card mt-3"><div class="card-head"><div><h2>Grafik Tekanan Darah</h2><p>14 pengukuran terakhir</p></div>' +
        '<div class="chart-legend"><span><i style="background:#0b6099"></i>Sistolik</span><span><i style="background:#d51f36"></i>Diastolik</span></div></div>' +
        '<div class="card-body">' + U.bpChart(readings, { limit: 14 }) + '</div></div>' +
        '<div class="card mt-3"><div class="card-head"><div><h2>Riwayat Pengukuran</h2><p>' + readings.length + ' data</p></div>' +
        '<a class="btn btn-primary btn-sm" href="#/app/monitoring" data-set-active="' + p.id + '">' + U.icon('plus') + 'Catat Pengukuran</a></div>' +
        (readings.length ? '<div class="table-wrap"><table class="data-table"><thead><tr><th>Tanggal</th><th>TD</th><th>Klasifikasi</th><th>Tanda Vital</th><th>Dicatat</th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '<div class="table-empty">Belum ada pengukuran.</div>') + '</div>';
    }

    if (tab === 'kunjungan') {
      body = '<div class="row-between wrap mb-3"><div><h3 style="color:var(--navy);font-size:1rem">Riwayat Kunjungan</h3><p class="small muted">' + followups.length + ' kunjungan tercatat, ' + pending.length + ' belum selesai.</p></div>' +
        '<button type="button" class="btn btn-primary btn-sm" id="detail-add-followup">' + U.icon('plus') + 'Catat Kunjungan</button></div>' +
        (followups.length ? '<div class="grid" style="gap:12px">' + followups.map(function (f) { return S.care.followupCard(f, { patient: p, compact: true }); }).join('') + '</div>' : U.empty('calendar', 'Belum ada kunjungan', 'Catat kunjungan komunitas pertama untuk pasien ini.', '<button type="button" class="btn btn-primary" id="detail-add-followup-empty">' + U.icon('plus') + 'Catat Kunjungan</button>'));
    }

    if (tab === 'asuhan' && isNurse) {
      body = '<div class="row-between wrap mb-3"><div><h3 style="color:var(--navy);font-size:1rem">Dokumentasi Asuhan Keperawatan</h3><p class="small muted">' + nursing.length + ' dokumentasi tercatat.</p></div>' +
        '<button type="button" class="btn btn-primary btn-sm" id="detail-add-nursing">' + U.icon('plus') + 'Tambah Asuhan</button></div>' +
        (nursing.length ? '<div class="grid" style="gap:12px">' + nursing.map(function (n) { return S.care.nursingCard(n, { patient: p }); }).join('') + '</div>' : U.empty('file-text', 'Belum ada dokumentasi asuhan', 'Mulai dokumentasi asuhan keperawatan untuk pasien ini.', '<button type="button" class="btn btn-primary" id="detail-add-nursing-empty">' + U.icon('plus') + 'Tambah Asuhan</button>'));
    }

    function mount() {
      const edit = document.getElementById('edit-patient-btn');
      if (edit) edit.addEventListener('click', function () { openPatientModal(user, p); });

      const del = document.getElementById('delete-patient-btn');
      if (del) del.addEventListener('click', function () {
        U.confirm({
          title: 'Hapus Pasien?',
          message: 'Data pasien <b>' + S.esc(p.name) + '</b> beserta seluruh riwayat tekanan darah, obat, skrining, kunjungan, dan asuhan akan dihapus permanen.',
          tone: 'danger', confirmText: 'Ya, hapus pasien',
          onConfirm: function () {
            S.store.deletePatient(p.id);
            U.toast('Data pasien dihapus.', 'info');
            location.hash = '#/app/pasien';
          }
        });
      });

      document.querySelectorAll('#detail-add-followup, #detail-add-followup-empty').forEach(function (b) {
        b.addEventListener('click', function () { S.care.openFollowupModal(user, p.id); });
      });
      document.querySelectorAll('#detail-add-nursing, #detail-add-nursing-empty').forEach(function (b) {
        b.addEventListener('click', function () { S.care.openNursingModal(user, p.id); });
      });

      document.querySelectorAll('[data-status-nursing]').forEach(function (sel) {
        sel.addEventListener('change', function () {
          S.store.updateNursingStatus(sel.getAttribute('data-status-nursing'), sel.value);
          U.toast('Status asuhan diperbarui menjadi ' + sel.value + '.', 'success');
          S.reload();
        });
      });
      document.querySelectorAll('[data-view-nursing]').forEach(function (b) {
        b.addEventListener('click', function () { S.care.openNursingDetail(b.getAttribute('data-view-nursing')); });
      });
      document.querySelectorAll('[data-complete-followup]').forEach(function (b) {
        b.addEventListener('click', function () {
          const f = S.store.followupsFor().find(function (x) { return x.id === b.getAttribute('data-complete-followup'); });
          if (f) S.care.openCompleteFollowup(user, f);
        });
      });
      document.querySelectorAll('[data-del-followup]').forEach(function (b) {
        b.addEventListener('click', function () {
          U.confirm({ title: 'Hapus Kunjungan?', message: 'Catatan kunjungan ini akan dihapus permanen.', tone: 'danger', confirmText: 'Hapus', onConfirm: function () { S.store.deleteFollowup(b.getAttribute('data-del-followup')); U.toast('Kunjungan dihapus.', 'info'); S.reload(); } });
        });
      });
    }

    return {
      title: p.name,
      subtitle: 'Detail pasien · ' + (ROLE_LABEL[user.role] || ''),
      content: H.pageHead(isNurse ? 'stethoscope' : 'users', 'Detail Pasien', S.esc(p.name), 'Usia ' + S.ageLabel(p.age) + ' · ' + S.esc(p.region || 'Wilayah belum diisi') + (p.nik ? ' · NIK ' + S.esc(p.nik) : ''), actions) +
        hero + '<div class="mt-3">' + tabs + body + '</div>',
      mount: mount
    };
  };

  /* ========================================================================
   * STAFF ACCOUNT
   * ====================================================================== */
  S.pages.account = function (params, user) {
    const role = S.CONST.ROLES[user.role];
    const notifs = S.store.notificationsFor(user);
    const trialMode = S.isTrialMode ? S.isTrialMode() : !!(S.runtime && S.runtime.isTrial);
    const head = '<div class="profile-head">' + U.avatar(user.name, 'lg') +
      '<div class="info"><h2>' + S.esc(user.name) + '</h2><p>@' + S.esc(user.username) + ' · ' + S.esc(role.label) + '</p>' +
        '<div class="meta">' + U.chip(user.role === 'perawat' ? 'Tenaga Kesehatan' : 'Kader Komunitas', '', 'shield-check') + U.chip(notifs.length + ' notifikasi', '', 'bell') + '</div></div>' +
      '<div class="row"><button type="button" class="btn btn-outline btn-sm" data-action="logout">' + U.icon('log-out') + 'Keluar</button></div></div>';

    const info = '<div class="card"><div class="card-head"><div><h2>Informasi Akun</h2><p>Data akun SAHATE Anda</p></div></div><div class="card-body"><div class="list-stack">' +
      '<div class="list-row"><span class="ic-box">' + U.icon('user') + '</span><div class="grow"><strong>Nama</strong><p>' + S.esc(user.name) + '</p></div></div>' +
      '<div class="list-row"><span class="ic-box">' + U.icon('shield') + '</span><div class="grow"><strong>Peran</strong><p>' + S.esc(role.label) + '</p></div><span class="badge badge-green">Aktif</span></div>' +
      '<div class="list-row"><span class="ic-box">' + U.icon('lock') + '</span><div class="grow"><strong>Username</strong><p>@' + S.esc(user.username) + '</p></div></div>' +
      '<div class="list-row"><span class="ic-box">' + U.icon('users') + '</span><div class="grow"><strong>Pasien binaan</strong><p>' + S.store.scopePatients(user).length + ' pasien</p></div></div>' +
    '</div>' +
    '<button type="button" class="btn btn-outline btn-block mt-3" id="account-reset-pass">' + U.icon('lock') + 'Ubah Kata Sandi</button>' +
     (trialMode ? '<button type="button" class="btn btn-ghost btn-block mt-2" id="account-reset-demo">' + U.icon('refresh') + 'Kembalikan Data Demo</button>' +
     '<p class="small muted mt-2" style="line-height:1.55">Data aplikasi ini tersimpan secara lokal. Mengembalikan data demo akan menghapus seluruh perubahan yang Anda buat.</p>' : '') +
    '</div></div>';

    const about = '<div class="card"><div class="card-head"><div><h2>Tentang SAHATE</h2><p>Sadar Hipertensi dan Hidup Sehat</p></div></div><div class="card-body">' +
      '<p class="small" style="line-height:1.6;color:var(--ink-2)">SAHATE membantu pasien, kader, dan perawat dalam pemantauan tekanan darah, skrining, edukasi, serta tindak lanjut hipertensi di komunitas.</p>' +
      '<div class="notice mt-3">' + U.icon('info') + '<span>Aplikasi ini adalah alat bantu edukasi dan pemantauan, bukan pengganti diagnosis atau konsultasi medis.</span></div>' +
      '<div class="row wrap mt-3">' + U.chip('Versi 1.0', '', 'sparkles') + U.chip('Data lokal', '', 'shield-check') + '</div></div></div>';

    function mount() {
      document.getElementById('account-reset-pass').addEventListener('click', function () {
        U.modal({
          title: 'Ubah Kata Sandi', subtitle: 'Masukkan kata sandi baru untuk @' + user.username + '.', size: 'sm',
          body: '<form id="acc-pass-form" class="grid gap-sm"><div class="auth-alert" role="alert"></div>' +
            '<div class="field"><label for="acc-pass1">Kata Sandi Baru</label><input class="input" id="acc-pass1" type="password" minlength="6" required></div>' +
            '<div class="field"><label for="acc-pass2">Konfirmasi Kata Sandi Baru</label><input class="input" id="acc-pass2" type="password" minlength="6" required></div></form>',
          footer: '<button type="button" class="btn btn-outline" data-modal-close>Batal</button><button type="submit" form="acc-pass-form" class="btn btn-primary">Simpan</button>',
          onMount: function (dialog, close) {
            dialog.querySelector('#acc-pass-form').addEventListener('submit', function (e) {
              e.preventDefault();
              const res = S.store.resetPassword(user.username, dialog.querySelector('#acc-pass1').value, dialog.querySelector('#acc-pass2').value);
              if (!res.ok) {
                const al = dialog.querySelector('.auth-alert');
                al.innerHTML = U.icon('alert-circle') + '<span>' + S.esc(res.error) + '</span>';
                al.classList.add('show');
                return;
              }
              close(); U.toast('Kata sandi berhasil diperbarui.', 'success');
            });
          }
        });
      });

       const resetDemo = document.getElementById('account-reset-demo');
       if (resetDemo) resetDemo.addEventListener('click', function () {
        U.confirm({
          title: 'Kembalikan Data Demo?', message: 'Seluruh perubahan, pasien baru, dan catatan yang Anda buat akan dihapus dan diganti dengan data contoh awal.', tone: 'danger', confirmText: 'Ya, kembalikan',
          onConfirm: function () {
            S.store.resetAll();
            S.ui.toast('Data demo telah dikembalikan. Silakan masuk kembali.', 'success');
            location.hash = '#/landing';
            setTimeout(function () { S.reload(); }, 60);
          }
        });
      });
    }

    return {
      title: 'Akun Saya', subtitle: 'Informasi akun dan preferensi',
      content: H.pageHead('user', 'Akun', 'Akun Saya', 'Informasi akun dan pengaturan aplikasi.') + head +
        '<div class="grid grid-2 mt-3" style="align-items:start">' + info + about + '</div>',
      mount: mount
    };
  };

  S.care = S.care || {};
  S.care.riskRank = riskRank;
  S.care.toneOf = toneOf;
  S.care.patientEntries = patientEntries;
  S.care.openPatientModal = openPatientModal;
  S.care.greeting = greeting;

})(window.SAHATE);
