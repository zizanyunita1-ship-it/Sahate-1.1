/* ==========================================================================
   SAHATE — landing, login, register, forgot password
   ========================================================================== */
window.SAHATE = window.SAHATE || {};
window.SAHATE.pages = window.SAHATE.pages || {};

(function (S) {
  'use strict';

  const DEMO = {
    pasien: { username: 'pasien', password: 'pasien123' },
    kader: { username: 'kader', password: 'kader123' },
    perawat: { username: 'perawat', password: 'perawat123' }
  };

  function roleOf(key) { return S.CONST.ROLES[key] || S.CONST.ROLES.pasien; }

  function authBrand() {
    return '<div class="auth-brand">' +
      '<a class="landing-brand" href="#/landing"><img src="assets/logo.png" alt="Logo SAHATE"><div><strong>SAHATE</strong><span>Sadar Hipertensi &amp; Hidup Sehat</span></div></a>' +
      '<div class="auth-brand-copy">' +
        '<h2>Satu langkah kecil hari ini,<br>tekanan darah lebih terkendali.</h2>' +
        '<p>Kelola hipertensi dengan pemantauan, edukasi, dan dukungan tenaga kesehatan dalam satu aplikasi.</p>' +
        '<div class="auth-brand-list">' +
          '<div>' + S.ui.icon('check-circle') + 'Skrining pengetahuan, kepatuhan, dan self-management</div>' +
          '<div>' + S.ui.icon('check-circle') + 'Grafik tekanan darah dan pengingat obat</div>' +
          '<div>' + S.ui.icon('check-circle') + 'Edukasi kesehatan dan tindak lanjut</div>' +
        '</div>' +
      '</div>' +
      '<div class="auth-brand-foot">SAHATE · Program pengelolaan hipertensi di komunitas</div>' +
    '</div>';
  }

  function authLogoMobile() {
    return '<a class="auth-logo-mobile" href="#/landing"><img src="assets/logo.png" alt="Logo SAHATE"><div><strong>SAHATE</strong><span>Sadar Hipertensi &amp; Hidup Sehat</span></div></a>';
  }

  function bindPasswordToggles(root) {
    root.querySelectorAll('[data-toggle-password]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const input = document.getElementById(btn.getAttribute('data-toggle-password'));
        if (!input) return;
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        btn.innerHTML = S.ui.icon(show ? 'eye-off' : 'eye');
        btn.setAttribute('aria-label', show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi');
      });
    });
  }

  function showAlert(root, message) {
    const el = root.querySelector('.auth-alert');
    if (!el) return;
    el.innerHTML = S.ui.icon('alert-circle') + '<span>' + S.esc(message) + '</span>';
    el.classList.add('show');
  }

  function clearAlert(root) {
    const el = root.querySelector('.auth-alert');
    if (el) el.classList.remove('show');
  }

  /* ========================================================================
   * LANDING
   * ====================================================================== */
  S.pages.landing = function () {
    const roles = ['pasien', 'kader', 'perawat'];
    const trialMode = S.isTrialMode ? S.isTrialMode() : !!(S.runtime && S.runtime.isTrial);
    const html =
      '<div class="landing">' +
        '<section class="landing-hero">' +
          '<button type="button" class="hero-music js-music" aria-pressed="false">' +
            '<span class="hm-icon">' + S.ui.icon('music') + '</span>' +
            '<span><span class="music-label">Lagu SAHATE</span><small>Iringan selama aplikasi digunakan</small></span>' +
          '</button>' +
          '<a class="landing-brand" href="#/landing"><img src="assets/logo.png" alt="Logo SAHATE"><div><strong>SAHATE</strong><span>Sadar Hipertensi &amp; Hidup Sehat</span></div></a>' +
          '<div class="hero-copy">' +
            '<span class="hero-pill"><span class="dot"></span>Wilujeng Sumping di SAHATE</span>' +
            '<h1>Sadar Hipertensi,<span class="accent">Hidup Lebih Sehat.</span></h1>' +
            '<p class="lead">SAHATE mendampingi Anda memantau tekanan darah, mengelola obat, dan membangun kebiasaan sehat — bersama kader dan perawat di komunitas Anda.</p>' +
            '<div class="hero-features">' +
              '<span class="hero-feature">' + S.ui.icon('heart-pulse') + 'Pemantauan tekanan darah</span>' +
              '<span class="hero-feature">' + S.ui.icon('clipboard-check') + 'Skrining &amp; self-management</span>' +
              '<span class="hero-feature">' + S.ui.icon('book-open') + 'Edukasi kesehatan</span>' +
            '</div>' +
          '</div>' +
          '<div class="hero-art">' +
            '<div class="hero-art-logo">' +
              '<img src="assets/logo.png" alt="Ilustrasi logo SAHATE">' +
              '<div class="hero-float f1"><span class="ic-box red">' + S.ui.icon('heart-pulse') + '</span><span>158/96<small>Tekanan darah</small></span></div>' +
              '<div class="hero-float f2"><span class="ic-box green">' + S.ui.icon('pill') + '</span><span>07:00<small>Pengingat obat</small></span></div>' +
              '<div class="hero-float f3"><span class="ic-box">' + S.ui.icon('chart-line') + '</span><span>Terpantau<small>Grafik harian</small></span></div>' +
            '</div>' +
          '</div>' +
          '<div class="hero-footer"><span class="line"></span><span>Untuk pasien, kader kesehatan, dan perawat</span><span class="line"></span></div>' +
        '</section>' +
        '<section class="landing-panel">' +
          '<div class="panel-inner">' +
            '<div class="panel-head">' +
              '<span class="eyebrow">' + S.ui.icon('sparkles') + 'Masuk ke aplikasi</span>' +
              '<h2>Pilih peran Anda</h2>' +
              '<p>Setiap peran memiliki dashboard dan fitur yang disesuaikan.</p>' +
            '</div>' +
            '<div class="role-grid" role="radiogroup" aria-label="Pilih peran">' +
              roles.map(function (key) {
                const r = roleOf(key);
                return '<button type="button" class="role-card' + (key === 'pasien' ? ' selected' : '') + '" data-role="' + key + '" role="radio" aria-checked="' + (key === 'pasien' ? 'true' : 'false') + '">' +
                  S.ui.icBox(r.icon, key === 'pasien' ? '' : (key === 'kader' ? 'green' : 'amber')) +
                  '<div><h3>' + S.esc(r.label) + '</h3><p>' + S.esc(r.desc) + '</p></div>' +
                  '<span class="role-check">' + S.ui.icon('check') + '</span>' +
                '</button>';
              }).join('') +
            '</div>' +
            '<div class="panel-cta">' +
              '<a class="btn btn-primary btn-lg" id="enter-sahate" href="#/login/pasien">Masuk SAHATE ' + S.ui.icon('arrow-right') + '</a>' +
            '</div>' +
            '<div class="panel-register">' +
              '<p>Belum punya akun? Daftar sebagai <b id="register-role-label">Pasien</b>.</p>' +
              '<a class="btn btn-outline btn-block" id="register-link" href="#/register/pasien">' + S.ui.icon('user-plus') + 'Daftar / Buat Akun</a>' +
            '</div>' +
            (trialMode ? '<div class="panel-demo">' +
              '<strong>Akun demo tersedia.</strong> Masuk cepat untuk mencoba: ' +
              '<span id="demo-hint">pasien / pasien123</span>. Data contoh sudah disiapkan.' +
            '</div>' : '') +
            (S.sync && S.sync.landingHtml ? S.sync.landingHtml() : '') +
          '</div>' +
        '</section>' +
      '</div>';

    function mount() {
      let selected = 'pasien';
      const cards = document.querySelectorAll('.role-card');
      const enter = document.getElementById('enter-sahate');
      const register = document.getElementById('register-link');
      const regLabel = document.getElementById('register-role-label');
      const hint = document.getElementById('demo-hint');

      function update(key) {
        selected = key;
        cards.forEach(function (card) {
          const on = card.getAttribute('data-role') === key;
          card.classList.toggle('selected', on);
          card.setAttribute('aria-checked', on ? 'true' : 'false');
        });
        const r = roleOf(key);
        enter.setAttribute('href', '#/login/' + key);
        register.setAttribute('href', '#/register/' + key);
        regLabel.textContent = r.label;
        if (hint) hint.textContent = DEMO[key].username + ' / ' + DEMO[key].password;
      }

      cards.forEach(function (card) {
        card.addEventListener('click', function () { update(card.getAttribute('data-role')); });
      });
      update(selected);
      S.ui.music.update();
    }

    return { html: html, mount: mount, title: 'SAHATE' };
  };

  /* ========================================================================
   * LOGIN
   * ====================================================================== */
  S.pages.login = function (params) {
    const role = params.role && S.CONST.ROLES[params.role] ? params.role : 'pasien';
    const r = roleOf(role);
    const demo = DEMO[role];
    const trialMode = S.isTrialMode ? S.isTrialMode() : !!(S.runtime && S.runtime.isTrial);

    const html =
      '<div class="auth-page"><div class="auth-shell">' +
        '<a class="auth-back" href="#/landing">' + S.ui.icon('arrow-left') + 'Kembali ke beranda</a>' +
        '<div class="auth-card">' +
          authBrand() +
          '<div class="auth-form-wrap">' +
            authLogoMobile() +
            '<div class="auth-form-head">' +
              '<span class="role-chip">' + S.ui.icon(r.icon) + 'Masuk sebagai ' + S.esc(r.label) + '</span>' +
              '<h1>Selamat Datang Kembali</h1>' +
              '<p>Silakan masuk untuk melanjutkan penggunaan aplikasi.</p>' +
            '</div>' +
            '<form class="auth-form" id="login-form" novalidate>' +
              '<div class="auth-alert" role="alert"></div>' +
              '<div class="field">' +
                '<label for="login-username">Username</label>' +
                '<div class="input-group">' + S.ui.icon('user') + '<input class="input" type="text" id="login-username" name="username" placeholder="Masukkan username" autocomplete="username" required></div>' +
              '</div>' +
              '<div class="field">' +
                '<label for="login-password">Kata Sandi</label>' +
                '<div class="input-group">' + S.ui.icon('lock') +
                  '<input class="input has-toggle" type="password" id="login-password" name="password" placeholder="Masukkan kata sandi" autocomplete="current-password" required>' +
                  '<button type="button" class="btn-icon" data-toggle-password="login-password" aria-label="Tampilkan kata sandi">' + S.ui.icon('eye') + '</button>' +
                '</div>' +
              '</div>' +
              '<div class="auth-extras">' +
                '<label class="switch" style="font-size:.78rem;color:var(--muted);font-weight:600"><input type="checkbox" checked><span class="track"></span>Ingat saya</label>' +
                '<button type="button" class="link-btn" id="forgot-link">Lupa Kata Sandi?</button>' +
              '</div>' +
              '<button type="submit" class="btn btn-primary btn-lg btn-block">Masuk ' + S.ui.icon('arrow-right') + '</button>' +
            '</form>' +
            '<div class="auth-switch">Belum punya akun? <a href="#/register/' + role + '">Daftar / Buat Akun</a> · <a href="#/landing">Ganti peran</a></div>' +
            (trialMode ? '<div class="auth-demo">' +
              '<div class="row-between"><span><strong>Akun demo ' + S.esc(r.label) + '</strong><br><code>' + demo.username + '</code> / <code>' + demo.password + '</code></span>' +
              '<button type="button" class="btn btn-soft btn-sm" id="fill-demo">Isi otomatis</button></div>' +
            '</div>' : '') +
            '<p class="auth-footer-note">Data pada aplikasi ini disimpan secara lokal di perangkat Anda. Jangan gunakan kata sandi yang sama dengan akun penting lainnya.</p>' +
          '</div>' +
        '</div>' +
      '</div></div>';

    function mount() {
      const form = document.getElementById('login-form');
      const username = document.getElementById('login-username');
      const password = document.getElementById('login-password');
      bindPasswordToggles(document);

      if (params.username) {
        username.value = params.username;
        password.focus();
      }

       const fillDemo = document.getElementById('fill-demo');
       if (fillDemo) fillDemo.addEventListener('click', function () {
         username.value = demo.username;
         password.value = demo.password;
         clearAlert(document);
         username.focus();
       });

      form.addEventListener('submit', function (e) {
        e.preventDefault();
        clearAlert(document);
        const u = username.value.trim();
        const p = password.value;
        if (!u || !p) { showAlert(document, 'Username dan kata sandi wajib diisi.'); return; }
        const found = S.store.findUser(u);
        if (found && found.role !== role) {
          showAlert(document, 'Akun ini terdaftar sebagai ' + S.CONST.ROLES[found.role].label + '. Silakan kembali ke beranda dan pilih peran tersebut.');
          return;
        }
        const result = S.store.login(u, p);
        if (!result.ok) { showAlert(document, result.error); return; }
        document.querySelectorAll('#toast-root .toast').forEach(function (t) { t.remove(); });
        S.ui.toast('Selamat datang kembali, ' + result.user.name + '.', 'success');
        location.hash = '#/app/dashboard';
      });

      document.getElementById('forgot-link').addEventListener('click', openForgotModal);
      S.ui.music.update();
    }

    return { html: html, mount: mount, title: 'Masuk · SAHATE' };
  };

  function openForgotModal() {
    S.ui.modal({
      title: 'Lupa Kata Sandi?',
      subtitle: 'Masukkan username dan kata sandi baru Anda.',
      size: 'sm',
      body:
        '<form id="forgot-form" class="grid gap-sm">' +
          '<div class="auth-alert" role="alert"></div>' +
          '<div class="field"><label for="forgot-username">Username</label><div class="input-group">' + S.ui.icon('user') + '<input class="input" type="text" id="forgot-username" required autocomplete="username"></div></div>' +
          '<div class="field"><label for="forgot-password">Kata Sandi Baru</label><div class="input-group">' + S.ui.icon('lock') + '<input class="input" type="password" id="forgot-password" minlength="6" required autocomplete="new-password"></div><span class="hint">Minimal 6 karakter.</span></div>' +
          '<div class="field"><label for="forgot-confirm">Konfirmasi Kata Sandi Baru</label><div class="input-group">' + S.ui.icon('lock') + '<input class="input" type="password" id="forgot-confirm" minlength="6" required autocomplete="new-password"></div></div>' +
        '</form>',
      footer: '<button type="button" class="btn btn-outline" data-modal-close>Batal</button><button type="submit" form="forgot-form" class="btn btn-primary">Simpan Kata Sandi</button>',
      onMount: function (dialog, close) {
        const form = dialog.querySelector('#forgot-form');
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          const result = S.store.resetPassword(
            dialog.querySelector('#forgot-username').value,
            dialog.querySelector('#forgot-password').value,
            dialog.querySelector('#forgot-confirm').value
          );
          if (!result.ok) { showAlert(dialog, result.error); return; }
          close();
          S.ui.toast('Kata sandi berhasil diperbarui. Silakan masuk kembali.', 'success');
        });
      }
    });
  }

  /* ========================================================================
   * REGISTER
   * ====================================================================== */
  S.pages.register = function (params) {
    const role = params.role && S.CONST.ROLES[params.role] ? params.role : 'pasien';
    const r = roleOf(role);
    const isPatient = role === 'pasien';

    const html =
      '<div class="auth-page"><div class="auth-shell">' +
        '<a class="auth-back" href="#/landing">' + S.ui.icon('arrow-left') + 'Kembali ke beranda</a>' +
        '<div class="auth-card">' +
          authBrand() +
          '<div class="auth-form-wrap">' +
            authLogoMobile() +
            '<div class="auth-form-head">' +
              '<span class="role-chip">' + S.ui.icon(r.icon) + 'Daftar sebagai ' + S.esc(r.label) + '</span>' +
              '<h1>Buat Akun SAHATE</h1>' +
              '<p>Lengkapi data berikut untuk mulai menggunakan aplikasi.</p>' +
            '</div>' +
            '<form class="auth-form" id="register-form" novalidate>' +
              '<div class="auth-alert" role="alert"></div>' +
              '<div class="field"><label for="reg-name">Nama Lengkap <span class="req">*</span></label><div class="input-group">' + S.ui.icon('user') + '<input class="input" type="text" id="reg-name" placeholder="Nama lengkap" required autocomplete="name"></div></div>' +
              '<div class="field"><label for="reg-username">Username <span class="req">*</span></label><div class="input-group">' + S.ui.icon('user') + '<input class="input" type="text" id="reg-username" placeholder="Minimal 3 karakter" minlength="3" required autocomplete="username" pattern="[A-Za-z0-9._\\-]+"></div><span class="hint">Gunakan huruf, angka, titik, atau garis bawah. Username tidak dapat diubah setelah dibuat.</span></div>' +
              '<div class="form-grid">' +
                '<div class="field"><label for="reg-password">Kata Sandi <span class="req">*</span></label><div class="input-group">' + S.ui.icon('lock') + '<input class="input has-toggle" type="password" id="reg-password" placeholder="Minimal 6 karakter" minlength="6" required autocomplete="new-password"><button type="button" class="btn-icon" data-toggle-password="reg-password" aria-label="Tampilkan kata sandi">' + S.ui.icon('eye') + '</button></div></div>' +
                '<div class="field"><label for="reg-confirm">Konfirmasi Sandi <span class="req">*</span></label><div class="input-group">' + S.ui.icon('lock') + '<input class="input" type="password" id="reg-confirm" placeholder="Ulangi kata sandi" minlength="6" required autocomplete="new-password"></div></div>' +
              '</div>' +
              (isPatient ?
                '<div class="form-section" style="margin-top:4px;padding-top:18px">' +
                  '<div class="form-section-title">' + S.ui.icon('heart-pulse') + 'Data profil pasien <span style="font-weight:500;text-transform:none;letter-spacing:0;color:var(--muted)">(dapat dilengkapi nanti)</span></div>' +
                  '<div class="form-grid">' +
                    '<div class="field"><label for="reg-birth">Tanggal Lahir</label><input class="input" type="date" id="reg-birth" max="' + S.today() + '"><span class="hint">Opsional, usia dihitung otomatis.</span></div>' +
                    '<div class="field"><label for="reg-age">Usia</label><input class="input" type="number" id="reg-age" min="1" max="120" placeholder="Contoh: 58"></div>' +
                    '<div class="field"><label for="reg-region">Wilayah (Kelurahan)</label><input class="input" type="text" id="reg-region" placeholder="Contoh: Sukajadi"></div>' +
                    '<div class="field"><label for="reg-nik">NIK</label><input class="input" type="text" id="reg-nik" inputmode="numeric" maxlength="16" placeholder="16 digit KTP (opsional)"></div>' +
                  '</div>' +
                  '<div class="field mt-2"><label>Jenis Kelamin</label>' + S.ui.optionPills('gender', S.CONST.GENDERS, '') + '</div>' +
                '</div>' : '') +
              '<button type="submit" class="btn btn-primary btn-lg btn-block" style="margin-top:4px">Daftar Akun ' + S.ui.icon('arrow-right') + '</button>' +
            '</form>' +
            '<div class="auth-switch">Sudah punya akun? <a href="#/login/' + role + '">Masuk Akun</a> · <a href="#/landing">Ganti peran</a></div>' +
            '<p class="auth-footer-note">Dengan mendaftar, Anda memahami bahwa SAHATE adalah alat bantu pemantauan dan edukasi, bukan pengganti konsultasi medis.</p>' +
          '</div>' +
        '</div>' +
      '</div></div>';

    function mount() {
      const form = document.getElementById('register-form');
      bindPasswordToggles(document);

      form.addEventListener('submit', function (e) {
        e.preventDefault();
        clearAlert(document);
        const data = {
          name: document.getElementById('reg-name').value,
          username: document.getElementById('reg-username').value,
          password: document.getElementById('reg-password').value,
          confirm: document.getElementById('reg-confirm').value,
          role: role,
          age: isPatient ? document.getElementById('reg-age').value : null,
          birthDate: isPatient ? (document.getElementById('reg-birth').value || null) : null,
          nik: isPatient ? (document.getElementById('reg-nik').value.trim() || null) : null,
          region: isPatient ? document.getElementById('reg-region').value : null,
          gender: isPatient ? (document.querySelector('input[name="gender"]:checked') || {}).value : null
        };
        if (!data.name.trim()) { showAlert(document, 'Nama lengkap wajib diisi.'); return; }
        if (data.password !== data.confirm) { showAlert(document, 'Konfirmasi kata sandi tidak cocok.'); return; }
        const result = S.store.registerUser(data);
        if (!result.ok) { showAlert(document, result.error); return; }

        S.ui.modal({
          title: 'Pendaftaran Berhasil',
          size: 'sm',
          body:
            '<div class="center">' +
              '<div class="success-icon">' + S.ui.icon('check') + '</div>' +
              '<h3 style="font-size:1.15rem;color:var(--navy)">Selamat!</h3>' +
              '<p style="font-size:.86rem;color:var(--muted);margin-top:8px;line-height:1.6">Akun Anda sudah berhasil dibuat. Silakan masuk menggunakan username dan kata sandi yang telah Anda daftarkan.</p>' +
              '<div class="chip mt-2" style="background:var(--sky)">' + S.ui.icon('user', 'icon-sm') + 'Username: <b>' + S.esc(result.user.username) + '</b></div>' +
            '</div>',
          footer: '<button type="button" class="btn btn-outline" data-modal-close>Nanti</button><button type="button" class="btn btn-primary" id="go-login">Masuk Akun ' + S.ui.icon('arrow-right') + '</button>',
          onMount: function (dialog, close) {
            dialog.querySelector('#go-login').addEventListener('click', function () {
              close();
              location.hash = '#/login/' + role + '?u=' + encodeURIComponent(result.user.username);
            });
          }
        });
      });

      S.ui.music.update();
    }

    return { html: html, mount: mount, title: 'Daftar · SAHATE' };
  };

})(window.SAHATE);
