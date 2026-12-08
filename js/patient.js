/* ==========================================================================
   SAHATE — shared helpers, patient dashboard, profile, health data
   ========================================================================== */
window.SAHATE = window.SAHATE || {};
window.SAHATE.pages = window.SAHATE.pages || {};

(function (S) {
  'use strict';

  const U = S.ui;

  /* ------------------------------------------------------------------------
   * Shared helpers
   * ---------------------------------------------------------------------- */
  function pageHead(iconName, eyebrow, title, desc, actions) {
    return '<div class="page-head">' +
      '<div><span class="eyebrow">' + U.icon(iconName) + S.esc(eyebrow) + '</span>' +
      '<h2>' + title + '</h2>' +
      (desc ? '<p>' + desc + '</p>' : '') + '</div>' +
      (actions ? '<div class="page-head-actions">' + actions + '</div>' : '') +
    '</div>';
  }

  function staffPicker(user, patient) {
    if (!user || user.role === 'pasien') return '';
    return U.patientPicker(S.store.scopePatients(user), patient ? patient.id : null);
  }

  function noPatient(roleLabel) {
    return pageHead('users', 'Pasien', 'Belum ada pasien',
      'Tambahkan pasien terlebih dahulu untuk mulai memantau tekanan darah dan tindak lanjut.') +
      U.empty('user-plus', 'Data pasien masih kosong',
        'Pasien yang Anda tambahkan akan muncul di dashboard, monitoring, tindak lanjut, dan laporan.',
        '<button type="button" class="btn btn-primary" data-action="add-patient">' + U.icon('plus') + 'Tambah Pasien</button>');
  }

  function patientBanner(p, extra) {
    return '<div class="patient-banner">' + U.avatar(p.name, 'lg') +
      '<div class="info"><h2>' + S.esc(p.name) + '</h2><div class="meta">' +
        '<span>' + U.icon('user') + S.esc(S.ageLabel(p.age)) + '</span>' +
        '<span>' + U.icon('users') + S.esc(p.gender || 'Belum diisi') + '</span>' +
        '<span>' + U.icon('map-pin') + S.esc(p.region || 'Wilayah belum diisi') + '</span>' +
        (p.duration ? '<span>' + U.icon('clock') + S.esc(p.duration) + '</span>' : '') +
      '</div></div>' + (extra || '') + '</div>';
  }

  function latestScreen(patientId) {
    const list = S.store.screeningsFor(patientId);
    return list.length ? list[list.length - 1] : null;
  }

  function greeting() {
    const h = new Date().getHours();
    if (h < 11) return 'Selamat pagi';
    if (h < 15) return 'Selamat siang';
    if (h < 18) return 'Selamat sore';
    return 'Selamat malam';
  }

  function selfTasksPreview(patientId, limit) {
    const done = S.store.selfLog(patientId);
    const items = S.SELF_DAILY_ITEMS.slice(0, limit || 4);
    return '<div class="task-list">' + items.map(function (item) {
      const isDone = done.indexOf(item.id) >= 0;
      return '<div class="task-row' + (isDone ? ' done' : '') + '"><span class="check">' + U.icon('check', 'icon-sm') + '</span>' +
        '<span class="task-text">' + S.esc(item.text) + '</span></div>';
    }).join('') + '</div>';
  }

  /* ------------------------------------------------------------------------
   * PATIENT DASHBOARD
   * ---------------------------------------------------------------------- */
  S.pages.patientDashboard = function (params, user) {
    const p = S.store.activePatient(user);
    if (!p) {
      return {
        title: 'Dashboard', subtitle: 'Ringkasan kesehatan Anda',
        content: pageHead('home', 'Dashboard Pasien', 'Dashboard', 'Ringkasan kesehatan dan aktivitas harian Anda.') +
          U.empty('user', 'Profil pasien belum lengkap', 'Hubungi kader atau perawat untuk melengkapi data pasien Anda.', '<a class="btn btn-primary" href="#/app/profil">Lengkapi Profil</a>')
      };
    }
    const readings = S.store.readingsFor(p.id);
    const latest = readings.length ? readings[readings.length - 1] : null;
    const cls = latest ? S.store.classify(latest.systolic, latest.diastolic) : null;
    const next = S.store.nextReminder(p.id);
    const meds = S.store.medsFor(p.id);
    const selfPct = S.store.selfPercent(p.id);
    const screen = latestScreen(p.id);
    const adh = S.store.adherenceSummary(p.id);
    const notifs = S.store.notificationsFor(user);
    const alert = latest && cls.tone === 'red' ? { cls: cls, latest: latest } : null;
    const warn = notifs.filter(function (n) { return n.severity === 'warn'; })[0];

    const welcome = '<section class="welcome-card">' +
      '<div class="welcome-copy">' +
        '<span class="eyebrow">' + U.icon('heart-pulse') + 'Dashboard Pasien</span>' +
        '<h2>' + greeting() + ', ' + S.esc(p.name.split(' ')[0]) + ' 👋</h2>' +
        '<p>Semangat menjaga tekanan darah hari ini. Catat pengukuran, minum obat tepat waktu, dan lengkapi checklist sehat Anda.</p>' +
        '<div class="hero-actions">' +
          '<a class="btn btn-white btn-sm" href="#/app/monitoring">' + U.icon('plus') + 'Ukur tekanan darah</a>' +
          '<a class="btn btn-outline-white btn-sm" href="#/app/selfmanagement">' + U.icon('list-checks') + 'Checklist hari ini</a>' +
        '</div>' +
      '</div>' +
      '<div class="bp-hero' + (alert ? ' alert' : '') + '">' +
        '<div class="label">Tekanan darah terakhir</div>' +
        '<div class="value">' + (latest ? latest.systolic + '<small>/' + latest.diastolic + ' mmHg</small>' : '—<small>mmHg</small>') + '</div>' +
        '<div class="meta">' + (latest ? S.relativeDay(latest.date) + ', ' + latest.time : 'Belum ada pengukuran') + '</div>' +
        (cls ? '<span class="badge badge-white">' + U.icon(cls.tone === 'red' ? 'alert-triangle' : 'circle-check', 'icon-sm') + S.esc(cls.label) + '</span>'
             : '<span class="badge badge-white">Belum ada data</span>') +
      '</div>' +
    '</section>';

    let banner = '';
    if (alert) {
      banner = '<div class="alert-banner">' + U.icBox('alert-triangle', 'red') +
        '<div><strong>Tekanan darah Anda ' + S.esc(cls.label.toLowerCase()) + '</strong><p>TD ' + latest.systolic + '/' + latest.diastolic + ' mmHg pada ' + S.fmtDate(latest.date) + '. ' + S.esc(cls.advice) + '</p></div>' +
        '<a class="btn btn-red btn-sm" href="#/app/monitoring">Catat ulang</a></div>';
    } else if (warn) {
      banner = '<div class="alert-banner warn">' + U.icBox('bell', 'amber') +
        '<div><strong>' + S.esc(warn.title) + '</strong><p>' + S.esc(warn.text) + '</p></div>' +
        '<a class="btn btn-soft btn-sm" href="' + warn.href + '">Lihat</a></div>';
    }

    const stats = '<div class="stat-grid">' +
      '<a class="stat-card" href="#/app/monitoring">' +
        '<div class="stat-top"><span class="stat-label">Tekanan Darah</span>' + U.icBox('heart-pulse', 'red', 'sm') + '</div>' +
        '<div class="stat-value">' + (latest ? latest.systolic + '/' + latest.diastolic : '—') + ' <small>mmHg</small></div>' +
        '<div class="stat-hint">' + (latest ? S.fmtDate(latest.date) + ' · ' + S.esc(cls.label) : 'Belum ada pengukuran') + '</div>' +
      '</a>' +
      '<a class="stat-card" href="#/app/obat">' +
        '<div class="stat-top"><span class="stat-label">Pengingat Berikutnya</span>' + U.icBox('bell', 'amber', 'sm') + '</div>' +
        '<div class="stat-value">' + (next ? next.time : '—') + '</div>' +
        '<div class="stat-hint">' + (next ? S.esc(next.label) + ' · ' + S.esc(next.relative) : 'Belum ada pengingat') + '</div>' +
      '</a>' +
      '<a class="stat-card" href="#/app/skrining">' +
        '<div class="stat-top"><span class="stat-label">Skrining Terakhir</span>' + U.icBox('clipboard-check', '', 'sm') + '</div>' +
        '<div class="stat-value">' + (screen ? screen.percent + '%' : '—') + (screen ? ' <small>' + S.esc(screen.category.label) + '</small>' : '') + '</div>' +
        '<div class="stat-hint">' + (screen ? S.esc(S.QUESTIONS.SCREENING[screen.type].title) + ' · ' + S.fmtDate(screen.date) : 'Belum ada skrining') + '</div>' +
      '</a>' +
      '<a class="stat-card" href="#/app/selfmanagement">' +
        '<div class="stat-top"><span class="stat-label">Self-Management</span>' + U.icBox('list-checks', 'green', 'sm') + '</div>' +
        '<div class="stat-value">' + selfPct + '%</div>' +
        '<div class="stat-hint">' + S.store.selfLog(p.id).length + ' dari ' + S.SELF_DAILY_ITEMS.length + ' aktivitas hari ini</div>' +
      '</a>' +
    '</div>';

    const quick = '<div class="quick-grid">' +
      '<a class="quick-action" href="#/app/skrining">' + U.icBox('clipboard-check', '') + '<span>Skrining Hipertensi<small>Pre &amp; post test</small></span></a>' +
      '<a class="quick-action" href="#/app/monitoring">' + U.icBox('activity', 'red') + '<span>Monitoring TD<small>Grafik &amp; riwayat</small></span></a>' +
      '<a class="quick-action" href="#/app/obat">' + U.icBox('pill', 'green') + '<span>Obat &amp; Kepatuhan<small>Jadwal minum obat</small></span></a>' +
      '<a class="quick-action" href="#/app/edukasi">' + U.icBox('book-open', 'amber') + '<span>Edukasi Kesehatan<small>Artikel &amp; video</small></span></a>' +
    '</div>';

    const screenKeys = ['knowledge', 'adherence', 'self'];
    const pendingScreen = screenKeys.filter(function (k) {
      return !S.store.lastScreening(p.id, k, 'post');
    }).length;
    const screeningCard = '<div class="card"><div class="card-head"><div><h2>Pengingat Skrining</h2><p>Tiga kuesioner penilaian kondisi Anda</p></div>' +
      '<span class="badge ' + (pendingScreen ? 'badge-amber' : 'badge-green') + '">' + U.icon(pendingScreen ? 'bell' : 'check-circle') + (pendingScreen ? pendingScreen + ' belum selesai' : 'Semua selesai') + '</span></div>' +
      '<div class="card-body"><div class="list-stack">' + screenKeys.map(function (key) {
        const meta = S.QUESTIONS.SCREENING[key];
        const pre = S.store.lastScreening(p.id, key, 'pre');
        const post = S.store.lastScreening(p.id, key, 'post');
        const last = post || pre;
        const tone = last ? (last.percent >= 75 ? 'green' : last.percent >= 50 ? 'amber' : 'red') : '';
        const state = post ? 'Post test selesai' : pre ? 'Perlu post test' : 'Belum dikerjakan';
        return '<div class="list-row">' + U.icBox(key === 'knowledge' ? 'book-open' : key === 'adherence' ? 'pill' : 'list-checks', tone, 'sm') +
          '<div class="grow"><strong>' + S.esc(meta.title) + '</strong><p>' + S.esc(meta.full) + '</p>' +
            '<div class="small muted" style="margin-top:2px">' + (last ? 'Nilai terakhir ' + last.percent + '% · ' + S.fmtDate(last.date) + ' · ' : '') + state + '</div></div>' +
          '<a class="btn btn-soft btn-sm" href="#/app/skrining/' + key + '/' + (post ? 'post' : pre ? 'post' : 'pre') + '">' + (last ? 'Ulangi' : 'Mulai') + ' ' + U.icon('arrow-right', 'icon-sm') + '</a></div>';
      }).join('') + '</div>' +
      '<div class="notice mt-2">' + U.icon('info') + '<span>Kerjakan <b>pre test</b> sebelum edukasi dan <b>post test</b> setelahnya untuk melihat peningkatan pengetahuan, kepatuhan, dan self-management.</span></div>' +
      '</div></div>';

    const recent = readings.slice(-4).reverse();
    const recentList = recent.length ? '<div class="mini-reading-list">' + recent.map(function (r) {
      const c = S.store.classify(r.systolic, r.diastolic);
      return '<div class="mini-reading"><div class="date"><strong>' + S.relativeDay(r.date) + '</strong><span>' + r.time + '</span></div>' +
        '<div class="val">' + r.systolic + '/' + r.diastolic + ' <small>mmHg</small></div>' +
        '<span class="badge badge-' + (c.tone === 'blue' ? 'navy' : c.tone) + '">' + S.esc(c.label) + '</span></div>';
    }).join('') + '</div>' : '<p class="muted small">Belum ada riwayat pengukuran.</p>';

    const avgSys = Math.round(S.avg(readings.slice(-7).map(function (r) { return r.systolic; }))) || null;
    const avgDia = Math.round(S.avg(readings.slice(-7).map(function (r) { return r.diastolic; }))) || null;

    const chartCard = '<div class="card">' +
      '<div class="card-head"><div><h2>Perkembangan Tekanan Darah</h2><p>14 pengukuran terakhir</p></div>' +
        '<div class="chart-legend"><span><i style="background:#0b6099"></i>Sistolik</span><span><i style="background:#d51f36"></i>Diastolik</span></div>' +
      '</div>' +
      '<div class="card-body">' + U.bpChart(readings, { limit: 14 }) +
        '<div class="chart-summary">' +
          '<div>Rata-rata 7 terakhir<strong>' + (avgSys ? avgSys + '/' + avgDia : '—') + ' <small class="muted" style="font-size:.7rem">mmHg</small></strong></div>' +
          '<div>Total pengukuran<strong>' + readings.length + ' kali</strong></div>' +
          '<div>Status terakhir<strong class="' + (cls && cls.tone === 'red' ? 'text-red' : cls && cls.tone === 'green' ? 'text-green' : 'text-amber') + '">' + (cls ? S.esc(cls.label) : '—') + '</strong></div>' +
        '</div>' +
      '</div>' +
      '<div class="card-foot"><div class="row-between"><span class="small muted">Riwayat terbaru</span><a class="link-btn" href="#/app/monitoring">Lihat semua ' + U.icon('arrow-right', 'icon-sm') + '</a></div>' +
        '<div class="mt-2">' + recentList + '</div>' +
      '</div>' +
    '</div>';

    const selfCard = '<div class="card"><div class="card-head"><div><h2>Self-Management Hari Ini</h2><p>Aktivitas pengelolaan diri</p></div>' +
      '<a class="link-btn" href="#/app/selfmanagement">Buka ' + U.icon('arrow-right', 'icon-sm') + '</a></div>' +
      '<div class="card-body"><div class="ring-card">' +
        '<div class="self-ring">' + U.progressRing(selfPct, { size: 94, stroke: 8, tone: selfPct >= 75 ? 'green' : selfPct >= 50 ? 'amber' : 'red', label: 'selesai' }) + '</div>' +
        '<div class="ring-copy"><strong>' + (selfPct >= 100 ? 'Luar biasa, semua selesai!' : selfPct >= 50 ? 'Sudah cukup baik, lanjutkan!' : 'Yuk mulai checklist Anda') + '</strong>' +
          '<p>' + S.store.selfLog(p.id).length + ' dari ' + S.SELF_DAILY_ITEMS.length + ' aktivitas hari ini telah diselesaikan.</p>' +
          '<a class="btn btn-soft btn-sm" href="#/app/selfmanagement">Lengkapi checklist</a></div>' +
      '</div><div class="mt-3">' + selfTasksPreview(p.id, 4) + '</div></div></div>';

    const medsCard = '<div class="card"><div class="card-head"><div><h2>Obat &amp; Pengingat</h2><p>' + meds.length + ' obat tercatat</p></div>' +
      '<a class="link-btn" href="#/app/obat">Kelola ' + U.icon('arrow-right', 'icon-sm') + '</a></div><div class="card-body">' +
      (next ? '<div class="notice">' + U.icon('bell') + '<span><b>Berikutnya:</b> ' + S.esc(next.label) + ' — ' + S.esc(next.relative) + ', pukul ' + next.time + '. ' + S.esc(next.sub) + '</span></div>' : '') +
      '<div class="mt-2">' + (meds.length ? meds.slice(0, 2).map(function (m) {
        const taken = S.store.medTakenToday(m.id);
        return '<div class="med-mini">' + U.icBox('pill', taken ? 'green' : '', 'sm') +
          '<div class="info"><strong>' + S.esc(m.name) + '</strong><span>' + S.esc(m.dose) + ' · ' + S.esc(m.frequency) + '</span></div>' +
          '<div class="right"><div class="time">' + S.esc((m.times || []).join(' · ')) + '</div>' +
          (taken ? '<span class="taken-pill">' + U.icon('check-circle') + 'Diminum</span>' : '<span class="small muted">Belum</span>') + '</div></div>';
      }).join('') : '<p class="muted small">Belum ada obat tercatat.</p>') + '</div>' +
      '<div class="mt-2"><div class="row-between small"><span class="muted">Kepatuhan 7 hari</span><b class="text-blue">' + adh.percent + '%</b></div>' +
        U.progressBar(adh.percent, adh.percent >= 75 ? 'green' : adh.percent >= 50 ? 'amber' : 'red') + '</div>' +
      '</div></div>';

    const eduCard = '<div class="edu-highlight"><div><span class="eyebrow">' + U.icon('book-open') + 'Edukasi Kesehatan</span>' +
      '<h3>Kenali faktor risiko hipertensi</h3><p>Pelajari kebiasaan yang dapat Anda kendalikan untuk menjaga tekanan darah tetap stabil.</p></div>' +
      '<a class="btn btn-white btn-sm" href="#/app/edukasi/artikel/faktor-risiko">Baca artikel ' + U.icon('arrow-right', 'icon-sm') + '</a></div>';

    return {
      title: 'Dashboard',
      subtitle: greeting() + ', ' + p.name,
      content: welcome + banner + '<div class="mt-3">' + stats + '</div>' +
        '<div class="mt-3">' + quick + '</div>' +
        '<div class="mt-3">' + screeningCard + '</div>' +
        '<div class="dashboard-grid mt-3">' +
          '<div class="dash-stack">' + chartCard + '</div>' +
          '<div class="dash-stack">' + selfCard + medsCard + eduCard + '</div>' +
        '</div>'
    };
  };

  /* ------------------------------------------------------------------------
   * PATIENT PROFILE
   * ---------------------------------------------------------------------- */
  S.pages.profile = function (params, user) {
    const p = S.store.patientForUser(user);
    if (!p) {
      return { title: 'Profil Saya', subtitle: 'Data akun dan profil', content: pageHead('user', 'Akun', 'Profil Saya', '') + U.empty('user', 'Profil belum tersedia', 'Hubungi petugas untuk melengkapi data pasien Anda.') };
    }

    const head = '<div class="profile-head">' + U.avatar(p.name, 'lg') +
      '<div class="info"><h2>' + S.esc(p.name) + '</h2><p>@' + S.esc(user.username) + ' · Terdaftar sejak ' + S.fmtDate((p.createdAt || '').slice(0, 10)) + '</p>' +
        '<div class="meta">' + U.chip(S.ageLabel(p.age), '', 'user') + U.chip(p.gender || 'Jenis kelamin belum diisi', '', 'users') + U.chip(p.region || 'Wilayah belum diisi', '', 'map-pin') + '</div>' +
      '</div>' +
      '<div class="row"><a class="btn btn-primary btn-sm" href="#/app/kesehatan">' + U.icon('heart-pulse') + 'Simpan Data Kesehatan Saya</a>' +
      '<button type="button" class="btn btn-outline btn-sm" data-action="logout">' + U.icon('log-out') + 'Keluar</button></div>' +
    '</div>';

    const form = '<div class="card"><div class="card-head"><div><h2>Informasi Profil</h2><p>Perbarui data diri Anda</p></div></div>' +
      '<div class="card-body"><form id="profile-form" novalidate><div class="form-grid">' +
        '<div class="field span-2"><label for="prof-name">Nama Lengkap <span class="req">*</span></label><input class="input" id="prof-name" type="text" value="' + S.esc(p.name) + '" required></div>' +
        '<div class="field"><label for="prof-birth">Tanggal Lahir</label><input class="input" id="prof-birth" type="date" value="' + S.esc(p.birthDate || '') + '" max="' + S.today() + '"><span class="hint">Usia dihitung otomatis dari tanggal lahir.</span></div>' +
        '<div class="field"><label for="prof-age">Usia</label><input class="input" id="prof-age" type="number" min="1" max="120" value="' + (p.age || '') + '"></div>' +
        '<div class="field"><label for="prof-region">Wilayah (Kelurahan)</label><input class="input" id="prof-region" type="text" value="' + S.esc(p.region || '') + '"></div>' +
        '<div class="field span-2"><label>Jenis Kelamin</label>' + U.optionPills('prof_gender', S.CONST.GENDERS, p.gender || '') + '</div>' +
        '<div class="field span-2"><label for="prof-phone">Nomor Telepon</label><input class="input" id="prof-phone" type="tel" value="' + S.esc(p.phone || '') + '" placeholder="0812-xxxx-xxxx"></div>' +
      '</div><div class="form-actions"><button type="submit" class="btn btn-primary">' + U.icon('check') + 'Simpan Perubahan</button></div></form></div></div>';

    const account = '<div class="card"><div class="card-head"><div><h2>Informasi Akun</h2><p>Data akun SAHATE Anda</p></div></div><div class="card-body">' +
      '<div class="list-stack">' +
        '<div class="list-row"><span class="ic-box">' + U.icon('user') + '</span><div class="grow"><strong>Username</strong><p>@' + S.esc(user.username) + '</p></div><span class="badge badge-green">Aktif</span></div>' +
        '<div class="list-row"><span class="ic-box">' + U.icon('shield') + '</span><div class="grow"><strong>Peran</strong><p>Pasien</p></div></div>' +
        '<div class="list-row"><span class="ic-box">' + U.icon('calendar') + '</span><div class="grow"><strong>Tanggal Registrasi</strong><p>' + S.fmtDate((p.createdAt || '').slice(0, 10)) + '</p></div></div>' +
        '<div class="list-row"><span class="ic-box">' + U.icon('map-pin') + '</span><div class="grow"><strong>Wilayah</strong><p>' + S.esc(p.region || 'Belum diisi') + '</p></div></div>' +
      '</div>' +
      '<div class="notice mt-3">' + U.icon('info') + '<span>Data profil dan kesehatan Anda disimpan secara lokal pada perangkat ini. Jangan gunakan kata sandi yang sama dengan akun penting lainnya.</span></div>' +
      '<button type="button" class="btn btn-outline btn-block mt-2" id="reset-pass-btn">' + U.icon('lock') + 'Ubah Kata Sandi</button>' +
    '</div></div>';

    function mount() {
      const formEl = document.getElementById('profile-form');
      formEl.addEventListener('submit', function (e) {
        e.preventDefault();
        const name = document.getElementById('prof-name').value.trim();
        if (!name) { U.toast('Nama lengkap wajib diisi.', 'error'); return; }
        const gender = (document.querySelector('input[name="prof_gender"]:checked') || {}).value || p.gender;
        const birth = document.getElementById('prof-birth').value;
        const ageInput = document.getElementById('prof-age').value;
        const result = S.store.updateProfile(user.id, {
          name: name,
          birthDate: birth,
          age: birth ? (S.store.ageFromBirth(birth) || ageInput) : ageInput,
          region: document.getElementById('prof-region').value.trim(),
          gender: gender,
          phone: document.getElementById('prof-phone').value.trim()
        });
        if (!result.ok) { U.toast(result.error, 'error'); return; }
        U.toast('Profil berhasil diperbarui.', 'success');
        S.reload();
      });

      document.getElementById('reset-pass-btn').addEventListener('click', function () {
        U.modal({
          title: 'Ubah Kata Sandi',
          subtitle: 'Masukkan kata sandi baru untuk akun @' + user.username + '.',
          size: 'sm',
          body: '<form id="change-pass-form" class="grid gap-sm">' +
            '<div class="auth-alert" role="alert"></div>' +
            '<div class="field"><label for="new-pass">Kata Sandi Baru</label><input class="input" id="new-pass" type="password" minlength="6" required></div>' +
            '<div class="field"><label for="new-pass-confirm">Konfirmasi Kata Sandi Baru</label><input class="input" id="new-pass-confirm" type="password" minlength="6" required></div>' +
          '</form>',
          footer: '<button type="button" class="btn btn-outline" data-modal-close>Batal</button><button type="submit" form="change-pass-form" class="btn btn-primary">Simpan</button>',
          onMount: function (dialog, close) {
            dialog.querySelector('#change-pass-form').addEventListener('submit', function (e) {
              e.preventDefault();
              const result = S.store.resetPassword(user.username, dialog.querySelector('#new-pass').value, dialog.querySelector('#new-pass-confirm').value);
              if (!result.ok) {
                const al = dialog.querySelector('.auth-alert');
                al.innerHTML = U.icon('alert-circle') + '<span>' + S.esc(result.error) + '</span>';
                al.classList.add('show');
                return;
              }
              close();
              U.toast('Kata sandi berhasil diperbarui.', 'success');
            });
          }
        });
      });
    }

    return {
      title: 'Profil Saya',
      subtitle: 'Kelola data profil dan akun',
      content: pageHead('user', 'Akun', 'Profil Saya', 'Data ini digunakan untuk personalisasi dashboard dan laporan.', '') +
        head + '<div class="grid grid-2 mt-3" style="align-items:start">' + form + account + '</div>',
      mount: mount
    };
  };

  /* ------------------------------------------------------------------------
   * HEALTH DATA (patient + perawat)
   * ---------------------------------------------------------------------- */
  function healthFormHtml(p, h, canEdit, isPatient) {
    const bmi = h.weight && h.height ? (h.weight / Math.pow(h.height / 100, 2)) : null;
    const bmiCat = S.store.bmiCategory(bmi);
    return '<form id="health-form" novalidate>' +
      '<div class="patient-banner mb-3">' + U.avatar(p.name, 'lg') +
        '<div class="info"><h2>' + S.esc(p.name) + ' <span class="muted" style="font-weight:500;font-size:.9rem">· ' + S.ageLabel(p.age) + '</span></h2>' +
          '<div class="meta"><span>' + U.icon('users') + S.esc(p.gender || 'Belum diisi') + '</span><span>' + U.icon('map-pin') + S.esc(p.region || 'Belum diisi') + '</span>' +
            (p.nik ? '<span>' + U.icon('shield') + 'NIK ' + S.esc(p.nik) + '</span>' : '') + '</div></div>' +
        '<div class="right"><div class="small muted">BMI</div><div style="font-family:var(--font-display);font-size:1.3rem;color:var(--navy)" id="bmi-value">' + (bmi ? bmi.toFixed(1) : '—') + '</div>' +
          '<span class="badge badge-' + bmiCat.tone + '" id="bmi-badge">' + bmiCat.label + '</span></div>' +
      '</div>' +
      '<div class="card"><div class="card-head"><div><h2>Data Dasar</h2><p>Antropometri dan lama menderita hipertensi</p></div></div><div class="card-body">' +
        '<div class="form-grid">' +
          '<div class="field"><label for="h-weight">Berat Badan (kg)</label><input class="input" id="h-weight" type="number" step="0.1" min="20" max="250" value="' + (h.weight || '') + '" placeholder="Contoh: 68"></div>' +
          '<div class="field"><label for="h-height">Tinggi Badan (cm)</label><input class="input" id="h-height" type="number" step="0.5" min="80" max="230" value="' + (h.height || '') + '" placeholder="Contoh: 158"></div>' +
          (!isPatient ? '<div class="field"><label for="h-nik">NIK</label><input class="input" id="h-nik" type="text" inputmode="numeric" maxlength="16" value="' + S.esc(p.nik || '') + '" placeholder="16 digit sesuai KTP"><span class="hint">Nomor Induk Kependudukan, opsional.</span></div>' : '') +
          '<div class="field span-2"><label for="h-duration">Lama Menderita Hipertensi</label><select class="select" id="h-duration">' + optionList(S.CONST.HYPERTENSION_DURATIONS, h.duration) + '</select></div>' +
        '</div>' +
      '</div></div>' +

      '<div class="card mt-3"><div class="card-head"><div><h2>Gejala dan Riwayat</h2><p>' + (isPatient ? 'Pilih yang sesuai dengan kondisi Anda' : 'Pilih yang sesuai dengan kondisi pasien') + '</p></div></div><div class="card-body">' +
        '<div class="form-section"><div class="form-section-title">' + U.icon('activity') + 'Gejala Hipertensi yang Sering Dirasakan</div>' + U.checkboxGrid('symptoms', S.CONST.SYMPTOMS, h.symptoms) + '</div>' +
        '<div class="form-section"><div class="form-section-title">' + U.icon('heart-pulse') + 'Riwayat Penyakit Lainnya</div>' + U.checkboxGrid('comorbidities', S.CONST.COMORBIDITIES, h.comorbidities) + '</div>' +
        '<div class="form-section"><div class="form-section-title">' + U.icon('users') + 'Riwayat Penyakit Keluarga</div>' + U.checkboxGrid('familyHistory', S.CONST.COMORBIDITIES, h.familyHistory) + '</div>' +
      '</div></div>' +

      '<div class="card mt-3"><div class="card-head"><div><h2>Pola Hidup Sehari-hari</h2><p>Kebiasaan yang memengaruhi tekanan darah</p></div></div><div class="card-body">' +
        '<div class="form-grid">' +
          '<div class="field span-2"><label for="h-foods">Makanan yang Sering Dikonsumsi</label><textarea class="textarea" id="h-foods" placeholder="Contoh: nasi, sayur asem, ikan asin, gorengan, teh manis">' + S.esc(h.foods || '') + '</textarea><span class="hint">Tuliskan makanan dan minuman yang paling sering dikonsumsi.</span></div>' +
          '<div class="field span-2"><label>Konsumsi Garam</label>' + U.optionPills('salt', S.CONST.SALT_LEVELS, h.salt || '') + '</div>' +
          '<div class="field span-2"><label for="h-activity">Aktivitas Sehari-hari</label><textarea class="textarea" id="h-activity" placeholder="Contoh: jalan kaki 30 menit setiap pagi">' + S.esc(h.activity || '') + '</textarea></div>' +
          '<div class="field"><label>Kebiasaan Merokok</label>' + U.optionPills('smoking', S.CONST.SMOKING_OPTIONS, h.smoking || '') + '</div>' +
          '<div class="field"><label>Konsumsi Obat Rutin</label>' + U.optionPills('routineMeds', ['Ya', 'Tidak'], h.routineMeds || '') + '</div>' +
          '<div class="field span-2"><label>Kualitas Tidur</label>' + U.optionPills('sleep', S.CONST.SLEEP_OPTIONS, h.sleep || '') + '</div>' +
        '</div>' +
      '</div></div>' +

      '<div class="card mt-3"><div class="card-head"><div><h2>Kemampuan Aktivitas Sehari-hari (ADL)</h2><p>' + (isPatient ? 'Pilih kondisi yang paling sesuai dengan kemampuan Anda saat melakukan kegiatan berikut.' : 'Pilih kondisi yang paling sesuai dengan kemampuan pasien saat melakukan kegiatan berikut.') + '</p></div></div><div class="card-body">' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>Kegiatan</th>' + S.CONST.ADL_OPTIONS.map(function (o) { return '<th>' + S.esc(o) + '</th>'; }).join('') + '</tr></thead><tbody>' +
          S.CONST.ADL_ACTIVITIES.map(function (a) {
            return '<tr><td><b>' + S.esc(a.label) + '</b></td>' + S.CONST.ADL_OPTIONS.map(function (o) {
              const checked = (h.adl || {})[a.key] === o;
              return '<td><label class="check-item compact" style="border:0;background:transparent;padding:4px"><input type="radio" name="adl_' + a.key + '" value="' + S.esc(o) + '"' + (checked ? ' checked' : '') + '><span>' + S.esc(o) + '</span></label></td>';
            }).join('') + '</tr>';
          }).join('') +
        '</tbody></table></div>' +
      '</div></div>' +
      '<div class="form-actions mt-3"><button type="submit" class="btn btn-primary btn-lg">' + U.icon('check') + (isPatient ? 'Simpan Data Kesehatan Saya' : 'Simpan Data Kesehatan Pasien') + '</button></div>' +
    '</form>';
  }

  function optionList(options, selected) {
    return '<option value="">Pilih…</option>' + options.map(function (o) {
      return '<option value="' + S.esc(o) + '"' + (o === selected ? ' selected' : '') + '>' + S.esc(o) + '</option>';
    }).join('');
  }

  function bindHealthForm(p, user) {
    const form = document.getElementById('health-form');
    if (!form) return;
    const weight = document.getElementById('h-weight');
    const height = document.getElementById('h-height');

    function updateBMI() {
      const w = Number(weight.value);
      const h = Number(height.value);
      const val = document.getElementById('bmi-value');
      const badge = document.getElementById('bmi-badge');
      if (!w || !h) { val.textContent = '—'; badge.className = 'badge badge-gray'; badge.textContent = '—'; return; }
      const bmi = w / Math.pow(h / 100, 2);
      const cat = S.store.bmiCategory(bmi);
      val.textContent = bmi.toFixed(1);
      badge.className = 'badge badge-' + cat.tone;
      badge.textContent = cat.label;
    }
    weight.addEventListener('input', updateBMI);
    height.addEventListener('input', updateBMI);

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      const adl = {};
      S.CONST.ADL_ACTIVITIES.forEach(function (a) {
        const el = form.querySelector('input[name="adl_' + a.key + '"]:checked');
        if (el) adl[a.key] = el.value;
      });
      const data = {
        weight: Number(weight.value) || null,
        height: Number(height.value) || null,
        nik: document.getElementById('h-nik') ? document.getElementById('h-nik').value.trim() : null,
        duration: document.getElementById('h-duration').value || null,
        symptoms: checkedValues(form, 'symptoms'),
        comorbidities: checkedValues(form, 'comorbidities'),
        familyHistory: checkedValues(form, 'familyHistory'),
        foods: document.getElementById('h-foods').value.trim(),
        salt: (form.querySelector('input[name="salt"]:checked') || {}).value || null,
        activity: document.getElementById('h-activity').value.trim(),
        smoking: (form.querySelector('input[name="smoking"]:checked') || {}).value || null,
        routineMeds: (form.querySelector('input[name="routineMeds"]:checked') || {}).value || null,
        sleep: (form.querySelector('input[name="sleep"]:checked') || {}).value || null,
        adl: adl
      };
      S.store.saveHealth(p.id, data);
      U.toast('Data kesehatan ' + (user.role === 'pasien' ? 'Anda' : p.name) + ' berhasil disimpan.', 'success');
      S.reload();
    });
  }

  function checkedValues(root, name) {
    return Array.prototype.slice.call(root.querySelectorAll('input[name="' + name + '"]:checked')).map(function (i) { return i.value; });
  }

  S.pages.health = function (params, user) {
    const p = S.store.activePatient(user);
    if (!p) return { title: 'Data Kesehatan', subtitle: 'Data kesehatan pasien', content: noPatient() };
    const h = S.store.healthFor(p.id);
    const isPatient = user.role === 'pasien';
    return {
      title: isPatient ? 'Data Kesehatan Saya' : 'Data Kesehatan Pasien',
      subtitle: isPatient ? 'Lengkapi data kesehatan Anda' : 'Kelola data kesehatan pasien',
      content: pageHead('heart-pulse', isPatient ? 'Profil Kesehatan' : 'Data Kesehatan',
        isPatient ? 'Data Kesehatan Saya' : 'Data Kesehatan Pasien',
        isPatient ? 'Semakin lengkap data Anda, semakin tepat pemantauan dan edukasi yang diberikan.' : 'Lengkapi data kesehatan pasien untuk mendukung pemantauan dan asuhan.',
        staffPicker(user, p)) +
        '<div class="mt-3">' + healthFormHtml(p, h, true, isPatient) + '</div>',
      mount: function () { bindHealthForm(p, user); }
    };
  };

  S.ui.helpers = { pageHead: pageHead, staffPicker: staffPicker, noPatient: noPatient, patientBanner: patientBanner, optionList: optionList, checkedValues: checkedValues, latestScreen: latestScreen };

})(window.SAHATE);
