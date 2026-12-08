/* ==========================================================================
   SAHATE — data layer, reference content, scoring, seed data, storage
   ========================================================================== */
window.SAHATE = window.SAHATE || {};

(function (S) {
  'use strict';

  const APP_CONFIG = window.SAHATE_CONFIG || window.SAHATE_GAS || {};
  const configuredEnvironment = String(
    APP_CONFIG.environment || APP_CONFIG.environmentMode ||
    (APP_CONFIG.isPreview === true || APP_CONFIG.mode === 'preview' ? 'trial' : 'production')
  ).toLowerCase();
  const RUNTIME_ENVIRONMENT = configuredEnvironment === 'trial' || configuredEnvironment === 'test'
    ? 'trial' : 'production';
  const STORAGE_SCOPE = RUNTIME_ENVIRONMENT === 'trial' ? 'trial' : 'production';
  const DB_KEY = 'sahate_db_' + STORAGE_SCOPE + '_v2';
  const SESSION_KEY = 'sahate_session_' + STORAGE_SCOPE + '_v2';
  const ACTIVE_KEY = 'sahate_active_patient_' + STORAGE_SCOPE + '_v2';

  S.runtime = S.runtime || {};
  S.runtime.environment = RUNTIME_ENVIRONMENT;
  S.runtime.isTrial = RUNTIME_ENVIRONMENT === 'trial';

  /* ------------------------------------------------------------------------
   * Basic helpers
   * ---------------------------------------------------------------------- */
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const MONTHS_LONG = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const DAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

  function pad(n) { return String(n).padStart(2, '0'); }

  function isoDate(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function isoTime(d) {
    d = d || new Date();
    return pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  function today() { return isoDate(new Date()); }

  function dateOffset(days) {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() + days);
    return isoDate(d);
  }

  function timestampOffset(days, hour, minute) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    d.setHours(hour == null ? 12 : hour, minute == null ? 0 : minute, 0, 0);
    return d.toISOString();
  }

  function parseISO(iso) {
    if (!iso) return null;
    const parts = String(iso).slice(0, 10).split('-');
    if (parts.length !== 3) return null;
    return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  }

  function combine(date, time) {
    const d = parseISO(date) || new Date();
    const t = String(time || '00:00').split(':');
    d.setHours(Number(t[0]) || 0, Number(t[1]) || 0, 0, 0);
    return d;
  }

  function fmtDate(iso, withDay) {
    const d = typeof iso === 'string' ? parseISO(iso) : iso;
    if (!d || isNaN(d.getTime())) return '—';
    const base = d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear();
    return withDay ? DAYS[d.getDay()] + ', ' + base : base;
  }

  function fmtDateLong(iso) {
    const d = typeof iso === 'string' ? parseISO(iso) : iso;
    if (!d) return '—';
    return d.getDate() + ' ' + MONTHS_LONG[d.getMonth()] + ' ' + d.getFullYear();
  }

  function fmtDateTime(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return fmtDate(iso);
    return fmtDate(iso) + ', ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  function relativeDay(iso) {
    if (!iso) return '—';
    if (iso === today()) return 'Hari ini';
    if (iso === dateOffset(-1)) return 'Kemarin';
    if (iso === dateOffset(1)) return 'Besok';
    return fmtDate(iso);
  }

  function relativeTime(iso) {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    const diff = Date.now() - d.getTime();
    const min = Math.floor(diff / 60000);
    if (min < 1) return 'Baru saja';
    if (min < 60) return min + ' menit lalu';
    const hour = Math.floor(min / 60);
    if (hour < 24) return hour + ' jam lalu';
    const day = Math.floor(hour / 24);
    if (day === 1) return 'Kemarin';
    if (day < 7) return day + ' hari lalu';
    return fmtDate(isoDate(d));
  }

  function uid(prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function hash(str) {
    let h = 2166136261;
    const s = String(str || '');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return 'sh_' + (h >>> 0).toString(16);
  }

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function clamp(n, min, max) { return Math.min(max, Math.max(min, n)); }
  function sum(arr) { return arr.reduce(function (a, b) { return a + (Number(b) || 0); }, 0); }
  function avg(arr) { return arr.length ? sum(arr) / arr.length : 0; }

  function initials(name) {
    return String(name || '?').trim().split(/\s+/).slice(0, 2).map(function (w) { return w.charAt(0).toUpperCase(); }).join('') || '?';
  }

  function ageLabel(age) { return age ? age + ' tahun' : '—'; }

  /* ------------------------------------------------------------------------
   * Reference constants
   * ---------------------------------------------------------------------- */
  const SYMPTOMS = [
    'Sakit kepala', 'Pusing', 'Nyeri atau terasa berat pada tengkuk', 'Jantung berdebar-debar',
    'Mudah lelah', 'Penglihatan kabur', 'Nyeri dada', 'Sesak napas', 'Mual dan muntah',
    'Telinga berdenging', 'Mimisan', 'Gelisah atau kecemasan', 'Gangguan tidur'
  ];

  const COMORBIDITIES = ['Hipertensi', 'Stroke', 'Diabetes melitus', 'Penyakit jantung', 'Penyakit ginjal', 'Kolesterol tinggi'];
  const HYPERTENSION_DURATIONS = ['<1 Tahun', '2–5 Tahun', '6–10 Tahun', '>10 Tahun'];
  const SALT_LEVELS = ['Tinggi', 'Sedang', 'Rendah'];
  const SMOKING_OPTIONS = ['Ya', 'Tidak', 'Riwayat dahulu'];
  const SLEEP_OPTIONS = ['Baik', 'Cukup', 'Buruk'];
  const GENDERS = ['Perempuan', 'Laki-laki'];
  const ADL_ACTIVITIES = [
    { key: 'makan', label: 'Makan' },
    { key: 'mandi', label: 'Mandi' },
    { key: 'berpakaian', label: 'Berpakaian' },
    { key: 'berjalan', label: 'Berjalan atau berpindah tempat' },
    { key: 'bangun', label: 'Bangun dan berpindah posisi' },
    { key: 'toilet', label: 'Menggunakan toilet' }
  ];
  const ADL_OPTIONS = ['Mandiri (tanpa bantuan)', 'Membutuhkan bantuan orang lain', 'Bergantung pada orang lain'];

  const ROLES = {
    pasien: { key: 'pasien', label: 'Pasien', icon: 'user', desc: 'Kelola tekanan darah, obat, dan gaya hidup sehat Anda.' },
    kader: { key: 'kader', label: 'Kader Kesehatan', icon: 'users', desc: 'Pantau pasien binaan dan catat kunjungan komunitas.' },
    perawat: { key: 'perawat', label: 'Perawat', icon: 'stethoscope', desc: 'Asuhan keperawatan, tanda vital, dan tindak lanjut pasien.' }
  };

  /* ------------------------------------------------------------------------
   * Screening instruments
   * ---------------------------------------------------------------------- */
  const SELF_DIMENSIONS = [
    {
      key: 'integrasi', label: 'Integrasi Diri', range: '1–13',
      items: [
        'Saya mempertimbangkan porsi dan pilihan makanan ketika saya makan.',
        'Saya makan buah, sayur, gandum, dan kacang-kacangan lebih banyak dari yang saya makan saat saya tidak mengalami hipertensi.',
        'Saya mengurangi makanan yang mengandung lemak jenuh (misalnya keju, minyak kelapa, daging kambing, dan lain-lain) semenjak didiagnosis hipertensi.',
        'Saya memikirkan tekanan darah saya saat memilih makanan.',
        'Saya mencoba berhenti minum minuman beralkohol.',
        'Saya mengurangi jumlah makanan setiap kali saya makan untuk menurunkan berat badan.',
        'Saya memilih makanan rendah garam.',
        'Saya berolahraga untuk menurunkan berat badan (misalnya jalan, jogging, atau bersepeda) sekitar 30–60 menit setiap hari.',
        'Saya berpikir bahwa hipertensi adalah bagian dari hidup saya.',
        'Saya melakukan rutinitas saya sesuai dengan hal-hal yang harus saya lakukan untuk mengontrol hipertensi saya (misalnya pekerjaan dan periksa ke dokter).',
        'Saya berhenti merokok atau saya mencoba berhenti merokok.',
        'Saya mencoba mengontrol emosi saya dengan mendengarkan musik, istirahat, dan berbicara dengan keluarga atau teman saya.',
        'Saya tidak pernah menggunakan garam yang lebih untuk membumbui makanan semenjak saya terkena hipertensi.'
      ]
    },
    {
      key: 'regulasi', label: 'Regulasi Diri', range: '14–22',
      items: [
        'Saya mengetahui kenapa tekanan darah saya berubah.',
        'Saya mengenali tanda dan gejala tekanan darah tinggi.',
        'Saya mengontrol tanda dan gejala hipertensi dengan tepat.',
        'Saya mengenali tanda dan gejala tekanan darah rendah.',
        'Saya mengontrol tanda dan gejala hipertensi (tekanan darah rendah) dengan tepat.',
        'Saya menentukan tujuan saya untuk mengontrol tekanan darah.',
        'Saya membuat rencana tindakan untuk mencapai tujuan saya mengontrol tekanan darah.',
        'Saya membandingkan tekanan darah saya saat ini dengan tekanan darah yang saya targetkan (inginkan).',
        'Saya mengontrol keadaan yang mungkin dapat meningkatkan tekanan darah saya.'
      ]
    },
    {
      key: 'interaksi', label: 'Interaksi dengan Tenaga Kesehatan Lainnya', range: '23–31',
      items: [
        'Saya mendiskusikan rencana pengobatan saya dengan dokter atau perawat.',
        'Saya memberikan masukan pada dokter untuk mengubah rencana pengobatan jika saya tidak bisa menyesuaikan diri dengan rencana tersebut.',
        'Saya bertanya pada dokter atau perawat ketika ada hal-hal yang tidak saya pahami.',
        'Saya membantu dokter atau perawat mencari tahu kenapa tekanan darah saya tidak terkontrol dengan baik.',
        'Saya mendiskusikan dengan dokter atau perawat saat tekanan saya terlalu tinggi atau rendah.',
        'Saya bertanya pada dokter atau perawat dari mana saya bisa belajar lebih jauh tentang hipertensi.',
        'Saya meminta bantuan orang lain (misalnya teman, tetangga, atau pasien lain) terkait hipertensi yang saya alami.',
        'Saya meminta bantuan orang lain (misalnya teman, tetangga, atau pasien lain) untuk membantu mengontrol tekanan darah saya.',
        'Saya bertanya pada orang lain (misalnya teman, tetangga, atau pasien lain) apa cara yang mereka gunakan untuk mengontrol tekanan darah tinggi.'
      ]
    },
    {
      key: 'pemantauan', label: 'Pemantauan Tekanan Darah', range: '32–35',
      items: [
        'Saya pergi ke dokter untuk mengecek tekanan darah saya saat merasakan tanda dan gejala tekanan darah.',
        'Saya pergi ke dokter untuk mengetahui tekanan darah saya saat saya merasakan sakit.',
        'Saya pergi ke dokter untuk mengecek tekanan darah saya saat merasakan tanda dan gejala tekanan darah rendah.',
        'Saya mengecek tekanan darah saya secara teratur untuk membantu saya membuat keputusan manajemen diri.'
      ]
    },
    {
      key: 'kepatuhan', label: 'Kepatuhan terhadap Aturan yang Dianjurkan', range: '36–40',
      items: [
        'Saya sangat ketat dalam minum obat antihipertensi.',
        'Saya minum obat antihipertensi sesuai dengan dosis yang diberikan dokter.',
        'Saya minum obat antihipertensi dalam waktu yang benar.',
        'Saya periksa ke dokter sesuai dengan waktu yang dijadwalkan.',
        'Saya mengikuti saran dokter atau perawat dalam mengontrol tekanan darah saya.'
      ]
    }
  ];

  const SELF_ITEMS = [];
  SELF_DIMENSIONS.forEach(function (dim) {
    dim.items.forEach(function (text, i) {
      SELF_ITEMS.push({ id: 'sm' + (SELF_ITEMS.length + 1), dim: dim.key, dimLabel: dim.label, text: text, no: SELF_ITEMS.length + 1 });
    });
  });

  const SELF_OPTIONS = [
    { value: 1, code: 'TP', label: 'Tidak Pernah' },
    { value: 2, code: 'JR', label: 'Jarang' },
    { value: 3, code: 'SL', label: 'Selalu' }
  ];

  const KNOWLEDGE_ITEMS = [
    { text: 'Tekanan darah tinggi diastolik atau sistolik mengindikasikan peningkatan tekanan darah.', key: 0 },
    { text: 'Tekanan darah diastolik yang meningkat juga mengindikasikan peningkatan tekanan darah.', key: 0 },
    { text: 'Individu dengan tekanan darah yang meningkat harus minum obat karena percaya bahwa itu adalah cara terbaik.', key: 0 },
    { text: 'Obat untuk tekanan darah yang meningkat harus diminum setiap hari.', key: 0 },
    { text: 'Individu dengan tekanan darah yang meningkat harus minum obat hanya ketika mereka merasa sakit.', key: 1 },
    { text: 'Individu dengan tekanan darah yang meningkat harus minum obat sepanjang hidupnya.', key: 0 },
    { text: 'Tekanan darah tinggi merupakan hasil dari penuaan sehingga perawatan tidak perlu dilakukan.', key: 1 },
    { text: 'Jika obat untuk tekanan darah tinggi dapat mengontrol tekanan darah, maka tidak perlu mengubah gaya hidup.', key: 1 },
    { text: 'Jika individu dengan tekanan darah tinggi mengubah gaya hidupnya, maka tidak perlu menjalani pengobatan.', key: 1 },
    { text: 'Individu dengan tekanan darah tinggi dapat makan makanan asin selama minum obat secara teratur.', key: 1 },
    { text: 'Untuk individu dengan tekanan darah tinggi, metode memasak terbaik adalah menggoreng.', key: 1 },
    { text: 'Untuk individu dengan tekanan darah tinggi, metode memasak terbaik adalah merebus atau memanggang.', key: 0 },
    { text: 'Individu dengan tekanan darah tinggi harus sering makan buah dan sayuran.', key: 0 },
    { text: 'Individu dengan tekanan darah tinggi tidak boleh merokok.', key: 0 },
    { text: 'Individu dengan tekanan darah tinggi dapat minum minuman beralkohol.', key: 1 },
    { text: 'Jenis daging terbaik untuk individu dengan tekanan darah tinggi adalah daging merah (sapi dan kambing).', key: 1 },
    { text: 'Jenis daging terbaik untuk individu dengan tekanan darah tinggi adalah daging putih (unggas).', key: 0 },
    { text: 'Tekanan darah tinggi dapat menyebabkan stroke jika tidak ditangani.', key: 0 },
    { text: 'Tekanan darah tinggi dapat menyebabkan penyakit jantung, seperti serangan jantung, jika tidak ditangani.', key: 0 },
    { text: 'Tekanan darah tinggi dapat menyebabkan kematian dini jika tidak ditangani.', key: 0 },
    { text: 'Tekanan darah tinggi dapat menyebabkan gagal ginjal jika tidak ditangani.', key: 0 },
    { text: 'Tekanan darah tinggi dapat menyebabkan gangguan penglihatan jika tidak ditangani.', key: 0 }
  ];

  const KNOWLEDGE_OPTIONS = [
    { value: 0, label: 'Benar' },
    { value: 1, label: 'Salah' },
    { value: 2, label: 'Tidak tahu' }
  ];

  const ADHERENCE_ITEMS = [
    { text: 'Saya menghentikan konsumsi obat hipertensi untuk sementara waktu.', favorable: false },
    { text: 'Saya lupa mengonsumsi obat hipertensi.', favorable: false },
    { text: 'Saya mengonsumsi obat hipertensi lebih jarang daripada jadwal yang telah diresepkan.', favorable: false },
    { text: 'Saya mengonsumsi obat hipertensi secara teratur.', favorable: true },
    { text: 'Meskipun sedang sibuk, saya tetap mengonsumsi obat hipertensi sesuai frekuensi harian yang diresepkan.', favorable: true },
    { text: 'Saya mengonsumsi obat hipertensi sesuai dosis yang telah diresepkan.', favorable: true },
    { text: 'Saya mengubah dosis obat hipertensi dari dosis yang telah diresepkan.', favorable: false },
    { text: 'Ketika merasa tidak sehat, saya mengubah dosis obat hipertensi dari dosis yang telah diresepkan.', favorable: false },
    { text: 'Saya mengikuti instruksi dokter mengenai waktu kunjungan kontrol hipertensi.', favorable: true },
    { text: 'Saya tetap melakukan kunjungan kontrol hipertensi meskipun terdapat kendala teknis.', favorable: true },
    { text: 'Saya memprioritaskan penjadwalan kunjungan kontrol kepada dokter sesuai anjuran untuk hipertensi saya.', favorable: true }
  ];

  const ADHERENCE_OPTIONS = [
    { value: 0, label: 'Tidak pernah' },
    { value: 1, label: 'Kadang-kadang' },
    { value: 2, label: 'Sering' },
    { value: 3, label: 'Sangat sering' }
  ];

  const SCREENING = {
    self: {
      key: 'self', title: 'Self-Management', full: 'Kuesioner Self-Management pada Pasien Hipertensi',
      icon: 'heart-hand', desc: '40 pernyataan tentang pengelolaan diri: integrasi diri, regulasi diri, interaksi, pemantauan tekanan darah, dan kepatuhan.',
      max: 120, min: 40, total: 40
    },
    knowledge: {
      key: 'knowledge', title: 'Pengetahuan', full: 'Kuesioner Tingkat Pengetahuan tentang Hipertensi',
      icon: 'book-open', desc: '22 pernyataan benar–salah untuk mengukur pemahaman tentang hipertensi dan pengelolaannya.',
      max: 22, min: 0, total: 22
    },
    adherence: {
      key: 'adherence', title: 'Kepatuhan Obat', full: 'Kuesioner Kepatuhan Pengobatan pada Pasien Hipertensi',
      icon: 'pill', desc: '11 pernyataan instrumen MAHP untuk memantau kepatuhan minum obat dan kontrol rutin.',
      max: 44, min: 11, total: 11
    }
  };

  /* ------------------------------------------------------------------------
   * Scoring
   * ---------------------------------------------------------------------- */
  function knowledgeScore(answers) {
    let score = 0;
    KNOWLEDGE_ITEMS.forEach(function (item, i) {
      if (Number(answers[i]) === item.key) score++;
    });
    return score;
  }

  function selfScore(answers) {
    const dims = {};
    let total = 0;
    let idx = 0;
    SELF_DIMENSIONS.forEach(function (dim) {
      let dScore = 0;
      dim.items.forEach(function () {
        const v = Number(answers[idx]) || 0;
        dScore += v;
        idx++;
      });
      dims[dim.key] = { label: dim.label, score: dScore, max: dim.items.length * 3, min: dim.items.length };
      total += dScore;
    });
    return { total: total, dims: dims };
  }

  function adherenceScore(answers) {
    let total = 0;
    ADHERENCE_ITEMS.forEach(function (item, i) {
      const raw = Number(answers[i]);
      const value = isNaN(raw) ? 1 : raw + 1;
      total += item.favorable ? value : (5 - value);
    });
    return total;
  }

  function knowledgeCategory(percent) {
    if (percent >= 80) return { label: 'Baik', tone: 'green' };
    if (percent >= 60) return { label: 'Cukup', tone: 'amber' };
    return { label: 'Kurang', tone: 'red' };
  }

  function selfCategory(percent) {
    if (percent >= 75) return { label: 'Baik', tone: 'green' };
    if (percent >= 50) return { label: 'Cukup', tone: 'amber' };
    return { label: 'Kurang', tone: 'red' };
  }

  function adherenceCategory(percent) {
    if (percent >= 75) return { label: 'Tinggi', tone: 'green' };
    if (percent >= 50) return { label: 'Sedang', tone: 'amber' };
    return { label: 'Rendah', tone: 'red' };
  }

  function buildScreeningRecord(patientId, type, phase, answers) {
    const rec = {
      id: uid('scr'), patientId: patientId, type: type, phase: phase,
      answers: answers.slice(), date: today(), createdAt: new Date().toISOString()
    };
    if (type === 'knowledge') {
      rec.score = knowledgeScore(answers);
      rec.max = 22;
      rec.min = 0;
      rec.percent = Math.round((rec.score / 22) * 100);
      rec.category = knowledgeCategory(rec.percent);
    } else if (type === 'self') {
      const res = selfScore(answers);
      rec.score = res.total;
      rec.max = 120;
      rec.min = 40;
      rec.percent = Math.round(((res.total - 40) / 80) * 100);
      rec.category = selfCategory(rec.percent);
      rec.dimensions = res.dims;
    } else {
      rec.score = adherenceScore(answers);
      rec.max = 44;
      rec.min = 11;
      rec.percent = Math.round(((rec.score - 11) / 33) * 100);
      rec.category = adherenceCategory(rec.percent);
    }
    return rec;
  }

  /* ------------------------------------------------------------------------
   * Blood-pressure classification
   * ---------------------------------------------------------------------- */
  function classify(systolic, diastolic) {
    const s = Number(systolic);
    const d = Number(diastolic);
    if (s > 180 || d > 120) {
      return { label: 'Sangat Tinggi', tone: 'red', key: 'krisis', advice: 'Segera hubungi tenaga kesehatan atau fasilitas layanan terdekat.' };
    }
    if (s >= 140 || d >= 90) {
      return { label: 'Hipertensi Tahap 2', tone: 'red', key: 'stage2', advice: 'Tekanan darah tinggi. Konsultasikan dan lanjutkan pemantauan.' };
    }
    if (s >= 130 || d >= 80) {
      return { label: 'Hipertensi Tahap 1', tone: 'amber', key: 'stage1', advice: 'Perlu pemantauan rutin dan evaluasi gaya hidup.' };
    }
    if (s >= 120) {
      return { label: 'Meningkat', tone: 'amber', key: 'elevated', advice: 'Mulai terapkan pola makan sehat dan aktivitas fisik teratur.' };
    }
    if (s < 90 || d < 60) {
      return { label: 'Tekanan Darah Rendah', tone: 'blue', key: 'low', advice: 'Istirahat, minum cukup, dan konsultasikan bila disertai keluhan.' };
    }
    return { label: 'Normal', tone: 'green', key: 'normal', advice: 'Pertahankan gaya hidup sehat dan pemantauan rutin.' };
  }

  function bmiCategory(bmi) {
    if (!bmi) return { label: '—', tone: 'gray' };
    if (bmi < 18.5) return { label: 'Kurang', tone: 'amber' };
    if (bmi < 23) return { label: 'Normal', tone: 'green' };
    if (bmi < 25) return { label: 'Berisiko', tone: 'amber' };
    if (bmi < 30) return { label: 'Obesitas I', tone: 'red' };
    return { label: 'Obesitas II', tone: 'red' };
  }

  /* ------------------------------------------------------------------------
   * Education library
   * ---------------------------------------------------------------------- */
  const EDU_TOPICS = [
    {
      slug: 'definisi-hipertensi', title: 'Definisi dan Sifat Penyakit', icon: 'heart', minutes: 3,
      summary: 'Memahami apa itu hipertensi, mengapa sering tanpa gejala, dan mengapa perlu dikelola jangka panjang.',
      body: `<p>Hipertensi adalah kondisi ketika tekanan darah di arteri secara konsisten berada di atas batas normal. Tekanan darah dicatat sebagai dua angka: sistolik (saat jantung berkontraksi) dan diastolik (saat jantung beristirahat).</p>
        <div class="key-box"><strong>Ingat:</strong> hipertensi sering disebut “silent killer” karena bisa tidak menimbulkan gejala, tetapi tetap merusak pembuluh darah, jantung, ginjal, dan otak.</div>
        <h3>Mengapa perlu dikelola jangka panjang?</h3>
        <p>Hipertensi umumnya tidak dapat disembuhkan secara instan, tetapi dapat dikendalikan. Pengendalian yang baik menurunkan risiko stroke, serangan jantung, gagal ginjal, dan gangguan penglihatan.</p>
        <ul>
          <li>Tekanan darah dapat berubah karena makanan, stres, aktivitas, dan obat.</li>
          <li>Pengukuran sesekali tidak cukup; perlu pemantauan berkala.</li>
          <li>Pengobatan dan gaya hidup sehat bekerja bersama, bukan saling menggantikan.</li>
        </ul>
        <p>Diskusikan target tekanan darah Anda dengan tenaga kesehatan karena target dapat berbeda untuk setiap orang.</p>`
    },
    {
      slug: 'faktor-risiko', title: 'Faktor Risiko', icon: 'alert-triangle', minutes: 3,
      summary: 'Faktor yang tidak dapat diubah dan faktor yang masih bisa Anda kendalikan.',
      body: `<p>Risiko hipertensi dipengaruhi oleh banyak faktor. Sebagian tidak dapat diubah, tetapi sebagian besar dapat dikendalikan.</p>
        <h3>Faktor yang tidak dapat diubah</h3>
        <ul><li>Usia yang bertambah</li><li>Riwayat hipertensi pada keluarga</li><li>Faktor genetik dan jenis kelamin</li></ul>
        <h3>Faktor yang dapat dikendalikan</h3>
        <ul>
          <li>Konsumsi garam berlebihan dan makanan olahan</li>
          <li>Berat badan berlebih dan kurang aktivitas fisik</li>
          <li>Merokok dan konsumsi alkohol</li>
          <li>Stres berkepanjangan dan kurang tidur</li>
          <li>Penyakit lain seperti diabetes, penyakit ginjal, dan kolesterol tinggi</li>
        </ul>
        <div class="key-box"><strong>Langkah kecil:</strong> kurangi garam secara bertahap, jalan kaki 30 menit, dan tidur 7–8 jam setiap malam.</div>`
    },
    {
      slug: 'komplikasi', title: 'Komplikasi Jangka Panjang', icon: 'activity', minutes: 3,
      summary: 'Dampak tekanan darah tinggi yang tidak terkontrol terhadap organ tubuh.',
      body: `<p>Tekanan darah tinggi yang dibiarkan dapat merusak organ secara perlahan. Komplikasi sering baru terasa setelah kerusakan berlangsung lama.</p>
        <ul>
          <li><strong>Jantung:</strong> penyakit jantung koroner, serangan jantung, gagal jantung.</li>
          <li><strong>Otak:</strong> stroke, gangguan kognitif, demensia vaskular.</li>
          <li><strong>Ginjal:</strong> penurunan fungsi ginjal hingga gagal ginjal.</li>
          <li><strong>Mata:</strong> retinopati hipertensi dan gangguan penglihatan.</li>
          <li><strong>Pembuluh darah:</strong> pengerasan arteri dan aneurisma.</li>
        </ul>
        <div class="key-box"><strong>Pencegahan terbaik</strong> adalah pengendalian tekanan darah yang konsisten, bukan hanya saat muncul keluhan.</div>`
    },
    {
      slug: 'target-tekanan-darah', title: 'Target Tekanan Darah', icon: 'target', minutes: 2,
      summary: 'Angka yang perlu dipantau dan mengapa target bisa berbeda tiap orang.',
      body: `<p>Target tekanan darah umumnya di bawah 140/90 mmHg, tetapi dapat lebih ketat atau lebih longgar tergantung usia, penyakit penyerta, dan kondisi kesehatan Anda.</p>
        <h3>Kategori tekanan darah</h3>
        <ul>
          <li><strong>Normal:</strong> sistolik &lt;120 dan diastolik &lt;80 mmHg</li>
          <li><strong>Meningkat:</strong> sistolik 120–129 dan diastolik &lt;80 mmHg</li>
          <li><strong>Hipertensi Tahap 1:</strong> sistolik 130–139 atau diastolik 80–89 mmHg</li>
          <li><strong>Hipertensi Tahap 2:</strong> sistolik ≥140 atau diastolik ≥90 mmHg</li>
          <li><strong>Sangat tinggi:</strong> sistolik &gt;180 dan/atau diastolik &gt;120 mmHg</li>
        </ul>
        <div class="key-box"><strong>Catatan:</strong> satu kali pengukuran tinggi belum tentu hipertensi. Pengukuran perlu diulang dengan teknik yang benar dan dievaluasi tenaga kesehatan.</div>`
    },
    {
      slug: 'terapi-jangka-panjang', title: 'Edukasi Terapi Jangka Panjang', icon: 'calendar-check', minutes: 3,
      summary: 'Mengapa pengobatan hipertensi perlu dilanjutkan meskipun Anda merasa sehat.',
      body: `<p>Hipertensi adalah kondisi kronis. Obat antihipertensi bekerja menjaga tekanan darah, bukan menghilangkan penyakit dalam beberapa hari.</p>
        <h3>Prinsip terapi</h3>
        <ul>
          <li>Minum obat sesuai resep, dosis, dan jadwal.</li>
          <li>Jangan menghentikan obat karena tekanan darah sudah normal — normal adalah tanda obat bekerja.</li>
          <li>Perubahan gaya hidup tetap diperlukan untuk membantu kerja obat.</li>
          <li>Kontrol rutin untuk evaluasi efektivitas dan efek samping.</li>
        </ul>
        <div class="key-box"><strong>Jangan mengubah dosis sendiri.</strong> Diskusikan keluhan atau kendala dengan dokter atau perawat.</div>`
    },
    {
      slug: 'jadwal-obat', title: 'Manajemen Jadwal Minum Obat', icon: 'clock', minutes: 3,
      summary: 'Cara sederhana agar obat tidak terlewat: kebiasaan, pengingat, dan pencatatan.',
      body: `<p>Lupa minum obat adalah salah satu penyebab tekanan darah tidak stabil. Membangun kebiasaan dan menggunakan pengingat sangat membantu.</p>
        <h3>Strategi yang bisa dicoba</h3>
        <ul>
          <li>Minum obat pada waktu yang sama setiap hari, misalnya setelah sarapan.</li>
          <li>Simpan obat di tempat yang mudah terlihat, aman dari anak-anak, dan tidak lembap.</li>
          <li>Gunakan kotak obat mingguan atau aplikasi pengingat.</li>
          <li>Catat obat yang sudah diminum di SAHATE.</li>
          <li>Siapkan obat cadangan saat bepergian.</li>
        </ul>
        <p>Jika lupa minum obat, minumlah segera saat ingat — kecuali sudah mendekati jadwal berikutnya. Jangan menggandakan dosis tanpa arahan tenaga kesehatan.</p>`
    },
    {
      slug: 'efek-samping', title: 'Pemahaman Efek Samping', icon: 'info', minutes: 3,
      summary: 'Efek samping yang umum, apa yang perlu dilakukan, dan kapan harus segera mencari bantuan.',
      body: `<p>Sebagian orang mengalami efek samping obat antihipertensi. Efek samping umumnya ringan dan dapat dikelola, tetapi jangan menghentikan obat sendiri.</p>
        <h3>Efek samping yang sering dilaporkan</h3>
        <ul>
          <li>Pusing atau lemas, terutama saat berdiri tiba-tiba.</li>
          <li>Bengkak pada pergelangan kaki.</li>
          <li>Batuk kering (pada golongan tertentu).</li>
          <li>Gangguan pencernaan atau sakit kepala ringan.</li>
        </ul>
        <div class="key-box"><strong>Hubungi tenaga kesehatan</strong> jika efek samping mengganggu aktivitas, muncul ruam, sesak napas, pingsan, atau keluhan berat lainnya.</div>
        <p>Mencatat waktu dan jenis keluhan membantu tenaga kesehatan menyesuaikan terapi.</p>`
    },
    {
      slug: 'kontrol-rutin', title: 'Kepatuhan Kontrol Rutin', icon: 'calendar', minutes: 2,
      summary: 'Mengapa kontrol terjadwal penting meskipun tekanan darah terasa normal.',
      body: `<p>Kontrol rutin membantu tenaga kesehatan menilai efektivitas obat, memantau organ tubuh, dan menyesuaikan terapi bila diperlukan.</p>
        <ul>
          <li>Bawa catatan tekanan darah dan obat yang sedang diminum.</li>
          <li>Sampaikan keluhan, efek samping, dan kendala minum obat.</li>
          <li>Lakukan pemeriksaan laboratorium bila dianjurkan.</li>
          <li>Jangan menunda kontrol hanya karena merasa sehat.</li>
        </ul>
        <p>Gunakan fitur pengingat di SAHATE agar jadwal kontrol tidak terlewat.</p>`
    },
    {
      slug: 'pemantauan-mandiri', title: 'Pemantauan Tekanan Darah Mandiri', icon: 'gauge', minutes: 4,
      summary: 'Cara mengukur tekanan darah di rumah dengan benar dan mencatatnya.',
      body: `<p>Pemantauan mandiri membantu Anda dan tenaga kesehatan memahami pola tekanan darah sehari-hari.</p>
        <h3>Persiapan</h3>
        <ul>
          <li>Duduk tenang 5 menit sebelum mengukur.</li>
          <li>Punggung bersandar, kaki di lantai, lengan setinggi jantung.</li>
          <li>Hindari kopi, rokok, dan olahraga berat 30 menit sebelumnya.</li>
          <li>Gunakan manset dengan ukuran yang sesuai.</li>
        </ul>
        <h3>Saat mengukur</h3>
        <ul>
          <li>Pasang manset 2–3 cm di atas lipatan siku.</li>
          <li>Jangan berbicara selama pengukuran.</li>
          <li>Lakukan dua kali pengukuran dengan jeda 1 menit, lalu catat hasilnya.</li>
        </ul>
        <div class="key-box"><strong>Catat di SAHATE</strong> setiap kali mengukur agar grafik perkembangan tekanan darah Anda terbentuk.</div>`
    },
    {
      slug: 'pola-makan', title: 'Pengaturan Pola Makan Sehat', icon: 'utensils', minutes: 4,
      summary: 'Prinsip makan sehat untuk hipertensi: rendah garam, kaya serat, dan seimbang.',
      body: `<p>Pola makan sehat adalah bagian penting dari pengendalian hipertensi. Fokus pada makanan segar, rendah garam, dan gizi seimbang.</p>
        <h3>Yang dianjurkan</h3>
        <ul>
          <li>Buah, sayur, biji-bijian utuh, dan kacang-kacangan.</li>
          <li>Sumber protein tanpa lemak seperti ikan, ayam tanpa kulit, tempe, dan tahu.</li>
          <li>Lemak sehat dari minyak zaitun, alpukat, dan ikan.</li>
          <li>Batasi garam, gula, dan makanan ultra-proses.</li>
        </ul>
        <h3>Yang perlu dibatasi</h3>
        <ul>
          <li>Makanan asin, keripik, mi instan, sosis, dan makanan kaleng.</li>
          <li>Gorengan dan makanan tinggi lemak jenuh.</li>
          <li>Minuman manis dan alkohol.</li>
        </ul>
        <div class="key-box"><strong>Target garam:</strong> kurang dari 5 gram (sekitar 1 sendok teh) per hari, termasuk garam tersembunyi dalam makanan kemasan.</div>`
    },
    {
      slug: 'aktivitas-berat-badan', title: 'Aktivitas Fisik dan Berat Badan', icon: 'footprints', minutes: 3,
      summary: 'Olahraga aman, target aktivitas, dan hubungan berat badan dengan tekanan darah.',
      body: `<p>Aktivitas fisik teratur membantu menurunkan tekanan darah, mengelola berat badan, dan memperbaiki kualitas tidur.</p>
        <h3>Target aktivitas</h3>
        <ul>
          <li>Aktivitas aerobik sedang minimal 150 menit per minggu, misalnya jalan cepat 30 menit, 5 hari.</li>
          <li>Latihan kekuatan ringan 2 kali per minggu bila kondisi memungkinkan.</li>
          <li>Kurangi duduk terlalu lama; berdiri dan bergerak setiap 30–60 menit.</li>
        </ul>
        <h3>Tetap aman</h3>
        <ul>
          <li>Mulai perlahan dan tingkatkan bertahap.</li>
          <li>Hentikan jika nyeri dada, sesak berat, pusing, atau jantung berdebar tidak nyaman.</li>
          <li>Konsultasikan bila memiliki penyakit jantung atau kondisi lain.</li>
        </ul>
        <p>Penurunan berat badan 5–10% dapat membantu menurunkan tekanan darah secara bermakna.</p>`
    },
    {
      slug: 'faktor-pemicu', title: 'Pengendalian Faktor Pemicu', icon: 'zap', minutes: 3,
      summary: 'Kebiasaan dan zat yang dapat membuat tekanan darah melonjak.',
      body: `<p>Beberapa faktor dapat meningkatkan tekanan darah secara mendadak atau dalam jangka panjang.</p>
        <ul>
          <li><strong>Garam dan makanan olahan:</strong> meningkatkan retensi cairan.</li>
          <li><strong>Stres:</strong> memicu hormon yang meningkatkan denyut jantung dan tekanan darah.</li>
          <li><strong>Merokok:</strong> merusak pembuluh darah dan meningkatkan risiko komplikasi.</li>
          <li><strong>Alkohol berlebihan:</strong> dapat meningkatkan tekanan darah.</li>
          <li><strong>Kurang tidur:</strong> berhubungan dengan tekanan darah yang lebih tinggi.</li>
          <li><strong>Obat tertentu:</strong> dekongestan, beberapa obat nyeri, dan suplemen tertentu dapat berpengaruh.</li>
        </ul>
        <div class="key-box"><strong>Diskusikan</strong> semua obat dan suplemen yang Anda konsumsi dengan tenaga kesehatan, termasuk obat bebas.</div>`
    },
    {
      slug: 'tanda-bahaya', title: 'Pengenalan Tanda Bahaya', icon: 'siren', minutes: 3,
      summary: 'Kapan harus segera mencari pertolongan dan apa yang perlu dilakukan.',
      body: `<p>Sebagian kondisi memerlukan pertolongan segera. Jangan menunggu keluhan memburuk.</p>
        <h3>Segera cari bantuan jika</h3>
        <ul>
          <li>Tekanan darah sangat tinggi (di atas 180/120 mmHg) disertai nyeri dada, sesak, pusing berat, atau pandangan kabur.</li>
          <li>Nyeri dada seperti ditekan, menjalar ke lengan, rahang, atau punggung.</li>
          <li>Wajah tidak simetris, lengan lemah mendadak, atau bicara pelo (gejala stroke).</li>
          <li>Sesak napas berat, kejang, atau penurunan kesadaran.</li>
        </ul>
        <div class="key-box"><strong>Jangan menunda.</strong> Hubungi layanan darurat atau fasilitas kesehatan terdekat. Catat waktu keluhan dan obat yang sudah diminum.</div>
        <p>Untuk keluhan ringan yang menetap, tetap konsultasikan ke tenaga kesehatan.</p>`
    }
  ];

  const VIDEO_SCENES = [
    {
      tag: 'Langkah 1', icon: 'pill', title: 'Minum obat setiap hari, di jam yang sama',
      text: 'Kepatuhan obat membantu menjaga tekanan darah tetap stabil. Jadikan minum obat bagian dari rutinitas, misalnya setelah sarapan.'
    },
    {
      tag: 'Langkah 2', icon: 'chart-line', title: 'Jangan berhenti saat tekanan darah sudah normal',
      text: 'Tekanan darah yang normal adalah tanda obat bekerja. Menghentikan obat sendiri dapat membuat tekanan darah kembali naik.'
    },
    {
      tag: 'Langkah 3', icon: 'clock', title: 'Jika lupa, segera minum saat ingat',
      text: 'Minumlah saat ingat, kecuali sudah mendekati jadwal berikutnya. Jangan menggandakan dosis tanpa arahan tenaga kesehatan.'
    },
    {
      tag: 'Langkah 4', icon: 'clipboard-check', title: 'Catat dan sampaikan efek samping',
      text: 'Catat keluhan yang muncul dan diskusikan dengan dokter atau perawat. Jangan menghentikan obat sendiri.'
    },
    {
      tag: 'Langkah 5', icon: 'heart-pulse', title: 'Pantau tekanan darah dan kontrol rutin',
      text: 'Ukur tekanan darah secara teratur, catat hasilnya di SAHATE, dan hadiri jadwal kontrol untuk evaluasi terapi.'
    }
  ];

  const SELF_MANAGEMENT_DAILY = [
    {
      key: 'A', title: 'Pengelolaan Pengobatan', icon: 'pill', color: 'blue',
      items: [
        { id: 'sm_a1', text: 'Minum obat sesuai resep atau anjuran dokter.' },
        { id: 'sm_a2', text: 'Mengukur tekanan darah secara rutin sesuai jadwal.' },
        { id: 'sm_a3', text: 'Melakukan pemeriksaan kesehatan secara berkala.' }
      ]
    },
    {
      key: 'B', title: 'Pengaturan Pola Makan', icon: 'utensils', color: 'green',
      items: [
        { id: 'sm_b1', text: 'Menerapkan pola makan sehat dan bergizi seimbang.' },
        { id: 'sm_b2', text: 'Membatasi konsumsi garam.' }
      ]
    },
    {
      key: 'C', title: 'Aktivitas Fisik', icon: 'footprints', color: 'amber',
      items: [
        { id: 'sm_c1', text: 'Mengenali kondisi tubuh sebelum beraktivitas.' },
        { id: 'sm_c2', text: 'Melakukan olahraga ringan, seperti jalan kaki.' },
        { id: 'sm_c3', text: 'Memilih olahraga yang aman sesuai kondisi kesehatan.' },
        { id: 'sm_c4', text: 'Melakukan aktivitas fisik sesuai kemampuan tubuh.' },
        { id: 'sm_c5', text: 'Mengurangi kebiasaan duduk terlalu lama.' },
        { id: 'sm_c6', text: 'Menambah aktivitas fisik secara bertahap.' },
        { id: 'sm_c7', text: 'Meminta bantuan keluarga atau tenaga kesehatan jika mengalami kesulitan saat beraktivitas.' }
      ]
    },
    {
      key: 'D', title: 'Pengelolaan Gaya Hidup', icon: 'moon', color: 'navy',
      items: [
        { id: 'sm_d1', text: 'Menghindari atau berhenti merokok.' },
        { id: 'sm_d2', text: 'Mengelola stres dengan baik.' },
        { id: 'sm_d3', text: 'Menjaga pola tidur yang cukup dan teratur.' }
      ]
    }
  ];

  const SELF_DAILY_ITEMS = [];
  SELF_MANAGEMENT_DAILY.forEach(function (cat) {
    cat.items.forEach(function (item) { SELF_DAILY_ITEMS.push(item); });
  });

  /* ------------------------------------------------------------------------
   * Seed database
   * ---------------------------------------------------------------------- */
  function makeAnswers(type, targetPercent) {
    if (type === 'knowledge') {
      const correct = Math.round((targetPercent / 100) * 22);
      return KNOWLEDGE_ITEMS.map(function (item, i) { return i < correct ? item.key : (item.key === 0 ? 1 : 0); });
    }
    if (type === 'self') {
      const target = Math.round(40 + (targetPercent / 100) * 80);
      const answers = [];
      let remaining = target;
      SELF_ITEMS.forEach(function (item, i) {
        const left = SELF_ITEMS.length - i;
        let v = Math.round(remaining / left);
        v = clamp(v, 1, 3);
        answers.push(v);
        remaining -= v;
      });
      return answers;
    }
    const target = Math.round(11 + (targetPercent / 100) * 33);
    const answers = [];
    ADHERENCE_ITEMS.forEach(function (item, i) {
      if (item.favorable) {
        const v = target > 30 ? (i % 3 === 0 ? 3 : 2) : (i % 2 === 0 ? 2 : 1);
        answers.push(v);
      } else {
        const v = target > 30 ? (i % 3 === 0 ? 0 : 1) : (i % 2 === 0 ? 2 : 1);
        answers.push(v);
      }
    });
    // normalise to reach close to target
    let rec = buildScreeningRecord('x', 'adherence', 'pre', answers);
    if (rec.score < target) {
      for (let i = 0; i < answers.length && rec.score < target; i++) {
        if (ADHERENCE_ITEMS[i].favorable && answers[i] < 3) answers[i]++;
      }
      rec = buildScreeningRecord('x', 'adherence', 'pre', answers);
    }
    return answers;
  }

  function seed() {
    const users = [
      { id: 'usr_pasien', username: 'pasien', password: hash('pasien123'), role: 'pasien', name: 'Siti Aminah', patientId: 'pt_siti', createdAt: timestampOffset(-120, 9, 15) },
      { id: 'usr_kader', username: 'kader', password: hash('kader123'), role: 'kader', name: 'Rina Kurnia', patientId: null, createdAt: timestampOffset(-200, 8, 0) },
      { id: 'usr_perawat', username: 'perawat', password: hash('perawat123'), role: 'perawat', name: 'Ns. Dedi Pratama', patientId: null, createdAt: timestampOffset(-260, 8, 0) }
    ];

    const patients = [
      { id: 'pt_siti', userId: 'usr_pasien', name: 'Siti Aminah', age: 58, birthDate: '1968-03-14', nik: '3273016803680001', gender: 'Perempuan', region: 'Sukajadi', duration: '2–5 Tahun', symptoms: ['Sakit kepala', 'Nyeri atau terasa berat pada tengkuk', 'Mudah lelah'], createdAt: timestampOffset(-120, 9, 15), phone: '0812-3456-7890' },
      { id: 'pt_budi', userId: null, name: 'Budi Santoso', age: 64, birthDate: '1962-07-02', nik: '3273016207620002', gender: 'Laki-laki', region: 'Sukajadi', duration: '6–10 Tahun', symptoms: ['Pusing', 'Jantung berdebar-debar', 'Sesak napas'], createdAt: timestampOffset(-95, 10, 0), phone: '0813-2211-3344' },
      { id: 'pt_wati', userId: null, name: 'Wati Lestari', age: 52, birthDate: '1974-11-21', nik: '3273027411740003', gender: 'Perempuan', region: 'Cipedes', duration: '<1 Tahun', symptoms: ['Sakit kepala', 'Mudah lelah'], createdAt: timestampOffset(-70, 9, 30), phone: '0857-9900-1122' },
      { id: 'pt_ahmad', userId: null, name: 'Ahmad Fauzi', age: 61, birthDate: '1965-05-09', nik: '3273016509650004', gender: 'Laki-laki', region: 'Sukajadi', duration: '2–5 Tahun', symptoms: ['Nyeri atau terasa berat pada tengkuk', 'Gangguan tidur'], createdAt: timestampOffset(-52, 8, 45), phone: '0812-7788-9900' },
      { id: 'pt_nyai', userId: null, name: 'Nyai Sumarni', age: 70, birthDate: '1956-01-30', nik: '3273025601700005', gender: 'Perempuan', region: 'Cipedes', duration: '>10 Tahun', symptoms: ['Pusing', 'Penglihatan kabur', 'Mimisan'], createdAt: timestampOffset(-33, 11, 0), phone: '0819-3344-5566' }
    ];

    const health = {
      pt_siti: {
        weight: 68, height: 158, duration: '2–5 Tahun',
        symptoms: ['Sakit kepala', 'Nyeri atau terasa berat pada tengkuk', 'Mudah lelah'],
        comorbidities: ['Hipertensi'], familyHistory: ['Hipertensi', 'Diabetes melitus'],
        foods: 'Nasi, sayur asem, ikan asin, gorengan, teh manis', salt: 'Tinggi',
        activity: 'Jalan kaki 20 menit, 3 kali seminggu', smoking: 'Tidak', routineMeds: 'Ya',
        sleep: 'Cukup',
        adl: { makan: 'Mandiri (tanpa bantuan)', mandi: 'Mandiri (tanpa bantuan)', berpakaian: 'Mandiri (tanpa bantuan)', berjalan: 'Mandiri (tanpa bantuan)', bangun: 'Mandiri (tanpa bantuan)', toilet: 'Mandiri (tanpa bantuan)' },
        updatedAt: timestampOffset(-5, 10, 0)
      },
      pt_budi: {
        weight: 82, height: 168, duration: '6–10 Tahun',
        symptoms: ['Pusing', 'Jantung berdebar-debar', 'Sesak napas'],
        comorbidities: ['Hipertensi', 'Diabetes melitus'], familyHistory: ['Stroke', 'Hipertensi'],
        foods: 'Nasi, lauk berlemak, kopi manis', salt: 'Tinggi',
        activity: 'Jarang berolahraga', smoking: 'Ya', routineMeds: 'Tidak', sleep: 'Buruk',
        adl: { makan: 'Mandiri (tanpa bantuan)', mandi: 'Mandiri (tanpa bantuan)', berpakaian: 'Mandiri (tanpa bantuan)', berjalan: 'Membutuhkan bantuan orang lain', bangun: 'Membutuhkan bantuan orang lain', toilet: 'Mandiri (tanpa bantuan)' },
        updatedAt: timestampOffset(-2, 9, 30)
      },
      pt_wati: {
        weight: 61, height: 155, duration: '<1 Tahun',
        symptoms: ['Sakit kepala', 'Mudah lelah'],
        comorbidities: ['Hipertensi'], familyHistory: ['Hipertensi'],
        foods: 'Nasi, sayur, ikan', salt: 'Sedang',
        activity: 'Senam ringan 2 kali seminggu', smoking: 'Tidak', routineMeds: 'Ya', sleep: 'Baik',
        adl: { makan: 'Mandiri (tanpa bantuan)', mandi: 'Mandiri (tanpa bantuan)', berpakaian: 'Mandiri (tanpa bantuan)', berjalan: 'Mandiri (tanpa bantuan)', bangun: 'Mandiri (tanpa bantuan)', toilet: 'Mandiri (tanpa bantuan)' },
        updatedAt: timestampOffset(-9, 14, 0)
      },
      pt_ahmad: {
        weight: 74, height: 165, duration: '2–5 Tahun',
        symptoms: ['Nyeri atau terasa berat pada tengkuk', 'Gangguan tidur'],
        comorbidities: ['Hipertensi'], familyHistory: ['Penyakit jantung'],
        foods: 'Nasi, mie instan, gorengan', salt: 'Tinggi',
        activity: 'Bekerja di kebun', smoking: 'Riwayat dahulu', routineMeds: 'Ya', sleep: 'Cukup',
        adl: { makan: 'Mandiri (tanpa bantuan)', mandi: 'Mandiri (tanpa bantuan)', berpakaian: 'Mandiri (tanpa bantuan)', berjalan: 'Mandiri (tanpa bantuan)', bangun: 'Mandiri (tanpa bantuan)', toilet: 'Mandiri (tanpa bantuan)' },
        updatedAt: timestampOffset(-14, 8, 0)
      },
      pt_nyai: {
        weight: 55, height: 150, duration: '>10 Tahun',
        symptoms: ['Pusing', 'Penglihatan kabur', 'Mimisan'],
        comorbidities: ['Hipertensi', 'Penyakit jantung'], familyHistory: ['Stroke'],
        foods: 'Nasi, sayur, ikan asin', salt: 'Sedang',
        activity: 'Jalan pelan di sekitar rumah', smoking: 'Tidak', routineMeds: 'Ya', sleep: 'Cukup',
        adl: { makan: 'Mandiri (tanpa bantuan)', mandi: 'Membutuhkan bantuan orang lain', berpakaian: 'Mandiri (tanpa bantuan)', berjalan: 'Membutuhkan bantuan orang lain', bangun: 'Membutuhkan bantuan orang lain', toilet: 'Membutuhkan bantuan orang lain' },
        updatedAt: timestampOffset(-20, 10, 0)
      }
    };

    function reading(pid, dayOffset, time, sys, dia, extra) {
      extra = extra || {};
      const date = dateOffset(dayOffset);
      return {
        id: uid('bp'), patientId: pid, date: date, time: time,
        systolic: sys, diastolic: dia,
        pulse: extra.pulse || 74, rr: extra.rr || 18, spo2: extra.spo2 || 98, temp: extra.temp || 36.6,
        recordedBy: extra.by || 'Pasien', createdAt: date + 'T' + time + ':00'
      };
    }

    const readings = [
      reading('pt_siti', -2, '07:15', 158, 96, { pulse: 88, by: 'Siti Aminah' }),
      reading('pt_siti', -4, '07:05', 152, 92, { pulse: 84, by: 'Siti Aminah' }),
      reading('pt_siti', -6, '19:30', 148, 90, { pulse: 80, by: 'Kader Rina' }),
      reading('pt_siti', -8, '07:20', 146, 88, { pulse: 82, by: 'Siti Aminah' }),
      reading('pt_siti', -10, '07:10', 142, 86, { pulse: 78, by: 'Siti Aminah' }),
      reading('pt_siti', -13, '18:45', 138, 84, { pulse: 76, by: 'Kader Rina' }),
      reading('pt_siti', -16, '07:00', 135, 82, { pulse: 75, by: 'Siti Aminah' }),
      reading('pt_siti', -20, '08:30', 132, 80, { pulse: 72, by: 'Siti Aminah' }),
      reading('pt_siti', -24, '07:05', 128, 78, { pulse: 70, by: 'Siti Aminah' }),
      reading('pt_budi', -1, '09:10', 172, 104, { pulse: 96, by: 'Kader Rina' }),
      reading('pt_budi', -5, '09:00', 165, 100, { pulse: 92, by: 'Kader Rina' }),
      reading('pt_budi', -12, '09:20', 160, 98, { pulse: 90, by: 'Perawat Dedi' }),
      reading('pt_wati', -3, '08:00', 138, 86, { pulse: 78, by: 'Wati Lestari' }),
      reading('pt_wati', -9, '08:10', 142, 88, { pulse: 80, by: 'Wati Lestari' }),
      reading('pt_ahmad', -2, '16:30', 145, 92, { pulse: 82, by: 'Kader Rina' }),
      reading('pt_ahmad', -8, '16:00', 138, 86, { pulse: 78, by: 'Kader Rina' }),
      reading('pt_nyai', -4, '10:00', 128, 76, { pulse: 72, by: 'Perawat Dedi' }),
      reading('pt_nyai', -15, '10:15', 135, 82, { pulse: 76, by: 'Perawat Dedi' })
    ];

    const meds = [
      { id: 'med_aml', patientId: 'pt_siti', name: 'Amlodipine', dose: '5 mg', frequency: '1x1', times: ['07:00'], type: 'Tablet', createdAt: timestampOffset(-90, 9, 0) },
      { id: 'med_cap', patientId: 'pt_siti', name: 'Captopril', dose: '25 mg', frequency: '2x1', times: ['07:00', '19:00'], type: 'Tablet', createdAt: timestampOffset(-90, 9, 5) },
      { id: 'med_budi', patientId: 'pt_budi', name: 'Amlodipine', dose: '10 mg', frequency: '1x1', times: ['08:00'], type: 'Tablet', createdAt: timestampOffset(-60, 8, 0) }
    ];

    const reminders = [
      { id: uid('rem'), patientId: 'pt_siti', medName: 'Amlodipine', type: 'Tablet', date: dateOffset(1), time: '07:00', note: 'Sesudah sarapan', createdAt: new Date().toISOString() },
      { id: uid('rem'), patientId: 'pt_siti', medName: 'Captopril', type: 'Tablet', date: dateOffset(1), time: '19:00', note: 'Sesudah makan malam', createdAt: new Date().toISOString() },
      { id: uid('rem'), patientId: 'pt_siti', medName: 'Kontrol Puskesmas', type: 'Kunjungan', date: dateOffset(4), time: '09:00', note: 'Bawa catatan tekanan darah', createdAt: new Date().toISOString() },
      { id: uid('rem'), patientId: 'pt_budi', medName: 'Amlodipine', type: 'Tablet', date: dateOffset(1), time: '08:00', note: 'Sesudah sarapan', createdAt: new Date().toISOString() }
    ];

    const medLogs = [];
    const amlPattern = [1, 1, 1, 0, 1, 1, 1];
    const capMorning = [1, 1, 1, 1, 0, 1, 1];
    const capEvening = [1, 0, 1, 1, 1, 0, 1];
    for (let day = 6; day >= 0; day--) {
      const d = dateOffset(-day);
      if (amlPattern[day]) medLogs.push({ id: uid('log'), patientId: 'pt_siti', medId: 'med_aml', date: d, time: '07:05', status: 'diminum' });
      if (capMorning[day]) medLogs.push({ id: uid('log'), patientId: 'pt_siti', medId: 'med_cap', date: d, time: '07:10', status: 'diminum' });
      if (capEvening[day]) medLogs.push({ id: uid('log'), patientId: 'pt_siti', medId: 'med_cap', date: d, time: '19:15', status: 'diminum' });
    }

    const selfLogs = {
      ['pt_siti|' + dateOffset(0)]: ['sm_a1', 'sm_a2', 'sm_b1', 'sm_b2', 'sm_c2'],
      ['pt_siti|' + dateOffset(-1)]: ['sm_a1', 'sm_a2', 'sm_a3', 'sm_b1', 'sm_b2', 'sm_c1', 'sm_c2', 'sm_c3', 'sm_c5', 'sm_d2', 'sm_d3', 'sm_d1'],
      ['pt_siti|' + dateOffset(-2)]: ['sm_a1', 'sm_a2', 'sm_a3', 'sm_b1', 'sm_b2', 'sm_c1', 'sm_c2', 'sm_c3', 'sm_c4', 'sm_c5', 'sm_c6', 'sm_d1', 'sm_d2', 'sm_d3'],
      ['pt_siti|' + dateOffset(-3)]: ['sm_a1', 'sm_b1', 'sm_c2', 'sm_c5', 'sm_d2', 'sm_d3', 'sm_d1', 'sm_b2'],
      ['pt_siti|' + dateOffset(-4)]: ['sm_a1', 'sm_a2', 'sm_a3', 'sm_b1', 'sm_b2', 'sm_c2', 'sm_c3', 'sm_c6', 'sm_d2', 'sm_d3'],
      ['pt_siti|' + dateOffset(-5)]: ['sm_a1', 'sm_b1', 'sm_c2', 'sm_c5', 'sm_d2', 'sm_d3'],
      ['pt_siti|' + dateOffset(-6)]: ['sm_a1', 'sm_a2', 'sm_a3', 'sm_b1', 'sm_b2', 'sm_c1', 'sm_c2', 'sm_c3', 'sm_c5', 'sm_d1', 'sm_d2', 'sm_d3', 'sm_c4']
    };

    const screenings = [];
    const kPre = makeAnswers('knowledge', 64);
    const kPost = makeAnswers('knowledge', 86);
    const sPre = makeAnswers('self', 52);
    const aPre = makeAnswers('adherence', 68);

    const ks1 = buildScreeningRecord('pt_siti', 'knowledge', 'pre', kPre);
    ks1.date = dateOffset(-18); ks1.createdAt = timestampOffset(-18, 10, 0);
    const ks2 = buildScreeningRecord('pt_siti', 'knowledge', 'post', kPost);
    ks2.date = dateOffset(-6); ks2.createdAt = timestampOffset(-6, 10, 0);
    const ss1 = buildScreeningRecord('pt_siti', 'self', 'pre', sPre);
    ss1.date = dateOffset(-17); ss1.createdAt = timestampOffset(-17, 10, 15);
    const as1 = buildScreeningRecord('pt_siti', 'adherence', 'pre', aPre);
    as1.date = dateOffset(-16); as1.createdAt = timestampOffset(-16, 10, 30);
    screenings.push(ks1, ks2, ss1, as1);

    const followups = [
      {
        id: 'fu_siti_pending', patientId: 'pt_siti', date: dateOffset(-3),
        riwayat: 'TD 158/96 mmHg, keluhan nyeri tengkuk dan mudah lelah. Pasien mengaku sering lupa minum obat malam.',
        plans: ['Pemeriksaan', 'Edukasi Kesehatan'],
        status: 'pending', createdBy: 'Rina Kurnia', createdAt: timestampOffset(-3, 11, 0)
      },
      {
        id: 'fu_budi_pending', patientId: 'pt_budi', date: dateOffset(-1),
        riwayat: 'TD 172/104 mmHg, keluhan pusing dan sesak saat aktivitas. Belum rutin minum obat.',
        plans: ['Pemeriksaan', 'Edukasi Kesehatan'],
        status: 'pending', createdBy: 'Rina Kurnia', createdAt: timestampOffset(-1, 9, 30)
      },
      {
        id: 'fu_siti_done', patientId: 'pt_siti', date: dateOffset(-30),
        riwayat: 'TD 138/84 mmHg, kondisi umum baik, tidak ada keluhan berat.',
        plans: ['Pemeriksaan', 'Edukasi Kesehatan'],
        status: 'selesai', createdBy: 'Rina Kurnia', createdAt: timestampOffset(-30, 10, 0),
        completedAt: timestampOffset(-30, 13, 0), result: 'Tekanan darah turun dibanding kunjungan sebelumnya. Pasien tampak lebih tenang.',
        education: 'Pola makan rendah garam, jadwal minum obat, dan pemantauan tekanan darah mandiri.',
        obstacle: 'Jarak ke posbindu cukup jauh.', completedBy: 'Rina Kurnia'
      },
      {
        id: 'fu_wati_done', patientId: 'pt_wati', date: dateOffset(-14),
        riwayat: 'TD 142/88 mmHg, keluhan sakit kepala ringan.',
        plans: ['Pemeriksaan'],
        status: 'selesai', createdBy: 'Rina Kurnia', createdAt: timestampOffset(-14, 9, 0),
        completedAt: timestampOffset(-14, 11, 0), result: 'Keluhan berkurang setelah istirahat. Tekanan darah 138/86 mmHg.',
        education: 'Manajemen stres dan aktivitas fisik ringan.', obstacle: 'Tidak ada.', completedBy: 'Rina Kurnia'
      }
    ];

    const nursing = [
      {
        id: 'ns_siti', patientId: 'pt_siti', date: dateOffset(-6),
        assessment: 'Pasien mengeluh nyeri tengkuk, mudah lelah, dan sulit tidur. TD 158/96 mmHg, nadi 88x/menit, RR 18x/menit, suhu 36,6°C, SpO2 98%. Pasien mengaku sering melewatkan obat malam dan konsumsi makanan asin.',
        diagnosis: 'Nyeri akut berhubungan dengan peningkatan tekanan darah; Ketidakpatuhan berhubungan dengan kurangnya pemahaman tentang regimen terapi.',
        outcome: 'Dalam 3 hari nyeri berkurang, tekanan darah menurun mendekati target, dan pasien mampu menjelaskan jadwal minum obat.',
        intervention: 'Kaji nyeri dan tanda vital; ajarkan teknik relaksasi; edukasi kepatuhan obat dan diet rendah garam; kolaborasi pemberian antihipertensi sesuai resep; jadwalkan pemantauan tekanan darah.',
        implementation: 'Nyeri dikaji skala 4/10. Teknik relaksasi napas dalam diajarkan. Edukasi obat dan diet rendah garam diberikan dengan leaflet. Tekanan darah dipantau pagi dan malam.',
        evaluation: 'Nyeri menurun menjadi 2/10, pasien memahami jadwal obat dan batasan garam. Tekanan darah belum mencapai target, pemantauan dilanjutkan.',
        status: 'Dalam Evaluasi', createdBy: 'Ns. Dedi Pratama', createdAt: timestampOffset(-6, 14, 0)
      },
      {
        id: 'ns_budi', patientId: 'pt_budi', date: dateOffset(-3),
        assessment: 'Pasien mengeluh pusing dan sesak saat aktivitas. TD 172/104 mmHg, nadi 96x/menit, RR 22x/menit, SpO2 96%, suhu 36,8°C. Riwayat diabetes melitus, merokok aktif, dan tidak rutin minum obat.',
        diagnosis: 'Penurunan curah jantung berhubungan dengan peningkatan afterload; Perilaku kesehatan tidak efektif berhubungan dengan kurangnya dukungan dan pengetahuan.',
        outcome: 'Tanda vital stabil, keluhan sesak berkurang, pasien memahami faktor risiko dan rencana pengobatan.',
        intervention: 'Monitor tanda vital; atur posisi semi-Fowler; edukasi berhenti merokok; koordinasi kontrol ke puskesmas; edukasi kepatuhan obat dan diet.',
        implementation: 'Posisi semi-Fowler diberikan, oksigen nasal kanul 2 lpm saat sesak. Edukasi berhenti merokok dan rujukan kontrol puskesmas dilakukan.',
        evaluation: 'Sesak berkurang, TD 165/100 mmHg, pasien bersedia kontrol ke puskesmas. Edukasi keluarga dilanjutkan.',
        status: 'Aktif', createdBy: 'Ns. Dedi Pratama', createdAt: timestampOffset(-3, 15, 30)
      },
      {
        id: 'ns_wati', patientId: 'pt_wati', date: dateOffset(-14),
        assessment: 'Pasien datang dengan keluhan sakit kepala ringan. TD 142/88 mmHg, nadi 80x/menit, RR 18x/menit, SpO2 99%, suhu 36,5°C. Pasien rutin minum obat dan aktif senam.',
        diagnosis: 'Nyeri akut berhubungan dengan peningkatan tekanan darah.',
        outcome: 'Nyeri berkurang dan tekanan darah dalam rentang terkendali.',
        intervention: 'Kaji karakteristik nyeri; ajarkan relaksasi; edukasi pemantauan tekanan darah mandiri; kolaborasi obat sesuai resep.',
        implementation: 'Relaksasi napas dalam diajarkan, edukasi pemantauan mandiri diberikan. Pasien kontrol rutin ke posbindu.',
        evaluation: 'Nyeri hilang, TD 138/86 mmHg. Pasien mandiri melakukan pemantauan.',
        status: 'Selesai', createdBy: 'Ns. Dedi Pratama', createdAt: timestampOffset(-14, 13, 0)
      }
    ];

    return {
      version: 1,
      users: users,
      patients: patients,
      health: health,
      readings: readings,
      meds: meds,
      medLogs: medLogs,
      reminders: reminders,
      selfLogs: selfLogs,
      screenings: screenings,
      followups: followups,
      nursing: nursing,
      eduLogs: [],
      activity: {},
      settings: { music: true },
      createdAt: new Date().toISOString()
    };
  }

  /* ------------------------------------------------------------------------
   * Storage API
   * ---------------------------------------------------------------------- */
  let cache = null;

  function emptyDb() {
    return {
      version: 1,
      users: [],
      patients: [],
      health: {},
      readings: [],
      meds: [],
      medLogs: [],
      reminders: [],
      selfLogs: {},
      screenings: [],
      followups: [],
      nursing: [],
      eduLogs: [],
      activity: {},
      settings: { music: false },
      createdAt: new Date().toISOString()
    };
  }

  function db() {
    if (cache) return cache;
    try {
      const raw = localStorage.getItem(DB_KEY);
      if (raw) cache = JSON.parse(raw);
    } catch (e) { cache = null; }
    if (!cache || !cache.users) {
      /* Data contoh hanya boleh dibuat di ruang uji coba. Produksi dimulai
         dari wadah kosong sampai database produksi berhasil dimuat. */
      cache = S.runtime.isTrial ? seed() : emptyDb();
      save();
    }
    return cache;
  }

  function save() {
    try { localStorage.setItem(DB_KEY, JSON.stringify(cache)); } catch (e) { /* storage full / disabled */ }
    try { if (S.sync && S.sync.markDirty) S.sync.markDirty(); } catch (e) { /* ignore */ }
  }

  function hydrate(data) {
    if (!data || typeof data !== 'object' || !Array.isArray(data.users) || !Array.isArray(data.patients)) return false;
    /* Data lama dari server mungkin belum memiliki koleksi baru. */
    ['readings', 'meds', 'medLogs', 'reminders', 'screenings', 'followups', 'nursing', 'eduLogs'].forEach(function (k) {
      if (!Array.isArray(data[k])) data[k] = [];
    });
    if (!data.health || typeof data.health !== 'object') data.health = {};
    if (!data.selfLogs || typeof data.selfLogs !== 'object') data.selfLogs = {};
    if (!data.activity || typeof data.activity !== 'object') data.activity = {};
    if (!data.settings) data.settings = { music: true };
    cache = data;
    save();
    return true;
  }

  function resetAll() {
    if (!S.runtime.isTrial) return db();
    localStorage.removeItem(DB_KEY);
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(ACTIVE_KEY);
    cache = null;
    return db();
  }

  /* ------------------------------------------------------------------------
   * Users & session
   * ---------------------------------------------------------------------- */
  function findUser(username) {
    const u = String(username || '').trim().toLowerCase();
    return db().users.find(function (x) { return x.username.toLowerCase() === u; });
  }

  function getUser(id) { return db().users.find(function (u) { return u.id === id; }); }

  function login(username, password) {
    const user = findUser(username);
    if (!user) return { ok: false, error: 'Username tidak ditemukan. Periksa kembali atau buat akun baru.' };
    if (user.password !== hash(password)) return { ok: false, error: 'Kata sandi salah. Silakan coba lagi.' };
    localStorage.setItem(SESSION_KEY, JSON.stringify({ userId: user.id, at: new Date().toISOString() }));
    if (user.role === 'pasien' && user.patientId) {
      touchPatientActivity(user.patientId, 'login', 'Pasien berhasil login');
      save();
    }
    return { ok: true, user: user };
  }

  function touchPatientActivity(patientId, event, label) {
    const d = db();
    d.activity = d.activity || {};
    const now = new Date().toISOString();
    d.activity[patientId] = Object.assign({}, d.activity[patientId] || {}, {
      patientId: patientId,
      lastEvent: event || 'update',
      lastEventLabel: label || 'Data diperbarui',
      lastActivityAt: now,
      status: event === 'login' ? 'online' : 'menunggu verifikasi'
    });
  }

  function logout() { localStorage.removeItem(SESSION_KEY); }

  function currentUser() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const sess = JSON.parse(raw);
      const user = getUser(sess.userId);
      return user || null;
    } catch (e) { return null; }
  }

  function registerUser(data) {
    const username = String(data.username || '').trim().toLowerCase();
    if (username.length < 3) return { ok: false, error: 'Username minimal 3 karakter.' };
    if (!/^[a-z0-9._-]+$/.test(username)) return { ok: false, error: 'Username hanya boleh berisi huruf, angka, titik, garis bawah, atau tanda hubung.' };
    if (findUser(username)) return { ok: false, error: 'Username sudah digunakan. Silakan pilih username lain.' };
    if (!data.password || data.password.length < 6) return { ok: false, error: 'Kata sandi minimal 6 karakter.' };
    if (data.password !== data.confirm) return { ok: false, error: 'Konfirmasi kata sandi tidak cocok.' };
    if (!data.name || !String(data.name).trim()) return { ok: false, error: 'Nama lengkap wajib diisi.' };
    const role = ROLES[data.role] ? data.role : 'pasien';

    const user = {
      id: uid('usr'), username: username, password: hash(data.password), role: role,
      name: String(data.name).trim(), patientId: null, createdAt: new Date().toISOString()
    };
    db().users.push(user);

    if (role === 'pasien') {
      const patient = {
        id: uid('pt'), userId: user.id, name: user.name,
        age: Number(data.age) || ageFromBirth(data.birthDate) || null,
        birthDate: data.birthDate || null,
        nik: String(data.nik || '').trim() || null,
        gender: data.gender || null, region: String(data.region || '').trim() || null,
        duration: data.duration || null, symptoms: [], phone: String(data.phone || '').trim() || null,
        createdAt: new Date().toISOString()
      };
      db().patients.push(patient);
      user.patientId = patient.id;
      db().health[patient.id] = {
        weight: null, height: null, duration: patient.duration, symptoms: [], comorbidities: [], familyHistory: [],
        foods: '', salt: null, activity: '', smoking: null, routineMeds: null, sleep: null, adl: {}, updatedAt: null
      };
    }
    save();
    return { ok: true, user: user };
  }

  function resetPassword(username, password, confirm) {
    const user = findUser(username);
    if (!user) return { ok: false, error: 'Username tidak ditemukan.' };
    if (!password || password.length < 6) return { ok: false, error: 'Kata sandi baru minimal 6 karakter.' };
    if (password !== confirm) return { ok: false, error: 'Konfirmasi kata sandi tidak cocok.' };
    user.password = hash(password);
    save();
    return { ok: true };
  }

  function ageFromBirth(birthDate) {
    if (!birthDate) return null;
    const d = new Date(String(birthDate) + 'T00:00:00');
    if (isNaN(d.getTime())) return null;
    const now = new Date();
    let age = now.getFullYear() - d.getFullYear();
    if (now.getMonth() < d.getMonth() || (now.getMonth() === d.getMonth() && now.getDate() < d.getDate())) age -= 1;
    return age > 0 && age < 130 ? age : null;
  }

  function updateProfile(userId, data) {
    const user = getUser(userId);
    if (!user) return { ok: false, error: 'Pengguna tidak ditemukan.' };
    if (data.name) user.name = String(data.name).trim();
    if (user.patientId) {
      const p = getPatient(user.patientId);
      if (p) {
        if (data.name) p.name = String(data.name).trim();
        p.age = Number(data.age) || p.age;
        if (data.birthDate) { p.birthDate = data.birthDate; p.age = ageFromBirth(data.birthDate) || p.age; }
         p.gender = data.gender || p.gender;
         p.region = data.region || p.region;
         p.phone = data.phone != null ? data.phone : p.phone;
         touchPatientActivity(p.id, 'profile', 'Profil pasien diperbarui');
         save();
      }
    }
    save();
    return { ok: true, user: user };
  }

  /* ------------------------------------------------------------------------
   * Patient access
   * ---------------------------------------------------------------------- */
  function patientsAll() {
    return db().patients.slice().sort(function (a, b) {
      return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
    });
  }

  function getPatient(id) { return db().patients.find(function (p) { return p.id === id; }); }

  function patientForUser(user) {
    if (!user || user.role !== 'pasien') return null;
    return user.patientId ? getPatient(user.patientId) : null;
  }

  function scopePatients(user) {
    if (!user) return [];
    if (user.role === 'pasien') {
      const p = patientForUser(user);
      return p ? [p] : [];
    }
    return patientsAll();
  }

  function getActivePatientId(user) {
    if (!user) return null;
    if (user.role === 'pasien') return user.patientId;
    try {
      const id = localStorage.getItem(ACTIVE_KEY);
      if (id && getPatient(id)) return id;
    } catch (e) { /* ignore */ }
    const list = scopePatients(user);
    return list.length ? list[0].id : null;
  }

  function setActivePatientId(id) {
    try { localStorage.setItem(ACTIVE_KEY, id); } catch (e) { /* ignore */ }
  }

  function activePatient(user) {
    const id = getActivePatientId(user);
    return id ? getPatient(id) : null;
  }

  function addPatient(data, createdBy) {
    if (!data.name || !String(data.name).trim()) return { ok: false, error: 'Nama pasien wajib diisi.' };
    const patient = {
      id: uid('pt'), userId: null, name: String(data.name).trim(),
      age: Number(data.age) || null, birthDate: data.birthDate || null,
      nik: String(data.nik || '').trim() || null,
      gender: data.gender || null,
      region: String(data.region || '').trim() || null, duration: data.duration || null,
      symptoms: Array.isArray(data.symptoms) ? data.symptoms : [],
      phone: String(data.phone || '').trim() || null,
      createdAt: new Date().toISOString(), createdBy: createdBy || null
    };
    db().patients.push(patient);
    db().health[patient.id] = {
      weight: null, height: null, duration: patient.duration, symptoms: patient.symptoms.slice(),
      comorbidities: [], familyHistory: [], foods: '', salt: null, activity: '', smoking: null,
      routineMeds: null, sleep: null, adl: {}, updatedAt: null
    };
    save();
    return { ok: true, patient: patient };
  }

  function updatePatient(id, data) {
    const p = getPatient(id);
    if (!p) return { ok: false, error: 'Pasien tidak ditemukan.' };
    if (data.name) p.name = String(data.name).trim();
    if (data.age != null && data.age !== '') p.age = Number(data.age) || p.age;
    if (data.birthDate != null) p.birthDate = data.birthDate || null;
    if (data.nik != null) p.nik = String(data.nik).trim() || null;
    if (data.gender) p.gender = data.gender;
    if (data.region != null) p.region = data.region;
    if (data.duration) p.duration = data.duration;
    if (Array.isArray(data.symptoms)) p.symptoms = data.symptoms;
    if (data.phone != null) p.phone = data.phone;
    save();
    return { ok: true, patient: p };
  }

  function deletePatient(id) {
    const d = db();
    d.patients = d.patients.filter(function (p) { return p.id !== id; });
    d.readings = d.readings.filter(function (r) { return r.patientId !== id; });
    d.meds = d.meds.filter(function (m) { return m.patientId !== id; });
    d.medLogs = d.medLogs.filter(function (m) { return m.patientId !== id; });
    d.reminders = d.reminders.filter(function (m) { return m.patientId !== id; });
    d.screenings = d.screenings.filter(function (m) { return m.patientId !== id; });
    d.followups = d.followups.filter(function (m) { return m.patientId !== id; });
    d.nursing = d.nursing.filter(function (m) { return m.patientId !== id; });
    d.eduLogs = (d.eduLogs || []).filter(function (m) { return m.patientId !== id; });
    Object.keys(d.selfLogs).forEach(function (k) { if (k.indexOf(id + '|') === 0) delete d.selfLogs[k]; });
    delete d.health[id];
    d.users.forEach(function (u) { if (u.patientId === id) u.patientId = null; });
    save();
  }

  function healthFor(patientId) {
    const h = db().health[patientId];
    return h || { weight: null, height: null, duration: null, symptoms: [], comorbidities: [], familyHistory: [], foods: '', salt: null, activity: '', smoking: null, routineMeds: null, sleep: null, adl: {} };
  }

  function saveHealth(patientId, data) {
    const d = db();
    d.health[patientId] = Object.assign({}, healthFor(patientId), data, { updatedAt: new Date().toISOString() });
    const p = getPatient(patientId);
    if (p) {
      p.duration = d.health[patientId].duration || p.duration;
      p.symptoms = d.health[patientId].symptoms || p.symptoms;
      if (d.health[patientId].nik != null) p.nik = String(d.health[patientId].nik).trim() || null;
      if (d.health[patientId].weight && d.health[patientId].height) p.updatedAt = new Date().toISOString();
    }
    touchPatientActivity(patientId, 'health', 'Data kesehatan dikirim');
    save();
    return d.health[patientId];
  }

  /* ------------------------------------------------------------------------
   * Readings
   * ---------------------------------------------------------------------- */
  function readingsFor(patientId) {
    return db().readings.filter(function (r) { return r.patientId === patientId; })
      .sort(function (a, b) { return (a.date + a.time).localeCompare(b.date + b.time); });
  }

  function latestReading(patientId) {
    const list = readingsFor(patientId);
    return list.length ? list[list.length - 1] : null;
  }

  function addReading(data) {
    const s = Number(data.systolic);
    const d = Number(data.diastolic);
    if (!s || !d || s < 50 || s > 300 || d < 30 || d > 200) {
      return { ok: false, error: 'Nilai sistolik/diastolik tidak valid. Periksa kembali hasil pengukuran.' };
    }
    if (s <= d) return { ok: false, error: 'Nilai sistolik harus lebih besar dari diastolik.' };
    const reading = {
      id: uid('bp'), patientId: data.patientId, date: data.date || today(), time: data.time || isoTime(),
      systolic: s, diastolic: d,
      pulse: data.pulse ? Number(data.pulse) : null,
      rr: data.rr ? Number(data.rr) : null,
      spo2: data.spo2 ? Number(data.spo2) : null,
      temp: data.temp ? Number(data.temp) : null,
      recordedBy: data.recordedBy || 'Pasien', createdAt: new Date().toISOString()
    };
    db().readings.push(reading);
    touchPatientActivity(data.patientId, 'blood_pressure', 'Pengukuran tekanan darah dikirim');
    save();
    return { ok: true, reading: reading };
  }

  function deleteReading(id) {
    const d = db();
    d.readings = d.readings.filter(function (r) { return r.id !== id; });
    save();
  }

  /* ------------------------------------------------------------------------
   * Medications
   * ---------------------------------------------------------------------- */
  function medsFor(patientId) {
    return db().meds.filter(function (m) { return m.patientId === patientId; });
  }

  function addMed(data) {
    if (!data.name || !String(data.name).trim()) return { ok: false, error: 'Nama obat wajib diisi.' };
    const times = Array.isArray(data.times) ? data.times.filter(Boolean) : (data.time ? [data.time] : ['07:00']);
    const med = {
      id: uid('med'), patientId: data.patientId, name: String(data.name).trim(),
      dose: String(data.dose || '').trim() || '—', frequency: String(data.frequency || '').trim() || '1x1',
      times: times, type: data.type || 'Tablet', createdAt: new Date().toISOString()
    };
    db().meds.push(med);
    save();
    return { ok: true, med: med };
  }

  function deleteMed(id) {
    const d = db();
    d.meds = d.meds.filter(function (m) { return m.id !== id; });
    d.medLogs = d.medLogs.filter(function (m) { return m.medId !== id; });
    save();
  }

  function medLogsFor(patientId) {
    return db().medLogs.filter(function (m) { return m.patientId === patientId; });
  }

  function medTakenToday(medId) {
    return medLogsFor(db().meds.find(function (m) { return m.id === medId; })?.patientId).some(function (l) {
      return l.medId === medId && l.date === today();
    });
  }

  function markMedTaken(medId) {
    const med = db().meds.find(function (m) { return m.id === medId; });
    if (!med) return;
    const exists = db().medLogs.some(function (l) { return l.medId === medId && l.date === today(); });
    if (!exists) {
      db().medLogs.push({ id: uid('log'), patientId: med.patientId, medId: medId, date: today(), time: isoTime(), status: 'diminum' });
      touchPatientActivity(med.patientId, 'medication', 'Kepatuhan obat diperbarui');
      save();
    }
  }

  function undoMedTaken(medId) {
    const d = db();
    d.medLogs = d.medLogs.filter(function (l) { return !(l.medId === medId && l.date === today()); });
    const med = db().meds.find(function (m) { return m.id === medId; });
    if (med) touchPatientActivity(med.patientId, 'medication', 'Kepatuhan obat diperbarui');
    save();
  }

  function adherenceSummary(patientId) {
    const meds = medsFor(patientId);
    const logs = medLogsFor(patientId);
    let expected = 0;
    let taken = 0;
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const date = dateOffset(-i);
      const exp = meds.reduce(function (acc, m) { return acc + (m.times && m.times.length ? m.times.length : 1); }, 0);
      const got = logs.filter(function (l) { return l.date === date; }).length;
      expected += exp;
      taken += Math.min(got, exp);
      days.push({ date: date, expected: exp, taken: Math.min(got, exp), percent: exp ? Math.round((Math.min(got, exp) / exp) * 100) : 0 });
    }
    return { percent: expected ? Math.round((taken / expected) * 100) : 0, days: days, expected: expected, taken: taken };
  }

  function remindersFor(patientId) {
    return db().reminders.filter(function (r) { return r.patientId === patientId; })
      .sort(function (a, b) { return (a.date + a.time).localeCompare(b.date + b.time); });
  }

  function addReminder(data) {
    if (!data.medName) return { ok: false, error: 'Nama obat/pengingat wajib diisi.' };
    if (!data.date || !data.time) return { ok: false, error: 'Tanggal dan jam pengingat wajib diisi.' };
    db().reminders.push({
      id: uid('rem'), patientId: data.patientId, medName: String(data.medName).trim(),
      type: data.type || 'Obat', date: data.date, time: data.time, note: data.note || '',
      createdAt: new Date().toISOString()
    });
    save();
    return { ok: true };
  }

  function deleteReminder(id) {
    const d = db();
    d.reminders = d.reminders.filter(function (r) { return r.id !== id; });
    save();
  }

  function nextReminder(patientId) {
    const now = new Date();
    const candidates = [];
    remindersFor(patientId).forEach(function (r) {
      const dt = combine(r.date, r.time);
      if (dt >= now) candidates.push({ ts: dt, label: r.medName, sub: (r.type || 'Obat') + ' · ' + r.time, type: 'reminder', id: r.id });
    });
    const meds = medsFor(patientId);
    [0, 1].forEach(function (offset) {
      const date = dateOffset(offset);
      meds.forEach(function (m) {
        (m.times || ['07:00']).forEach(function (t) {
          const dt = combine(date, t);
          if (dt >= now) candidates.push({ ts: dt, label: m.name, sub: 'Dosis ' + m.dose + ' · ' + t, type: 'medicine', id: m.id });
        });
      });
    });
    candidates.sort(function (a, b) { return a.ts - b.ts; });
    if (!candidates.length) return null;
    const c = candidates[0];
    return { label: c.label, sub: c.sub, date: isoDate(c.ts), time: isoTime(c.ts), ts: c.ts, relative: relativeDay(isoDate(c.ts)) };
  }

  /* ------------------------------------------------------------------------
   * Self management
   * ---------------------------------------------------------------------- */
  function selfLog(patientId, date) {
    return db().selfLogs[patientId + '|' + (date || today())] || [];
  }

  function selfPercent(patientId, date) {
    return Math.round((selfLog(patientId, date).length / SELF_DAILY_ITEMS.length) * 100);
  }

  function toggleSelfItem(patientId, itemId, checked, date) {
    date = date || today();
    const key = patientId + '|' + date;
    let list = db().selfLogs[key] || [];
    list = list.filter(function (id) { return id !== itemId; });
    if (checked) list.push(itemId);
    db().selfLogs[key] = list;
    touchPatientActivity(patientId, 'self_management', 'Checklist self-management diperbarui');
    save();
    return list;
  }

  function selfWeek(patientId) {
    const out = [];
    for (let i = 6; i >= 0; i--) {
      const date = dateOffset(-i);
      out.push({ date: date, percent: selfPercent(patientId, date) });
    }
    return out;
  }

  /* ------------------------------------------------------------------------
   * Screenings
   * ---------------------------------------------------------------------- */
  function screeningsFor(patientId) {
    return db().screenings.filter(function (s) { return s.patientId === patientId; })
      .sort(function (a, b) { return new Date(a.createdAt || 0) - new Date(b.createdAt || 0); });
  }

  function lastScreening(patientId, type, phase) {
    const list = screeningsFor(patientId).filter(function (s) { return s.type === type && s.phase === phase; });
    return list.length ? list[list.length - 1] : null;
  }

  function addScreening(record) {
    db().screenings.push(record);
    if (record && record.patientId) touchPatientActivity(record.patientId, 'screening', 'Skrining dikirim');
    save();
    return record;
  }

  /* ------------------------------------------------------------------------
   * Riwayat belajar (artikel yang dibaca + hasil skrining)
   * ---------------------------------------------------------------------- */
  function articleLogs(patientId) {
    return (db().eduLogs || []).filter(function (l) { return l.patientId === patientId; })
      .sort(function (a, b) { return String(b.createdAt).localeCompare(String(a.createdAt)); });
  }

  function markArticleRead(patientId, slug) {
    if (!patientId) return;
    const topic = EDU_TOPICS.find(function (t) { return t.slug === slug; });
    if (!topic) return;
    const d = db();
    if (!Array.isArray(d.eduLogs)) d.eduLogs = [];
    const day = today();
    const exists = d.eduLogs.some(function (l) {
      return l.patientId === patientId && l.slug === slug && l.date === day;
    });
    if (exists) return;
    d.eduLogs.push({
      id: uid('edu'), patientId: patientId, kind: 'artikel', slug: slug,
      title: topic.title, date: day, createdAt: new Date().toISOString()
    });
    save();
  }

  function learningHistory(patientId) {
    const items = [];
    articleLogs(patientId).forEach(function (l) {
      items.push({
        kind: 'artikel', title: l.title, date: l.date, at: l.createdAt,
        detail: 'Artikel edukasi', percent: null, tone: 'blue', href: '#/app/edukasi/artikel/' + l.slug
      });
    });
    screeningsFor(patientId).forEach(function (s) {
      const meta = SCREENING[s.type];
      if (!meta) return;
      items.push({
        kind: 'skrining', title: meta.title + ' · ' + (s.phase === 'post' ? 'Post test' : 'Pre test'),
        date: (s.createdAt || s.date || '').slice(0, 10), at: s.createdAt,
        detail: s.category ? s.category.label : '', percent: s.percent, tone: s.percent >= 75 ? 'green' : s.percent >= 50 ? 'amber' : 'red',
        href: '#/app/skrining'
      });
    });
    return items.sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); });
  }

  /* ------------------------------------------------------------------------
   * Follow-ups
   * ---------------------------------------------------------------------- */
  function followupsFor(patientId) {
    const list = db().followups.filter(function (f) { return !patientId || f.patientId === patientId; });
    return list.sort(function (a, b) { return (b.date || '').localeCompare(a.date || ''); });
  }

  function addFollowup(data) {
    if (!data.patientId) return { ok: false, error: 'Pilih pasien terlebih dahulu.' };
    if (!data.date) return { ok: false, error: 'Tanggal kunjungan wajib diisi.' };
    db().followups.push({
      id: uid('fu'), patientId: data.patientId, date: data.date,
      riwayat: data.riwayat || '', plans: data.plans || [],
      status: 'pending', createdBy: data.createdBy || 'Kader', createdAt: new Date().toISOString()
    });
    save();
    return { ok: true };
  }

  function completeFollowup(id, data) {
    const f = db().followups.find(function (x) { return x.id === id; });
    if (!f) return { ok: false, error: 'Kunjungan tidak ditemukan.' };
    f.status = data.status === 'selesai' ? 'selesai' : 'tidak_selesai';
    f.completedAt = new Date().toISOString();
    f.completedBy = data.completedBy || '';
    f.result = data.result || '';
    f.education = data.education || '';
    f.obstacle = data.obstacle || '';
    if (data.date) f.completionDate = data.date;
    save();
    return { ok: true };
  }

  function deleteFollowup(id) {
    const d = db();
    d.followups = d.followups.filter(function (f) { return f.id !== id; });
    save();
  }

  /* ------------------------------------------------------------------------
   * Nursing documentation
   * ---------------------------------------------------------------------- */
  function nursingFor(patientId) {
    const list = db().nursing.filter(function (n) { return !patientId || n.patientId === patientId; });
    return list.sort(function (a, b) { return (b.date || '').localeCompare(a.date || '') || new Date(b.createdAt || 0) - new Date(a.createdAt || 0); });
  }

  function addNursing(data) {
    if (!data.patientId) return { ok: false, error: 'Pilih pasien terlebih dahulu.' };
    if (!data.assessment || !data.diagnosis) return { ok: false, error: 'Pengkajian dan diagnosis keperawatan wajib diisi.' };
    db().nursing.push({
      id: uid('ns'), patientId: data.patientId, date: data.date || today(),
      assessment: data.assessment, diagnosis: data.diagnosis, outcome: data.outcome || '',
      intervention: data.intervention || '', implementation: data.implementation || '', evaluation: data.evaluation || '',
      status: data.status || 'Aktif', createdBy: data.createdBy || 'Perawat', createdAt: new Date().toISOString()
    });
    save();
    return { ok: true };
  }

  function updateNursingStatus(id, status) {
    const n = db().nursing.find(function (x) { return x.id === id; });
    if (n) { n.status = status; save(); }
  }

  function deleteNursing(id) {
    const d = db();
    d.nursing = d.nursing.filter(function (n) { return n.id !== id; });
    save();
  }

  /* ------------------------------------------------------------------------
   * Notifications (derived)
   * ---------------------------------------------------------------------- */
  function notificationsFor(user) {
    if (!user) return [];
    const out = [];
    const patients = scopePatients(user);

    patients.forEach(function (p) {
      const latest = latestReading(p.id);
      if (latest) {
        const cls = classify(latest.systolic, latest.diastolic);
        if (cls.tone === 'red') {
          out.push({
            id: 'bp_high_' + latest.id, severity: 'high', icon: 'heart-pulse',
            title: 'Tekanan darah tinggi — ' + p.name,
            text: 'TD ' + latest.systolic + '/' + latest.diastolic + ' mmHg (' + cls.label + ') pada ' + fmtDate(latest.date) + '.',
            time: latest.createdAt, href: user.role === 'pasien' ? '#/app/monitoring' : '#/app/monitoring'
          });
        }
        const days = Math.floor((Date.now() - combine(latest.date, latest.time).getTime()) / 86400000);
        if (days >= 7 && user.role !== 'pasien') {
          out.push({
            id: 'bp_stale_' + p.id + latest.id, severity: 'warn', icon: 'calendar-x',
            title: 'Belum ada pengukuran terbaru — ' + p.name,
            text: 'Pengukuran terakhir ' + days + ' hari lalu. Jadwalkan pemantauan tekanan darah.',
            time: latest.createdAt, href: '#/app/monitoring'
          });
        }
      } else {
        out.push({
          id: 'bp_none_' + p.id, severity: 'warn', icon: 'gauge',
          title: 'Belum ada data tekanan darah — ' + p.name,
          text: 'Lakukan pengukuran tekanan darah pertama untuk memulai pemantauan.',
          time: null, href: user.role === 'pasien' ? '#/app/monitoring' : '#/app/monitoring'
        });
      }

      followupsFor(p.id).forEach(function (f) {
        if (f.status === 'pending') {
          out.push({
            id: 'fu_' + f.id, severity: 'warn', icon: 'clipboard-list',
            title: 'Kunjungan belum dilengkapi — ' + p.name,
            text: 'Kunjungan tanggal ' + fmtDate(f.date) + ' masih berstatus belum selesai.',
            time: f.createdAt, href: '#/app/followup'
          });
        }
      });
      if (user.role !== 'pasien') {
        const staffAdh = adherenceSummary(p.id);
        if (medsFor(p.id).length && staffAdh.percent < 75) {
          out.push({
            id: 'med_adherence_' + p.id, severity: 'warn', icon: 'pill',
            title: 'Kepatuhan obat perlu ditindaklanjuti — ' + p.name,
            text: 'Kepatuhan 7 hari terakhir ' + staffAdh.percent + '%. Periksa riwayat obat dan lakukan edukasi atau tindak lanjut.',
            time: null, href: '#/app/pasien/' + p.id + '?tab=obat'
          });
        }
        if (selfPercent(p.id) < 100) {
          out.push({
            id: 'self_staff_' + p.id, severity: 'info', icon: 'list-checks',
            title: 'Self-management belum lengkap — ' + p.name,
            text: 'Checklist self-management pasien belum selesai. Lakukan pengingat dan tindak lanjut.',
            time: null, href: '#/app/pasien/' + p.id
          });
        }
      }
    });

    if (user.role === 'pasien') {
      const p = patientForUser(user);
      if (p) {
        const meds = medsFor(p.id);
        const notTaken = meds.filter(function (m) { return !medTakenToday(m.id); });
        if (notTaken.length) {
          out.push({
            id: 'med_today_' + p.id, severity: 'warn', icon: 'pill',
            title: 'Obat belum diminum hari ini',
            text: notTaken.map(function (m) { return m.name; }).join(', ') + ' belum ditandai diminum. Buka menu Obat & Kepatuhan.',
            time: new Date().toISOString(), href: '#/app/obat'
          });
        }
        const sp = selfPercent(p.id);
        if (sp < 100) {
          out.push({
            id: 'self_today_' + p.id, severity: 'info', icon: 'list-checks',
            title: 'Checklist self-management belum selesai',
            text: 'Penyelesaian hari ini ' + sp + '%. Lengkapi aktivitas pengelolaan diri Anda.',
            time: new Date().toISOString(), href: '#/app/selfmanagement'
          });
        }
        const last = latestReading(p.id);
        if (!last || Math.floor((Date.now() - combine(last.date, last.time).getTime()) / 86400000) >= 7) {
          out.push({
            id: 'bp_patient_' + p.id, severity: 'info', icon: 'gauge',
            title: 'Waktunya mengukur tekanan darah',
            text: last ? 'Pengukuran terakhir ' + fmtDate(last.date) + '. Lakukan pengukuran rutin minggu ini.' : 'Belum ada data tekanan darah. Mulai pengukuran pertama Anda.',
            time: new Date().toISOString(), href: '#/app/monitoring'
          });
        }
        if (!lastScreening(p.id, 'knowledge', 'post')) {
          out.push({
            id: 'post_test_' + p.id, severity: 'info', icon: 'book-open',
            title: 'Post test skrining belum dikerjakan',
            text: 'Kerjakan post test pengetahuan, kepatuhan obat, dan self-management untuk melihat perkembangan Anda.',
            time: new Date().toISOString(), href: '#/app/skrining'
          });
        }
      }
    } else {
        const pendingNursing = nursingFor().filter(function (n) { return n.status !== 'Selesai'; });
      if (user.role === 'perawat' && pendingNursing.length) {
        out.push({
          id: 'nursing_pending', severity: 'info', icon: 'file-text',
          title: pendingNursing.length + ' rencana asuhan belum selesai',
          text: 'Tinjau dan perbarui status dokumentasi asuhan keperawatan.',
          time: null, href: '#/app/asuhan'
        });
      }
    }

    const rank = { high: 0, warn: 1, info: 2 };
    out.sort(function (a, b) { return (rank[a.severity] - rank[b.severity]) || (new Date(b.time || 0) - new Date(a.time || 0)); });
    return out;
  }

  /* ------------------------------------------------------------------------
   * Reports helpers
   * ---------------------------------------------------------------------- */
  function reportRows(type, from, to, patientId) {
    const fromDate = from || '0000-01-01';
    const toDate = to || '9999-12-31';
    const inRange = function (date) { return date >= fromDate && date <= toDate; };
    if (type === 'bp') {
      return db().readings.filter(function (r) {
        return inRange(r.date) && (!patientId || r.patientId === patientId);
      }).sort(function (a, b) { return (b.date + b.time).localeCompare(a.date + a.time); }).map(function (r) {
        const p = getPatient(r.patientId) || { name: '—' };
        const cls = classify(r.systolic, r.diastolic);
        return {
          patient: p.name, date: r.date, time: r.time,
          systolic: r.systolic, diastolic: r.diastolic,
          pulse: r.pulse || '', rr: r.rr || '', spo2: r.spo2 || '', temp: r.temp || '',
          category: cls.label, recordedBy: r.recordedBy || ''
        };
      });
    }
    if (type === 'followup') {
      return db().followups.filter(function (f) {
        return inRange(f.date) && (!patientId || f.patientId === patientId);
      }).sort(function (a, b) { return (b.date || '').localeCompare(a.date || ''); }).map(function (f) {
        const p = getPatient(f.patientId) || { name: '—' };
        return {
          patient: p.name, date: f.date,
          riwayat: f.riwayat || '', plans: (f.plans || []).join('; '),
          status: f.status === 'selesai' ? 'Selesai' : (f.status === 'tidak_selesai' ? 'Tidak selesai' : 'Belum selesai'),
          result: f.result || '', education: f.education || '', obstacle: f.obstacle || '',
          createdBy: f.createdBy || ''
        };
      });
    }
    return db().patients.filter(function (p) {
      return !patientId || p.id === patientId;
    }).map(function (p) {
      const last = latestReading(p.id);
      return {
        name: p.name, age: p.age || '', gender: p.gender || '', region: p.region || '',
        duration: p.duration || '', symptoms: (p.symptoms || []).join('; '),
        lastBP: last ? last.systolic + '/' + last.diastolic : '',
        lastDate: last ? last.date : '',
        registered: (p.createdAt || '').slice(0, 10)
      };
    });
  }

  function csvEscape(value) {
    const str = String(value == null ? '' : value);
    return '"' + str.replace(/"/g, '""') + '"';
  }

  function toCSV(headers, rows) {
    const lines = [headers.map(csvEscape).join(',')];
    rows.forEach(function (row) { lines.push(row.map(csvEscape).join(',')); });
    return '\ufeff' + lines.join('\r\n');
  }

  /* ------------------------------------------------------------------------
   * Exports
   * ---------------------------------------------------------------------- */
  S.uid = uid;
  S.hash = hash;
  S.esc = esc;
  S.initials = initials;
  S.clamp = clamp;
  S.sum = sum;
  S.avg = avg;
  S.isoDate = isoDate;
  S.isoTime = isoTime;
  S.today = today;
  S.dateOffset = dateOffset;
  S.timestampOffset = timestampOffset;
  S.combine = combine;
  S.parseISO = parseISO;
  S.fmtDate = fmtDate;
  S.fmtDateLong = fmtDateLong;
  S.fmtDateTime = fmtDateTime;
  S.relativeDay = relativeDay;
  S.relativeTime = relativeTime;
  S.ageLabel = ageLabel;

  S.CONST = {
    MONTHS: MONTHS, DAYS: DAYS,
    SYMPTOMS: SYMPTOMS, COMORBIDITIES: COMORBIDITIES, HYPERTENSION_DURATIONS: HYPERTENSION_DURATIONS,
    SALT_LEVELS: SALT_LEVELS, SMOKING_OPTIONS: SMOKING_OPTIONS, SLEEP_OPTIONS: SLEEP_OPTIONS,
    GENDERS: GENDERS, ADL_ACTIVITIES: ADL_ACTIVITIES, ADL_OPTIONS: ADL_OPTIONS, ROLES: ROLES
  };

  S.QUESTIONS = {
    SELF_DIMENSIONS: SELF_DIMENSIONS, SELF_ITEMS: SELF_ITEMS, SELF_OPTIONS: SELF_OPTIONS,
    KNOWLEDGE_ITEMS: KNOWLEDGE_ITEMS, KNOWLEDGE_OPTIONS: KNOWLEDGE_OPTIONS,
    ADHERENCE_ITEMS: ADHERENCE_ITEMS, ADHERENCE_OPTIONS: ADHERENCE_OPTIONS,
    SCREENING: SCREENING
  };

  const EDU_SOURCES = {
    'definisi-hipertensi': 'WHO (2025); Kemenkes RI.',
    'faktor-risiko': 'WHO (2025); Kemenkes RI.',
    'komplikasi': 'WHO (2025); Kemenkes RI.',
    'target-tekanan-darah': 'WHO (2025); AHA (2025).',
    'terapi-jangka-panjang': 'WHO (2025); Kemenkes RI.',
    'jadwal-obat': 'AHA; Kemenkes RI.',
    'efek-samping': 'AHA.',
    'kontrol-rutin': 'Kemenkes RI (2024).',
    'pemantauan-mandiri': 'AHA, Home Blood Pressure Monitoring.',
    'pola-makan': 'WHO (2025); Kemenkes RI.',
    'aktivitas-berat-badan': 'WHO (2025); Kemenkes RI.',
    'faktor-pemicu': 'Kemenkes RI.',
    'tanda-bahaya': 'AHA (2025); Kemenkes RI.'
  };
  // Sumber ditempel langsung ke setiap materi agar tetap terbawa saat materi
  // ditampilkan atau dipindahkan ke mode Blogger.
  EDU_TOPICS.forEach(function (topic) {
    topic.source = EDU_SOURCES[topic.slug] || 'Kemenkes RI.';
  });

  S.EDU_TOPICS = EDU_TOPICS;
  S.EDU_SOURCES = EDU_SOURCES;
  S.POSTER_1 = S.POSTER_1 || 'assets/design-poster-3.jpg';
  S.POSTER_2 = S.POSTER_2 || 'assets/design-poster-4.jpg';
  S.GARAM_VIDEO = S.GARAM_VIDEO || 'assets/video-garam-sahate.mp4';
  S.ACTIVE_VIDEO = S.ACTIVE_VIDEO || 'assets/video-aktif-bergerak.mp4';
  S.MEDS_VIDEO = S.MEDS_VIDEO || 'assets/video-obat-kepatuhan.mp4';
  S.VIDEO_SCENES = VIDEO_SCENES;
  S.SELF_DAILY = SELF_MANAGEMENT_DAILY;
  S.SELF_DAILY_ITEMS = SELF_DAILY_ITEMS;

  S.store = {
    db: db, save: save, hydrate: hydrate, resetAll: resetAll,
    findUser: findUser, getUser: getUser,
    login: login, logout: logout, currentUser: currentUser,
    registerUser: registerUser, resetPassword: resetPassword, updateProfile: updateProfile, ageFromBirth: ageFromBirth,
    patientsAll: patientsAll, getPatient: getPatient, patientForUser: patientForUser,
    scopePatients: scopePatients, getActivePatientId: getActivePatientId, setActivePatientId: setActivePatientId,
    activePatient: activePatient, addPatient: addPatient, updatePatient: updatePatient, deletePatient: deletePatient,
    healthFor: healthFor, saveHealth: saveHealth,
    readingsFor: readingsFor, latestReading: latestReading, addReading: addReading, deleteReading: deleteReading,
    classify: classify, bmiCategory: bmiCategory,
    medsFor: medsFor, addMed: addMed, deleteMed: deleteMed, medLogsFor: medLogsFor,
    medTakenToday: medTakenToday, markMedTaken: markMedTaken, undoMedTaken: undoMedTaken,
    adherenceSummary: adherenceSummary, remindersFor: remindersFor, addReminder: addReminder,
    deleteReminder: deleteReminder, nextReminder: nextReminder,
    selfLog: selfLog, selfPercent: selfPercent, toggleSelfItem: toggleSelfItem, selfWeek: selfWeek,
    screeningsFor: screeningsFor, lastScreening: lastScreening, addScreening: addScreening,
    articleLogs: articleLogs, markArticleRead: markArticleRead, learningHistory: learningHistory,
    buildScreeningRecord: buildScreeningRecord, knowledgeScore: knowledgeScore, selfScore: selfScore, adherenceScore: adherenceScore,
    knowledgeCategory: knowledgeCategory, selfCategory: selfCategory, adherenceCategory: adherenceCategory,
    followupsFor: followupsFor, addFollowup: addFollowup, completeFollowup: completeFollowup, deleteFollowup: deleteFollowup,
    nursingFor: nursingFor, addNursing: addNursing, updateNursingStatus: updateNursingStatus, deleteNursing: deleteNursing,
    notificationsFor: notificationsFor, activityFor: function (patientId) { return (db().activity || {})[patientId] || null; },
    reportRows: reportRows, toCSV: toCSV
  };

})(window.SAHATE);
