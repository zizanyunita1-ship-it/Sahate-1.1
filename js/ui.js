/* ==========================================================================
   SAHATE — UI components: icons, shell pieces, modal, toast, chart, music
   ========================================================================== */
window.SAHATE = window.SAHATE || {};

(function (S) {
  'use strict';

  /* ------------------------------------------------------------------------
   * Icons (stroke-based, inline SVG)
   * ---------------------------------------------------------------------- */
  const ICONS = {
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8Z"/>',
    'heart-pulse': '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8Z"/><path d="M3.2 12h4.3l1.7-3.2 3 6.4 1.9-3.2h6.7"/>',
    'heart-hand': '<path d="M19 14c1.5-1.5 3-3.3 3-5.5A5.5 5.5 0 0 0 12 5a5.5 5.5 0 0 0-10 3.5C2 12.3 7 16 12 20c1.7-1.4 3.4-2.8 5-4.2"/><path d="M12 9.5 10.7 8.2a2 2 0 0 0-2.8 2.8l3.1 3.1"/>',
    user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    stethoscope: '<path d="M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6 6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1a.2.2 0 1 0 .3.3"/><path d="M8 15v1a6 6 0 0 0 6 6 6 6 0 0 0 6-6v-4"/><circle cx="20" cy="10" r="2"/>',
    'shield-plus': '<path d="M20 13c0 5-3.5 7.5-7.7 9a1 1 0 0 1-.6 0C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.2-2.7a1 1 0 0 1 1.5 0C14.5 3.8 17 5 19 5a1 1 0 0 1 1 1Z"/><path d="M9 12h6"/><path d="M12 9v6"/>',
    shield: '<path d="M20 13c0 5-3.5 7.5-7.7 9a1 1 0 0 1-.6 0C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.2-2.7a1 1 0 0 1 1.5 0C14.5 3.8 17 5 19 5a1 1 0 0 1 1 1Z"/><path d="m9 12 2 2 4-4"/>',
    pill: '<path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/><path d="m8.5 8.5 7 7"/>',
    'clipboard-check': '<rect width="8" height="4" x="8" y="2" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/>',
    'clipboard-list': '<rect width="8" height="4" x="8" y="2" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/>',
    clipboard: '<rect width="8" height="4" x="8" y="2" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>',
    activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
    'book-open': '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
    bell: '<path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/>',
    'chart-line': '<path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/>',
    'file-text': '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" x2="8" y1="13" y2="13"/><line x1="16" x2="8" y1="17" y2="17"/><line x1="10" x2="8" y1="9" y2="9"/>',
    calendar: '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>',
    'calendar-check': '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/><path d="m9 16 2 2 4-4"/>',
    'calendar-x': '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/><path d="m10 14 4 4"/><path d="m14 14-4 4"/>',
    clock: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 16 14"/>',
    plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
    'arrow-right': '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    'arrow-left': '<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>',
    'arrow-up-right': '<path d="M7 17 17 7"/><path d="M7 7h10v10"/>',
    'log-out': '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/>',
    menu: '<path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4Z"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
    play: '<polygon points="6 3 20 12 6 21 6 3"/>',
    pause: '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
    'skip-back': '<polygon points="19 20 9 12 19 4 19 20"/><line x1="5" x2="5" y1="19" y2="5"/>',
    'skip-forward': '<polygon points="5 4 15 12 5 20 5 4"/><line x1="19" x2="19" y1="5" y2="19"/>',
    music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
    database: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    'check-circle': '<circle cx="12" cy="12" r="9"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
    'alert-triangle': '<path d="m21.7 18-8-14a2 2 0 0 0-3.4 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    'alert-circle': '<circle cx="12" cy="12" r="9"/><path d="M12 8v4"/><path d="M12 16h.01"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    'chevron-right': '<path d="m9 18 6-6-6-6"/>',
    'chevron-left': '<path d="m15 18-6-6 6-6"/>',
    'chevron-down': '<path d="m6 9 6 6 6-6"/>',
    droplet: '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5S12 3 12 3s-2 3.9-4 5.5S5 13 5 15a7 7 0 0 0 7 7Z"/>',
    moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.9 4.9 1.4 1.4"/><path d="m17.7 17.7 1.4 1.4"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.3 17.7-1.4 1.4"/><path d="m19.1 4.9-1.4 1.4"/>',
    scale: '<path d="m16 16 3-8 3 8c-.9 1.2-2.2 2-3.5 2s-2.6-.8-3.5-2Z"/><path d="M2 16l3-8 3 8c-.9 1.2-2.2 2-3.5 2S2.9 17.2 2 16Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h18"/>',
    ruler: '<path d="M21.3 8.7 8.7 21.3a1 1 0 0 1-1.4 0L2.7 16.7a1 1 0 0 1 0-1.4L15.3 2.7a1 1 0 0 1 1.4 0l4.6 4.6a1 1 0 0 1 0 1.4Z"/><path d="m7.5 10.5 2 2"/><path d="m10.5 7.5 2 2"/><path d="m13.5 4.5 2 2"/><path d="m4.5 13.5 2 2"/>',
    'map-pin': '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L8 10a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.7 2Z"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-2.6-6.4L21 8"/><path d="M21 3v5h-5"/>',
    printer: '<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect width="12" height="8" x="6" y="14"/>',
    video: '<path d="m16 13 5.2 3.5a.5.5 0 0 0 .8-.4V7.9a.5.5 0 0 0-.8-.4L16 11"/><rect width="14" height="12" x="2" y="6" rx="2"/>',
    'list-checks': '<path d="m3 7 2 2 4-4"/><path d="m3 17 2 2 4-4"/><path d="M13 6h8"/><path d="M13 12h8"/><path d="M13 18h8"/>',
    lock: '<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    'eye-off': '<path d="m2 2 20 20"/><path d="M6.7 6.7C3.7 8.6 2 12 2 12s3.5 7 10 7c1.6 0 3.1-.4 4.4-1.1"/><path d="M9.9 4.2A10.7 10.7 0 0 1 12 4c6.5 0 10 7 10 7a18 18 0 0 1-2.1 3.2"/><path d="M14.1 14.1a3 3 0 0 1-4.2-4.2"/>',
    home: '<path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/><path d="M9 22V12h6v10"/>',
    utensils: '<path d="M3 2v7c0 1.1.9 2 2 2h1a2 2 0 0 0 2-2V2"/><path d="M6 2v20"/><path d="M18 2v20"/><path d="M15 2c-1.5 2-2 4.5-2 8h5c0-3.5-.5-6-2-8Z"/>',
    footprints: '<path d="M4 16v-2.4c0-1.3.4-2.6 1.1-3.7l2.3-3.4a3 3 0 0 1 5 0L14.7 10a7 7 0 0 1 1.1 3.7V16a4 4 0 0 1-8 0Z"/><path d="M5.5 18.5c0 .8.4 1.5 1.2 1.5"/><path d="M12.3 18.5c0 .8.4 1.5 1.2 1.5"/>',
    smile: '<circle cx="12" cy="12" r="9"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><path d="M9 9h.01"/><path d="M15 9h.01"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    sparkles: '<path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9Z"/><path d="M5 20v-3"/><path d="M3.5 18.5h3"/><path d="M19 20v-2"/><path d="M18 19h2"/>',
    send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
    filter: '<path d="M22 3H2l8 9.5V19l4 2v-8.5Z"/>',
    award: '<circle cx="12" cy="8" r="5"/><path d="M8.2 12.4 7 22l5-3 5 3-1.2-9.6"/>',
    'trending-up': '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
    thermometer: '<path d="M14 4v10.5a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0Z"/>',
    wind: '<path d="M17.7 7A4 4 0 1 0 14 13H2"/><path d="M9.6 4A3 3 0 1 1 11 9H2"/><path d="M12.6 20A3 3 0 1 0 14 15H2"/>',
    gauge: '<path d="m12 14 4-4"/><path d="M3.3 19a9 9 0 1 1 17.4 0"/><path d="M12 21a3 3 0 0 0 0-6 3 3 0 0 0 0 6Z"/>',
    zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
    siren: '<path d="M7 18v-6a5 5 0 1 1 10 0v6"/><path d="M5 21a1 1 0 0 0 1-1v-1a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v1a1 1 0 0 0 1 1"/><path d="M21 12h1"/><path d="M18.5 4.5 18 4"/><path d="M2 12h1"/><path d="M12 2v1"/><path d="m4.9 4.9.6.6"/>',
    'circle-dot': '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2"/>',
    'circle-check': '<circle cx="12" cy="12" r="9"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
    'file-plus': '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M12 18v-6"/><path d="M9 15h6"/>',
    'clipboard-plus': '<rect width="8" height="4" x="8" y="2" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11v6"/><path d="M9 14h6"/>',
    'newspaper': '<path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-4 0V5"/><path d="M18 14h-8"/><path d="M18 18h-8"/><path d="M10 6h8v4h-8z"/>',
    'graduation-cap': '<path d="M21.4 10.9 12 6 2.6 10.9a1 1 0 0 0 0 1.8L12 18l9.4-5.3a1 1 0 0 0 0-1.8Z"/><path d="M6 12.5V17c0 1.7 2.7 3 6 3s6-1.3 6-3v-4.5"/>',
    bookmark: '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2Z"/>',
    'shield-check': '<path d="M20 13c0 5-3.5 7.5-7.7 9a1 1 0 0 1-.6 0C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.2-2.7a1 1 0 0 1 1.5 0C14.5 3.8 17 5 19 5a1 1 0 0 1 1 1Z"/><path d="m9 12 2 2 4-4"/>',
    'user-plus': '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6"/><path d="M22 11h-6"/>',
    'trending-down': '<polyline points="22 17 13.5 8.5 8.5 13.5 2 7"/><polyline points="16 17 22 17 22 11"/>',
    circle: '<circle cx="12" cy="12" r="9"/>'
  };

  function icon(name, cls) {
    const path = ICONS[name] || ICONS.circle;
    return '<svg class="icon ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + path + '</svg>';
  }

  function badge(text, tone) {
    return '<span class="badge ' + (tone ? 'badge-' + tone : '') + '">' + S.esc(text) + '</span>';
  }

  function chip(text, tone, iconName) {
    return '<span class="chip ' + (tone || '') + '">' + (iconName ? icon(iconName, 'icon-sm') : '') + S.esc(text) + '</span>';
  }

  function icBox(iconName, tone, size) {
    return '<span class="ic-box ' + (tone || '') + ' ' + (size || '') + '">' + icon(iconName, 'icon-lg') + '</span>';
  }

  function avatar(name, cls) {
    return '<span class="avatar ' + (cls || '') + '">' + S.esc(S.initials(name)) + '</span>';
  }

  function bpBadge(sys, dia) {
    const cls = S.store.classify(sys, dia);
    const tone = cls.tone === 'blue' ? 'navy' : cls.tone;
    return '<span class="badge badge-' + tone + '">' + S.esc(cls.label) + '</span>';
  }

  /* ------------------------------------------------------------------------
   * Modal
   * ---------------------------------------------------------------------- */
  let activeModal = null;
  let lastFocus = null;

  function closeModal(silent) {
    const root = document.getElementById('modal-root');
    if (!root) return;
    if (!root.firstChild) return;
    root.innerHTML = '';
    document.body.classList.remove('modal-open');
    document.removeEventListener('keydown', modalKeydown);
    if (!silent && lastFocus && lastFocus.focus) {
      try { lastFocus.focus(); } catch (e) { /* ignore */ }
    }
    activeModal = null;
  }

  function modalKeydown(e) {
    if (e.key === 'Escape') closeModal();
  }

  function openModal(opts) {
    opts = opts || {};
    closeModal(true);
    lastFocus = document.activeElement;
    const root = document.getElementById('modal-root');
    const size = opts.size ? ' ' + opts.size : '';
    root.innerHTML =
      '<div class="modal-backdrop" data-modal-backdrop>' +
        '<div class="modal' + size + '" role="dialog" aria-modal="true" aria-labelledby="modal-title">' +
          '<div class="modal-head">' +
            '<div class="mh-text"><h3 id="modal-title">' + (opts.title || '') + '</h3>' +
              (opts.subtitle ? '<p>' + opts.subtitle + '</p>' : '') +
            '</div>' +
            '<button type="button" class="icon-btn" data-modal-close aria-label="Tutup">' + icon('x') + '</button>' +
          '</div>' +
          '<div class="modal-body">' + (opts.body || '') + '</div>' +
          (opts.footer ? '<div class="modal-foot">' + opts.footer + '</div>' : '') +
        '</div>' +
      '</div>';

    const backdrop = root.querySelector('[data-modal-backdrop]');
    const dialog = root.querySelector('.modal');
    backdrop.addEventListener('click', function (e) { if (e.target === backdrop) closeModal(); });
    root.querySelectorAll('[data-modal-close]').forEach(function (b) { b.addEventListener('click', function () { closeModal(); }); });
    document.body.classList.add('modal-open');
    document.addEventListener('keydown', modalKeydown);
    if (opts.onMount) opts.onMount(dialog, closeModal);
    const focusable = dialog.querySelector('input:not([type="hidden"]), select, textarea, button');
    if (focusable) setTimeout(function () { try { focusable.focus(); } catch (e) { /* ignore */ } }, 60);
    activeModal = { dialog: dialog, close: closeModal };
    return activeModal;
  }

  function confirm(opts) {
    opts = opts || {};
    openModal({
      title: opts.title || 'Konfirmasi',
      subtitle: opts.subtitle || '',
      size: 'sm',
      body: '<p style="font-size:.86rem;color:var(--ink-2);line-height:1.6">' + (opts.message || 'Apakah Anda yakin?') + '</p>',
      footer:
        '<button type="button" class="btn btn-outline" data-modal-close>Batal</button>' +
        '<button type="button" class="btn ' + (opts.tone === 'danger' ? 'btn-red' : 'btn-primary') + '" id="confirm-action">' + (opts.confirmText || 'Ya, lanjutkan') + '</button>',
      onMount: function (dialog) {
        dialog.querySelector('#confirm-action').addEventListener('click', function () {
          closeModal(true);
          if (opts.onConfirm) opts.onConfirm();
        });
      }
    });
  }

  /* ------------------------------------------------------------------------
   * Toast
   * ---------------------------------------------------------------------- */
  function toast(message, tone) {
    tone = tone || 'success';
    const root = document.getElementById('toast-root');
    if (!root) return;
    const el = document.createElement('div');
    const iconName = tone === 'error' ? 'alert-circle' : (tone === 'info' ? 'info' : 'circle-check');
    el.className = 'toast ' + tone;
    el.innerHTML = icon(iconName) + '<div>' + S.esc(message) + '</div>';
    root.appendChild(el);
    setTimeout(function () {
      el.classList.add('out');
      setTimeout(function () { el.remove(); }, 260);
    }, 3600);
  }

  /* ------------------------------------------------------------------------
   * Progress
   * ---------------------------------------------------------------------- */
  function progressBar(percent, tone) {
    const p = S.clamp(Number(percent) || 0, 0, 100);
    return '<div class="progress ' + (tone || '') + '"><span style="width:' + p + '%"></span></div>';
  }

  const RING_COLORS = { blue: '#0b6099', green: '#0e8f6e', amber: '#d97706', red: '#d51f36', navy: '#073763' };

  function progressRing(percent, opts) {
    opts = opts || {};
    const p = S.clamp(Number(percent) || 0, 0, 100);
    const size = opts.size || 92;
    const stroke = opts.stroke || 8;
    const r = (size - stroke) / 2;
    const c = 2 * Math.PI * r;
    const offset = c - (p / 100) * c;
    const color = RING_COLORS[opts.tone] || RING_COLORS.blue;
    return '<div class="ring" style="width:' + size + 'px;height:' + size + 'px">' +
      '<svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '">' +
        '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="#e8f0f6" stroke-width="' + stroke + '"/>' +
        '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="' + color + '" stroke-width="' + stroke + '" stroke-linecap="round" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + offset.toFixed(1) + '" style="transition:stroke-dashoffset .7s ease"/>' +
      '</svg>' +
      '<div class="ring-value"><strong>' + Math.round(p) + '%</strong>' + (opts.label ? '<span>' + S.esc(opts.label) + '</span>' : '') + '</div>' +
    '</div>';
  }

  /* ------------------------------------------------------------------------
   * Blood-pressure chart
   * ---------------------------------------------------------------------- */
  let chartSeq = 0;

  function bpChart(readings, opts) {
    opts = opts || {};
    const data = (readings || []).slice(-(opts.limit || 14));
    if (!data.length) {
      return '<div class="table-empty"><div class="muted">Belum ada data pengukuran. Grafik akan muncul setelah pengukuran pertama disimpan.</div></div>';
    }
    const W = 720, H = 280;
    const pad = { l: 46, r: 18, t: 20, b: 38 };
    const yMin = 40, yMax = 200;
    const innerW = W - pad.l - pad.r;
    const innerH = H - pad.t - pad.b;
    const n = data.length;
    const x = function (i) { return pad.l + (n === 1 ? innerW / 2 : (i * innerW) / (n - 1)); };
    const y = function (v) { return pad.t + ((yMax - v) * innerH) / (yMax - yMin); };
    const gid = 'bpArea' + (++chartSeq);

    let grid = '';
    [40, 60, 80, 100, 120, 140, 160, 180, 200].forEach(function (v) {
      const yy = y(v);
      const emphasize = (v === 120 || v === 140);
      grid += '<line x1="' + pad.l + '" y1="' + yy + '" x2="' + (W - pad.r) + '" y2="' + yy + '" stroke="' + (emphasize ? '#d7e5ef' : '#edf4f9') + '" stroke-width="1" ' + (emphasize ? 'stroke-dasharray="4 4"' : '') + '/>';
      grid += '<text x="' + (pad.l - 9) + '" y="' + (yy + 4) + '" text-anchor="end" font-size="10.5" fill="#8798a5" font-family="Segoe UI, sans-serif">' + v + '</text>';
    });

    function pathFor(key) {
      return data.map(function (r, i) { return (i === 0 ? 'M' : 'L') + x(i).toFixed(1) + ' ' + y(r[key]).toFixed(1); }).join(' ');
    }

    const sysPath = pathFor('systolic');
    const diaPath = pathFor('diastolic');
    const areaPath = sysPath + ' L' + x(n - 1).toFixed(1) + ' ' + (H - pad.b) + ' L' + x(0).toFixed(1) + ' ' + (H - pad.b) + ' Z';

    let dots = '';
    data.forEach(function (r, i) {
      const clsSys = r.systolic >= 140 ? '#d51f36' : '#0b6099';
      const clsDia = r.diastolic >= 90 ? '#b8172b' : '#d51f36';
      dots += '<circle cx="' + x(i).toFixed(1) + '" cy="' + y(r.systolic).toFixed(1) + '" r="3.6" fill="#fff" stroke="' + clsSys + '" stroke-width="2.2"><title>' + S.fmtDate(r.date) + ' ' + r.time + ' — ' + r.systolic + '/' + r.diastolic + ' mmHg</title></circle>';
      dots += '<circle cx="' + x(i).toFixed(1) + '" cy="' + y(r.diastolic).toFixed(1) + '" r="3.2" fill="#fff" stroke="' + clsDia + '" stroke-width="2"><title>' + S.fmtDate(r.date) + ' ' + r.time + ' — ' + r.systolic + '/' + r.diastolic + ' mmHg</title></circle>';
    });

    let labels = '';
    const maxLabels = n <= 5 ? n : 4;
    const used = {};
    for (let k = 0; k < maxLabels; k++) {
      const idx = Math.round((k * (n - 1)) / Math.max(1, maxLabels - 1));
      if (used[idx]) continue;
      used[idx] = true;
      const d = S.parseISO(data[idx].date);
      labels += '<text x="' + x(idx).toFixed(1) + '" y="' + (H - 13) + '" text-anchor="middle" font-size="10.5" fill="#8798a5" font-family="Segoe UI, sans-serif">' + (d ? d.getDate() + ' ' + S.CONST.MONTHS[d.getMonth()] : '') + '</text>';
    }

    return '<div class="chart-wrap"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Grafik perkembangan tekanan darah sistolik dan diastolik">' +
      '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0%" stop-color="#0b6099" stop-opacity="0.18"/>' +
        '<stop offset="100%" stop-color="#0b6099" stop-opacity="0"/>' +
      '</linearGradient></defs>' +
      grid +
      '<text x="4" y="14" font-size="9" fill="#8798a5" font-family="Segoe UI, sans-serif">mmHg</text>' +
      '<path d="' + areaPath + '" fill="url(#' + gid + ')"/>' +
      '<path d="' + sysPath + '" fill="none" stroke="#0b6099" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>' +
      '<path d="' + diaPath + '" fill="none" stroke="#d51f36" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>' +
      dots + labels +
    '</svg></div>';
  }

  /* ------------------------------------------------------------------------
   * Empty states
   * ---------------------------------------------------------------------- */
  function empty(iconName, title, text, action) {
    return '<div class="empty">' + icBox(iconName, '', 'lg') +
      '<h3>' + S.esc(title) + '</h3>' +
      '<p>' + (text || '') + '</p>' +
      (action || '') + '</div>';
  }

  /* ------------------------------------------------------------------------
   * Patient picker
   * ---------------------------------------------------------------------- */
  function patientPicker(patients, activeId, label) {
    if (!patients || !patients.length) return '';
    return '<div class="patient-picker">' + icon('users') +
      '<div><div class="pp-label">' + S.esc(label || 'Pasien aktif') + '</div>' +
      '<select data-patient-picker aria-label="Pilih pasien">' +
        patients.map(function (p) {
          return '<option value="' + p.id + '"' + (p.id === activeId ? ' selected' : '') + '>' + S.esc(p.name) + ' · ' + S.esc(String(p.age || '—')) + ' th</option>';
        }).join('') +
      '</select></div></div>';
  }

  /* ------------------------------------------------------------------------
   * Form option builders
   * ---------------------------------------------------------------------- */
  function optionPills(name, options, selected) {
    return '<div class="pill-options">' + options.map(function (opt) {
      const value = typeof opt === 'object' ? opt.value : opt;
      const label = typeof opt === 'object' ? opt.label : opt;
      const checked = String(selected) === String(value);
      return '<label class="pill-option"><input type="radio" name="' + name + '" value="' + S.esc(value) + '"' + (checked ? ' checked' : '') + ' required><span>' + S.esc(label) + '</span></label>';
    }).join('') + '</div>';
  }

  function checkboxGrid(name, options, selected) {
    selected = selected || [];
    return '<div class="check-grid">' + options.map(function (opt) {
      const checked = selected.indexOf(opt) >= 0;
      return '<label class="check-item"><input type="checkbox" name="' + name + '" value="' + S.esc(opt) + '"' + (checked ? ' checked' : '') + '><span>' + S.esc(opt) + '</span></label>';
    }).join('') + '</div>';
  }

  /* ------------------------------------------------------------------------
   * Download / print helpers
   * ---------------------------------------------------------------------- */
  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { a.remove(); URL.revokeObjectURL(url); }, 500);
  }

  function downloadCSV(filename, csv) {
    downloadFile(filename, csv, 'text/csv;charset=utf-8');
  }

  function printPoster() {
    const sheet = document.getElementById('poster-sheet');
    if (!sheet) return;
    const area = document.getElementById('print-area');
    area.innerHTML = sheet.outerHTML;
    setTimeout(function () {
      window.print();
      setTimeout(function () { area.innerHTML = ''; }, 800);
    }, 100);
  }

  /* ------------------------------------------------------------------------
   * Background music (Suling Sunda — assets/lagu-sahate.mp3)
   * ---------------------------------------------------------------------- */
  let MUSIC_SRC = (window.SAHATE_CONFIG && Object.prototype.hasOwnProperty.call(window.SAHATE_CONFIG, 'musicUrl'))
    ? (window.SAHATE_CONFIG.musicUrl || '')
    : 'assets/lagu-sahate.mp3';
  const music = { el: null, playing: false, want: false, unlockBound: false, failed: false };

  function ensureAudio() {
    if (!music.el) {
      const audio = new Audio(MUSIC_SRC);
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = 0.45;
      audio.addEventListener('play', function () {
        music.playing = true;
        updateMusicButtons();
      });
      audio.addEventListener('pause', function () {
        music.playing = false;
        updateMusicButtons();
      });
      audio.addEventListener('error', function () {
        music.playing = false;
        music.want = false;
        music.failed = true;
        updateMusicButtons();
        toast('Berkas lagu SAHATE tidak dapat diputar.', 'error');
      });
      music.el = audio;
    }
    return music.el;
  }

  function updateMusicButtons() {
    document.documentElement.classList.toggle('no-music', !MUSIC_SRC);
    document.querySelectorAll('.js-music').forEach(function (btn) {
      btn.classList.toggle('active', music.playing);
      btn.setAttribute('aria-pressed', music.playing ? 'true' : 'false');
      btn.title = music.playing ? 'Matikan lagu SAHATE' : 'Putar lagu SAHATE';
      const label = btn.querySelector('.music-label');
      if (label) label.textContent = music.playing ? 'Lagu aktif' : 'Lagu SAHATE';
    });
  }

  function bindUnlock() {
    if (music.unlockBound) return;
    music.unlockBound = true;
    const onGesture = function (ev) {
      document.removeEventListener('pointerdown', onGesture);
      document.removeEventListener('keydown', onGesture);
      music.unlockBound = false;
      if (!music.want) return;
      // Biarkan tombol musik menangani sendiri agar tidak dobel (putar lalu mati).
      const target = ev && ev.target;
      if (target && target.closest && target.closest('.js-music')) return;
      playAudio();
    };
    document.addEventListener('pointerdown', onGesture, { once: true });
    document.addEventListener('keydown', onGesture, { once: true });
  }

  function playAudio() {
    const audio = ensureAudio();
    let promise = null;
    try { promise = audio.play(); } catch (e) { /* fall through */ }
    if (promise && promise.catch) {
      promise.catch(function (err) {
        const name = err && err.name;
        if (name === 'AbortError') return;
        if (name === 'NotAllowedError') {
          // Peramban menahan autoplay sampai ada interaksi pengguna.
          bindUnlock();
        } else {
          music.playing = false;
          music.want = false;
          music.failed = true;
          updateMusicButtons();
          toast('Lagu SAHATE tidak dapat diputar.', 'error');
        }
      });
    }
  }

  function startMusic() {
    if (!MUSIC_SRC) {
      toast('Lagu latar belum diatur. Tempel URL MP3 pada pengaturan database.', 'info');
      return;
    }
    music.want = true;
    playAudio();
    try { S.store.db().settings.music = true; S.store.save(); } catch (e) { /* ignore */ }
    updateMusicButtons();
  }

  function stopMusic() {
    music.want = false;
    music.playing = false;
    if (music.el) music.el.pause();
    try { S.store.db().settings.music = false; S.store.save(); } catch (e) { /* ignore */ }
    updateMusicButtons();
  }

  function toggleMusic() {
    if (music.playing) { stopMusic(); toast('Lagu SAHATE dimatikan.', 'info'); }
    else { startMusic(); toast('Lagu SAHATE diputar. Selamat beraktivitas!', 'success'); }
  }

  function setMusicSource(url) {
    const next = String(url || '').trim();
    if (next === MUSIC_SRC) return;
    music.want = false;
    music.playing = false;
    music.failed = false;
    if (music.el) {
      try { music.el.pause(); music.el.removeAttribute('src'); music.el.load(); } catch (e) { /* ignore */ }
      music.el = null;
    }
    MUSIC_SRC = next;
    updateMusicButtons();
  }

  function autoStartMusic() {
    let pref = false;
    if (!MUSIC_SRC) return;
    try { pref = !!S.store.db().settings.music; } catch (e) { /* ignore */ }
    if (!pref || music.playing || music.want || music.failed) return;
    music.want = true;
    bindUnlock();
  }

  /* ------------------------------------------------------------------------
   * Education video player
   * ---------------------------------------------------------------------- */
  const cleanups = [];

  function addCleanup(fn) { cleanups.push(fn); }
  function runCleanups() {
    while (cleanups.length) {
      try { cleanups.pop()(); } catch (e) { /* ignore */ }
    }
  }

  function videoPlayer() {
    return '<div class="video-card card">' +
      '<div class="video-stage" id="edu-video-stage">' +
        S.VIDEO_SCENES.map(function (s, i) {
          return '<div class="video-scene' + (i === 0 ? ' active' : '') + '" data-scene="' + i + '">' +
            '<div class="scene-icon">' + icon(s.icon) + '</div>' +
            '<div class="scene-tag">' + S.esc(s.tag) + '</div>' +
            '<h3>' + S.esc(s.title) + '</h3>' +
            '<p>' + S.esc(s.text) + '</p>' +
          '</div>';
        }).join('') +
        '<button type="button" class="video-bigplay" id="video-bigplay" aria-label="Putar video animasi">' + icon('play') + '</button>' +
      '</div>' +
      '<div class="video-controls">' +
        '<button type="button" class="vc-btn" id="video-play" aria-label="Putar atau jeda">' + icon('play') + '</button>' +
        '<button type="button" class="vc-btn" id="video-prev" aria-label="Adegan sebelumnya" style="background:#eef5fa;color:var(--navy)">' + icon('skip-back') + '</button>' +
        '<div class="video-progress" id="video-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span id="video-progress-bar"></span></div>' +
        '<span class="video-time" id="video-time">00:00 / 00:21</span>' +
        '<button type="button" class="vc-btn" id="video-next" aria-label="Adegan berikutnya" style="background:#eef5fa;color:var(--navy)">' + icon('skip-forward') + '</button>' +
      '</div>' +
    '</div>' +
    '<div class="card mt-3"><div class="card-body">' +
      '<div class="section-head" style="margin-bottom:10px"><div><h2 style="font-size:.95rem">Transkrip animasi</h2><p>Klik salah satu langkah untuk melihat adegan.</p></div></div>' +
      '<div class="video-transcript" id="video-transcript">' +
        S.VIDEO_SCENES.map(function (s, i) {
          return '<button type="button" class="vt-step' + (i === 0 ? ' active' : '') + '" data-jump="' + i + '"><span class="vt-num">' + (i + 1) + '</span><span>' + S.esc(s.title) + '</span></button>';
        }).join('') +
      '</div>' +
    '</div></div>';
  }

  function mountVideo() {
    const stage = document.getElementById('edu-video-stage');
    if (!stage) return;
    const scenes = Array.prototype.slice.call(stage.querySelectorAll('[data-scene]'));
    const transcript = Array.prototype.slice.call(document.querySelectorAll('#video-transcript [data-jump]'));
    const bar = document.getElementById('video-progress-bar');
    const time = document.getElementById('video-time');
    const progress = document.getElementById('video-progress');
    const playBtn = document.getElementById('video-play');
    const bigPlay = document.getElementById('video-bigplay');
    const prevBtn = document.getElementById('video-prev');
    const nextBtn = document.getElementById('video-next');
    const SCENE_MS = 4200;
    let index = 0;
    let elapsed = 0;
    let playing = false;
    let timer = null;

    function fmt(ms) {
      const total = Math.round(ms / 1000);
      return String(Math.floor(total / 60)).padStart(2, '0') + ':' + String(total % 60).padStart(2, '0');
    }

    function render() {
      scenes.forEach(function (el, i) { el.classList.toggle('active', i === index); });
      transcript.forEach(function (el, i) { el.classList.toggle('active', i === index); });
      const totalElapsed = index * SCENE_MS + elapsed;
      const totalMs = scenes.length * SCENE_MS;
      bar.style.width = (totalElapsed / totalMs) * 100 + '%';
      time.textContent = fmt(totalElapsed) + ' / ' + fmt(totalMs);
      progress.setAttribute('aria-valuenow', String(Math.round((totalElapsed / totalMs) * 100)));
      playBtn.innerHTML = icon(playing ? 'pause' : 'play');
      playBtn.setAttribute('aria-label', playing ? 'Jeda video' : 'Putar video');
      bigPlay.style.display = playing ? 'none' : 'grid';
    }

    function go(target, reset) {
      index = (target + scenes.length) % scenes.length;
      if (reset !== false) elapsed = 0;
      render();
    }

    function stopTimer() {
      if (timer) { clearInterval(timer); timer = null; }
    }

    function tick() {
      elapsed += 100;
      if (elapsed >= SCENE_MS) {
        elapsed = 0;
        if (index === scenes.length - 1) {
          playing = false;
          stopTimer();
          render();
          return;
        }
        index++;
      }
      render();
    }

    function play() {
      if (playing) return;
      playing = true;
      if (elapsed >= SCENE_MS) elapsed = 0;
      timer = setInterval(tick, 100);
      render();
    }

    function pause() {
      playing = false;
      stopTimer();
      render();
    }

    playBtn.addEventListener('click', function () { playing ? pause() : play(); });
    bigPlay.addEventListener('click', play);
    prevBtn.addEventListener('click', function () { go(index - 1, true); });
    nextBtn.addEventListener('click', function () { go(index + 1, true); });
    transcript.forEach(function (el) { el.addEventListener('click', function () { go(Number(el.getAttribute('data-jump')), true); }); });
    progress.addEventListener('click', function (e) {
      const rect = progress.getBoundingClientRect();
      const ratio = S.clamp((e.clientX - rect.left) / rect.width, 0, 1);
      const target = Math.min(scenes.length - 1, Math.floor(ratio * scenes.length));
      index = target;
      elapsed = 0;
      render();
    });

    render();
    addCleanup(stopTimer);
  }

  /* ------------------------------------------------------------------------
   * Misc display helpers
   * ---------------------------------------------------------------------- */
  function genderChip(gender) {
    if (!gender) return chip('—');
    return chip(gender, '', gender === 'Perempuan' ? 'user' : 'user');
  }

  function statusBadge(status) {
    if (status === 'Selesai' || status === 'selesai') return '<span class="badge badge-green">Selesai</span>';
    if (status === 'Tidak selesai' || status === 'tidak_selesai') return '<span class="badge badge-red">Tidak selesai</span>';
    if (status === 'Dalam Evaluasi') return '<span class="badge badge-amber">Dalam Evaluasi</span>';
    if (status === 'Aktif' || status === 'pending') return '<span class="badge badge-navy">' + (status === 'pending' ? 'Belum selesai' : 'Aktif') + '</span>';
    return '<span class="badge badge-gray">' + S.esc(status || '—') + '</span>';
  }

  function sectionHead(title, subtitle, action) {
    return '<div class="section-head"><div><h2>' + title + '</h2>' + (subtitle ? '<p>' + subtitle + '</p>' : '') + '</div>' + (action || '') + '</div>';
  }

  function field(label, control, hint, required) {
    return '<div class="field"><label>' + S.esc(label) + (required ? ' <span class="req">*</span>' : '') + '</label>' + control + (hint ? '<span class="hint">' + hint + '</span>' : '') + '</div>';
  }

  S.ui = {
    icon: icon, badge: badge, chip: chip, icBox: icBox, avatar: avatar, bpBadge: bpBadge,
    modal: openModal, closeModal: closeModal, confirm: confirm, toast: toast,
    progressBar: progressBar, progressRing: progressRing, bpChart: bpChart, empty: empty,
    patientPicker: patientPicker, optionPills: optionPills, checkboxGrid: checkboxGrid,
    downloadFile: downloadFile, downloadCSV: downloadCSV, printPoster: printPoster,
    music: { start: startMusic, stop: stopMusic, toggle: toggleMusic, autoStart: autoStartMusic, isPlaying: function () { return music.playing; }, update: updateMusicButtons, setSource: setMusicSource },
    videoPlayer: videoPlayer, mountVideo: mountVideo, addCleanup: addCleanup, runCleanups: runCleanups,
    genderChip: genderChip, statusBadge: statusBadge, sectionHead: sectionHead, field: field
  };

})(window.SAHATE);
