/* ==========================================================================
   SAHATE — hypertension screening: knowledge, adherence, self-management
   ========================================================================== */
window.SAHATE = window.SAHATE || {};
window.SAHATE.pages = window.SAHATE.pages || {};

(function (S) {
  'use strict';

  const U = S.ui;
  const H = S.ui.helpers;
  const TYPE_ORDER = ['knowledge', 'adherence', 'self'];
  const PHASE_LABEL = { pre: 'Pre Test', post: 'Post Test' };

  function typeMeta(type) { return S.QUESTIONS.SCREENING[type]; }

  function scoreBox(rec, phase) {
    if (!rec) {
      return '<div class="score-box empty"><div class="k">' + PHASE_LABEL[phase] + '</div><div class="v">Belum dikerjakan</div></div>';
    }
    return '<div class="score-box"><div class="k">' + PHASE_LABEL[phase] + '</div>' +
      '<div class="v">' + rec.score + ' <small>/' + rec.max + '</small></div>' +
      '<div class="s text-' + rec.category.tone + '" style="font-weight:700">' + S.esc(rec.category.label) + ' · ' + rec.percent + '%</div></div>';
  }

  function scoreCell(rec) {
    if (!rec) return '<span class="muted small">Belum</span>';
    return '<b>' + rec.score + '</b><span class="muted small">/' + rec.max + '</span><div class="small text-' + rec.category.tone + '" style="font-weight:700">' + S.esc(rec.category.label) + '</div>';
  }

  /* ========================================================================
   * SCREENING OVERVIEW
   * ====================================================================== */
  S.pages.screening = function (params, user) {
    const p = S.store.activePatient(user);
    if (!p) {
      return {
        title: 'Skrining Hipertensi', subtitle: 'Pre test dan post test',
        content: H.pageHead('clipboard-check', 'Skrining', 'Skrining Hipertensi', '') + U.empty('user', 'Profil tidak tersedia', 'Profil pasien belum lengkap.')
      };
    }

    const cards = TYPE_ORDER.map(function (type) {
      const meta = typeMeta(type);
      const pre = S.store.lastScreening(p.id, type, 'pre');
      const post = S.store.lastScreening(p.id, type, 'post');
      return '<div class="screen-card">' +
        '<div class="sc-top">' + U.icBox(meta.icon, type === 'knowledge' ? '' : type === 'adherence' ? 'red' : 'green') +
          '<div><h3>' + S.esc(meta.title) + '</h3><div class="sc-sub">' + meta.total + ' pernyataan · skor ' + meta.min + '–' + meta.max + '</div></div>' +
        '</div>' +
        '<div class="sc-body"><p class="sc-desc">' + S.esc(meta.desc) + '</p>' +
          '<div class="score-pair">' + scoreBox(pre, 'pre') + scoreBox(post, 'post') + '</div>' +
        '</div>' +
        '<div class="sc-actions">' +
          '<a class="btn btn-soft btn-sm" href="#/app/skrining/ambil/' + type + '/pre">' + U.icon(pre ? 'refresh' : 'arrow-right') + (pre ? 'Ulangi Pre' : 'Pre Test') + '</a>' +
          '<a class="btn btn-primary btn-sm" href="#/app/skrining/ambil/' + type + '/post">' + U.icon(post ? 'refresh' : 'arrow-right') + (post ? 'Ulangi Post' : 'Post Test') + '</a>' +
        '</div></div>';
    }).join('');

    const preDone = TYPE_ORDER.filter(function (t) { return S.store.lastScreening(p.id, t, 'pre'); }).length;
    const postDone = TYPE_ORDER.filter(function (t) { return S.store.lastScreening(p.id, t, 'post'); }).length;
    const totalDone = preDone + postDone;
    const progress = Math.round((totalDone / 6) * 100);

    const rekapRows = TYPE_ORDER.map(function (type) {
      const meta = typeMeta(type);
      const pre = S.store.lastScreening(p.id, type, 'pre');
      const post = S.store.lastScreening(p.id, type, 'post');
      let delta = '<span class="muted small">—</span>';
      if (pre && post) {
        const d = post.percent - pre.percent;
        delta = '<span class="badge badge-' + (d > 0 ? 'green' : d < 0 ? 'red' : 'gray') + '">' + (d > 0 ? '+' : '') + d + ' poin</span>';
      }
      return '<tr><td><b>' + S.esc(meta.title) + '</b><div class="small muted">' + S.esc(meta.full) + '</div></td>' +
        '<td>' + scoreCell(pre) + (pre ? '<div class="small muted">' + S.fmtDate(pre.date) + '</div>' : '') + '</td>' +
        '<td>' + scoreCell(post) + (post ? '<div class="small muted">' + S.fmtDate(post.date) + '</div>' : '') + '</td>' +
        '<td>' + delta + '</td></tr>';
    }).join('');

    const rekap = '<div class="card mt-3"><div class="card-head"><div><h2>Rekapan Kuesioner</h2><p>Perbandingan hasil pre test dan post test</p></div>' +
      '<span class="badge badge-' + (progress === 100 ? 'green' : 'navy') + '">' + totalDone + '/6 selesai</span></div>' +
      '<div class="table-wrap"><table class="data-table"><thead><tr><th>Instrumen</th><th>Pre Test</th><th>Post Test</th><th>Selisih</th></tr></thead><tbody>' + rekapRows + '</tbody></table></div>' +
      '<div class="card-footer card-foot"><div class="row-between wrap"><span class="small muted">Penyelesaian skrining</span><b class="text-blue">' + progress + '%</b></div>' + U.progressBar(progress, progress === 100 ? 'green' : '') + '</div>' +
    '</div>';

    const info = '<div class="card pad"><div class="row-top">' + U.icBox('info', '', '') + '<div><h3 style="font-size:.95rem;color:var(--navy)">Tentang skrining</h3>' +
      '<p class="small muted" style="margin-top:4px;line-height:1.55">Skrining terdiri dari tiga kuesioner: pengetahuan tentang hipertensi (22 item), kepatuhan pengobatan (11 item), dan self-management (40 item). Pre test dikerjakan sebelum edukasi, post test setelah edukasi untuk melihat perkembangan.</p>' +
      '<div class="row wrap mt-2">' + U.chip('Pengetahuan', 'green', 'book-open') + U.chip('Kepatuhan Obat', 'red', 'pill') + U.chip('Self-Management', '', 'heart-hand') + '</div></div></div></div>';

    return {
      title: 'Skrining Hipertensi',
      subtitle: 'Pre test dan post test kuesioner',
      content: H.pageHead('clipboard-check', 'Skrining', 'Skrining Hipertensi',
        'Ukur pengetahuan, kepatuhan obat, dan kemampuan self-management Anda melalui kuesioner tervalidasi.',
        '<a class="btn btn-outline btn-sm" href="#/app/dashboard">' + U.icon('home') + 'Dashboard</a>') +
        '<div class="screen-grid">' + cards + '</div>' +
        '<div class="mt-3">' + info + '</div>' + rekap
    };
  };

  /* ========================================================================
   * QUESTIONNAIRE BUILDER
   * ====================================================================== */
  function buildSections(type) {
    if (type === 'self') {
      let n = 0;
      return S.QUESTIONS.SELF_DIMENSIONS.map(function (dim, di) {
        return {
          title: (di + 1) + '. ' + dim.label,
          subtitle: 'Item ' + dim.range + ' · ' + dim.items.length + ' pernyataan',
          items: dim.items.map(function (text) {
            return { index: n++, text: text, options: S.QUESTIONS.SELF_OPTIONS };
          })
        };
      });
    }
    if (type === 'knowledge') {
      return [{
        title: 'Pernyataan Pengetahuan',
        subtitle: 'Pilih satu jawaban untuk setiap pernyataan.',
        items: S.QUESTIONS.KNOWLEDGE_ITEMS.map(function (item, i) {
          return { index: i, text: item.text, options: S.QUESTIONS.KNOWLEDGE_OPTIONS };
        })
      }];
    }
    return [{
      title: 'Pernyataan Kepatuhan Pengobatan',
      subtitle: 'Pilih frekuensi yang paling menggambarkan perilaku Anda.',
      items: S.QUESTIONS.ADHERENCE_ITEMS.map(function (item, i) {
        return { index: i, text: item.text, options: S.QUESTIONS.ADHERENCE_OPTIONS };
      })
    }];
  }

  /* ========================================================================
   * TAKE QUESTIONNAIRE
   * ====================================================================== */
  S.pages.screeningQuiz = function (params, user) {
    const type = params.type;
    const phase = params.phase;
    const meta = typeMeta(type);
    if (!meta || !PHASE_LABEL[phase]) {
      return { title: 'Skrining', subtitle: '', content: H.pageHead('clipboard-check', 'Skrining', 'Kuesioner tidak ditemukan', '') + U.empty('alert-circle', 'Kuesioner tidak ditemukan', 'Kembali ke halaman skrining untuk memilih kuesioner.', '<a class="btn btn-primary" href="#/app/skrining">Kembali</a>') };
    }
    const p = S.store.activePatient(user);
    if (!p) return { title: 'Skrining', subtitle: '', content: U.empty('user', 'Profil tidak tersedia', 'Profil pasien belum lengkap.') };

    const sections = buildSections(type);
    const total = sections.reduce(function (a, s) { return a + s.items.length; }, 0);

    const dimensions = sections.map(function (sec) {
      return '<div class="dimension-block"><div class="dimension-title"><span class="dnum">' + (type === 'self' ? sec.title.split('.')[0] : U.icon('list-checks')) + '</span>' +
        '<span>' + S.esc(sec.title.replace(/^\d+\.\s*/, '')) + '</span><span class="count">' + sec.items.length + ' pernyataan</span></div>' +
        sec.items.map(function (item) {
          return '<div class="q-item" data-qindex="' + item.index + '"><div class="q-text"><span class="qno">' + (item.index + 1) + '</span><span>' + S.esc(item.text) + '</span></div>' +
            '<div class="q-options">' + item.options.map(function (opt) {
              return '<label class="q-option' + (type === 'knowledge' ? ' knowledge' : '') + '"><input type="radio" name="q_' + item.index + '" value="' + opt.value + '"><span>' + S.esc(opt.label) + '</span></label>';
            }).join('') + '</div></div>';
        }).join('') + '</div>';
    }).join('');

    const top = '<div class="quiz-top"><div class="row-between wrap"><div><h3>' + S.esc(meta.full) + '</h3>' +
      '<div class="qmeta">' + S.esc(PHASE_LABEL[phase]) + ' · ' + total + ' pernyataan · skor maksimal ' + meta.max + '</div></div>' +
      '<div class="quiz-progress"><div class="row-between" style="margin-bottom:5px"><span class="small muted">Terjawab</span><span class="num" id="quiz-counter">0/' + total + '</span></div>' +
        '<div class="progress"><span id="quiz-progress" style="width:0%"></span></div></div></div></div>';

    const instructions = '<div class="notice mb-3">' + U.icon('info') + '<span><b>Petunjuk:</b> pilih satu jawaban untuk setiap pernyataan. Tidak ada jawaban yang “salah” untuk kuesioner perilaku — jawablah sesuai kondisi Anda yang sebenarnya.</span></div>';

    const submitBar = '<div class="quiz-submit-bar"><div class="info"><b id="quiz-status">0 dari ' + total + '</b> pernyataan terjawab. Pastikan semua sudah diisi sebelum mengirim.</div>' +
      '<div class="row"><a class="btn btn-outline" href="#/app/skrining">Batal</a><button type="submit" form="quiz-form" class="btn btn-primary">' + U.icon('send') + 'Kirim Jawaban</button></div></div>';

    function mount() {
      const form = document.getElementById('quiz-form');
      const bar = document.getElementById('quiz-progress');
      const counter = document.getElementById('quiz-counter');
      const status = document.getElementById('quiz-status');

      function answered() {
        let n = 0;
        for (let i = 0; i < total; i++) if (form.querySelector('input[name="q_' + i + '"]:checked')) n++;
        return n;
      }
      function updateProgress() {
        const n = answered();
        const pct = Math.round((n / total) * 100);
        if (bar) bar.style.width = pct + '%';
        if (counter) counter.textContent = n + '/' + total;
        if (status) status.textContent = n + ' dari ' + total;
      }
      form.addEventListener('change', function (e) {
        const item = e.target.closest('.q-item');
        if (item) item.classList.remove('unanswered');
        updateProgress();
      });

      form.addEventListener('submit', function (e) {
        e.preventDefault();
        const answers = [];
        const missing = [];
        for (let i = 0; i < total; i++) {
          const input = form.querySelector('input[name="q_' + i + '"]:checked');
          if (!input) {
            missing.push(i);
            continue;
          }
          answers.push(Number(input.value));
        }
        if (missing.length) {
          missing.forEach(function (i) {
            const el = form.querySelector('.q-item[data-qindex="' + i + '"]');
            if (el) el.classList.add('unanswered');
          });
          const first = form.querySelector('.q-item[data-qindex="' + missing[0] + '"]');
          if (first) first.scrollIntoView({ behavior: 'smooth', block: 'center' });
          U.toast('Masih ada ' + missing.length + ' pernyataan yang belum dijawab.', 'error');
          return;
        }
        const rec = S.store.buildScreeningRecord(p.id, type, phase, answers);
        S.store.addScreening(rec);
        U.toast('Jawaban tersimpan. Skor ' + rec.score + '/' + rec.max + ' — ' + rec.category.label + '.', 'success');
        location.hash = '#/app/skrining/hasil/' + rec.id;
      });

      updateProgress();
    }

    return {
      title: PHASE_LABEL[phase] + ' ' + meta.title,
      subtitle: 'Kuesioner ' + meta.title.toLowerCase(),
      content: H.pageHead('clipboard-check', 'Skrining · ' + PHASE_LABEL[phase], PHASE_LABEL[phase] + ' ' + meta.title,
        'Jawab seluruh pernyataan sesuai kondisi Anda. Hasil akan langsung dihitung otomatis.', '<a class="btn btn-outline btn-sm" href="#/app/skrining">' + U.icon('arrow-left') + 'Kembali</a>') +
        '<div class="quiz-shell">' + top + instructions + '<form id="quiz-form">' + dimensions + '</form>' + submitBar + '</div>',
      mount: mount
    };
  };

  /* ========================================================================
   * SCREENING RESULT
   * ====================================================================== */
  function categoryDesc(type, tone) {
    if (type === 'knowledge') {
      if (tone === 'green') return 'Pengetahuan Anda tentang hipertensi sudah baik. Pertahankan dan bagikan informasi yang benar kepada keluarga.';
      if (tone === 'amber') return 'Pengetahuan Anda cukup, tetapi masih ada beberapa hal yang perlu dipelajari kembali, terutama tentang pengobatan dan komplikasi.';
      return 'Pengetahuan Anda tentang hipertensi masih perlu ditingkatkan. Mulailah dari topik definisi, faktor risiko, dan pengobatan.';
    }
    if (type === 'adherence') {
      if (tone === 'green') return 'Kepatuhan minum obat Anda tinggi. Teruskan minum obat sesuai resep dan hadiri jadwal kontrol.';
      if (tone === 'amber') return 'Kepatuhan Anda sedang. Ada beberapa jadwal obat atau kontrol yang terlewat. Gunakan pengingat dan catat obat setiap hari.';
      return 'Kepatuhan minum obat Anda rendah. Diskusikan kendala dengan tenaga kesehatan dan gunakan fitur pengingat di SAHATE.';
    }
    if (tone === 'green') return 'Kemampuan self-management Anda baik. Pertahankan rutinitas sehat dan pantau tekanan darah secara teratur.';
    if (tone === 'amber') return 'Self-management Anda cukup. Perkuat area yang masih rendah dan konsistenlah melakukan aktivitas harian.';
    return 'Self-management Anda perlu ditingkatkan. Mulai dengan satu atau dua aktivitas kecil setiap hari dan minta dukungan keluarga.';
  }

  function recommendationCards(rec) {
    const items = [];
    if (rec.type === 'knowledge') {
      items.push({ icon: 'book-open', title: 'Pelajari kembali dasar hipertensi', text: 'Baca topik definisi, faktor risiko, target tekanan darah, dan komplikasi.', slug: 'definisi-hipertensi' });
      items.push({ icon: 'pill', title: 'Pahami terapi jangka panjang', text: 'Pelajari mengapa obat perlu diminum rutin dan bagaimana mengelola efek samping.', slug: 'terapi-jangka-panjang' });
    } else if (rec.type === 'adherence') {
      items.push({ icon: 'clock', title: 'Atur jadwal minum obat', text: 'Bangun rutinitas dan gunakan pengingat agar obat tidak terlewat.', slug: 'jadwal-obat' });
      items.push({ icon: 'calendar', title: 'Jadwalkan kontrol rutin', text: 'Kontrol teratur membantu evaluasi efektivitas dan keamanan terapi.', slug: 'kontrol-rutin' });
    } else {
      const weakest = rec.dimensions ? Object.keys(rec.dimensions).map(function (k) {
        const d = rec.dimensions[k];
        return { key: k, label: d.label, percent: Math.round(((d.score - d.min) / (d.max - d.min)) * 100) };
      }).sort(function (a, b) { return a.percent - b.percent; })[0] : null;
      const map = {
        integrasi: { icon: 'utensils', title: 'Perkuat integrasi diri', text: 'Mulai dari pilihan makanan sehat, batasi garam, dan aktivitas fisik teratur.', slug: 'pola-makan' },
        regulasi: { icon: 'gauge', title: 'Kenali tubuh dan tekanan darah', text: 'Pelajari cara memantau tekanan darah dan mengenali perubahan kondisi tubuh.', slug: 'pemantauan-mandiri' },
        interaksi: { icon: 'stethoscope', title: 'Aktif berdiskusi dengan tenaga kesehatan', text: 'Tanyakan hal yang belum dipahami dan diskusikan kendala pengobatan.', slug: 'kontrol-rutin' },
        pemantauan: { icon: 'activity', title: 'Rutin memantau tekanan darah', text: 'Ukur tekanan darah sesuai jadwal dan catat hasilnya.', slug: 'pemantauan-mandiri' },
        kepatuhan: { icon: 'pill', title: 'Tingkatkan kepatuhan obat', text: 'Minum obat sesuai dosis dan waktu yang dianjurkan.', slug: 'jadwal-obat' }
      };
      if (weakest && map[weakest.key]) items.push(map[weakest.key]);
      items.push({ icon: 'moon', title: 'Jaga gaya hidup seimbang', text: 'Kelola stres, tidur cukup, dan hindari rokok.', slug: 'faktor-pemicu' });
    }
    return '<div class="card"><div class="card-head"><div><h2>Langkah Selanjutnya</h2><p>Rekomendasi berdasarkan hasil skrining</p></div></div><div class="card-body"><div class="list-stack">' +
      items.map(function (it) {
        return '<a class="list-row" href="#/app/edukasi/artikel/' + it.slug + '"><span class="ic-box">' + U.icon(it.icon) + '</span><div class="grow"><strong>' + S.esc(it.title) + '</strong><p>' + S.esc(it.text) + '</p></div>' + U.icon('chevron-right') + '</a>';
      }).join('') + '</div></div></div>';
  }

  function knowledgeReview(rec) {
    if (rec.type !== 'knowledge') return '';
    const rows = S.QUESTIONS.KNOWLEDGE_ITEMS.map(function (item, i) {
      const answer = Number(rec.answers[i]);
      const correct = answer === item.key;
      const answerLabel = (S.QUESTIONS.KNOWLEDGE_OPTIONS.find(function (o) { return o.value === answer; }) || {}).label || '—';
      const keyLabel = (S.QUESTIONS.KNOWLEDGE_OPTIONS.find(function (o) { return o.value === item.key; }) || {}).label || '—';
      return '<div class="list-row" style="align-items:flex-start"><span class="ic-box sm" style="background:' + (correct ? 'var(--green-soft)' : 'var(--red-soft)') + ';color:' + (correct ? 'var(--green)' : 'var(--red)') + '">' + U.icon(correct ? 'check' : 'x') + '</span>' +
        '<div class="grow"><strong style="font-weight:600;font-size:.8rem;line-height:1.45">' + (i + 1) + '. ' + S.esc(item.text) + '</strong>' +
        '<p>Jawaban Anda: <b>' + S.esc(answerLabel) + '</b>' + (correct ? '' : ' · Kunci: <b>' + S.esc(keyLabel) + '</b>') + '</p></div></div>';
    }).join('');
    return '<details class="card mt-3"><summary style="padding:16px 20px;cursor:pointer;font-weight:700;color:var(--navy)">Tinjau jawaban (' + rec.score + ' benar dari 22)</summary><div class="card-body" style="padding-top:0"><div class="list-stack">' + rows + '</div></div></details>';
  }

  S.pages.screeningResult = function (params, user) {
    const p = S.store.activePatient(user);
    const rec = p ? S.store.db().screenings.find(function (x) { return x.id === params.id && x.patientId === p.id; }) : null;
    if (!p || !rec) {
      return { title: 'Hasil Skrining', subtitle: '', content: H.pageHead('clipboard-check', 'Skrining', 'Hasil tidak ditemukan', '') + U.empty('alert-circle', 'Hasil skrining tidak ditemukan', 'Hasil mungkin sudah dihapus atau tautan tidak valid.', '<a class="btn btn-primary" href="#/app/skrining">Kembali ke Skrining</a>') };
    }
    const meta = typeMeta(rec.type);
    const otherPhase = rec.phase === 'pre' ? 'post' : 'pre';
    const other = S.store.lastScreening(p.id, rec.type, otherPhase);
    let comparison = '';
    if (other) {
      let delta = 0, label = '';
      if (rec.phase === 'post') { delta = rec.percent - other.percent; label = 'dibanding pre test'; }
      else { delta = other.percent - rec.percent; label = 'menuju post test'; }
      comparison = '<div class="card mt-3"><div class="card-head"><div><h2>Perbandingan Pre &amp; Post Test</h2><p>Perkembangan skor ' + S.esc(meta.title) + '</p></div>' +
        '<span class="badge badge-' + (delta >= 0 ? 'green' : 'red') + '">' + (delta > 0 ? '+' : '') + delta + ' poin</span></div><div class="card-body">' +
        '<div class="grid grid-2">' +
          '<div><div class="row-between small mb-1"><span>Pre Test · ' + S.fmtDate(rec.phase === 'pre' ? rec.date : other.date) + '</span><b>' + (rec.phase === 'pre' ? rec.percent : other.percent) + '%</b></div>' + U.progressBar(rec.phase === 'pre' ? rec.percent : other.percent, 'amber') + '</div>' +
          '<div><div class="row-between small mb-1"><span>Post Test · ' + S.fmtDate(rec.phase === 'post' ? rec.date : other.date) + '</span><b>' + (rec.phase === 'post' ? rec.percent : other.percent) + '%</b></div>' + U.progressBar(rec.phase === 'post' ? rec.percent : other.percent, 'green') + '</div>' +
        '</div><p class="small muted mt-2">Selisih skor ' + label + ': <b>' + (delta > 0 ? '+' : '') + delta + ' poin persentase</b>.</p></div></div>';
    }

    let dims = '';
    if (rec.type === 'self' && rec.dimensions) {
      dims = '<div class="card mt-3"><div class="card-head"><div><h2>Rincian per Dimensi</h2><p>Self-management pada 5 dimensi</p></div></div><div class="card-body"><div class="dim-bars">' +
        S.QUESTIONS.SELF_DIMENSIONS.map(function (d) {
          const v = rec.dimensions[d.key];
          if (!v) return '';
          const pct = Math.round(((v.score - v.min) / (v.max - v.min)) * 100);
          return '<div class="dim-bar"><div class="db-head"><span>' + S.esc(d.label) + '</span><strong>' + pct + '%</strong></div>' + U.progressBar(pct, pct >= 75 ? 'green' : pct >= 50 ? 'amber' : 'red') + '<div class="small muted" style="margin-top:3px">Skor ' + v.score + ' dari ' + v.max + '</div></div>';
        }).join('') + '</div></div></div>';
    }

    const actions = '<div class="row wrap mt-3" style="justify-content:center">' +
      '<a class="btn btn-outline" href="#/app/skrining">' + U.icon('arrow-left') + 'Kembali ke Skrining</a>' +
      '<a class="btn btn-primary" href="#/app/skrining/ambil/' + rec.type + '/' + otherPhase + '">' + U.icon(otherPhase === 'post' ? 'arrow-right' : 'refresh') + (otherPhase === 'post' ? 'Ambil Post Test' : 'Ulangi Pre Test') + '</a></div>';

    const resultHero = '<div class="result-hero">' +
      '<span class="badge badge-' + (rec.phase === 'post' ? 'green' : 'navy') + '">' + U.icon(rec.phase === 'post' ? 'award' : 'clipboard-check') + PHASE_LABEL[rec.phase] + '</span>' +
      '<div class="row" style="justify-content:center;gap:10px">' + U.icBox(meta.icon, '', '') + '<h2 style="margin:0">' + S.esc(meta.title) + '</h2></div>' +
      '<div class="result-score mt-2">' + rec.score + '<small> / ' + rec.max + '</small></div>' +
      '<div class="mt-2"><span class="badge badge-' + rec.category.tone + '">' + S.esc(rec.category.label) + ' · ' + rec.percent + '%</span></div>' +
      '<p class="mt-2" style="max-width:520px;margin-left:auto;margin-right:auto">' + categoryDesc(rec.type, rec.category.tone) + '</p>' +
      '<div class="small muted mt-2">Dikerjakan ' + S.fmtDate(rec.date) + ' · ' + p.name + '</div>' +
      actions +
    '</div>';

    const note = rec.phase === 'pre'
      ? '<div class="notice mt-3">' + U.icon('info') + '<span>Hasil ini adalah <b>pre test</b>. Setelah mempelajari materi edukasi, kerjakan post test untuk melihat perkembangan pengetahuan dan perilaku Anda.</span></div>'
      : '<div class="notice mt-3">' + U.icon('info') + '<span>Hasil ini adalah <b>post test</b>. Diskusikan hasilnya dengan kader atau perawat untuk menyusun langkah berikutnya.</span></div>';

    const rekapLink = '<div class="row mt-3" style="justify-content:center"><a class="link-btn" href="#/app/skrining">Lihat rekapan seluruh kuesioner ' + U.icon('arrow-right', 'icon-sm') + '</a></div>';

    return {
      title: 'Hasil Skrining',
      subtitle: PHASE_LABEL[rec.phase] + ' ' + meta.title,
      content: H.pageHead('clipboard-check', 'Hasil Skrining', 'Hasil ' + PHASE_LABEL[rec.phase], 'Ringkasan hasil kuesioner dan rekomendasi untuk Anda.') +
        '<div class="result-card">' + resultHero + note + dims + comparison + knowledgeReview(rec) +
        '<div class="mt-3">' + recommendationCards(rec) + '</div>' + rekapLink + '</div>'
    };
  };

})(window.SAHATE);
