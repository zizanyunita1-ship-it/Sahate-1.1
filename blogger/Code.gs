/* ==========================================================================
   SAHATE — Backend Google Apps Script
   Database : Google Spreadsheet (JSON disimpan terpecah per 40.000 karakter)
   API      : Web App (doGet JSON / JSONP, doPost JSON)
   --------------------------------------------------------------------------
   LANGKAH SINGKAT
   1. Buat Google Spreadsheet baru, beri nama mis. "SAHATE Database".
   2. Extensions > Apps Script, hapus isi Code.gs, tempel berkas ini.
   3. Ganti TOKEN di bawah dengan token rahasia Anda.
   4. Jalankan fungsi setup() satu kali dan izinkan akses.
   5. Deploy > New deployment > Web app:
      - Execute as       : Me
      - Who has access   : Anyone
      Salin URL yang berakhiran /exec.
   6. Tempel URL + TOKEN ke aplikasi (tombol "Hubungkan Database").
   ========================================================================== */

var CFG = {
  TOKEN: 'sahate-2026',          // GANTI dengan token rahasia Anda (samakan di aplikasi)
  DATA_SHEET: 'Data_Produksi',   // ruang produksi baru dan bersih
  META_SHEET: 'Meta_Produksi',   // ruang produksi baru dan bersih
  TRIAL_DATA_SHEET: 'Data_Uji_Coba',
  TRIAL_META_SHEET: 'Meta_Uji_Coba',
  CHUNK_SIZE: 40000,             // batas aman sel Google Sheets = 50.000 karakter
  MAX_BYTES: 6 * 1024 * 1024     // batas ukuran database (6 MB)
};

/* --------------------------------------------------------------------------
 * Entry point
 * ------------------------------------------------------------------------ */
function doGet(e) {
  return handle_(e, false);
}

function doPost(e) {
  return handle_(e, true);
}

function handle_(e, isPost) {
  var params = (e && e.parameter) || {};
  var callback = params.callback || '';
  var body = {};

  if (isPost) {
    try {
      body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    } catch (err) {
      return output_({ ok: false, error: 'Format permintaan tidak valid.' }, callback);
    }
  }

  var action = String(body.action || params.action || 'ping').toLowerCase();
  var token = String(body.token || params.token || '');
  // Jika mode tidak dikirim, selalu gunakan produksi. Ini adalah default aman
  // agar klien lama tidak pernah diarahkan ke ruang uji coba secara tak sengaja.
  var environment = normalizeEnvironment_(body.environment || params.environment);

  if (!isValidCallback_(callback)) callback = '';

  var result;
  try {
    if (CFG.TOKEN && token !== CFG.TOKEN) {
      result = { ok: false, error: 'Token API tidak valid. Samakan dengan TOKEN di Code.gs.' };
    } else if (action === 'ping') {
      result = ping_(environment);
    } else if (action === 'load') {
      result = load_(environment);
    } else if (action === 'save') {
      result = save_(body, environment);
    } else {
      result = { ok: false, error: 'Aksi tidak dikenal: ' + action };
    }
  } catch (err) {
    result = { ok: false, error: 'Kesalahan server: ' + (err && err.message ? err.message : err) };
  }

  return output_(result, callback);
}

function output_(result, callback) {
  var json = JSON.stringify(result);
  if (callback) {
    return ContentService
      .createTextOutput(callback + '(' + json + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService
    .createTextOutput(json)
    .setMimeType(ContentService.MimeType.JSON);
}

function isValidCallback_(name) {
  return /^[A-Za-z_$][A-Za-z0-9_$]*(\.[A-Za-z_$][A-Za-z0-9_$]*)*$/.test(String(name || ''));
}

/* --------------------------------------------------------------------------
 * API
 * ------------------------------------------------------------------------ */
function normalizeEnvironment_(value) {
  return String(value || '').toLowerCase() === 'trial' ? 'trial' : 'production';
}

function ping_(environment) {
  var meta = readMeta_(environment);
  return {
    ok: true,
    app: 'SAHATE',
    version: '1.0',
    revision: Number(meta.revision || 0),
    updatedAt: meta.updatedAt || null,
    environment: environment,
    time: new Date().toISOString()
  };
}

function load_(environment) {
  var text = readChunks_(environment);
  var db = null;
  if (text) {
    try {
      db = JSON.parse(text);
    } catch (err) {
      throw new Error('Data tersimpan rusak (JSON tidak valid).');
    }
  }
  var meta = readMeta_(environment);
  return {
    ok: true,
    app: 'SAHATE',
    db: db,
    revision: Number(meta.revision || 0),
    updatedAt: meta.updatedAt || null,
    environment: environment
  };
}

function save_(body, environment) {
  var db = body.db;
  if (!db || typeof db !== 'object' || !Array.isArray(db.users) || !Array.isArray(db.patients)) {
    throw new Error('Struktur database tidak valid.');
  }

  var text = JSON.stringify(db);
  if (text.length > CFG.MAX_BYTES) {
    throw new Error('Ukuran database melebihi batas ' + Math.round(CFG.MAX_BYTES / 1024 / 1024) + ' MB.');
  }

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) {
    throw new Error('Server sedang menulis data. Silakan coba lagi.');
  }

  try {
    var meta = readMeta_(environment);
    var revision = Number(meta.revision || 0) + 1;
    var updatedAt = new Date().toISOString();
    writeChunks_(text, environment);
    writeMeta_(revision, updatedAt, body.client || '', environment);
    return {
      ok: true,
      revision: revision,
      updatedAt: updatedAt,
      bytes: text.length,
      environment: environment
    };
  } finally {
    lock.releaseLock();
  }
}

/* --------------------------------------------------------------------------
 * Spreadsheet helpers
 * ------------------------------------------------------------------------ */
function ensureSheets_(environment) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('Spreadsheet tidak ditemukan. Jalankan script dari Google Sheets.');

  environment = normalizeEnvironment_(environment);
  var dataName = environment === 'trial' ? CFG.TRIAL_DATA_SHEET : CFG.DATA_SHEET;
  var metaName = environment === 'trial' ? CFG.TRIAL_META_SHEET : CFG.META_SHEET;
  var data = ss.getSheetByName(dataName);
  if (!data) {
    data = ss.insertSheet(dataName);
    data.getRange(1, 1, 1, 2).setValues([['chunk', 'content']]);
    data.setFrozenRows(1);
    data.setColumnWidth(2, 500);
  }

  var meta = ss.getSheetByName(metaName);
  if (!meta) {
    meta = ss.insertSheet(metaName);
    meta.getRange(1, 1, 1, 2).setValues([['key', 'value']]);
    meta.setFrozenRows(1);
  }

  return { data: data, meta: meta };
}

