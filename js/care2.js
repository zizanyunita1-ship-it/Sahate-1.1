/* ==========================================================================
   SAHATE — community follow-up, nursing documentation, reports
   ========================================================================== */
window.SAHATE = window.SAHATE || {};
window.SAHATE.pages = window.SAHATE.pages || {};

(function (S) {
  'use strict';

  const U = S.ui;
  const H = S.ui.helpers;
  const PLANS = ['Pemeriksaan', 'Edukasi Kesehatan', 'Rujukan', 'Pemantauan TD', 'Obat'];

  function staffPatients(user) {
    return S.store.scopePatients(user);
  }

  function patientOf(id) {
    return S.store.getPatient(id) || { name: 'Pasien', id: id };
  }

  function followupStatus(f) {
    if (f.status === 'selesai') return { label: 'Selesai', tone: 'green', cls: 'done' };
    if (f.status === 'tidak_selesai') return { label: 'Tidak selesai', tone: 'red', cls: 'failed' };
    return { label: 'Belum selesai', tone: 'amber', cls: 'pending' };
  }

  /* ========================================================================
   * FOLLOW-UP CARD
   * ====================================================================== */
  function followupCard(f, opts) {
    opts = opts || {};
    const p = opts.patient || patientOf(f.patientId);
    const st = followupStatus(f);
    const header = '<a href="#/app/pasien/' + f.patientId + '?tab=kunjungan" style="display:flex;align-items:center;gap:10px;min-width:0">' +
      U.avatar(p.name) + '<div><h4>' + S.esc(p.name) + '</h4><div class="meta">Kunjungan ' + S.fmtDate(f.date) + ' · oleh ' + S.esc(f.createdBy || 'Kader') + '</div></div></a>';

    const info = '<div class="fc-body">' +
      '<div class="fc-block"><div class="k">Riwayat / Keluhan</div><p>' + S.esc(f.riwayat || 'Tidak ada catatan.') + '</p></div>' +
      '<div class="fc-block"><div class="k">Rencana Kunjungan</div><p>' + S.esc((f.plans || []).join(', ') || 'Belum ditentukan') + '</p></div>' +
      (f.status !== 'pending' ? '<div class="fc-block"><div class="k">Hasil Kunjungan</div><p>' + S.esc(f.result || '—') + '</p></div>' +
        '<div class="fc-block"><div class="k">Edukasi &amp; Kendala</div><p>' + S.esc(f.education || '—') + (f.obstacle ? ' · Kendala: ' + S.esc(f.obstacle) : '') + '</p></div>' : '') +
    '</div>';

    const foot = '<div class="fc-foot">' +
      (f.status === 'pending'
        ? '<button type="button" class="btn btn-primary btn-sm" data-complete-followup="' + f.id + '">' + U.icon('check-circle') + 'Lengkapi Kunjungan</button>'
        : '<a class="btn btn-soft btn-sm" href="#/app/pasien/' + f.patientId + '?tab=kunjungan">' + U.icon('user') + 'Lihat Pasien</a>') +
      '<button type="button" class="btn btn-ghost btn-sm" data-del-followup="' + f.id + '" style="color:var(--red)">' + U.icon('trash') + 'Hapus</button>' +
    '</div>';

    return '<article class="followup-card ' + st.cls + '" data-followup-card data-status="' + f.status + '">' +
      '<div class="fc-head">' + header + U.badge(st.label, st.tone) + '</div>' + info + foot + '</article>';
  }

  /* ========================================================================
   * FOLLOW-UP MODAL
   * ====================================================================== */
  function openFollowupModal(user, patientId) {
    const patients = staffPatients(user);
    if (!patients.length) { U.toast('Tambahkan pasien terlebih dahulu.', 'error'); return; }
    const selected = patientId || (patients[0] && patients[0].id);
    U.modal({
      title: 'Catat Kunjungan Komunitas',
      subtitle: 'Dokumentasikan kunjungan dan rencana tindak lanjut pasien.',
      size: 'md',
      body: '<form id="followup-form" class="grid gap-sm" novalidate>' +
        '<div id="followup-form-error" class="auth-alert" role="alert"></div>' +
        '<div class="form-grid">' +
          '<div class="field span-2"><label for="fu-patient">Pasien <span class="req">*</span></label><select class="select" id="fu-patient">' +
            patients.map(function (p) { return '<option value="' + p.id + '"' + (p.id === selected ? ' selected' : '') + '>' + S.esc(p.name) + ' · ' + S.ageLabel(p.age) + '</option>'; }).join('') +
          '</select></div>' +
          '<div class="field"><label for="fu-date">Tanggal Kunjungan <span class="req">*</span></label><input class="input" id="fu-date" type="date" value="' + S.today() + '" max="' + S.today() + '" required></div>' +
          '<div class="field"><label for="fu-by">Petugas</label><input class="input" id="fu-by" type="text" value="' + S.esc(user.name) + '" readonly></div>' +
          '<div class="field span-2"><label for="fu-riwayat">Riwayat / Keluhan Pasien</label><textarea class="textarea" id="fu-riwayat" placeholder="Contoh: TD 158/96 mmHg, keluhan nyeri tengkuk, sering lupa minum obat malam."></textarea></div>' +
        '</div>' +
        '<div class="form-section"><div class="form-section-title">' + U.icon('clipboard-list') + 'Rencana Kunjungan</div>' +
          U.checkboxGrid('plans', PLANS, ['Pemeriksaan', 'Edukasi Kesehatan']) +
        '</div>' +
      '</form>',
      footer: '<button type="button" class="btn btn-outline" data-modal-close>Batal</button><button type="submit" form="followup-form" class="btn btn-primary">' + U.icon('check') + 'Simpan Kunjungan</button>',
      onMount: function (dialog, close) {
        const form = dialog.querySelector('#followup-form');
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          const result = S.store.addFollowup({
            patientId: dialog.querySelector('#fu-patient').value,
            date: dialog.querySelector('#fu-date').value,
            riwayat: dialog.querySelector('#fu-riwayat').value.trim(),
            plans: H.checkedValues(form, 'plans'),
            createdBy: dialog.querySelector('#fu-by').value.trim() || user.name
          });
          if (!result.ok) {
            const al = dialog.querySelector('#followup-form-error');
            al.innerHTML = U.icon('alert-circle') + '<span>' + S.esc(result.error) + '</span>';
            al.classList.add('show');
            return;
          }
          close();
          U.toast('Kunjungan berhasil dicatat.', 'success');
          S.reload();
        });
      }
    });
  }

  function openCompleteFollowup(user, f) {
    const p = patientOf(f.patientId);
    U.modal({
      title: 'Lengkapi Kunjungan',
      subtitle: S.esc(p.name) + ' · kunjungan ' + S.fmtDate(f.date),
      size: 'md',
      body: '<form id="complete-form" class="grid gap-sm" novalidate>' +
        '<div id="complete-form-error" class="auth-alert" role="alert"></div>' +
        '<div class="form-grid">' +
          '<div class="field"><label for="cf-status">Status Kunjungan</label><select class="select" id="cf-status"><option value="selesai">Selesai</option><option value="tidak_selesai">Tidak selesai</option></select></div>' +
          '<div class="field"><label for="cf-date">Tanggal Penyelesaian</label><input class="input" id="cf-date" type="date" value="' + S.today() + '"></div>' +
          '<div class="field span-2"><label for="cf-result">Hasil Kunjungan</label><textarea class="textarea" id="cf-result" placeholder="Contoh: Tekanan darah turun, keluhan berkurang, pasien memahami jadwal obat." required></textarea></div>' +
          '<div class="field span-2"><label for="cf-edu">Edukasi yang Diberikan</label><textarea class="textarea" id="cf-edu" placeholder="Contoh: diet rendah garam, kepatuhan obat, pemantauan tekanan darah."></textarea></div>' +
          '<div class="field span-2"><label for="cf-obstacle">Kendala</label><input class="input" id="cf-obstacle" placeholder="Contoh: jarak ke posbindu jauh / tidak ada kendala"></div>' +
          '<div class="field span-2"><label for="cf-by">Diselesaikan Oleh</label><input class="input" id="cf-by" type="text" value="' + S.esc(user.name) + '" readonly></div>' +
        '</div>' +
        '<div class="notice">' + U.icon('info') + '<span>Ringkasan rencana: ' + S.esc((f.plans || []).join(', ') || '—') + '</span></div>' +
      '</form>',
      footer: '<button type="button" class="btn btn-outline" data-modal-close>Batal</button><button type="submit" form="complete-form" class="btn btn-primary">' + U.icon('check-circle') + 'Simpan Hasil</button>',
      onMount: function (dialog, close) {
        const form = dialog.querySelector('#complete-form');
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          const result = S.store.completeFollowup(f.id, {
            status: dialog.querySelector('#cf-status').value,
            date: dialog.querySelector('#cf-date').value,
            result: dialog.querySelector('#cf-result').value.trim(),
            education: dialog.querySelector('#cf-edu').value.trim(),
            obstacle: dialog.querySelector('#cf-obstacle').value.trim(),
            completedBy: dialog.querySelector('#cf-by').value.trim() || user.name
          });
          if (!result.ok) {
            const al = dialog.querySelector('#complete-form-error');
            al.innerHTML = U.icon('alert-circle') + '<span>' + S.esc(result.error) + '</span>';
            al.classList.add('show');
            return;
          }
          close();
          U.toast('Hasil kunjungan berhasil disimpan.', 'success');
          S.reload();
        });
      }
    });
  }

  /* ========================================================================
   * FOLLOW-UP PAGE
   * ====================================================================== */
  S.pages.followup = function (params, user) {
    const patients = staffPatients(user);
    const ids = {};
    patients.forEach(function (p) { ids[p.id] = true; });
    const list = S.store.followupsFor().filter(function (f) { return ids[f.patientId]; });
    const pending = list.filter(function (f) { return f.status === 'pending'; });
    const done = list.filter(function (f) { return f.status === 'selesai'; });
    const failed = list.filter(function (f) { return f.status === 'tidak_selesai'; });
    const thisMonth = list.filter(function (f) { return (f.date || '').slice(0, 7) === S.today().slice(0, 7); });

    const head = H.pageHead('clipboard-list', 'Tindak Lanjut', 'Kunjungan Komunitas',
      'Catat kunjungan, lengkapi hasil, dan pantau penyelesaian tindak lanjut pasien.',
      '<button type="button" class="btn btn-primary" id="add-followup-btn">' + U.icon('plus') + 'Catat Kunjungan</button>');

    if (!patients.length) {
      return {
        title: 'Tindak Lanjut', subtitle: 'Kunjungan komunitas',
        content: H.pageHead('clipboard-list', 'Tindak Lanjut', 'Kunjungan Komunitas', '') +
          U.empty('user-plus', 'Belum ada pasien', 'Tambahkan pasien terlebih dahulu untuk mencatat kunjungan komunitas.', '<button type="button" class="btn btn-primary" data-action="add-patient">' + U.icon('plus') + 'Tambah Pasien</button>'),
        mount: function () { S.care.bindAddPatient(user); }
      };
    }

    const stats = '<div class="stat-grid">' +
      '<div class="stat-card"><div class="stat-top"><span class="stat-label">Belum Selesai</span>' + U.icBox('calendar-x', 'amber', 'sm') + '</div><div class="stat-value text-amber">' + pending.length + '</div><div class="stat-hint">Perlu dilengkapi</div></div>' +
      '<div class="stat-card"><div class="stat-top"><span class="stat-label">Selesai</span>' + U.icBox('calendar-check', 'green', 'sm') + '</div><div class="stat-value text-green">' + done.length + '</div><div class="stat-hint">Kunjungan tuntas</div></div>' +
      '<div class="stat-card"><div class="stat-top"><span class="stat-label">Tidak Selesai</span>' + U.icBox('calendar', 'red', 'sm') + '</div><div class="stat-value">' + failed.length + '</div><div class="stat-hint">Perlu kunjungan ulang</div></div>' +
      '<div class="stat-card"><div class="stat-top"><span class="stat-label">Bulan Ini</span>' + U.icBox('calendar', '', 'sm') + '</div><div class="stat-value">' + thisMonth.length + '</div><div class="stat-hint">Kunjungan tercatat</div></div>' +
    '</div>';

    const toolbar = '<div class="patient-toolbar">' +
      '<div class="detail-tabs" style="margin:0;border:0">' +
        '<button type="button" class="detail-tab active" data-fu-filter="all">Semua (' + list.length + ')</button>' +
        '<button type="button" class="detail-tab" data-fu-filter="pending">Belum selesai (' + pending.length + ')</button>' +
        '<button type="button" class="detail-tab" data-fu-filter="done">Selesai (' + done.length + ')</button>' +
      '</div>' +
      '<div class="inline-search" style="max-width:300px;margin-left:auto">' + U.icon('search') + '<input class="input" type="search" id="fu-search" placeholder="Cari nama pasien…" aria-label="Cari kunjungan"></div>' +
    '</div>';

    const cards = list.length ? list.map(function (f) {
      const p = patientOf(f.patientId);
      return followupCard(f, { patient: p });
    }).join('') : '';

    const empty = U.empty('calendar-check', 'Belum ada kunjungan', 'Catat kunjungan komunitas pertama untuk memulai tindak lanjut.', '<button type="button" class="btn btn-primary" id="add-followup-empty">' + U.icon('plus') + 'Catat Kunjungan</button>');

    function mount() {
      document.querySelectorAll('#add-followup-btn, #add-followup-empty').forEach(function (b) {
        b.addEventListener('click', function () { openFollowupModal(user, null); });
      });
      document.querySelectorAll('[data-complete-followup]').forEach(function (b) {
        b.addEventListener('click', function () {
          const f = list.find(function (x) { return x.id === b.getAttribute('data-complete-followup'); });
          if (f) openCompleteFollowup(user, f);
        });
      });
      document.querySelectorAll('[data-del-followup]').forEach(function (b) {
        b.addEventListener('click', function () {
          U.confirm({
            title: 'Hapus Kunjungan?', message: 'Catatan kunjungan dan hasilnya akan dihapus permanen.', tone: 'danger', confirmText: 'Hapus',
            onConfirm: function () { S.store.deleteFollowup(b.getAttribute('data-del-followup')); U.toast('Kunjungan dihapus.', 'info'); S.reload(); }
          });
        });
      });

      const filters = document.querySelectorAll('[data-fu-filter]');
      const search = document.getElementById('fu-search');
      const cardsEls = Array.prototype.slice.call(document.querySelectorAll('[data-followup-card]'));
      let filter = 'all';
      function apply() {
        const q = (search && search.value.trim().toLowerCase()) || '';
        cardsEls.forEach(function (card) {
          const statusOk = filter === 'all' || (filter === 'pending' ? card.getAttribute('data-status') === 'pending' : card.getAttribute('data-status') !== 'pending');
          const textOk = !q || card.textContent.toLowerCase().indexOf(q) >= 0;
          card.style.display = statusOk && textOk ? '' : 'none';
        });
      }
      filters.forEach(function (b) {
        b.addEventListener('click', function () {
          filter = b.getAttribute('data-fu-filter');
          filters.forEach(function (x) { x.classList.toggle('active', x === b); });
          apply();
        });
      });
      if (search) search.addEventListener('input', apply);
    }

    return {
      title: 'Tindak Lanjut',
      subtitle: 'Kunjungan komunitas pasien',
      content: head + stats + '<div class="mt-3">' + toolbar + '</div>' +
        '<div class="mt-2" id="followup-list">' + (list.length ? '<div class="card-grid" id="followup-grid">' + cards + '</div>' : empty) + '</div>',
      mount: mount
    };
  };

  /* ========================================================================
   * NURSING CARD
   * ====================================================================== */
  function nursingCard(n, opts) {
    opts = opts || {};
    const p = opts.patient || patientOf(n.patientId);
    const statuses = ['Aktif', 'Dalam Evaluasi', 'Selesai'];
    return '<article class="nursing-card" data-nursing-card>' +
      '<div class="nc-head">' + U.avatar(p.name) +
        '<div class="grow"><h4>' + S.esc(p.name) + '</h4><div class="meta">' + S.fmtDate(n.date) + ' · ' + S.esc(n.createdBy || 'Perawat') + '</div></div>' +
        U.statusBadge(n.status) +
      '</div>' +
      '<div class="nc-dx"><b>Diagnosis:</b> ' + S.esc((n.diagnosis || '').split(';').join('; ')) + '</div>' +
      '<div class="nc-foot">' +
        '<select class="select" data-status-nursing="' + n.id + '" aria-label="Ubah status asuhan">' +
          statuses.map(function (s) { return '<option' + (n.status === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') +
        '</select>' +
        '<button type="button" class="btn btn-soft btn-sm" data-view-nursing="' + n.id + '">' + U.icon('eye') + 'Lihat Dokumentasi</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-del-nursing="' + n.id + '" style="color:var(--red);margin-left:auto">' + U.icon('trash') + '</button>' +
      '</div></article>';
  }

  S.pages.nursing = function (params, user) {
    const patients = staffPatients(user);
    const ids = {};
    patients.forEach(function (p) { ids[p.id] = true; });
    const list = S.store.nursingFor().filter(function (n) { return ids[n.patientId]; });
    const active = list.filter(function (n) { return n.status === 'Aktif'; });
    const evaluating = list.filter(function (n) { return n.status === 'Dalam Evaluasi'; });
    const done = list.filter(function (n) { return n.status === 'Selesai'; });

    const head = H.pageHead('file-text', 'Asuhan Keperawatan', 'Dokumentasi Asuhan',
      'Kelola pengkajian, diagnosis, intervensi, implementasi, dan evaluasi keperawatan pasien.',
      '<button type="button" class="btn btn-primary" id="add-nursing-btn">' + U.icon('plus') + 'Tambah Dokumentasi</button>');

    if (!patients.length) {
      return {
        title: 'Asuhan Keperawatan', subtitle: 'Dokumentasi asuhan',
        content: H.pageHead('file-text', 'Asuhan Keperawatan', 'Dokumentasi Asuhan', '') +
          U.empty('user-plus', 'Belum ada pasien', 'Tambahkan pasien terlebih dahulu untuk membuat dokumentasi asuhan keperawatan.', '<button type="button" class="btn btn-primary" data-action="add-patient">' + U.icon('plus') + 'Tambah Pasien</button>'),
        mount: function () { S.care.bindAddPatient(user); }
      };
    }

    const stats = '<div class="stat-grid">' +
      '<div class="stat-card"><div class="stat-top"><span class="stat-label">Total Dokumentasi</span>' + U.icBox('file-text', '', 'sm') + '</div><div class="stat-value">' + list.length + '</div><div class="stat-hint">Seluruh asuhan</div></div>' +
      '<div class="stat-card"><div class="stat-top"><span class="stat-label">Aktif</span>' + U.icBox('clipboard-list', 'amber', 'sm') + '</div><div class="stat-value text-amber">' + active.length + '</div><div class="stat-hint">Masih dalam proses</div></div>' +
      '<div class="stat-card"><div class="stat-top"><span class="stat-label">Dalam Evaluasi</span>' + U.icBox('activity', '', 'sm') + '</div><div class="stat-value text-blue">' + evaluating.length + '</div><div class="stat-hint">Menunggu evaluasi</div></div>' +
      '<div class="stat-card"><div class="stat-top"><span class="stat-label">Selesai</span>' + U.icBox('check-circle', 'green', 'sm') + '</div><div class="stat-value text-green">' + done.length + '</div><div class="stat-hint">Tujuan tercapai</div></div>' +
    '</div>';

    const cards = list.length ? list.map(function (n) { return nursingCard(n, { patient: patientOf(n.patientId) }); }).join('') :
      U.empty('file-text', 'Belum ada dokumentasi asuhan', 'Mulai dokumentasi asuhan keperawatan pertama untuk pasien binaan Anda.', '<button type="button" class="btn btn-primary" id="add-nursing-empty">' + U.icon('plus') + 'Tambah Dokumentasi</button>');

    function mount() {
      document.querySelectorAll('#add-nursing-btn, #add-nursing-empty').forEach(function (b) {
        b.addEventListener('click', function () { openNursingModal(user, null); });
      });
      document.querySelectorAll('[data-status-nursing]').forEach(function (sel) {
        sel.addEventListener('change', function () {
          S.store.updateNursingStatus(sel.getAttribute('data-status-nursing'), sel.value);
          U.toast('Status asuhan diperbarui menjadi ' + sel.value + '.', 'success');
          S.reload();
        });
      });
      document.querySelectorAll('[data-view-nursing]').forEach(function (b) {
        b.addEventListener('click', function () { openNursingDetail(b.getAttribute('data-view-nursing')); });
      });
      document.querySelectorAll('[data-del-nursing]').forEach(function (b) {
        b.addEventListener('click', function () {
          U.confirm({
            title: 'Hapus Dokumentasi?', message: 'Seluruh isi dokumentasi asuhan akan dihapus permanen.', tone: 'danger', confirmText: 'Hapus',
            onConfirm: function () { S.store.deleteNursing(b.getAttribute('data-del-nursing')); U.toast('Dokumentasi asuhan dihapus.', 'info'); S.reload(); }
          });
        });
      });
    }

    return {
      title: 'Asuhan Keperawatan',
      subtitle: 'Dokumentasi asuhan pasien',
      content: head + stats + '<div class="mt-3">' + (list.length ? '<div class="card-grid">' + cards + '</div>' : '<div class="card">' + cards + '</div>') + '</div>',
      mount: mount
    };
  };

  /* ========================================================================
   * NURSING MODALS
   * ====================================================================== */
  function nursingFormHtml(user, patientId) {
    const patients = staffPatients(user);
    const selected = patientId || (patients[0] && patients[0].id);
    return '<form id="nursing-form" class="grid gap-sm" novalidate>' +
      '<div id="nursing-form-error" class="auth-alert" role="alert"></div>' +
      '<div class="form-grid">' +
        '<div class="field span-2"><label for="ns-patient">Pasien <span class="req">*</span></label><select class="select" id="ns-patient">' +
          patients.map(function (p) { return '<option value="' + p.id + '"' + (p.id === selected ? ' selected' : '') + '>' + S.esc(p.name) + ' · ' + S.ageLabel(p.age) + '</option>'; }).join('') +
        '</select></div>' +
        '<div class="field"><label for="ns-date">Tanggal Pengkajian</label><input class="input" id="ns-date" type="date" value="' + S.today() + '"></div>' +
        '<div class="field"><label for="ns-status">Status</label><select class="select" id="ns-status"><option>Aktif</option><option>Dalam Evaluasi</option><option>Selesai</option></select></div>' +
      '</div>' +
      '<div class="field"><label for="ns-assessment">Pengkajian (Data Subjektif &amp; Objektif) <span class="req">*</span></label><textarea class="textarea" id="ns-assessment" rows="3" placeholder="Keluhan, tanda vital, riwayat, dan data pendukung lainnya." required></textarea></div>' +
      '<div class="field"><label for="ns-diagnosis">Diagnosis Keperawatan <span class="req">*</span></label><textarea class="textarea" id="ns-diagnosis" rows="2" placeholder="Contoh: Nyeri akut berhubungan dengan peningkatan tekanan darah." required></textarea></div>' +
      '<div class="field"><label for="ns-outcome">Luaran / Tujuan (NOC)</label><textarea class="textarea" id="ns-outcome" rows="2" placeholder="Contoh: Dalam 3 hari nyeri berkurang dan tekanan darah mendekati target."></textarea></div>' +
      '<div class="field"><label for="ns-intervention">Intervensi (NIC)</label><textarea class="textarea" id="ns-intervention" rows="2" placeholder="Kaji nyeri dan tanda vital; edukasi kepatuhan obat; kolaborasi antihipertensi."></textarea></div>' +
      '<div class="field"><label for="ns-implementation">Implementasi</label><textarea class="textarea" id="ns-implementation" rows="2" placeholder="Tindakan yang telah dilakukan dan respons pasien."></textarea></div>' +
      '<div class="field"><label for="ns-evaluation">Evaluasi (SOAP / Catatan Perkembangan)</label><textarea class="textarea" id="ns-evaluation" rows="2" placeholder="Hasil evaluasi setelah tindakan keperawatan."></textarea></div>' +
    '</form>';
  }

  function openNursingModal(user, patientId) {
    if (!staffPatients(user).length) { U.toast('Tambahkan pasien terlebih dahulu.', 'error'); return; }
    U.modal({
      title: 'Tambah Dokumentasi Asuhan',
      subtitle: 'Lengkapi proses keperawatan pasien.',
      size: 'lg',
      body: nursingFormHtml(user, patientId),
      footer: '<button type="button" class="btn btn-outline" data-modal-close>Batal</button><button type="submit" form="nursing-form" class="btn btn-primary">' + U.icon('check') + 'Simpan Dokumentasi</button>',
      onMount: function (dialog, close) {
        dialog.querySelector('#nursing-form').addEventListener('submit', function (e) {
          e.preventDefault();
          const result = S.store.addNursing({
            patientId: dialog.querySelector('#ns-patient').value,
            date: dialog.querySelector('#ns-date').value,
            assessment: dialog.querySelector('#ns-assessment').value.trim(),
            diagnosis: dialog.querySelector('#ns-diagnosis').value.trim(),
            outcome: dialog.querySelector('#ns-outcome').value.trim(),
            intervention: dialog.querySelector('#ns-intervention').value.trim(),
            implementation: dialog.querySelector('#ns-implementation').value.trim(),
            evaluation: dialog.querySelector('#ns-evaluation').value.trim(),
            status: dialog.querySelector('#ns-status').value,
            createdBy: user.name
          });
          if (!result.ok) {
            const al = dialog.querySelector('#nursing-form-error');
            al.innerHTML = U.icon('alert-circle') + '<span>' + S.esc(result.error) + '</span>';
            al.classList.add('show');
            return;
          }
          close();
          U.toast('Dokumentasi asuhan berhasil disimpan.', 'success');
          S.reload();
        });
      }
    });
  }

  function openNursingDetail(id) {
    const n = S.store.db().nursing.find(function (x) { return x.id === id; });
    if (!n) { U.toast('Dokumentasi tidak ditemukan.', 'error'); return; }
    const p = patientOf(n.patientId);
    const blocks = [
      ['Pengkajian', 'assessment', 'clipboard-list'],
      ['Diagnosis Keperawatan', 'diagnosis', 'stethoscope'],
      ['Luaran / Tujuan (NOC)', 'outcome', 'target'],
      ['Intervensi (NIC)', 'intervention', 'clipboard'],
      ['Implementasi', 'implementation', 'check-circle'],
      ['Evaluasi', 'evaluation', 'activity']
    ];
    U.modal({
      title: 'Dokumentasi Asuhan',
      subtitle: S.esc(p.name) + ' · ' + S.fmtDate(n.date) + ' · ' + S.esc(n.createdBy || 'Perawat'),
      size: 'lg',
      body: '<div class="row-between wrap mb-2"><div class="row">' + U.avatar(p.name) + '<div><strong style="color:var(--navy)">' + S.esc(p.name) + '</strong><p class="small muted">' + S.ageLabel(p.age) + ' · ' + S.esc(p.region || '—') + '</p></div></div>' + U.statusBadge(n.status) + '</div>' +
        blocks.map(function (b) {
          return '<div class="card mb-2"><div class="card-head" style="padding:12px 15px"><div class="row"><span class="ic-box sm">' + U.icon(b[2]) + '</span><h3 style="font-size:.86rem;color:var(--navy)">' + b[0] + '</h3></div></div>' +
            '<div class="card-body" style="padding:12px 15px;font-size:.82rem;color:var(--ink-2);line-height:1.6;white-space:pre-line">' + S.esc(n[b[1]] || '—') + '</div></div>';
        }).join('') +
        '<div class="notice">' + U.icon('info') + '<span>Dokumentasi asuhan bersifat rahasia dan hanya digunakan untuk kepentingan pelayanan pasien.</span></div>',
      footer: '<button type="button" class="btn btn-outline" data-modal-close>Tutup</button>' +
        '<button type="button" class="btn btn-soft" id="ns-print">' + U.icon('printer') + 'Cetak</button>',
      onMount: function (dialog) {
        dialog.querySelector('#ns-print').addEventListener('click', function () {
          document.getElementById('print-area').innerHTML = dialog.querySelector('.modal-body').innerHTML;
          window.print();
          setTimeout(function () { document.getElementById('print-area').innerHTML = ''; }, 600);
        });
      }
    });
  }

  /* ========================================================================
   * REPORTS
   * ====================================================================== */
  function rangeSummary(type, rows) {
    if (type === 'bp') {
      const high = rows.filter(function (r) { return r.systolic >= 140 || r.diastolic >= 90; }).length;
      const avgSys = rows.length ? Math.round(S.avg(rows.map(function (r) { return r.systolic; }))) : 0;
      const avgDia = rows.length ? Math.round(S.avg(rows.map(function (r) { return r.diastolic; }))) : 0;
      return [
        { k: 'Total Pengukuran', v: rows.length },
        { k: 'TD Tinggi', v: high },
        { k: 'Rata-rata TD', v: rows.length ? avgSys + '/' + avgDia : '—' }
      ];
    }
    if (type === 'followup') {
      const done = rows.filter(function (r) { return r.status === 'Selesai'; }).length;
      const pending = rows.filter(function (r) { return r.status !== 'Selesai'; }).length;
      return [
        { k: 'Total Kunjungan', v: rows.length },
        { k: 'Selesai', v: done },
        { k: 'Belum Selesai', v: pending }
      ];
    }
    const withBP = rows.filter(function (r) { return r.lastBP; }).length;
    return [
      { k: 'Total Pasien', v: rows.length },
      { k: 'Punya Data TD', v: withBP },
      { k: 'Belum Ada TD', v: rows.length - withBP }
    ];
  }

  function buildReport(type, from, to, patientId, user) {
    const scope = staffPatients(user).filter(function (p) { return !patientId || p.id === patientId; });
    const inRange = function (d) { return d >= from && d <= to; };

    if (type === 'bp') {
      const rows = [];
      scope.forEach(function (p) {
        S.store.readingsFor(p.id).forEach(function (r) {
          if (!inRange(r.date)) return;
          const cls = S.store.classify(r.systolic, r.diastolic);
          rows.push({
            patient: p.name, date: r.date, time: r.time, systolic: r.systolic, diastolic: r.diastolic,
            pulse: r.pulse || '', rr: r.rr || '', spo2: r.spo2 || '', temp: r.temp || '',
            category: cls.label, recordedBy: r.recordedBy || ''
          });
        });
      });
      rows.sort(function (a, b) { return (b.date + b.time).localeCompare(a.date + a.time); });
      return { rows: rows, summary: rangeSummary(type, rows), headers: ['Pasien', 'Tanggal', 'Waktu', 'Sistolik', 'Diastolik', 'Nadi', 'Respirasi', 'SpO2', 'Suhu', 'Klasifikasi', 'Dicatat oleh'] };
    }

    if (type === 'followup') {
      const rows = [];
      scope.forEach(function (p) {
        S.store.followupsFor(p.id).forEach(function (f) {
          if (!inRange(f.date)) return;
          rows.push({
            patient: p.name, date: f.date, riwayat: f.riwayat || '', plans: (f.plans || []).join('; '),
            status: f.status === 'selesai' ? 'Selesai' : (f.status === 'tidak_selesai' ? 'Tidak selesai' : 'Belum selesai'),
            result: f.result || '', education: f.education || '', obstacle: f.obstacle || '',
            createdBy: f.createdBy || ''
          });
        });
      });
      rows.sort(function (a, b) { return b.date.localeCompare(a.date); });
      return { rows: rows, summary: rangeSummary(type, rows), headers: ['Pasien', 'Tanggal', 'Riwayat', 'Rencana', 'Status', 'Hasil', 'Edukasi', 'Kendala', 'Petugas'] };
    }

    const rows = scope.map(function (p) {
      const last = S.store.latestReading(p.id);
      return {
        name: p.name, age: p.age || '', gender: p.gender || '', region: p.region || '',
        duration: p.duration || '', lastBP: last ? last.systolic + '/' + last.diastolic : '',
        lastDate: last ? last.date : '', registered: (p.createdAt || '').slice(0, 10)
      };
    });
    return { rows: rows, summary: rangeSummary(type, rows), headers: ['Nama', 'Usia', 'Jenis Kelamin', 'Wilayah', 'Lama Hipertensi', 'TD Terakhir', 'Tanggal TD', 'Terdaftar'] };
  }

  function reportTable(type, data) {
    if (!data.rows.length) {
      return '<div class="table-empty">Tidak ada data pada rentang tanggal dan pasien yang dipilih.</div>';
    }
    let head = '';
    let body = '';
    if (type === 'bp') {
      head = '<tr><th>Pasien</th><th>Tanggal</th><th>TD</th><th>Klasifikasi</th><th>Tanda Vital</th><th>Dicatat</th></tr>';
      body = data.rows.map(function (r) {
        return '<tr><td><b>' + S.esc(r.patient) + '</b></td><td>' + S.fmtDate(r.date) + '<div class="small muted">' + r.time + '</div></td>' +
          '<td><b>' + r.systolic + '/' + r.diastolic + '</b> <span class="small muted">mmHg</span></td><td>' + S.esc(r.category) + '</td>' +
          '<td class="small muted">Nadi ' + (r.pulse || '—') + ' · RR ' + (r.rr || '—') + ' · SpO₂ ' + (r.spo2 || '—') + '% · Suhu ' + (r.temp || '—') + '°C</td>' +
          '<td class="small muted">' + S.esc(r.recordedBy || '—') + '</td></tr>';
      }).join('');
    } else if (type === 'followup') {
      head = '<tr><th>Pasien</th><th>Tanggal</th><th>Rencana</th><th>Status</th><th>Hasil</th><th>Petugas</th></tr>';
      body = data.rows.map(function (r) {
        return '<tr><td><b>' + S.esc(r.patient) + '</b></td><td>' + S.fmtDate(r.date) + '</td><td class="small">' + S.esc(r.plans || '—') + '</td>' +
          '<td>' + (r.status === 'Selesai' ? U.badge('Selesai', 'green') : r.status === 'Tidak selesai' ? U.badge('Tidak selesai', 'red') : U.badge('Belum selesai', 'amber')) + '</td>' +
          '<td class="small muted" style="max-width:260px">' + S.esc(r.result || '—') + '</td><td class="small muted">' + S.esc(r.createdBy || '—') + '</td></tr>';
      }).join('');
    } else {
      head = '<tr><th>Nama</th><th>Usia / JK</th><th>Wilayah</th><th>Lama Hipertensi</th><th>TD Terakhir</th><th>Terdaftar</th></tr>';
      body = data.rows.map(function (r) {
        return '<tr><td><b>' + S.esc(r.name) + '</b></td><td>' + S.esc(r.age || '—') + ' th · ' + S.esc(r.gender || '—') + '</td><td>' + S.esc(r.region || '—') + '</td>' +
          '<td>' + S.esc(r.duration || '—') + '</td><td><b>' + S.esc(r.lastBP || '—') + '</b>' + (r.lastDate ? '<div class="small muted">' + S.fmtDate(r.lastDate) + '</div>' : '') + '</td>' +
          '<td class="small muted">' + (r.registered ? S.fmtDate(r.registered) : '—') + '</td></tr>';
      }).join('');
    }
    return '<div class="table-wrap"><table class="data-table"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>';
  }

  S.pages.reports = function (params, user) {
    const patients = staffPatients(user);
    const today = S.today();
    const from = S.dateOffset(-30);
    const type = 'bp';

    const head = H.pageHead('chart-line', 'Laporan', 'Laporan & Rekapitulasi',
      'Filter data berdasarkan rentang tanggal dan pasien, lalu unduh dalam format CSV.',
      '<button type="button" class="btn btn-outline btn-sm" id="print-report-btn">' + U.icon('printer') + 'Cetak</button>');

    const form = '<div class="card"><div class="card-body"><form id="report-form">' +
      '<div class="report-filter">' +
        '<div class="field"><label for="rep-type">Jenis Laporan</label><select class="select" id="rep-type">' +
          '<option value="bp">Tekanan Darah</option><option value="followup">Tindak Lanjut</option><option value="patients">Data Pasien</option></select></div>' +
        '<div class="field"><label for="rep-from">Dari Tanggal</label><input class="input" id="rep-from" type="date" value="' + from + '"></div>' +
        '<div class="field"><label for="rep-to">Sampai Tanggal</label><input class="input" id="rep-to" type="date" value="' + today + '"></div>' +
        '<div class="field"><label for="rep-patient">Pasien</label><select class="select" id="rep-patient"><option value="">Semua pasien</option>' +
          patients.map(function (p) { return '<option value="' + p.id + '">' + S.esc(p.name) + '</option>'; }).join('') + '</select></div>' +
      '</div>' +
      '<div class="form-actions" style="margin-top:14px"><button type="submit" class="btn btn-primary btn-sm">' + U.icon('filter') + 'Terapkan Filter</button>' +
      '<button type="button" class="btn btn-soft btn-sm" id="export-report-btn">' + U.icon('download') + 'Unduh CSV</button></div>' +
      '</form></div></div>';

    const initial = buildReport(type, from, today, '', user);
    const output = '<div id="report-output" class="mt-3">' +
      '<div class="report-summary">' + initial.summary.map(function (s) { return '<div class="report-stat"><div class="k">' + s.k + '</div><div class="v">' + s.v + '</div></div>'; }).join('') + '</div>' +
      '<div class="card mt-3"><div class="card-head"><div><h2 id="report-title">Laporan Tekanan Darah</h2><p id="report-range">' + S.fmtDate(from) + ' – ' + S.fmtDate(today) + ' · Semua pasien</p></div>' +
        '<span class="badge badge-navy" id="report-count">' + initial.rows.length + ' baris</span></div>' +
        '<div id="report-table">' + reportTable(type, initial) + '</div></div></div>';

    function mount() {
      const formEl = document.getElementById('report-form');
      const formState = { type: type, from: from, to: today, patient: '' };
      let current = initial;

      function refresh() {
        if (formState.from > formState.to) {
          const tmp = formState.from; formState.from = formState.to; formState.to = tmp;
          document.getElementById('rep-from').value = formState.from;
          document.getElementById('rep-to').value = formState.to;
        }
        current = buildReport(formState.type, formState.from, formState.to, formState.patient, user);
        const labels = { bp: 'Laporan Tekanan Darah', followup: 'Laporan Tindak Lanjut', patients: 'Laporan Data Pasien' };
        const p = formState.patient ? patientOf(formState.patient) : null;
        document.getElementById('report-title').textContent = labels[formState.type];
        document.getElementById('report-range').textContent = S.fmtDate(formState.from) + ' – ' + S.fmtDate(formState.to) + ' · ' + (p ? p.name : 'Semua pasien');
        document.getElementById('report-count').textContent = current.rows.length + ' baris';
        document.getElementById('report-output').innerHTML =
          '<div class="report-summary">' + current.summary.map(function (s) { return '<div class="report-stat"><div class="k">' + s.k + '</div><div class="v">' + s.v + '</div></div>'; }).join('') + '</div>' +
          '<div class="card mt-3"><div class="card-head"><div><h2 id="report-title">' + labels[formState.type] + '</h2><p id="report-range">' + S.fmtDate(formState.from) + ' – ' + S.fmtDate(formState.to) + ' · ' + (p ? S.esc(p.name) : 'Semua pasien') + '</p></div>' +
          '<span class="badge badge-navy" id="report-count">' + current.rows.length + ' baris</span></div>' +
          '<div id="report-table">' + reportTable(formState.type, current) + '</div></div>';
      }

      formEl.addEventListener('submit', function (e) {
        e.preventDefault();
        formState.type = document.getElementById('rep-type').value;
        formState.from = document.getElementById('rep-from').value || from;
        formState.to = document.getElementById('rep-to').value || today;
        formState.patient = document.getElementById('rep-patient').value;
        refresh();
        U.toast('Filter laporan diterapkan.', 'info');
      });

      document.getElementById('export-report-btn').addEventListener('click', function () {
        if (!current.rows.length) { U.toast('Tidak ada data untuk diunduh.', 'error'); return; }
        const csvRows = current.rows.map(function (r) {
          if (formState.type === 'bp') return [r.patient, r.date, r.time, r.systolic, r.diastolic, r.pulse, r.rr, r.spo2, r.temp, r.category, r.recordedBy];
          if (formState.type === 'followup') return [r.patient, r.date, r.riwayat, r.plans, r.status, r.result, r.education, r.obstacle, r.createdBy];
          return [r.name, r.age, r.gender, r.region, r.duration, r.lastBP, r.lastDate, r.registered];
        });
        U.downloadCSV('sahate-laporan-' + formState.type + '-' + formState.from + '-sd-' + formState.to + '.csv', S.store.toCSV(current.headers, csvRows));
        U.toast('Laporan berhasil diunduh sebagai CSV.', 'success');
      });

      document.getElementById('print-report-btn').addEventListener('click', function () {
        const title = document.getElementById('report-title').textContent;
        const range = document.getElementById('report-range').textContent;
        const summary = document.getElementById('report-output').querySelector('.report-summary');
        const table = document.getElementById('report-table');
        const area = document.getElementById('print-area');
        area.innerHTML = '<div class="print-report"><h2>SAHATE — ' + S.esc(title) + '</h2>' +
          '<p>' + S.esc(range) + '</p>' +
          '<div class="print-report-summary">' + (summary ? summary.innerHTML : '') + '</div>' +
          (table ? table.innerHTML : '') + '</div>';
        window.print();
        setTimeout(function () { area.innerHTML = ''; }, 800);
      });
    }

    return {
      title: 'Laporan',
      subtitle: 'Rekapitulasi data pasien',
      content: head + form + output,
      mount: mount
    };
  };

  S.care = S.care || {};
  S.care.followupCard = followupCard;
  S.care.nursingCard = nursingCard;
  S.care.openFollowupModal = openFollowupModal;
  S.care.openCompleteFollowup = openCompleteFollowup;
  S.care.openNursingModal = openNursingModal;
  S.care.openNursingDetail = openNursingDetail;
  S.care.bindAddPatient = S.care.bindAddPatient || function (user) {
    document.querySelectorAll('[data-action="add-patient"]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (S.care.openPatientModal) S.care.openPatientModal(user, null);
      });
    });
  };

})(window.SAHATE);
