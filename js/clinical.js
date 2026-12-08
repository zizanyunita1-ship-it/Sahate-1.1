/* ==========================================================================
   SAHATE — blood-pressure monitoring, medication, self-management
   ========================================================================== */
window.SAHATE = window.SAHATE || {};
window.SAHATE.pages = window.SAHATE.pages || {};

(function (S) {
  'use strict';

  const U = S.ui;
  const H = S.ui.helpers;

  /* ========================================================================
   * BLOOD-PRESSURE / VITAL SIGNS MONITORING
   * ====================================================================== */
  S.pages.monitoring = function (params, user) {
    const p = S.store.activePatient(user);
    const isNurse = user.role === 'perawat';
    const isPatient = user.role === 'pasien';
    if (!p) return { title: 'Monitoring', subtitle: 'Pemantauan tekanan darah', content: H.noPatient() };

    const readings = S.store.readingsFor(p.id);
    const latest = readings.length ? readings[readings.length - 1] : null;
    const cls = latest ? S.store.classify(latest.systolic, latest.diastolic) : null;
    const last7 = readings.filter(function (r) { return r.date >= S.dateOffset(-6); });
    const avgSys = last7.length ? Math.round(S.avg(last7.map(function (r) { return r.systolic; }))) : null;
    const avgDia = last7.length ? Math.round(S.avg(last7.map(function (r) { return r.diastolic; }))) : null;
    const abnormal = readings.filter(function (r) { return S.store.classify(r.systolic, r.diastolic).tone === 'red'; }).length;

    const title = isNurse ? 'Monitoring Tanda Vital' : 'Monitoring Tekanan Darah';
    const subtitle = isPatient
      ? 'Catat hasil pengukuran dan pantau perkembangan tekanan darah Anda.'
      : 'Catat tanda vital pasien dan pantau perkembangan tekanan darahnya.';

    const head = H.pageHead('activity', isNurse ? 'Tanda Vital' : 'Monitoring', title, subtitle, H.staffPicker(user, p));

    const stats = '<div class="stat-grid">' +
      '<div class="stat-card"><div class="stat-top"><span class="stat-label">Terakhir</span>' + U.icBox('heart-pulse', cls && cls.tone === 'red' ? 'red' : '', 'sm') + '</div>' +
        '<div class="stat-value">' + (latest ? latest.systolic + '/' + latest.diastolic : '—') + ' <small>mmHg</small></div>' +
        '<div class="stat-hint">' + (latest ? S.relativeDay(latest.date) + ', ' + latest.time + (cls ? ' · ' + cls.label : '') : 'Belum ada pengukuran') + '</div></div>' +
      '<div class="stat-card"><div class="stat-top"><span class="stat-label">Rata-rata 7 Hari</span>' + U.icBox('chart-line', '', 'sm') + '</div>' +
        '<div class="stat-value">' + (avgSys ? avgSys + '/' + avgDia : '—') + ' <small>mmHg</small></div>' +
        '<div class="stat-hint">' + last7.length + ' pengukuran dalam 7 hari terakhir</div></div>' +
      '<div class="stat-card"><div class="stat-top"><span class="stat-label">Total Pengukuran</span>' + U.icBox('clipboard-list', 'green', 'sm') + '</div>' +
        '<div class="stat-value">' + readings.length + ' <small>kali</small></div>' +
        '<div class="stat-hint">Sejak profil dibuat</div></div>' +
      '<div class="stat-card"><div class="stat-top"><span class="stat-label">Perlu Perhatian</span>' + U.icBox('alert-triangle', 'amber', 'sm') + '</div>' +
        '<div class="stat-value">' + abnormal + ' <small>pengukuran</small></div>' +
        '<div class="stat-hint">TD ≥140/90 mmHg</div></div>' +
    '</div>';

    const extraFields = isNurse ? '<div class="field"><label for="bp-pulse">Nadi (x/menit)</label><input class="input" id="bp-pulse" type="number" inputmode="numeric" min="30" max="220" placeholder="Contoh: 82"></div>' +
      '<div class="field"><label for="bp-rr">Respirasi (x/menit)</label><input class="input" id="bp-rr" type="number" inputmode="numeric" min="8" max="60" placeholder="Contoh: 18"></div>' +
      '<div class="field"><label for="bp-spo2">SpO₂ (%)</label><input class="input" id="bp-spo2" type="number" inputmode="numeric" min="50" max="100" placeholder="Contoh: 98"></div>' +
      '<div class="field"><label for="bp-temp">Suhu (°C)</label><input class="input" id="bp-temp" type="number" step="0.1" min="30" max="45" placeholder="Contoh: 36.6"></div>' : '';

    const formCard = '<div class="card"><div class="card-head"><div><h2>' + (isNurse ? 'Catat Tanda Vital' : 'Catat Pengukuran') + '</h2><p>Isi hasil pengukuran yang baru dilakukan</p></div><span class="badge badge-navy">' + (isNurse ? 'Perawat' : isPatient ? 'Mandiri' : 'Kader') + '</span></div>' +
      '<div class="card-body"><form id="bp-form" novalidate><div class="form-grid">' +
        '<div class="field"><label for="bp-date">Tanggal <span class="req">*</span></label><input class="input" id="bp-date" type="date" value="' + S.today() + '" max="' + S.today() + '" required></div>' +
        '<div class="field"><label for="bp-time">Waktu <span class="req">*</span></label><input class="input" id="bp-time" type="time" value="' + S.isoTime() + '" required></div>' +
        '<div class="field"><label for="bp-sys">Sistolik (mmHg) <span class="req">*</span></label><input class="input" id="bp-sys" type="number" inputmode="numeric" min="50" max="300" placeholder="Contoh: 130" required></div>' +
        '<div class="field"><label for="bp-dia">Diastolik (mmHg) <span class="req">*</span></label><input class="input" id="bp-dia" type="number" inputmode="numeric" min="30" max="200" placeholder="Contoh: 80" required></div>' +
        extraFields +
      '</div>' +
      '<div class="notice mt-3" id="bp-class-hint">' + U.icon('info') + '<span>Nilai normal: <b>&lt;120/80 mmHg</b>. Klasifikasi akan ditampilkan otomatis setelah Anda mengisi angka sistolik dan diastolik.</span></div>' +
      '<div class="form-actions"><button type="submit" class="btn btn-primary">' + U.icon('check') + 'Simpan Pengukuran</button></div>' +
      '</form></div></div>';

    const guide = isPatient
      ? '<div class="card"><div class="card-head"><div><h2>Panduan Mengukur</h2><p>Agar hasil pengukuran akurat</p></div>' + U.icBox('gauge', '', 'sm') + '</div><div class="card-body"><div class="list-stack">' +
          ['Duduk tenang 5 menit sebelum mengukur.', 'Punggung bersandar, kaki di lantai, lengan setinggi jantung.', 'Hindari kopi, rokok, dan olahraga 30 menit sebelumnya.', 'Lakukan dua kali pengukuran dengan jeda 1 menit.', 'Catat hasil di SAHATE setiap kali mengukur.'].map(function (t) {
            return '<div class="task-row"><span class="check" style="background:var(--sky);border-color:#cfe4f2;color:var(--blue)">' + U.icon('check', 'icon-sm') + '</span><span class="task-text">' + t + '</span></div>';
          }).join('') +
        '</div><a class="btn btn-soft btn-sm btn-block mt-3" href="#/app/edukasi/artikel/pemantauan-mandiri">' + U.icon('book-open') + 'Baca panduan lengkap</a></div></div>'
      : '<div class="card"><div class="card-head"><div><h2>Klasifikasi Tekanan Darah</h2><p>Panduan cepat interpretasi</p></div></div><div class="card-body"><div class="list-stack">' +
          [['Normal', '<120 dan <80', 'green'], ['Meningkat', '120–129 dan <80', 'amber'], ['Hipertensi Tahap 1', '130–139 atau 80–89', 'amber'], ['Hipertensi Tahap 2', '≥140 atau ≥90', 'red'], ['Sangat Tinggi', '>180 dan/atau >120', 'red']].map(function (x) {
            return '<div class="list-row" style="padding:9px 10px"><span class="badge badge-' + x[2] + '">' + x[0] + '</span><div class="grow right small muted">' + x[1] + ' mmHg</div></div>';
          }).join('') +
        '</div><div class="notice mt-2">' + U.icon('alert-triangle') + '<span>TD sangat tinggi disertai keluhan berat memerlukan pertolongan segera.</span></div></div></div>';

    const chartCard = '<div class="card"><div class="card-head"><div><h2>Grafik Perkembangan Tekanan Darah</h2><p>' + Math.min(readings.length, 14) + ' pengukuran terakhir</p></div>' +
      '<div class="chart-legend"><span><i style="background:#0b6099"></i>Sistolik</span><span><i style="background:#d51f36"></i>Diastolik</span></div></div>' +
      '<div class="card-body">' + U.bpChart(readings, { limit: 14 }) +
        '<div class="chart-summary"><div>Rata-rata 7 hari<strong>' + (avgSys ? avgSys + '/' + avgDia : '—') + '</strong></div><div>Status terakhir<strong>' + (cls ? cls.label : '—') + '</strong></div><div>Pengukuran terakhir<strong>' + (latest ? S.fmtDate(latest.date) : '—') + '</strong></div></div>' +
      '</div></div>';

    const history = readings.slice().reverse().map(function (r) {
      const c = S.store.classify(r.systolic, r.diastolic);
      const extra = isNurse || r.pulse ? '<span class="small muted">Nadi ' + (r.pulse || '—') + ' · RR ' + (r.rr || '—') + ' · SpO₂ ' + (r.spo2 || '—') + '% · Suhu ' + (r.temp || '—') + '°C</span>' : '';
      return '<tr><td><b>' + S.fmtDate(r.date) + '</b><div class="small muted">' + r.time + '</div></td>' +
        '<td><b class="' + (c.tone === 'red' ? 'text-red' : '') + '">' + r.systolic + '/' + r.diastolic + '</b> <span class="small muted">mmHg</span></td>' +
        '<td><span class="badge badge-' + (c.tone === 'blue' ? 'navy' : c.tone) + '">' + S.esc(c.label) + '</span></td>' +
        '<td>' + extra + '<div class="small muted">Dicatat oleh ' + S.esc(r.recordedBy || '—') + '</div></td>' +
        '<td class="actions-cell"><button type="button" class="icon-btn js-del-reading" data-id="' + r.id + '" aria-label="Hapus pengukuran" title="Hapus" style="width:33px;height:33px">' + U.icon('trash', 'icon-sm') + '</button></td></tr>';
    }).join('');

    const historyCard = '<div class="card mt-3"><div class="card-head"><div><h2>Riwayat Tanda Vital</h2><p>' + readings.length + ' data tercatat</p></div>' +
      (readings.length ? '<button type="button" class="btn btn-outline btn-sm" id="export-bp-btn">' + U.icon('download') + 'Unduh CSV</button>' : '') + '</div>' +
      (readings.length ? '<div class="table-wrap"><table class="data-table"><thead><tr><th>Tanggal</th><th>Tekanan Darah</th><th>Klasifikasi</th><th>Tanda Vital Lain</th><th></th></tr></thead><tbody>' + history + '</tbody></table></div>' : '<div class="table-empty">Belum ada riwayat pengukuran.</div>') +
    '</div>';

    function mount() {
      const form = document.getElementById('bp-form');
      const sys = document.getElementById('bp-sys');
      const dia = document.getElementById('bp-dia');
      const hint = document.getElementById('bp-class-hint');

      function updateHint() {
        if (!hint) return;
        const s = Number(sys.value), d = Number(dia.value);
        if (!s || !d) { hint.className = 'notice mt-3'; hint.innerHTML = U.icon('info') + '<span>Nilai normal: <b>&lt;120/80 mmHg</b>. Klasifikasi akan ditampilkan otomatis setelah Anda mengisi angka sistolik dan diastolik.</span>'; return; }
        const c = S.store.classify(s, d);
        hint.className = 'notice mt-3' + (c.tone === 'red' ? ' danger' : c.tone === 'amber' ? ' warn' : '');
        hint.innerHTML = U.icon(c.tone === 'red' ? 'alert-triangle' : 'info') + '<span><b>' + c.label + '</b> — ' + s + '/' + d + ' mmHg. ' + S.esc(c.advice) + '</span>';
      }
      sys.addEventListener('input', updateHint);
      dia.addEventListener('input', updateHint);

      form.addEventListener('submit', function (e) {
        e.preventDefault();
        const s = Number(sys.value);
        const d = Number(dia.value);
        if (!s || !d) { U.toast('Sistolik dan diastolik wajib diisi.', 'error'); return; }
        const result = S.store.addReading({
          patientId: p.id, date: document.getElementById('bp-date').value, time: document.getElementById('bp-time').value,
          systolic: s, diastolic: d,
          pulse: isNurse ? document.getElementById('bp-pulse').value : null,
          rr: isNurse ? document.getElementById('bp-rr').value : null,
          spo2: isNurse ? document.getElementById('bp-spo2').value : null,
          temp: isNurse ? document.getElementById('bp-temp').value : null,
          recordedBy: isPatient ? user.name : (isNurse ? 'Perawat ' + user.name : 'Kader ' + user.name)
        });
        if (!result.ok) { U.toast(result.error, 'error'); return; }
        const c = S.store.classify(s, d);
        U.toast('Pengukuran tersimpan: ' + s + '/' + d + ' mmHg — ' + c.label + '.', c.tone === 'red' ? 'error' : 'success');
        S.reload();
      });

      document.querySelectorAll('.js-del-reading').forEach(function (btn) {
        btn.addEventListener('click', function () {
          U.confirm({
            title: 'Hapus Pengukuran?', message: 'Data pengukuran ini akan dihapus permanen dari riwayat.', tone: 'danger', confirmText: 'Hapus',
            onConfirm: function () { S.store.deleteReading(btn.getAttribute('data-id')); U.toast('Pengukuran dihapus.', 'info'); S.reload(); }
          });
        });
      });

      const exportBtn = document.getElementById('export-bp-btn');
      if (exportBtn) {
        exportBtn.addEventListener('click', function () {
          const rows = readings.map(function (r) {
            return [p.name, r.date, r.time, r.systolic, r.diastolic, r.pulse || '', r.rr || '', r.spo2 || '', r.temp || '', S.store.classify(r.systolic, r.diastolic).label, r.recordedBy || ''];
          });
          U.downloadCSV('sahate-tanda-vital-' + p.name.toLowerCase().replace(/\s+/g, '-') + '.csv',
            S.store.toCSV(['Pasien', 'Tanggal', 'Waktu', 'Sistolik', 'Diastolik', 'Nadi', 'Respirasi', 'SpO2', 'Suhu', 'Klasifikasi', 'Dicatat oleh'], rows));
          U.toast('Riwayat tanda vital diunduh sebagai CSV.', 'success');
        });
      }
    }

    return {
      title: title,
      subtitle: subtitle,
      content: head + '<div class="mt-2">' + stats + '</div>' +
        '<div class="dashboard-grid mt-3"><div class="dash-stack">' + formCard + '</div><div class="dash-stack">' + guide + '</div></div>' +
        '<div class="mt-3">' + chartCard + '</div>' + historyCard,
      mount: mount
    };
  };

  /* ========================================================================
   * MEDICATION & ADHERENCE
   * ====================================================================== */
  S.pages.medicines = function (params, user) {
    const p = S.store.activePatient(user);
    if (!p) return { title: 'Obat & Kepatuhan', subtitle: 'Kelola obat dan pengingat', content: H.pageHead('pill', 'Pengobatan', 'Obat & Kepatuhan', '') + U.empty('user', 'Profil tidak tersedia', 'Profil pasien belum lengkap.') };

    const meds = S.store.medsFor(p.id);
    const reminders = S.store.remindersFor(p.id);
    const adh = S.store.adherenceSummary(p.id);
    const next = S.store.nextReminder(p.id);
    const takenToday = meds.filter(function (m) { return S.store.medTakenToday(m.id); }).length;

    const stats = '<div class="stat-grid">' +
      '<div class="stat-card"><div class="stat-top"><span class="stat-label">Kepatuhan 7 Hari</span>' + U.icBox('clipboard-check', adh.percent >= 75 ? 'green' : 'amber', 'sm') + '</div><div class="stat-value">' + adh.percent + '%</div><div class="stat-hint">' + adh.taken + ' dari ' + adh.expected + ' jadwal tercatat</div></div>' +
      '<div class="stat-card"><div class="stat-top"><span class="stat-label">Obat Aktif</span>' + U.icBox('pill', '', 'sm') + '</div><div class="stat-value">' + meds.length + '</div><div class="stat-hint">Sesuai resep yang tercatat</div></div>' +
      '<div class="stat-card"><div class="stat-top"><span class="stat-label">Diminum Hari Ini</span>' + U.icBox('check-circle', 'green', 'sm') + '</div><div class="stat-value">' + takenToday + '/' + meds.length + '</div><div class="stat-hint">' + (meds.length ? (takenToday === meds.length ? 'Semua obat sudah ditandai' : 'Masih ada obat yang belum ditandai') : 'Belum ada obat') + '</div></div>' +
      '<div class="stat-card"><div class="stat-top"><span class="stat-label">Pengingat Berikutnya</span>' + U.icBox('bell', 'amber', 'sm') + '</div><div class="stat-value">' + (next ? next.time : '—') + '</div><div class="stat-hint">' + (next ? S.esc(next.label) + ' · ' + S.esc(next.relative) : 'Belum ada pengingat') + '</div></div>' +
    '</div>';

    const medList = meds.length ? meds.map(function (m) {
      const taken = S.store.medTakenToday(m.id);
      return '<div class="med-card mb-2"><div class="med-head">' + U.icBox('pill', taken ? 'green' : '', '') +
        '<div class="grow"><h4>' + S.esc(m.name) + '</h4><div class="med-sub">Dosis ' + S.esc(m.dose) + ' · ' + S.esc(m.frequency) + (m.type ? ' · ' + S.esc(m.type) : '') + '</div>' +
          '<div class="med-times">' + (m.times || []).map(function (t) { return '<span class="chip">' + U.icon('clock', 'icon-sm') + t + '</span>'; }).join('') + '</div></div>' +
        '<button type="button" class="icon-btn" data-del-med="' + m.id + '" aria-label="Hapus obat" title="Hapus obat" style="width:32px;height:32px">' + U.icon('trash', 'icon-sm') + '</button></div>' +
        '<div class="med-foot">' + (taken ? '<span class="taken-pill">' + U.icon('check-circle') + 'Sudah diminum hari ini</span><button type="button" class="link-btn" data-undo-med="' + m.id + '">Batalkan</button>'
          : '<span class="small muted">Belum ditandai diminum</span><button type="button" class="btn btn-success-soft btn-sm" data-take-med="' + m.id + '">' + U.icon('check') + 'Tandai diminum</button>') + '</div></div>';
    }).join('') : U.empty('pill', 'Belum ada obat', 'Tambahkan obat sesuai resep dokter untuk memantau kepatuhan minum obat.', '<button type="button" class="btn btn-primary" id="empty-add-med">' + U.icon('plus') + 'Tambah Obat</button>');

    const medCard = '<div class="card"><div class="card-head"><div><h2>Obat Saya</h2><p>Catat obat sesuai resep dan pantau kepatuhan</p></div><button type="button" class="btn btn-primary btn-sm" id="add-med-btn">' + U.icon('plus') + 'Tambah Obat</button></div><div class="card-body">' + medList + '</div></div>';

    const adhDays = '<div class="adherence-days">' + adh.days.map(function (d) {
      return '<div class="day ' + (d.percent >= 100 ? 'on' : d.percent > 0 ? 'on' : 'miss') + '" title="' + S.fmtDate(d.date) + ': ' + d.percent + '%" style="' + (d.percent > 0 && d.percent < 100 ? 'background:#f0c05a' : '') + '"></div>';
    }).join('') + '</div>';

    const adhCard = '<div class="card"><div class="card-head"><div><h2>Kepatuhan Minum Obat</h2><p>7 hari terakhir</p></div></div><div class="card-body">' +
      '<div class="ring-card"><div>' + U.progressRing(adh.percent, { size: 96, stroke: 8, tone: adh.percent >= 75 ? 'green' : adh.percent >= 50 ? 'amber' : 'red', label: '7 hari' }) + '</div>' +
        '<div class="ring-copy"><strong>' + (adh.percent >= 75 ? 'Kepatuhan baik' : adh.percent >= 50 ? 'Perlu ditingkatkan' : 'Kepatuhan rendah') + '</strong>' +
          '<p>' + adh.taken + ' dari ' + adh.expected + ' jadwal minum obat tercatat dalam 7 hari terakhir.</p></div></div>' +
      '<div class="mt-3"><div class="row-between small mb-1"><span class="muted">Rincian harian</span><span class="muted">' + S.fmtDate(adh.days[0].date) + ' – ' + S.fmtDate(adh.days[6].date) + '</span></div>' + adhDays + '</div>' +
      '<div class="notice mt-3">' + U.icon('info') + '<span>Persentase dihitung dari jumlah jadwal obat yang ditandai diminum dibandingkan total jadwal.</span></div>' +
    '</div></div>';

    const adherenceHistory = '<div class="card mt-3"><div class="card-head"><div><h2>Riwayat Kepatuhan Pasien</h2><p>Rekap minum obat 7 hari terakhir</p></div>' +
      '<span class="badge badge-' + (adh.percent >= 75 ? 'green' : adh.percent >= 50 ? 'amber' : 'red') + '">' + (adh.percent >= 75 ? 'Patuh' : 'Belum patuh') + '</span></div>' +
      '<div class="card-body"><div class="table-wrap"><table class="data-table"><thead><tr><th>Tanggal</th><th>Jadwal</th><th>Ditandai diminum</th><th>Status</th></tr></thead><tbody>' +
      adh.days.map(function (d) {
        const status = d.expected && d.taken >= d.expected ? 'Patuh' : d.taken ? 'Sebagian' : 'Tidak tercatat';
        const tone = status === 'Patuh' ? 'green' : status === 'Sebagian' ? 'amber' : 'red';
        return '<tr><td>' + S.fmtDate(d.date) + '</td><td>' + d.expected + '</td><td>' + d.taken + '</td><td><span class="badge badge-' + tone + '">' + status + '</span></td></tr>';
      }).join('') + '</tbody></table></div></div></div>';

    const sevenRights = '<div class="notice mt-3">' + U.icon('shield-check') + '<span><b>Note: 7 Benar Obat</b><br>Benar Pasien, Benar Obat, Benar Dosis, Benar Cara/Rute, Benar Waktu, Benar Informasi, Benar Dokumentasi.</span></div>';

    const reminderList = reminders.length ? '<div class="list-stack">' + reminders.map(function (r) {
      return '<div class="list-row"><span class="ic-box ' + (r.type === 'Kunjungan' ? 'amber' : '') + '">' + U.icon(r.type === 'Kunjungan' ? 'calendar' : 'bell') + '</span>' +
        '<div class="grow"><strong>' + S.esc(r.medName) + '</strong><p>' + S.esc(r.type || 'Obat') + ' · ' + S.fmtDate(r.date) + ', ' + r.time + (r.note ? ' · ' + S.esc(r.note) : '') + '</p></div>' +
        '<button type="button" class="icon-btn" data-del-rem="' + r.id + '" aria-label="Hapus pengingat" title="Hapus" style="width:32px;height:32px">' + U.icon('trash', 'icon-sm') + '</button></div>';
    }).join('') + '</div>' : '<p class="muted small">Belum ada pengingat. Tambahkan pengingat agar jadwal minum obat tidak terlewat.</p>';

    const reminderCard = '<div class="card"><div class="card-head"><div><h2>Pengingat</h2><p>Jadwal obat dan kontrol</p></div><button type="button" class="btn btn-soft btn-sm" id="add-rem-btn">' + U.icon('plus') + 'Tambah Pengingat</button></div><div class="card-body">' + reminderList + '</div></div>';

    const edu = '<div class="edu-highlight"><div><span class="eyebrow">' + U.icon('video') + 'Video Animasi</span><h3>Kepatuhan minum obat</h3><p>Tonton animasi singkat tentang pentingnya minum obat secara teratur.</p></div><a class="btn btn-white btn-sm" href="#/app/edukasi?tab=video">Tonton sekarang ' + U.icon('arrow-right', 'icon-sm') + '</a></div>';

    function openMedModal() {
      U.modal({
        title: 'Tambah Obat', subtitle: 'Catat obat sesuai resep dokter.', size: 'md',
        body: '<form id="med-form" class="grid gap-sm">' +
          '<div id="med-form-error" class="auth-alert" role="alert"></div>' +
          '<div class="form-grid"><div class="field"><label for="med-name">Nama Obat <span class="req">*</span></label><input class="input" id="med-name" placeholder="Contoh: Amlodipine" required></div>' +
          '<div class="field"><label for="med-dose">Dosis</label><input class="input" id="med-dose" placeholder="Contoh: 5 mg"></div>' +
          '<div class="field"><label for="med-freq">Frekuensi</label><input class="input" id="med-freq" placeholder="Contoh: 2x1"></div>' +
          '<div class="field"><label for="med-type">Jenis Obat</label><select class="select" id="med-type"><option>Tablet</option><option>Kapsul</option><option>Sirup</option><option>Injeksi</option><option>Lainnya</option></select></div>' +
          '<div class="field"><label for="med-time1">Jam Minum 1</label><input class="input" id="med-time1" type="time" value="07:00" required></div>' +
          '<div class="field"><label for="med-time2">Jam Minum 2 (opsional)</label><input class="input" id="med-time2" type="time"></div></div>' +
        '</form>',
        footer: '<button type="button" class="btn btn-outline" data-modal-close>Batal</button><button type="submit" form="med-form" class="btn btn-primary">Simpan Obat</button>',
        onMount: function (dialog, close) {
          dialog.querySelector('#med-form').addEventListener('submit', function (e) {
            e.preventDefault();
            const times = [dialog.querySelector('#med-time1').value, dialog.querySelector('#med-time2').value].filter(Boolean);
            const result = S.store.addMed({
              patientId: p.id, name: dialog.querySelector('#med-name').value, dose: dialog.querySelector('#med-dose').value,
              frequency: dialog.querySelector('#med-freq').value, type: dialog.querySelector('#med-type').value, times: times
            });
            if (!result.ok) {
              const al = dialog.querySelector('#med-form-error');
              al.innerHTML = U.icon('alert-circle') + '<span>' + S.esc(result.error) + '</span>';
              al.classList.add('show');
              return;
            }
            close(); U.toast('Obat berhasil ditambahkan.', 'success'); S.reload();
          });
        }
      });
    }

    function openReminderModal() {
      U.modal({
        title: 'Tambah Pengingat', subtitle: 'Atur pengingat minum obat atau kontrol.', size: 'md',
        body: '<form id="rem-form" class="grid gap-sm">' +
          '<div id="rem-form-error" class="auth-alert" role="alert"></div>' +
          '<div class="form-grid"><div class="field"><label for="rem-name">Nama Obat / Pengingat <span class="req">*</span></label><input class="input" id="rem-name" placeholder="Contoh: Amlodipine" required></div>' +
          '<div class="field"><label for="rem-type">Jenis</label><select class="select" id="rem-type"><option>Tablet</option><option>Kapsul</option><option>Sirup</option><option>Kunjungan</option><option>Lainnya</option></select></div>' +
          '<div class="field"><label for="rem-date">Tanggal <span class="req">*</span></label><input class="input" id="rem-date" type="date" value="' + S.today() + '" required></div>' +
          '<div class="field"><label for="rem-time">Jam <span class="req">*</span></label><input class="input" id="rem-time" type="time" value="07:00" required></div>' +
          '<div class="field span-2"><label for="rem-note">Catatan</label><input class="input" id="rem-note" placeholder="Contoh: sesudah sarapan"></div></div>' +
        '</form>',
        footer: '<button type="button" class="btn btn-outline" data-modal-close>Batal</button><button type="submit" form="rem-form" class="btn btn-primary">Simpan Pengingat</button>',
        onMount: function (dialog, close) {
          dialog.querySelector('#rem-form').addEventListener('submit', function (e) {
            e.preventDefault();
            const result = S.store.addReminder({
              patientId: p.id, medName: dialog.querySelector('#rem-name').value, type: dialog.querySelector('#rem-type').value,
              date: dialog.querySelector('#rem-date').value, time: dialog.querySelector('#rem-time').value, note: dialog.querySelector('#rem-note').value
            });
            if (!result.ok) {
              const al = dialog.querySelector('#rem-form-error');
              al.innerHTML = U.icon('alert-circle') + '<span>' + S.esc(result.error) + '</span>';
              al.classList.add('show');
              return;
            }
            close(); U.toast('Pengingat berhasil ditambahkan.', 'success'); S.reload();
          });
        }
      });
    }

    function mount() {
      document.getElementById('add-med-btn').addEventListener('click', openMedModal);
      const emptyAdd = document.getElementById('empty-add-med');
      if (emptyAdd) emptyAdd.addEventListener('click', openMedModal);
      document.getElementById('add-rem-btn').addEventListener('click', openReminderModal);

      document.querySelectorAll('[data-take-med]').forEach(function (b) {
        b.addEventListener('click', function () { S.store.markMedTaken(b.getAttribute('data-take-med')); U.toast('Obat ditandai sudah diminum.', 'success'); S.reload(); });
      });
      document.querySelectorAll('[data-undo-med]').forEach(function (b) {
        b.addEventListener('click', function () { S.store.undoMedTaken(b.getAttribute('data-undo-med')); U.toast('Tanda minum obat dibatalkan.', 'info'); S.reload(); });
      });
      document.querySelectorAll('[data-del-med]').forEach(function (b) {
        b.addEventListener('click', function () {
          U.confirm({ title: 'Hapus Obat?', message: 'Obat dan catatan minumnya akan dihapus dari daftar.', tone: 'danger', confirmText: 'Hapus', onConfirm: function () { S.store.deleteMed(b.getAttribute('data-del-med')); U.toast('Obat dihapus.', 'info'); S.reload(); } });
        });
      });
      document.querySelectorAll('[data-del-rem]').forEach(function (b) {
        b.addEventListener('click', function () {
          U.confirm({ title: 'Hapus Pengingat?', message: 'Pengingat ini akan dihapus permanen.', tone: 'danger', confirmText: 'Hapus', onConfirm: function () { S.store.deleteReminder(b.getAttribute('data-del-rem')); U.toast('Pengingat dihapus.', 'info'); S.reload(); } });
        });
      });
    }

    return {
      title: 'Obat & Kepatuhan',
      subtitle: 'Catat obat sesuai resep dan pantau kepatuhan',
      content: H.pageHead('pill', 'Pengobatan', 'Obat & Kepatuhan', 'Catat obat sesuai resep, atur pengingat, dan pantau kepatuhan minum obat.') +
        '<div class="mt-2">' + stats + '</div>' +
         '<div class="dashboard-grid mt-3"><div class="dash-stack">' + medCard + '</div><div class="dash-stack">' + adhCard + adherenceHistory + sevenRights + reminderCard + edu + '</div></div>',
      mount: mount
    };
  };

  /* ========================================================================
   * DAILY SELF-MANAGEMENT
   * ====================================================================== */
  S.pages.selfManagement = function (params, user) {
    const p = S.store.activePatient(user);
    if (!p) return { title: 'Self-Management', subtitle: 'Checklist aktivitas harian', content: H.pageHead('list-checks', 'Self-Management', 'Checklist Harian', '') + U.empty('user', 'Profil tidak tersedia', 'Profil pasien belum lengkap.') };

    const log = S.store.selfLog(p.id);
    const pct = Math.round((log.length / S.SELF_DAILY_ITEMS.length) * 100);
    const week = S.store.selfWeek(p.id);
    const tone = pct >= 75 ? 'green' : pct >= 50 ? 'amber' : 'red';

    const header = '<div class="card"><div class="card-body"><div class="row-between wrap" style="gap:22px">' +
      '<div class="row" style="gap:22px"><div class="self-ring">' + U.progressRing(pct, { size: 116, stroke: 10, tone: tone, label: 'hari ini' }) + '</div>' +
        '<div><span class="eyebrow">' + U.icon('list-checks') + S.fmtDateLong(S.today()) + '</span>' +
          '<h2 style="font-size:1.3rem;color:var(--navy);margin-top:5px">Penyelesaian hari ini</h2>' +
          '<p class="muted small" style="margin-top:4px" id="self-summary-text">' + log.length + ' dari ' + S.SELF_DAILY_ITEMS.length + ' aktivitas pengelolaan diri telah diselesaikan.</p>' +
          '<div style="max-width:250px;margin-top:10px">' + U.progressBar(pct, tone) + '</div></div></div>' +
      '<div class="row wrap"><button type="button" class="btn btn-soft btn-sm" id="complete-all">' + U.icon('check-circle') + 'Selesaikan semua</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" id="reset-self">' + U.icon('refresh') + 'Reset</button></div>' +
    '</div></div></div>';

    const categories = S.SELF_DAILY.map(function (cat) {
      const catLog = cat.items.filter(function (i) { return log.indexOf(i.id) >= 0; }).length;
      return '<section class="checklist-section" data-cat="' + cat.key + '">' +
        '<div class="checklist-head">' + U.icBox(cat.icon, cat.color === 'navy' ? 'navy' : cat.color, 'sm') +
          '<div class="grow"><h4>' + cat.key + '. ' + S.esc(cat.title) + '</h4><div class="small muted">' + cat.items.length + ' aktivitas</div></div>' +
          '<div class="right" style="display:flex;align-items:center;gap:8px"><span class="cat-count small strong text-blue">' + catLog + '/' + cat.items.length + '</span>' +
            '<div class="progress-mini" style="width:64px"><div class="progress ' + (catLog === cat.items.length ? 'green' : '') + '" style="height:6px"><span style="width:' + (catLog / cat.items.length * 100) + '%"></span></div></div></div>' +
        '</div><div class="checklist-items">' +
          cat.items.map(function (item) {
            const checked = log.indexOf(item.id) >= 0;
            return '<label class="check-row"><input type="checkbox" class="js-self-check" data-id="' + item.id + '"' + (checked ? ' checked' : '') + '><span class="box">' + U.icon('check') + '</span><span class="check-label">' + S.esc(item.text) + '</span></label>';
          }).join('') +
        '</div></section>';
    }).join('');

    const weekCard = '<div class="card"><div class="card-head"><div><h2>7 Hari Terakhir</h2><p>Konsistensi pengelolaan diri</p></div></div><div class="card-body">' +
      '<div class="week-bars">' + week.map(function (w, i) {
        const cls = w.percent >= 75 ? 'hi' : w.percent >= 50 ? 'mid' : 'low';
        const d = S.parseISO(w.date);
        return '<div class="week-bar"><span class="p">' + w.percent + '%</span><div class="bar ' + cls + '" style="height:' + Math.max(4, w.percent) + '%"' + (i === week.length - 1 ? ' id="week-today"' : '') + '></div><span class="d">' + (i === week.length - 1 ? 'Kini' : S.CONST.DAYS[d.getDay()]) + '</span></div>';
      }).join('') + '</div>' +
      '<div class="notice mt-3">' + U.icon('sparkles') + '<span>Konsistensi lebih penting daripada kesempurnaan. Lakukan sedikit demi sedikit setiap hari.</span></div>' +
    '</div></div>';

    const tips = '<div class="card"><div class="card-head"><div><h2>Tips Menjaga Konsistensi</h2></div>' + U.icBox('sparkles', 'amber', 'sm') + '</div><div class="card-body"><div class="list-stack">' +
      ['Tempel checklist di tempat yang mudah terlihat.', 'Sambungkan kebiasaan baru dengan rutinitas yang sudah ada.', 'Ajak keluarga untuk saling mengingatkan.', 'Rayakan kemajuan kecil yang Anda capai.'].map(function (t) {
        return '<div class="list-row" style="padding:9px 10px"><span class="ic-box sm" style="width:28px;height:28px">' + U.icon('check', 'icon-sm') + '</span><div class="grow small">' + t + '</div></div>';
      }).join('') + '</div><a class="btn btn-soft btn-sm btn-block mt-3" href="#/app/edukasi?tab=selfmanagement">' + U.icon('book-open') + 'Baca edukasi self-management</a></div></div>';

    function mount() {
      let wasFull = pct >= 100;

      function updateUI() {
        const all = Array.prototype.slice.call(document.querySelectorAll('.js-self-check'));
        const done = all.filter(function (c) { return c.checked; }).length;
        const total = all.length;
        const percent = Math.round((done / total) * 100);
        const toneNow = percent >= 75 ? 'green' : percent >= 50 ? 'amber' : 'red';
        const ringValue = document.querySelector('.self-ring .ring-value strong');
        if (ringValue) ringValue.textContent = percent + '%';
        const ringCircle = document.querySelector('.self-ring .ring svg circle:last-of-type');
        if (ringCircle) {
          const r = Number(ringCircle.getAttribute('r'));
          const c = 2 * Math.PI * r;
          ringCircle.setAttribute('stroke-dashoffset', (c - (percent / 100) * c).toFixed(1));
        }
        const summary = document.getElementById('self-summary-text');
        if (summary) summary.textContent = done + ' dari ' + total + ' aktivitas pengelolaan diri telah diselesaikan.';
        const bar = document.querySelector('.self-ring + div .progress > span') || document.querySelector('.self-ring')?.parentElement?.parentElement?.querySelector('.progress > span');
        const topBar = document.querySelector('.card-body .progress > span');
        // update the first top progress bar robustly
        const headerBar = document.querySelector('.self-ring')?.closest('.card-body')?.querySelector('.progress > span');
        if (headerBar) { headerBar.style.width = percent + '%'; headerBar.parentElement.className = 'progress ' + toneNow; }

        document.querySelectorAll('.checklist-section').forEach(function (sec) {
          const inputs = Array.prototype.slice.call(sec.querySelectorAll('.js-self-check'));
          const on = inputs.filter(function (i) { return i.checked; }).length;
          const count = sec.querySelector('.cat-count');
          if (count) count.textContent = on + '/' + inputs.length;
          const barEl = sec.querySelector('.progress');
          if (barEl) {
            barEl.className = 'progress ' + (on === inputs.length ? 'green' : '');
            barEl.querySelector('span').style.width = (on / inputs.length * 100) + '%';
          }
        });

        const todayBar = document.getElementById('week-today');
        if (todayBar) {
          todayBar.style.height = Math.max(4, percent) + '%';
          todayBar.className = 'bar ' + (percent >= 75 ? 'hi' : percent >= 50 ? 'mid' : 'low');
          const pLabel = todayBar.parentElement.querySelector('.p');
          if (pLabel) pLabel.textContent = percent + '%';
        }

        if (percent === 100 && !wasFull) {
          wasFull = true;
          U.toast('Luar biasa! Semua checklist hari ini selesai. Pertahankan kebiasaan sehat Anda.', 'success');
        }
        if (percent < 100) wasFull = false;
      }

      document.querySelectorAll('.js-self-check').forEach(function (input) {
        input.addEventListener('change', function () {
          S.store.toggleSelfItem(p.id, input.getAttribute('data-id'), input.checked);
          updateUI();
        });
      });

      document.getElementById('complete-all').addEventListener('click', function () {
        document.querySelectorAll('.js-self-check:not(:checked)').forEach(function (input) {
          input.checked = true;
          S.store.toggleSelfItem(p.id, input.getAttribute('data-id'), true);
        });
        updateUI();
        U.toast('Semua aktivitas ditandai selesai. Kerja bagus!', 'success');
      });

      document.getElementById('reset-self').addEventListener('click', function () {
        U.confirm({
          title: 'Reset Checklist Hari Ini?', message: 'Semua tanda centang hari ini akan dihapus.', tone: 'danger', confirmText: 'Reset',
          onConfirm: function () {
            document.querySelectorAll('.js-self-check:checked').forEach(function (input) {
              input.checked = false;
              S.store.toggleSelfItem(p.id, input.getAttribute('data-id'), false);
            });
            updateUI();
            U.toast('Checklist hari ini direset.', 'info');
          }
        });
      });
    }

    return {
      title: 'Self-Management',
      subtitle: 'Checklist aktivitas pengelolaan diri harian',
      content: H.pageHead('list-checks', 'Pengelolaan Diri', 'Self-Management Harian', 'Centang aktivitas yang sudah Anda lakukan hari ini. Perubahan tersimpan otomatis.', '') +
        header +
        '<div class="dashboard-grid mt-3"><div>' + categories + '</div><div class="dash-stack">' + weekCard + tips + '</div></div>',
      mount: mount
    };
  };

})(window.SAHATE);