function readChunks_(environment) {
  var sheets = ensureSheets_(environment);
  var data = sheets.data;
  var last = data.getLastRow();
  if (last < 2) return '';

  var values = data.getRange(2, 1, last - 1, 2).getValues();
  values.sort(function (a, b) { return Number(a[0]) - Number(b[0]); });
  return values.map(function (row) { return String(row[1] == null ? '' : row[1]); }).join('');
}

function writeChunks_(text, environment) {
  var sheets = ensureSheets_(environment);
  var data = sheets.data;
  var last = data.getLastRow();
  if (last > 1) data.getRange(2, 1, last - 1, 2).clearContent();

  var rows = [];
  for (var i = 0; i < text.length; i += CFG.CHUNK_SIZE) {
    rows.push([rows.length + 1, text.slice(i, i + CFG.CHUNK_SIZE)]);
  }
  if (rows.length) data.getRange(2, 1, rows.length, 2).setValues(rows);
}

function readMeta_(environment) {
  var sheets = ensureSheets_(environment);
  var values = sheets.meta.getDataRange().getValues();
  var meta = {};
  for (var i = 1; i < values.length; i++) {
    if (values[i][0]) meta[String(values[i][0])] = values[i][1];
  }
  return meta;
}

function writeMeta_(revision, updatedAt, client, environment) {
  var sheets = ensureSheets_(environment);
  sheets.meta.clearContents();
  sheets.meta.getRange(1, 1, 4, 2).setValues([
    ['key', 'value'],
    ['revision', revision],
    ['updatedAt', updatedAt],
    ['client', client || '']
  ]);
}

/* --------------------------------------------------------------------------
 * Setup & uji
 * ------------------------------------------------------------------------ */
function setup() {
  ensureSheets_('production');
  ensureSheets_('trial');
  writeMeta_(0, '', '', 'production');
  writeMeta_(0, '', '', 'trial');
  Logger.log('SAHATE siap. Ruang produksi: "%s"/"%s". Ruang uji coba: "%s"/"%s".',
    CFG.DATA_SHEET, CFG.META_SHEET, CFG.TRIAL_DATA_SHEET, CFG.TRIAL_META_SHEET);
  Logger.log('TOKEN aktif: %s', CFG.TOKEN);
  Logger.log('Langkah berikutnya: Deploy > New deployment > Web app.');
}

function testLoad() {
  var result = load_('production');
  Logger.log('Revisi: %s | Ukuran DB: %s karakter', result.revision, result.db ? JSON.stringify(result.db).length : 0);
}

function testSave() {
  var current = load_('production');
  var db = current.db;
  if (!db) {
    db = { version: 1, users: [], patients: [], createdAt: new Date().toISOString() };
  }
  var saved = save_({ db: db, client: 'editor-test' }, 'production');
  Logger.log('Tersimpan. Revisi baru: %s', saved.revision);
}

function resetDatabase() {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    writeChunks_('', 'production');
    writeMeta_(0, '', 'reset', 'production');
    Logger.log('Database produksi dikosongkan.');
  } finally {
    lock.releaseLock();
  }
}

function resetTrialDatabase() {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    writeChunks_('', 'trial');
    writeMeta_(0, '', 'reset-trial', 'trial');
    Logger.log('Database uji coba dikosongkan.');
  } finally {
    lock.releaseLock();
  }
}
