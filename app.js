const API = 'https://tasmee3-api.minawa2l.workers.dev';
const MAX_SECONDS = 180;
const VERSION = 'v5.6';

const $ = id => document.getElementById(id);
$('ver').textContent = VERSION;

let COHORTS_LIST = [
  { key: '2024S', label: '2024M' },
  { key: '2021S', label: '2021M' }
];
const PUBLIC_LIB_COHORT = (() => {
  try { return (new URLSearchParams(window.location.search).get('library') || '').trim(); } catch (e) { return ''; }
})();
const isPublicLibraryMode = Boolean(PUBLIC_LIB_COHORT);
let currentCohort = isPublicLibraryMode ? PUBLIC_LIB_COHORT : '2024S';
if (!isPublicLibraryMode) {
  try {
    const map = { t3_1: '2024S', s6: '2021S' };
    let savedC = localStorage.getItem('saved_cohort_key');
    if (map[savedC]) {
      savedC = map[savedC];
      localStorage.setItem('saved_cohort_key', savedC);
    }
    if (savedC && COHORTS_LIST.some(c => c.key === savedC)) currentCohort = savedC;
  } catch (e) {}
}

function getCohortLabel(key) {
  const found = COHORTS_LIST.find(c => c.key === key);
  return (found && found.label) || key;
}


let _activeReqs = 0;
function _setTopLoader(delta) {
  _activeReqs = Math.max(0, _activeReqs + delta);
  let bar = $('top-loader');
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'top-loader';
    document.body.appendChild(bar);
  }
  bar.classList.toggle('active', _activeReqs > 0);
}

const _origFetch = window.fetch.bind(window);
window.fetch = function(input, init) {
  let isApi = false;
  let isSilentPoll = false;
  if (typeof input === 'string' && input.startsWith(API)) {
    isApi = true;
    if (!init || !init.method || init.method.toUpperCase() === 'GET') {
      const sep = input.includes('?') ? '&' : '?';
      if (!/[?&]cohort=/.test(input)) input += sep + 'cohort=' + encodeURIComponent(currentCohort);
      if (input.includes('action=duelInbox') || input.includes('noChal=1') || input.includes('silent=1')) isSilentPoll = true;
    } else if (init && typeof init.body === 'string') {
      try {
        const bodyObj = JSON.parse(init.body);
        if (!bodyObj.cohort) bodyObj.cohort = currentCohort;
        // متظهرش الـ loader في الـ polling الخلفي عشان ميعملش فلاش كل 3 ثواني
        if (bodyObj.action === 'duelState' || bodyObj.action === 'adminCouponLogs' || (bodyObj.action === 'duelPresence' && !bodyObj.inviteTo && !bodyObj.decision && !bodyObj.cancelInviteId && !bodyObj.cancelDuelId)) {
          isSilentPoll = true;
        }
        init = Object.assign({}, init, { body: JSON.stringify(bodyObj) });
      } catch (e) {}
    }
  }
  if (isApi && !isSilentPoll) _setTopLoader(1);
  return _origFetch(input, init).finally(() => {
    if (isApi && !isSilentPoll) _setTopLoader(-1);
  });
};

const SVG_ICONS = {
  play: '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',
  pause: '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>',
  load: '<svg class="ic ic-sm spin-icon" viewBox="0 0 24 24"><path d="M12 4V2A10 10 0 0 0 2 12h2a8 8 0 0 1 8-8z"/></svg>',
  check: '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>',
  close: '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>',
  ticket: '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M22 10V6c0-1.11-.9-2-2-2H4c-1.1 0-1.99.89-1.99 2v4c1.1 0 1.99.9 1.99 2s-.89 2-2 2v4c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2v-4c-1.1 0-2-.9-2-2s.9-2 2-2zm-9 7.5h-2v-2h2v2zm0-4.5h-2v-2h2v2zm0-4.5h-2v-2h2v2z"/></svg>',
  lock: '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/></svg>',
  dice: '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM7.5 18c-.83 0-1.5-.67-1.5-1.5S6.67 15 7.5 15s1.5.67 1.5 1.5S8.33 18 7.5 18zm0-9C6.67 9 6 8.33 6 7.5S6.67 6 7.5 6 9 6.67 9 7.5 8.33 9 7.5 9zm4.5 4.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm4.5 4.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm0-9c-.83 0-1.5-.67-1.5-1.5S15.67 6 16.5 6s1.5.67 1.5 1.5S17.33 9 16.5 9z"/></svg>',
  puzzle: '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M20.5 11H19V7c0-1.1-.9-2-2-2h-4V3.5a2.5 2.5 0 0 0-5 0V5H4c-1.1 0-1.99.9-1.99 2v3.8H3.5a2.5 2.5 0 0 1 0 5H2V19c0 1.1.9 2 2 2h3.8v-1.5a2.5 2.5 0 0 1 5 0V21H17c1.1 0 2-.9 2-2v-4h1.5a2.5 2.5 0 0 0 0-5z"/></svg>',
  heartOn: '<svg class="ic ic-md heart-on" viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>',
  heartOff: '<svg class="ic ic-md heart-off" viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>',
  flame: '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M13.5.67s.74 2.65.74 4.8c0 2.06-1.35 3.73-3.41 3.73-2.07 0-3.63-1.67-3.63-3.73l.03-.36C5.21 7.51 4 10.62 4 14c0 4.42 3.58 8 8 8s8-3.58 8-8C20 8.61 17.41 3.8 13.5.67z"/></svg>',
  edit: '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a.996.996 0 0 0 0-1.41l-2.34-2.34a.996.996 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>',
  link: '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M3.9 12c0-1.71 1.39-3.1 3.1-3.1h4V7H7c-2.76 0-5 2.24-5 5s2.24 5 5 5h4v-1.9H7c-1.71 0-3.1-1.39-3.1-3.1zM8 13h8v-2H8v2zm9-6h-4v1.9h4c1.71 0 3.1 1.39 3.1 3.1s-1.39 3.1-3.1 3.1h-4V17h4c2.76 0 5-2.24 5-5s-2.24-5-5-5z"/></svg>',
  calendar: '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11z"/></svg>',
  send: '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>',
  telegram: '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/></svg>',
  checkCircle: '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>',
  wifiOff: '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M23.64 7c-.45-.34-4.93-4-11.64-4-1.5 0-2.89.19-4.15.48L18.18 13.8 23.64 7zm-6.6 8.22L3.27 1.44 2 2.72l2.05 2.06C1.91 5.76.59 6.82.36 7L12 21.5l3.07-3.82 3.2 3.2 1.27-1.27-2.5-2.39z"/></svg>',
  cloudUpload: '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M19.35 10.04A7.49 7.49 0 0 0 12 4C9.11 4 6.6 5.64 5.35 8.04A5.994 5.994 0 0 0 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM14 13v4h-4v-4H7l5-5 5 5h-3z"/></svg>',
  hourglass: '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M6 2v6h.01L6 8.01 10 12l-4 4 .01.01H6V22h12v-5.99h-.01L18 16l-4-4 4-3.99-.01-.01H18V2H6zm10 14.5V20H8v-3.5l4-4 4 4zm-4-5l-4-4V4h8v3.5l-4 4z"/></svg>',
  users: '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/></svg>',
  music: '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/></svg>',
  doc: '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/></svg>',
  book: '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M18 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM6 4h5v8l-2.5-1.5L6 12V4z"/></svg>',
  swords: '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M6.92 5H5l9 9 1-.94m4.96 6.06-.84.84a.996.996 0 0 1-1.41 0l-3.12-3.12-2.68 2.66-1.41-1.41 1.42-1.42L3 7.75V3h4.75l8.92 8.92 1.42-1.42 1.41 1.41-2.67 2.67 3.12 3.12c.4.4.4 1.03.01 1.42M19 3h-4.75l-3.09 3.09 1.41 1.41L15.08 5H17v1.92l-2.5 2.5 1.41 1.41L19 7.75V3m-9.91 9.09-3.09 3.09-1.42-1.42-1.41 1.41 2.67 2.67-3.12 3.12a.996.996 0 0 0 0 1.41l.84.84c.39.39 1.02.39 1.41 0l3.12-3.12 2.67 2.67 1.41-1.41-1.42-1.42 3.09-3.09-1.41-1.41z"/></svg>',
  mic: '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.91-3c-.49 0-.9.36-.98.85C16.52 14.2 14.47 16 12 16s-4.52-1.8-4.93-4.15c-.08-.49-.49-.85-.98-.85-.61 0-1.09.54-1 1.14.49 3 2.89 5.35 5.91 5.78V20c0 .55.45 1 1 1s1-.45 1-1v-2.08c3.02-.43 5.42-2.78 5.91-5.78.1-.6-.39-1.14-1-1.14z"/></svg>',
  trophy: '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M19 5h-2V3H7v2H5c-1.1 0-2 .9-2 2v1c0 2.55 1.92 4.63 4.39 4.94A5.01 5.01 0 0 0 11 15.9V19H7v2h10v-2h-4v-3.1a5.01 5.01 0 0 0 3.61-2.96C19.08 12.63 21 10.55 21 8V7c0-1.1-.9-2-2-2zM5 8V7h2v3.82C5.84 10.4 5 9.3 5 8zm14 0c0 1.3-.84 2.4-2 2.82V7h2v1z"/></svg>',
  crown: '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm14 3c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1v-1h14v1z"/></svg>',
  infinity: '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M18.6 6.62c-1.44 0-2.8.56-3.77 1.53L12 10.66 10.48 12h.01L7.8 14.39c-.64.64-1.49.99-2.4.99-1.87 0-3.39-1.51-3.39-3.38S3.53 8.62 5.4 8.62c.91 0 1.76.35 2.44 1.03l1.13 1 1.51-1.34L9.22 8.2A5.37 5.37 0 0 0 5.4 6.62C2.42 6.62 0 9.04 0 12s2.42 5.38 5.4 5.38c1.44 0 2.8-.56 3.77-1.53l2.83-2.5.01.01L13.52 12h-.01l2.69-2.39c.64-.64 1.49-.99 2.4-.99 1.87 0 3.39 1.51 3.39 3.38s-1.52 3.38-3.39 3.38c-.9 0-1.76-.35-2.44-1.03l-1.14-1.01-1.51 1.34 1.27 1.12a5.386 5.386 0 0 0 3.82 1.57c2.98 0 5.4-2.41 5.4-5.38s-2.42-5.37-5.4-5.37z"/></svg>'
};
const iconPlay = SVG_ICONS.play;
const iconPause = SVG_ICONS.pause;
const iconLoad = SVG_ICONS.load;
let attChart = null;

function renderLivesHtml(lives) {
  const n = Math.max(0, Math.min(3, lives));
  return SVG_ICONS.heartOn.repeat(n) + SVG_ICONS.heartOff.repeat(3 - n);
}

function staggerAnim(container, selector, stepMs = 42, maxMs = 380) {
  if (!container) return;
  container.querySelectorAll(selector).forEach((el, idx) => {
    el.classList.remove('ui-anim-row');
    void el.offsetWidth;
    el.style.animationDelay = `${Math.min(idx * stepMs, maxMs)}ms`;
    el.classList.add('ui-anim-row');
  });
}

let recorder, chunks = [], blob, mime, timer, secs = 0;
let userPiecesMap = {};
let allNames = [];
let linksMap = {};
let textsMap = {};
let progressMap = {};
let closedMap = {};
let expiryMap = {};
let pieceCouponsMap = {};
let allPiecesMap = { 'مردات': [], 'ألحان': [] };
let avatarsMap = {};

function getAvatarUrl(name) {
  const key = name && avatarsMap[name];
  return key ? `${API}?action=avatar&key=${encodeURIComponent(key)}` : 'default_avatar.png';
}

function avatarImgHtml(name, cls = 'avatar-sm') {
  return `<img class="${cls}" src="${getAvatarUrl(name)}" alt="" loading="lazy" onerror="this.onerror=null;this.src='default_avatar.png'">`;
}

function compressAvatarFile(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const size = 256;
      const cv = document.createElement('canvas');
      cv.width = size;
      cv.height = size;
      const ctx = cv.getContext('2d');
      const minSide = Math.min(img.width, img.height);
      const sx = (img.width - minSide) / 2;
      const sy = (img.height - minSide) / 2;
      ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
      resolve(cv.toDataURL('image/jpeg', 0.82).split(',')[1]);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('تعذر قراءة الصورة'));
    };
    img.src = url;
  });
}

let loginAvatarSwapTimer = null;
let loginAvatarSeq = 0;

function syncLoginAvatar(name) {
  const img = $('login-hero-avatar');
  if (!img) return;

  const nextSrc = name ? getAvatarUrl(name) : 'default_avatar.png';
  const currentSrc = img.getAttribute('src') || '';
  if (currentSrc === nextSrc) return;

  const seq = ++loginAvatarSeq;
  clearTimeout(loginAvatarSwapTimer);

  img.classList.add('is-swapping');

  loginAvatarSwapTimer = setTimeout(() => {
    if (seq !== loginAvatarSeq) return;

    const preloader = new Image();
    const commit = (srcToUse) => {
      if (seq !== loginAvatarSeq) return;
      img.onerror = () => {
        img.onerror = null;
        img.src = 'default_avatar.png';
      };
      img.src = srcToUse;
      requestAnimationFrame(() => {
        if (seq === loginAvatarSeq) img.classList.remove('is-swapping');
      });
    };

    preloader.onload = () => commit(nextSrc);
    preloader.onerror = () => commit('default_avatar.png');
    preloader.src = nextSrc;
  }, 110);
}

function syncProfileAvatar(name) {
  const url = getAvatarUrl(name);
  ['profile-avatar-img', 'recite-user-avatar'].forEach(id => {
    const img = $(id);
    if (img) {
      img.onerror = () => { img.onerror = null; img.src = 'default_avatar.png'; };
      img.src = url;
    }
  });
  if ($('recite-user-greet')) {
    const first = String(name || '').trim().split(/\s+/)[0];
    $('recite-user-greet').textContent = first ? `أهلاً يا ${first}` : 'التسجيل';
  }
  if ($('btn-del-my-avatar')) $('btn-del-my-avatar').hidden = !(name && avatarsMap[name]);
  syncLoginAvatar(name);
}
let pendingDuelInvites = [];
let expiryTicker = null;
let isChallengeRec = false;
let chalPiece = null;
let lastDisplayedCoupons = 0;

function syncCategoryButtons() {
  const sel = $('category');
  const val = sel ? sel.value : 'مردات';
  const disabled = sel ? sel.disabled : false;
  document.querySelectorAll('#cat-switch .cat-btn').forEach(btn => {
    const isActive = btn.dataset.cat === val;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
    btn.disabled = disabled;
  });
}

document.querySelectorAll('#cat-switch .cat-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const sel = $('category');
    if (!sel || sel.disabled) return;
    if (sel.value !== btn.dataset.cat) {
      sel.value = btn.dataset.cat;
      sel.dispatchEvent(new Event('change'));
    }
    syncCategoryButtons();
  });
});

function syncCustomSelect(id) {
  if (id === 'category') { syncCategoryButtons(); return; }
  const sel = $(id), wrap = $('wrap-' + id), trig = $('trig-' + id), menu = $('menu-' + id);
  if (!sel || !wrap || !trig || !menu) return;
  const selectedOpt = sel.options[sel.selectedIndex];
  trig.querySelector('.c-select-label').textContent = selectedOpt ? selectedOpt.textContent : '';
  trig.disabled = sel.disabled;
  trig.classList.toggle('needs-attention', sel.classList.contains('needs-attention'));

  const cat = $('category') ? $('category').value : '';
  if (id === 'piece' && $('piece-sel-coupon')) {
    const selVal = (selectedOpt && !selectedOpt.disabled) ? selectedOpt.value : '';
    const selCoup = (cat && selVal && pieceCouponsMap[cat]) ? (pieceCouponsMap[cat][selVal] || 0) : 0;
    $('piece-sel-coupon').hidden = !(selCoup > 0);
    if (selCoup > 0) $('piece-sel-coupon').innerHTML = `${SVG_ICONS.ticket} ${selCoup}`;
  }

  menu.replaceChildren();
  [...sel.options].forEach((opt, idx) => {
    const div = document.createElement('div');
    div.className = 'c-select-option' + (idx === sel.selectedIndex ? ' selected' : '') + (opt.disabled ? ' disabled' : '');
    const isPieceMenu = (id === 'piece' && !opt.disabled && opt.value);
    const expMs = (isPieceMenu && cat === 'ألحان') ? expiryMap[opt.value] : null;
    const hasExp = !!(expMs && expMs > Date.now());
    const cVal = (isPieceMenu && cat && pieceCouponsMap[cat]) ? (pieceCouponsMap[cat][opt.value] || 0) : 0;

    if (hasExp || cVal > 0) {
      div.classList.add('has-exp');
      const nameSpan = document.createElement('span');
      nameSpan.textContent = opt.textContent;
      const badges = document.createElement('span');
      badges.className = 'opt-badges';
      if (cVal > 0) {
        const cb = document.createElement('span');
        cb.className = 'opt-coupon-badge';
        cb.innerHTML = `${SVG_ICONS.ticket} ${cVal}`;
        badges.appendChild(cb);
      }
      if (hasExp) {
        const rem = expMs - Date.now();
        const badge = document.createElement('span');
        badge.className = 'opt-exp-badge' + (rem < 24 * 3600 * 1000 ? ' urgent' : '');
        badge.textContent = fmtShortRemaining(rem);
        badges.appendChild(badge);
      }
      div.append(nameSpan, badges);
    } else {
      div.textContent = opt.textContent;
    }
    if (!opt.disabled) {
      div.onclick = (e) => {
        e.stopPropagation();
        sel.selectedIndex = idx;
        sel.dispatchEvent(new Event('change'));
        wrap.classList.remove('open');
        syncCustomSelect(id);
      };
    }
    menu.appendChild(div);
  });
}

['piece', 'cohort-select', 'admin-cohort-select', 'qr-session-select', 'qr-date-select', 'duel-any-select', 'ap-year-filter'].forEach(id => {
  const wrap = $('wrap-' + id), trig = $('trig-' + id), sel = $(id);
  if (!wrap || !trig || !sel) return;
  trig.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = wrap.classList.contains('open');
    document.querySelectorAll('.c-select-wrap.open').forEach(w => w.classList.remove('open'));
    if (!isOpen && !sel.disabled) {
      syncCustomSelect(id);
      wrap.classList.add('open');
    }
  });
  new MutationObserver(() => syncCustomSelect(id)).observe(sel, { childList: true, attributes: true, subtree: true, characterData: true });
  sel.addEventListener('change', () => syncCustomSelect(id));
  syncCustomSelect(id);
});
syncCategoryButtons();
document.addEventListener('click', () => {
  document.querySelectorAll('.c-select-wrap.open').forEach(w => w.classList.remove('open'));
});

let waveAnimId = null, waveSource = null, waveAnalyser = null;
function startWaveform(stream) {
  try {
    initAudio();
    waveSource = audioCtx.createMediaStreamSource(stream);
    waveAnalyser = audioCtx.createAnalyser();
    waveAnalyser.fftSize = 32;
    waveSource.connect(waveAnalyser);
    const data = new Uint8Array(waveAnalyser.frequencyBinCount);
    const bars = document.querySelectorAll('#wave-bars .wave-bar');
    $('wave-bars').hidden = false;
    const draw = () => {
      if (!waveAnalyser) return;
      waveAnalyser.getByteFrequencyData(data);
      bars.forEach((b, i) => {
        const val = data[i % data.length] || 0;
        b.style.height = Math.max(6, Math.min(30, (val / 255) * 30)) + 'px';
      });
      waveAnimId = requestAnimationFrame(draw);
    };
    draw();
  } catch (e) {}
}
function stopWaveform() {
  if (waveAnimId) cancelAnimationFrame(waveAnimId);
  waveAnimId = null; waveAnalyser = null;
  if (waveSource) { try { waveSource.disconnect(); } catch (e) {} waveSource = null; }
  $('wave-bars').hidden = true;
}

let audioCtx;
function initAudio() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === 'suspended') audioCtx.resume();
}
function playTick() {
  if (!audioCtx) return;
  const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
  osc.type = 'sine'; osc.frequency.setValueAtTime(1000, audioCtx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(300, audioCtx.currentTime + 0.05);
  gain.gain.setValueAtTime(0.05, audioCtx.currentTime); gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.05);
  osc.connect(gain); gain.connect(audioCtx.destination); osc.start(); osc.stop(audioCtx.currentTime + 0.05);
}
function playWinSound() {
  if (!audioCtx) return;
  [523.25, 659.25, 783.99, 1046.50].forEach((freq, i) => {
    const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
    osc.type = 'triangle'; osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, audioCtx.currentTime);
    gain.gain.linearRampToValueAtTime(0.15, audioCtx.currentTime + 0.05 + (i * 0.05));
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 1.5);
    osc.connect(gain); gain.connect(audioCtx.destination); osc.start(); osc.stop(audioCtx.currentTime + 1.5);
  });
}
function playLoseSound() {
  if (!audioCtx) return;
  const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
  osc.type = 'sawtooth'; osc.frequency.setValueAtTime(300, audioCtx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(50, audioCtx.currentTime + 0.5);
  gain.gain.setValueAtTime(0.1, audioCtx.currentTime); gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.5);
  osc.connect(gain); gain.connect(audioCtx.destination); osc.start(); osc.stop(audioCtx.currentTime + 0.5);
}

let pwFontSize = 16;
let _pwOpenKey = '';
function showPieceWords() {
  const box = $('piece-words-box');
  const btn = $('pwords-btn');
  const cat = $('category').value, p = $('piece').value;
  const key = (cat && p) ? `${cat}::${p}` : '';
  const txt = (cat && p && textsMap[cat]) ? String(textsMap[cat][p] || '').trim() : '';

  if (btn) btn.hidden = !txt;
  if (!txt) {
    _pwOpenKey = '';
    if (box) box.hidden = true;
    if (btn) btn.classList.remove('is-open');
    return false;
  }

  if (box) {
    $('piece-words-body').textContent = txt;
    box.style.setProperty('--pw-fs', pwFontSize + 'px');
    box.classList.remove('collapsed');
    const isOpen = (_pwOpenKey === key);
    box.hidden = !isOpen;
    if (btn) btn.classList.toggle('is-open', isOpen);
  }
  return true;
}

if ($('pwords-btn')) {
  $('pwords-btn').onclick = () => {
    const cat = $('category').value, p = $('piece').value;
    const key = (cat && p) ? `${cat}::${p}` : '';
    if (!key) return;
    _pwOpenKey = (_pwOpenKey === key) ? '' : key;
    showPieceWords();
  };
}
if ($('pw-font-inc')) {
  $('pw-font-inc').onclick = () => {
    pwFontSize = Math.min(24, pwFontSize + 2);
    $('piece-words-box').style.setProperty('--pw-fs', pwFontSize + 'px');
  };
}
if ($('pw-font-dec')) {
  $('pw-font-dec').onclick = () => {
    pwFontSize = Math.max(12, pwFontSize - 2);
    $('piece-words-box').style.setProperty('--pw-fs', pwFontSize + 'px');
  };
}
if ($('pw-toggle')) {
  $('pw-toggle').onclick = () => {
    _pwOpenKey = '';
    if ($('piece-words-box')) $('piece-words-box').hidden = true;
    if ($('pwords-btn')) $('pwords-btn').classList.remove('is-open');
  };
}

function closeRecitePlayer() {
  const wrap = $('recite-player-wrap');
  if (!wrap) return;
  wrap.replaceChildren();
  wrap.hidden = true;
  wrap.dataset.url = '';
}

function toggleRecitePlayer(url, isPdf) {
  const wrap = $('recite-player-wrap');
  if (!wrap || !url) return false;
  if (!wrap.hidden && wrap.dataset.url === url) {
    closeRecitePlayer();
    return true;
  }
  const player = buildInlinePlayer(url, { isPdf, onClose: closeRecitePlayer });
  if (!player) return false;
  wrap.replaceChildren(player);
  wrap.dataset.url = url;
  wrap.hidden = false;
  return true;
}

if ($('plink')) {
  $('plink').addEventListener('click', e => {
    const u = $('plink').getAttribute('href') || '';
    if (getEmbedInfo(u)) {
      e.preventDefault();
      toggleRecitePlayer(u, false);
    }
  });
}
if ($('ppdf')) {
  $('ppdf').addEventListener('click', e => {
    const u = $('ppdf').getAttribute('href') || '';
    if (getEmbedInfo(u)) {
      e.preventDefault();
      toggleRecitePlayer(u, true);
    }
  });
}

function showLink() {
  const cat = $('category').value, p = $('piece').value;
  const meta = (allPiecesMap && allPiecesMap[cat] || []).find(x => x.title === p);
  const u = (linksMap[cat] && linksMap[cat][p]) || (meta && meta.url) || '';
  const pdf = (linksMap._pdf && linksMap._pdf[cat] && linksMap._pdf[cat][p]) || (meta && meta.pdfUrl) || '';
  const bar = $('piece-media-bar');

  const activeReciteUrl = $('recite-player-wrap') ? $('recite-player-wrap').dataset.url : '';
  if (activeReciteUrl && activeReciteUrl !== u && activeReciteUrl !== pdf) {
    closeRecitePlayer();
  }

  $('plink').hidden = !u;
  if (u) $('plink').href = u;

  if ($('ppdf')) {
    $('ppdf').hidden = !pdf;
    if (pdf) $('ppdf').href = pdf;
  }

  const hasWords = showPieceWords();

  if (bar) {
    const hasAny = Boolean(u || pdf || hasWords);
    bar.classList.toggle('is-empty', !hasAny);
    if (hasAny) {
      bar.classList.remove('media-swap');
      void bar.offsetWidth;
      bar.classList.add('media-swap');
    }
  }
}

function setRec(on, text) {
  $('rec').classList.toggle('on', on);
  $('lbl').classList.toggle('on', on);
  $('rec').setAttribute('aria-label', on ? 'إيقاف التسجيل' : 'تسجيل');
  $('lbl').textContent = text;
}
const fmt = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
function progColor(p) { return 'hsl(' + Math.round(p * 1.2) + ', 70%, 42%)'; }

const norm = s => String(s).toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ڤ/g, 'ف').replace(/چ/g, 'ج').replace(/\s+/g, ' ').trim();

function updatePieces(name) {
  const cat = $('category').value;

  if (name && cat === 'مردات' && progressMap[name] !== undefined) {
    const pVal = Math.max(0, Math.min(100, Number(progressMap[name]) || 0));
    const color = progColor(pVal);
    $('prog-val').textContent = pVal + '%';
    $('prog-val').style.color = color;
    $('prog-bar-fill').style.width = pVal + '%';
    $('prog-bar-fill').style.backgroundColor = color;
    $('progwrap').classList.remove('prog-collapsed');
    $('chal-trig').hidden = (pVal !== 100);
    if (pVal === 100 && window._lastCelebratedName !== name) {
      window._lastCelebratedName = name;
      launchConfetti();
    }
    if (pVal !== 100) $('chal-card').hidden = true;
  } else {
    $('progwrap').classList.add('prog-collapsed'); $('chal-trig').hidden = true; $('chal-card').hidden = true;
  }

  const maradBtn = $('cat-btn-marad'), alhanBtn = $('cat-btn-alhan');
  const maradMeta = $('cat-meta-marad'), alhanMeta = $('cat-meta-alhan');
  const certBtn = $('btn-my-cert');
  if (name && userPiecesMap && userPiecesMap[name]) {
    const mList = userPiecesMap[name]['مردات'] || [], aList = userPiecesMap[name]['ألحان'] || [];
    maradMeta.hidden = false;
    alhanMeta.hidden = false;
    maradMeta.textContent = mList.length > 0 ? mList.length : 'مكتمل';
    alhanMeta.textContent = aList.length > 0 ? aList.length : 'مكتمل';
    maradMeta.classList.toggle('done', mList.length === 0);
    alhanMeta.classList.toggle('done', aList.length === 0);
    alhanBtn.classList.toggle('needs-attention', cat === 'مردات' && aList.length > 0);
    maradBtn.classList.toggle('needs-attention', cat === 'ألحان' && mList.length > 0);
    if (certBtn) certBtn.hidden = mList.length > 0;
  } else {
    maradMeta.hidden = true;
    alhanMeta.hidden = true;
    maradBtn.classList.remove('needs-attention');
    alhanBtn.classList.remove('needs-attention');
    if (certBtn) certBtn.hidden = true;
  }

  const pieceSelect = $('piece');
  if (!name) {
    pieceSelect.replaceChildren(new Option('اختر الاسم أولاً', ''));
    pieceSelect.classList.remove('needs-attention');
  } else if (userPiecesMap && userPiecesMap[name]) {
    const pieces = userPiecesMap[name][cat] || [], closed = (closedMap[name] && closedMap[name][cat]) || [];
    if (pieces.length > 0) {
      fill(pieceSelect, pieces, closed); pieceSelect.classList.add('needs-attention');
    } else if (closed.length > 0) {
      fill(pieceSelect, [], closed); pieceSelect.options[0].textContent = 'لا توجد محفوظات متاحة الآن'; pieceSelect.classList.remove('needs-attention');
    } else {
      pieceSelect.replaceChildren(new Option('سمَّعت كل الحاجات هنا', '')); pieceSelect.classList.remove('needs-attention');
    }
  }
  syncCategoryButtons();
  syncCustomSelect('piece');
  showLink();
  updateExpiryBanner(name);
}

function fmtShortRemaining(ms) {
  if (ms <= 0) return 'انتهى';
  const totalMins = Math.floor(ms / 60000);
  const days = Math.floor(totalMins / 1440);
  const hours = Math.floor((totalMins % 1440) / 60);
  const mins = totalMins % 60;
  if (days >= 1) return `${days} يوم${hours > 0 ? ` و ${hours} س` : ''}`;
  if (hours >= 1) return `${hours} س و ${mins} د`;
  return `${Math.max(1, mins)} دقيقة`;
}

function fmtClockRemaining(ms) {
  if (ms <= 0) return '00:00:00';
  const totalSecs = Math.floor(ms / 1000);
  const days = Math.floor(totalSecs / 86400);
  const hrs = Math.floor((totalSecs % 86400) / 3600);
  const mins = Math.floor((totalSecs % 3600) / 60);
  const secs = totalSecs % 60;
  const pad = n => String(n).padStart(2, '0');
  if (days >= 1) return `${days}d ${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
}

function updateExpiryBanner(name) {
  const banner = $('expiry-banner');
  if (!banner) return;
  if (expiryTicker) { clearInterval(expiryTicker); expiryTicker = null; }

  const aList = (name && userPiecesMap && userPiecesMap[name] && userPiecesMap[name]['ألحان']) || [];
  const now = Date.now();
  let closestPiece = null;
  let closestMs = Infinity;

  aList.forEach(p => {
    const exp = expiryMap[p];
    if (exp && exp > now && exp < closestMs) {
      closestMs = exp;
      closestPiece = p;
    }
  });

  if (!closestPiece) {
    banner.hidden = true;
    return;
  }

  banner.hidden = false;
  $('exp-text').textContent = `سيُغلق قريباً: ${closestPiece}`;

  banner.onclick = () => {
    if ($('category').value !== 'ألحان') {
      $('category').value = 'ألحان';
      $('category').dispatchEvent(new Event('change'));
    }
    if ([...$('piece').options].some(o => o.value === closestPiece)) {
      $('piece').value = closestPiece;
      $('piece').dispatchEvent(new Event('change'));
    }
  };

  const tick = () => {
    const rem = closestMs - Date.now();
    if (rem <= 0) {
      clearInterval(expiryTicker);
      expiryTicker = null;
      banner.hidden = true;
      refreshLists().catch(() => {});
      return;
    }
    banner.classList.toggle('urgent', rem < 24 * 3600 * 1000);
    $('exp-timer').textContent = fmtClockRemaining(rem);
  };

  tick();
  expiryTicker = setInterval(tick, 1000);
}

let listsLoaded = false;
let pendingLoginName = '';
let pinMode = 'verify';

const cleanPin = v => String(v || '')
  .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
  .replace(/\D/g, '')
  .slice(0, 4);

['pin-input', 'pin-confirm'].forEach(id => {
  $(id).addEventListener('input', e => { e.target.value = cleanPin(e.target.value); });
  $(id).addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('pin-submit-btn').click(); } });
});

function applyLists(d) {
  userPiecesMap = d.userPieces; allNames = d.names; progressMap = d.progress || {}; closedMap = d.closedPieces || {}; expiryMap = d.expiryMap || {}; pieceCouponsMap = d.couponsMap || {}; textsMap = d.textsMap || {};
  allPiecesMap = d.allPieces || { 'مردات': [], 'ألحان': [] };
  if (d.avatarsMap) avatarsMap = d.avatarsMap;
  if ($('name').value && $('login-screen').hidden) syncProfileAvatar($('name').value);
  if ($('library-tab') && !$('library-tab').hidden) renderStudentLibrary();
  window._lastAllPiecesByCat = { 'مردات': [], 'ألحان': [] };
  if (d.userPieces && d.names) {
    ['مردات', 'ألحان'].forEach(cat => {
      const set = new Set();
      d.names.forEach(n => {
        ((d.userPieces[n] && d.userPieces[n][cat]) || []).forEach(t => set.add(t));
        ((d.closedPieces && d.closedPieces[n] && d.closedPieces[n][cat]) || []).forEach(t => set.add(t));
      });
      window._lastAllPiecesByCat[cat] = [...set];
    });
  }
  if (!listsLoaded) {
    listsLoaded = true; $('piece').replaceChildren(new Option('اختر الاسم أولاً', ''));
    if ($('name-skel')) $('name-skel').hidden = true;
    $('name').hidden = false;
    $('name').disabled = false; $('name').placeholder = 'اكتب للبحث عن اسمك...';
  }
  if (isPublicLibraryMode) {
    if ($('library-tab') && !$('library-tab').hidden) renderStudentLibrary();
    return;
  }
  const typed = $('name').value;
  if (allNames.includes(typed) && $('login-screen').hidden) {
    const keep = $('piece').value; updatePieces(typed);
    if ([...$('piece').options].some(o => o.value === keep)) $('piece').value = keep;
    showLink();
  }
  syncCustomSelect('piece');

  let isAdminSaved = false;
  try { isAdminSaved = !!localStorage.getItem('saved_admin_pin'); } catch (e) {}

  if (!$('name').value && !$('login-screen').hidden && !pendingLoginName && !isAdminSaved) {
    let saved = '', savedPin = '';
    try {
      saved = localStorage.getItem('saved_deacon_name') || '';
      savedPin = localStorage.getItem('saved_deacon_pin') || '';
    } catch (e) {}
    if (saved && allNames.includes(saved)) {
      if (savedPin) {
        completeLogin(saved, savedPin);
        fetch(API, { method: 'POST', body: JSON.stringify({ action: 'verifyPin', name: saved, pin: savedPin }) })
          .then(r => r.json())
          .then(res => { if (!res.ok) logoutUser(); })
          .catch(() => {});
      } else {
        startPinFlow(saved);
      }
    }
  }
}

function refreshLists() {
  return fetch(API + '?action=lists&t=' + Date.now()).then(r => r.json()).then(d => {
    if (!d.userPieces) throw new Error('bad response');
    try { localStorage.setItem('lists_v1_' + currentCohort, JSON.stringify(d)); } catch (e) {}
    applyLists(d);
  });
}

let cachedLists = null;
try { cachedLists = JSON.parse(localStorage.getItem('lists_v1_' + currentCohort)); } catch (e) {}
if (cachedLists && cachedLists.userPieces) applyLists(cachedLists);
refreshLists().catch(() => {
  if (listsLoaded) return;
  if ($('name-skel')) $('name-skel').hidden = true;
  $('name').hidden = false;
  $('name').placeholder = 'تعذّر التحميل'; say('تعذّر تحميل القوائم', 'err', 'تأكد من الإنترنت.');
});

try { linksMap = JSON.parse(localStorage.getItem('links_v1_' + currentCohort)) || {}; } catch (e) {}
fetch(API + '?action=links&t=' + Date.now()).then(r => r.json()).then(l => {
  linksMap = l || {}; try { localStorage.setItem('links_v1_' + currentCohort, JSON.stringify(linksMap)); } catch (e) {}
  showLink();
  if (isPublicLibraryMode) renderStudentLibrary();
}).catch(() => {});

$('category').addEventListener('change', () => { updatePieces(allNames.includes($('name').value) ? $('name').value : ''); });
$('piece').addEventListener('change', showLink);

function matches() {
  const typed = $('name').value;
  const words = norm(typed).split(' ').filter(Boolean);
  if (!words.length) return allNames;
  return allNames.filter(n => { const x = norm(n); return words.every(w => x.includes(w)); });
}
function showNames() {
  if (!allNames.length) return;
  const found = matches();
  const items = found.length
    ? found.map(n => {
        const li = document.createElement('li');
        li.dataset.name = n;
        li.className = 'name-opt-row';
        li.innerHTML = `${avatarImgHtml(n, 'avatar-xs')}<span></span>`;
        li.querySelector('span').textContent = n;
        return li;
      })
    : [Object.assign(document.createElement('li'), { className: 'none', textContent: 'لا يوجد اسم مطابق' })];
  $('names').replaceChildren(...items);
  $('names').hidden = false;
}

function startPinFlow(n) {
  pendingLoginName = n;
  $('name').value = n;
  $('names').hidden = true;
  $('name').blur();
  $('name').disabled = true;
  $('pin-loading').hidden = false;

  fetch(API + '?action=checkPin&name=' + encodeURIComponent(n) + '&t=' + Date.now())
    .then(r => r.json())
    .then(d => {
      $('pin-loading').hidden = true;
      $('name').disabled = false;
      if (!d.ok) {
        pendingLoginName = '';
        alert(d.error || 'حدث خطأ، حاول مرة أخرى');
        return;
      }
      pinMode = d.hasPin ? 'verify' : 'setup';
      $('login-step-name').hidden = true;
      $('login-step-pin').hidden = false;
      syncLoginAvatar(n);
      if ($('pin-avatar')) {
        $('pin-avatar').hidden = true;
      }
      $('pin-input').value = '';
      $('pin-confirm').value = '';
      $('pin-error').textContent = '';

      if (pinMode === 'setup') {
        $('pin-title').textContent = `أهلاً بك يا ${n}`;
        $('pin-sub').textContent = 'أول مرة تدخل! اختار رقم سري من 4 أرقام لحماية حسابك';
        $('pin-confirm-wrap').hidden = false;
        $('pin-forgot-hint').hidden = true;
        $('pin-submit-btn').textContent = 'حفظ ودخول';
      } else {
        $('pin-title').textContent = `أهلاً بك يا ${n}`;
        $('pin-sub').textContent = 'اكتب الرقم السري بتاعك (4 أرقام)';
        $('pin-confirm-wrap').hidden = true;
        $('pin-forgot-hint').hidden = false;
        $('pin-submit-btn').textContent = 'دخول';
      }
      $('pin-input').focus();
    })
    .catch(() => {
      $('pin-loading').hidden = true;
      $('name').disabled = false;
      pendingLoginName = '';
      alert('خطأ في الاتصال بالانترنت');
    });
}

$('pin-back-btn').onclick = () => {
  pendingLoginName = '';
  $('login-step-pin').hidden = true;
  $('login-step-name').hidden = false;
  syncLoginAvatar('');
  $('pin-error').textContent = '';
  $('name').value = '';
  $('name').focus();
  showNames();
};

$('pin-submit-btn').onclick = () => {
  const pin = cleanPin($('pin-input').value);
  const conf = cleanPin($('pin-confirm').value);
  $('pin-error').textContent = '';

  if (pin.length !== 4) { $('pin-error').textContent = 'اكتب 4 أرقام'; $('pin-input').focus(); return; }
  if (pinMode === 'setup' && pin !== conf) { $('pin-error').textContent = 'الرقمين مش متطابقين، جرب تاني'; $('pin-confirm').focus(); return; }

  $('pin-submit-btn').disabled = true;
  $('pin-submit-btn').textContent = 'جارٍ التحقق...';
  const action = pinMode === 'setup' ? 'setPin' : 'verifyPin';

  fetch(API, { method: 'POST', body: JSON.stringify({ action, name: pendingLoginName, pin }) })
    .then(r => r.json())
    .then(d => {
      $('pin-submit-btn').disabled = false;
      $('pin-submit-btn').textContent = pinMode === 'setup' ? 'حفظ ودخول' : 'دخول';
      if (d.ok) {
        completeLogin(pendingLoginName, pin);
      } else {
        $('pin-error').textContent = d.error || 'الرقم السري غير صحيح';
        $('pin-input').classList.add('wrong-anim');
        setTimeout(() => $('pin-input').classList.remove('wrong-anim'), 500);
        $('pin-input').value = '';
        $('pin-input').focus();
      }
    })
    .catch(() => {
      $('pin-submit-btn').disabled = false;
      $('pin-submit-btn').textContent = pinMode === 'setup' ? 'حفظ ودخول' : 'دخول';
      $('pin-error').textContent = 'خطأ في الاتصال بالانترنت';
    });
};

function completeLogin(n, pin) {
  try {
    localStorage.setItem('saved_deacon_name', n);
    if (pin) localStorage.setItem('saved_deacon_pin', pin);
  } catch (e) {}

  pendingLoginName = '';
  lastDisplayedCoupons = 0;
  $('name').value = n; $('names').hidden = true; $('name').blur();
  $('profile-name-display').textContent = n;
  syncProfileAvatar(n);
  const loginIc = document.querySelector('.login-icon');
  if (loginIc) loginIc.hidden = false;
  $('my-qr-img').src = 'https://api.qrserver.com/v1/create-qr-code/?size=200x200&margin=6&data=' + encodeURIComponent(n);
  $('my-qr-card').hidden = false;

  const wasLoggedOut = !$('login-screen').hidden;
  $('login-screen').hidden = true;
  $('login-step-pin').hidden = true;
  $('login-step-name').hidden = false;
  $('bottom-bar').hidden = false;
  if (wasLoggedOut) switchTab('recite');

  updatePieces(n);
  renderStatusUpdates(n);
  fetchStudentBundle(n);

  if ($('btn-load-game')) {
    $('btn-load-game').disabled = false;
    $('btn-quiz-game').disabled = false;
    $('btn-catch-game').disabled = false;
    if ($('btn-duel-game')) $('btn-duel-game').disabled = false;
    $('g-setup-msg').textContent = `أهلاً بك يا ${n}! اختار اللعبة اللي تعجبك:`;
  }
}

function logoutUser() {
  try {
    localStorage.removeItem('saved_deacon_name');
    localStorage.removeItem('saved_deacon_pin');
  } catch (e) {}
  pendingLoginName = '';
  lastDisplayedCoupons = 0;
  backToGameSelector();
  isChallengeRec = false;
  $('regular-inputs').hidden = false;
  $('chal-card').style.border = '1px solid rgba(165, 180, 252, 0.35)';
  $('name').value = '';
  $('profile-name-display').textContent = '---';
  $('my-qr-card').hidden = true;
  $('recite-tab').hidden = true;
  if ($('library-tab')) $('library-tab').hidden = true;
  $('profile-tab').hidden = true;
  $('games-tab').hidden = true;
  if ($('btn-duel-game')) $('btn-duel-game').disabled = true;
  $('bottom-bar').hidden = true;
  $('login-step-pin').hidden = true;
  $('login-step-name').hidden = false;
  $('login-screen').hidden = false;
  syncLoginAvatar('');
  updatePieces(''); fetchHistory(''); fetchAttendance('');
  $('graph-section').hidden = true;
  $('name').focus();
  showNames();
}

$('btn-switch-user').onclick = logoutUser;

function setupNameFit() {
  const name = $('profile-name-display');
  const card = name && name.closest('.profile-merged-card');
  if (!card) return;

  const MAX = 30; // size for short names
  const MIN = 14; // smallest size for long names

  function fit() {
    if (!name.clientWidth) return; // card is hidden
    let size = MAX;
    name.style.fontSize = size + 'px';
    while (size > MIN && name.scrollWidth > name.clientWidth) {
      size--;
      name.style.fontSize = size + 'px';
    }
  }

  new MutationObserver(fit).observe(name, { childList: true, characterData: true, subtree: true });
  new ResizeObserver(fit).observe(card);
  document.fonts.ready.then(fit);
}
setupNameFit();

if ($('btn-change-avatar') && $('avatar-file-input')) {
  $('btn-change-avatar').onclick = () => $('avatar-file-input').click();
  $('btn-change-avatar').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('avatar-file-input').click(); } };

  $('avatar-file-input').onchange = async () => {
    const file = $('avatar-file-input').files && $('avatar-file-input').files[0];
    $('avatar-file-input').value = '';
    const n = $('name').value;
    if (!file || !n) return;
    if (!file.type.startsWith('image/')) { alert('اختر ملف صورة صالح'); return; }

    const wrap = $('btn-change-avatar');
    wrap.classList.add('is-uploading');
    try {
      const b64 = await compressAvatarFile(file);
      let pin = '';
      try { pin = localStorage.getItem('saved_deacon_pin') || ''; } catch (e) {}
      const d = await fetch(API, {
        method: 'POST',
        body: JSON.stringify({ action: 'uploadAvatar', name: n, pin, data: b64 })
      }).then(r => r.json());
      if (!d.ok) throw new Error(d.error || 'تعذر رفع الصورة');
      avatarsMap[n] = d.avatarKey;
      syncProfileAvatar(n);
      refreshLists().catch(() => {});
      alert('تم تحديث صورتك الشخصية بنجاح');
    } catch (e) {
      alert(e.message || 'خطأ في رفع الصورة');
    } finally {
      wrap.classList.remove('is-uploading');
    }
  };
}

if ($('btn-del-my-avatar')) {
  $('btn-del-my-avatar').onclick = async () => {
    const n = $('name').value;
    if (!n || !avatarsMap[n]) return;
    const ok = await showConfirmModal('حذف الصورة', 'هل تريد حذف صورتك الشخصية والعودة للصورة الافتراضية؟', 'حذف');
    if (!ok) return;
    let pin = '';
    try { pin = localStorage.getItem('saved_deacon_pin') || ''; } catch (e) {}
    fetch(API, { method: 'POST', body: JSON.stringify({ action: 'deleteAvatar', name: n, pin }) })
      .then(r => r.json())
      .then(d => {
        if (!d.ok) { alert(d.error || 'تعذر الحذف'); return; }
        delete avatarsMap[n];
        syncProfileAvatar(n);
        refreshLists().catch(() => {});
        alert('تم حذف الصورة');
      })
      .catch(() => alert('خطأ في الاتصال بالانترنت'));
  };
}

$('name').addEventListener('focus', () => {
  $('name').select();
  showNames();
  setTimeout(() => $('name').closest('.combo').scrollIntoView({ behavior: 'smooth', block: 'start' }), 150);
});
$('name').addEventListener('input', () => { showNames(); });
$('name').addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    e.preventDefault();
    const typedNorm = norm($('name').value);
    const exact = allNames.find(n => norm(n) === typedNorm);
    const first = exact || matches()[0];
    if (first) startPinFlow(first);
  }
});
$('names').addEventListener('click', e => {
  const li = e.target.closest('li');
  if (li && !li.classList.contains('none')) startPinFlow(li.dataset.name || li.textContent);
});
document.addEventListener('click', e => { if (!e.target.closest('.combo')) $('names').hidden = true; });

function fill(sel, items, closed = []) {
  const closedOpts = closed.map(x => { const o = new Option(x + ' — انتهت فترة التسميع', ''); o.disabled = true; o.className = 'closed-opt'; return o; });
  sel.replaceChildren(new Option('اختر...', ''), ...items.map(x => new Option(x, x)), ...closedOpts);
}
function say(t, kind, sub) {
  const m = $('msg'); m.replaceChildren(); m.className = kind ? 'box ' + kind : '';
  if (!kind) { m.textContent = t; return; }
  const b = document.createElement('b'); b.textContent = t; m.append(b);
  if (sub) m.append(sub);
  m.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

let starting = false;
$('rec').onclick = async () => {
  if (recorder && recorder.state === 'recording') return recorder.stop();
  if (starting) return;
  if (!isChallengeRec && (!$('name').value || !$('piece').value)) return say('اختر الاسم والمحفوظ أولاً', 'err');
  closeRecitePlayer();
  starting = true; $('lbl').textContent = 'جارٍ تشغيل الميكروفون...';
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { starting = false; $('lbl').textContent = 'اضغط للتسجيل'; return say('لم يتم السماح بالميكروفون', 'err', 'اسمح بالميكروفون من إعدادات المتصفح.'); }
  mime = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg'].find(t => MediaRecorder.isTypeSupported(t)) || '';
  const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : {});
  recorder = rec; chunks = [];
  rec.ondataavailable = e => chunks.push(e.data);
  rec.onstop = () => {
    stopWaveform();
    clearInterval(timer); stream.getTracks().forEach(t => t.stop());
    blob = new Blob(chunks, { type: rec.mimeType }); mime = rec.mimeType;
    $('preview').src = URL.createObjectURL(blob); $('preview').hidden = false; $('after').hidden = false; $('recwrap').hidden = true;
    $('name').disabled = $('piece').disabled = $('category').disabled = true;
    syncCustomSelect('category'); syncCustomSelect('piece');
    setRec(false, 'اضغط للتسجيل'); say('استمع للتسجيل ثم اضغط إرسال.');
    runKidComparison();
  };
  rec.start(); startWaveform(stream); starting = false; clearInterval(timer); secs = 0; setRec(true, 'جارٍ التسجيل 0:00 — اضغط للإيقاف'); say('');
  loadRefFeatures(isChallengeRec ? 'مردات' : $('category').value, isChallengeRec ? chalPiece : $('piece').value);
  timer = setInterval(() => { if (rec.state !== 'recording') return clearInterval(timer); secs++; $('lbl').textContent = 'جارٍ التسجيل ' + fmt(secs) + ' — اضغط للإيقاف'; if (secs >= MAX_SECONDS) rec.stop(); }, 1000);
};

$('redo').onclick = () => {
  cmpToken++; cmpResult = null; $('cmp-card').hidden = true;
  $('preview').hidden = $('after').hidden = true; $('recwrap').hidden = false; setRec(false, 'اضغط للتسجيل'); $('name').disabled = $('piece').disabled = $('category').disabled = false; syncCustomSelect('category'); syncCustomSelect('piece'); say('');
};

$('send').onclick = () => {
  $('send').disabled = $('redo').disabled = true; say('جارٍ الإرسال...');
  const fr = new FileReader();
  fr.onload = async () => {
    try {
      const sc = (cmpResult && cmpResult.ok) ? { melody: cmpResult.melody, words: cmpResult.words, overall: cmpResult.overall } : null;
      const payload = { name: $('name').value, category: isChallengeRec ? 'تحدي المردات' : $('category').value, piece: isChallengeRec ? chalPiece : $('piece').value, mime: mime, audio: fr.result.split(',')[1], isChallenge: isChallengeRec, scores: sc };
      const res = await fetch(API, { method: 'POST', body: JSON.stringify(payload) }); const d = await res.json();
      if (!d.ok) throw new Error(d.error);
      say('تم إرسال تسجيلك بنجاح', 'ok', isChallengeRec ? 'بانتظار تقييم الخادم.' : payload.category + ' (' + payload.piece + ')\nسيستمع إليه الخادم ويوافق عليه قريباً.');
      cmpToken++; cmpResult = null; $('cmp-card').hidden = true;
      $('after').hidden = $('preview').hidden = true; $('recwrap').hidden = false; setRec(false, 'اضغط لتسجيل آخر'); $('name').disabled = $('piece').disabled = $('category').disabled = false;
      syncCustomSelect('category'); syncCustomSelect('piece');
      if (isChallengeRec) { isChallengeRec = false; $('regular-inputs').hidden = false; $('chal-card').style.border = '1px solid rgba(165, 180, 252, 0.35)'; loadChallenge($('name').value); } else { refreshLists().catch(() => {}); fetchHistory($('name').value); }
    } catch (e) {
      if (String(e.message).includes('already completed')) { say('هذا المحفوظ تم تسميعه مسبقاً', 'err', 'تم تحديث القائمة.'); refreshLists().catch(() => {}); } else { say('لم يتم الإرسال', 'err', 'تأكد من الإنترنت ثم اضغط إرسال مرة أخرى.'); }
    }
    $('send').disabled = $('redo').disabled = false;
  };
  fr.readAsDataURL(blob);
};

function switchTab(tabId) {
  const map = { recite: $('recite-tab'), library: $('library-tab'), profile: $('profile-tab'), games: $('games-tab') };
  Object.entries(map).forEach(([k, el]) => {
    if (!el) return;
    const show = (k === tabId);
    el.hidden = !show;
    el.classList.remove('ui-anim-tab');
    if (show) { void el.offsetWidth; el.classList.add('ui-anim-tab'); }
  });
  document.querySelectorAll('#bottom-bar .tab-item').forEach(el => {
    el.classList.toggle('active', el.dataset.tab === tabId);
  });

  if (tabId !== 'recite') closeRecitePlayer();
  if (tabId === 'library') renderStudentLibrary();
  if (tabId === 'profile') {
    if (attChart) setTimeout(() => attChart.resize(), 40);
    refreshStudentCouponsSilently();
  }
  if (tabId === 'games') {
    const n = $('name').value;
    if (allNames.includes(n)) {
      $('btn-load-game').disabled = false;
      $('btn-quiz-game').disabled = false;
      $('btn-catch-game').disabled = false;
      if ($('btn-duel-game')) $('btn-duel-game').disabled = false;
      $('g-setup-msg').textContent = `أهلاً بك يا ${n}! اختار اللعبة اللي تعجبك:`;
    }
  }
  requestAnimationFrame(() => window.syncNavGlidePill?.());
}

let libFilter = 'ALL';
let libSortBy = 'status';
let libYearMode = false;
let libSelectedYear = '';
let libSheetFontSize = 16;
let libLastFiltered = [];

const PIECE_YEARS = [
  'أولى', 'تانية', 'تالتة', 'رابعة', 'خامسة', 'سادسة',
  'أولى إعدادي', 'تانية إعدادي', 'تالتة إعدادي',
  'أولى ثانوي', 'تانية ثانوي', 'تالتة ثانوي'
];
const yearRank = y => {
  const i = PIECE_YEARS.indexOf(y);
  return i === -1 ? 999 : i;
};

const LIB_SORT_MODES = [
  { key: 'status', label: 'اللي فاضل الأول' },
  { key: 'order', label: 'الترتيب العادي' },
  { key: 'alpha', label: 'بالحروف' }
];

document.querySelectorAll('#lib-filter-pills .lib-pill').forEach(btn => {
  btn.onclick = () => {
    libFilter = btn.dataset.lfilter;
    document.querySelectorAll('#lib-filter-pills .lib-pill').forEach(b => b.classList.toggle('active', b === btn));
    renderStudentLibrary();
  };
});

if ($('lib-sort-cycle')) {
  const getSortModes = () => isPublicLibraryMode ? LIB_SORT_MODES.filter(m => m.key !== 'status') : LIB_SORT_MODES;
  if (isPublicLibraryMode) libSortBy = 'order';
  $('lib-sort-lbl').textContent = (getSortModes().find(m => m.key === libSortBy) || getSortModes()[0]).label;
  $('lib-sort-cycle').onclick = () => {
    const btn = $('lib-sort-cycle');
    const modes = getSortModes();
    const idx = modes.findIndex(m => m.key === libSortBy);
    const next = modes[(idx + 1) % modes.length];
    libSortBy = next.key;
    $('lib-sort-lbl').textContent = next.label;
    btn.classList.remove('is-spinning');
    void btn.offsetWidth;
    btn.classList.add('is-spinning');
    renderStudentLibrary();
  };
}

if ($('lib-search')) {
  $('lib-search').addEventListener('input', () => {
    if ($('btn-lib-search-clear')) $('btn-lib-search-clear').hidden = !$('lib-search').value;
    renderStudentLibrary();
  });
}
if ($('btn-lib-search-clear')) {
  $('btn-lib-search-clear').onclick = () => {
    $('lib-search').value = '';
    $('btn-lib-search-clear').hidden = true;
    renderStudentLibrary();
    $('lib-search').focus();
  };
}

if ($('lib-d-font-inc')) {
  $('lib-d-font-inc').onclick = () => {
    libSheetFontSize = Math.min(24, libSheetFontSize + 2);
    if ($('lib-d-words-body')) $('lib-d-words-body').style.fontSize = libSheetFontSize + 'px';
  };
}
if ($('lib-d-font-dec')) {
  $('lib-d-font-dec').onclick = () => {
    libSheetFontSize = Math.max(12, libSheetFontSize - 2);
    if ($('lib-d-words-body')) $('lib-d-words-body').style.fontSize = libSheetFontSize + 'px';
  };
}

function jumpToRecitePiece(cat, title) {
  closeSideDrawer();
  if ($('category').value !== cat) {
    $('category').value = cat;
    $('category').dispatchEvent(new Event('change'));
  }
  if ([...$('piece').options].some(o => o.value === title)) {
    $('piece').value = title;
    $('piece').dispatchEvent(new Event('change'));
  }
  switchTab('recite');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

const _failedThumbs = new Set();

function getYtId(url) {
  const m = String(url || '').match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/))([A-Za-z0-9_-]{11})/);
  return m ? m[1] : '';
}

function getDriveId(url) {
  const s = String(url || '');
  if (!/(?:drive|docs)\.google\.com/i.test(s) || /\/folders\//i.test(s)) return '';
  const m = s.match(/\/d\/([A-Za-z0-9_-]{10,})/) || s.match(/[?&]id=([A-Za-z0-9_-]{10,})/);
  return m ? m[1] : '';
}

function getMediaThumb(url, size = 'sm') {
  const ytId = getYtId(url);
  if (ytId) {
    const src = `https://img.youtube.com/vi/${ytId}/${size === 'lg' ? 'hqdefault' : 'mqdefault'}.jpg`;
    return _failedThumbs.has(src) ? null : { src, kind: 'yt' };
  }
  const driveId = getDriveId(url);
  if (driveId) {
    const src = `https://drive.google.com/thumbnail?id=${driveId}&sz=${size === 'lg' ? 'w640' : 'w300'}`;
    return _failedThumbs.has(src) ? null : { src, kind: 'drive' };
  }
  return null;
}

function getEmbedInfo(url) {
  const ytId = getYtId(url);
  if (ytId) {
    return {
      kind: 'yt',
      src: `https://www.youtube.com/embed/${ytId}?autoplay=1&rel=0&playsinline=1`,
      extLabel: 'فتح في يوتيوب'
    };
  }
  const driveId = getDriveId(url);
  if (driveId) {
    const docM = String(url || '').match(/docs\.google\.com\/(document|presentation|spreadsheets)\/d\//i);
    const src = docM
      ? `https://docs.google.com/${docM[1].toLowerCase()}/d/${driveId}/preview`
      : `https://drive.google.com/file/d/${driveId}/preview`;
    return { kind: 'drive', src, extLabel: 'فتح في درايف' };
  }
  return null;
}

function buildInlinePlayer(url, { isPdf = false, onClose = null } = {}) {
  const info = getEmbedInfo(url);
  if (!info) return null;

  const wrap = document.createElement('div');
  wrap.className = 'lib-d-embed-wrap' + (info.kind === 'drive' ? ' is-drive' : '') + (isPdf ? ' is-pdf' : '');

  const frameBox = document.createElement('div');
  frameBox.className = 'lib-d-embed-frame';

  const iframe = document.createElement('iframe');
  iframe.src = info.src;
  iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  iframe.allowFullscreen = true;
  iframe.setAttribute('loading', 'eager');
  iframe.referrerPolicy = 'strict-origin-when-cross-origin';
  iframe.title = isPdf ? 'معاينة الملف' : 'تشغيل الوسائط';
  frameBox.appendChild(iframe);

  const bar = document.createElement('div');
  bar.className = 'lib-d-embed-bar';

  const ext = document.createElement('a');
  ext.className = 'lib-d-embed-ext';
  ext.href = url;
  ext.target = '_blank';
  ext.rel = 'noopener';
  ext.innerHTML = `${SVG_ICONS.link} <span>${info.extLabel}</span>`;
  bar.appendChild(ext);

  if (onClose) {
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'lib-d-embed-close';
    closeBtn.innerHTML = `${SVG_ICONS.close} <span>إغلاق</span>`;
    closeBtn.onclick = () => onClose(wrap);
    bar.appendChild(closeBtn);
  }

  wrap.append(frameBox, bar);
  return wrap;
}

function attachInlineTrigger(el, url, isPdf) {
  if (!getEmbedInfo(url)) return el;
  el.addEventListener('click', e => {
    e.preventDefault();
    const player = buildInlinePlayer(url, {
      isPdf,
      onClose: wrap => wrap.replaceWith(el)
    });
    if (player) el.replaceWith(player);
  });
  return el;
}

function makeMediaPill(href, cls, iconHtml, label) {
  const a = document.createElement('a');
  a.className = `media-pill ${cls}`;
  a.href = href;
  a.target = '_blank';
  a.rel = 'noopener';
  a.innerHTML = `${iconHtml} <span>${label}</span>`;
  return a;
}

function openLibraryPieceSheet(it, dir = 0) {
  const sheet = $('lib-detail-sheet');
  if (!sheet) return;

  const hero = $('lib-d-hero');
  hero.className = 'lib-d-hero' +
    (isPublicLibraryMode ? ' is-open' : (it.status === 'done' ? ' is-done' : (it.status === 'closed' ? ' is-closed' : ' is-open')));

  const heroIcon = isPublicLibraryMode
    ? SVG_ICONS.music
    : (it.status === 'done' ? SVG_ICONS.check : (it.status === 'closed' ? SVG_ICONS.book : SVG_ICONS.music));
  const heroStatus = isPublicLibraryMode
    ? 'مكتبة الألحان — للاستماع والمراجعة'
    : (it.status === 'done'
        ? 'برافو! خلّصت المحفوظ ده'
        : (it.status === 'closed' ? 'متاح للمراجعة — التسميع مقفول حالياً' : 'مفتوح وجاهز للتسميع'));

  const chips = [
    `<span class="lib-d-chip">${it.cat}</span>`,
    it.yearLabel ? `<span class="lib-d-chip">${it.yearLabel}</span>` : '',
    (!isPublicLibraryMode && it.coupons > 0) ? `<span class="lib-d-chip is-gold">${SVG_ICONS.ticket} +${it.coupons} كوبون</span>` : '',
    (!isPublicLibraryMode && it.expRem > 0) ? `<span class="lib-d-chip ${it.expRem < 86400000 ? 'is-urgent' : 'is-gold'}">${SVG_ICONS.hourglass} فاضل ${fmtShortRemaining(it.expRem)}</span>` : ''
  ].filter(Boolean).join('');

  hero.innerHTML = `
    <div class="lib-d-hero-top">
      <div class="lib-d-hero-ic">${heroIcon}</div>
      <div class="lib-d-hero-txt">
        <div class="lib-d-hero-sub">${heroStatus}</div>
        <div class="lib-d-hero-chips">${chips}</div>
      </div>
    </div>
  `;

  const actions = $('lib-d-actions');
  actions.replaceChildren();

  if (!isPublicLibraryMode && it.status === 'open') {
    const recBtn = document.createElement('button');
    recBtn.type = 'button';
    recBtn.className = 'send-btn lib-d-rec-cta';
    recBtn.innerHTML = `${SVG_ICONS.mic} سمّعه دلوقتي`;
    recBtn.onclick = () => jumpToRecitePiece(it.cat, it.title);
    actions.appendChild(recBtn);
  }

  if (it.url) {
    const mediaThumb = getMediaThumb(it.url, 'lg');
    if (mediaThumb) {
      const card = document.createElement('a');
      card.className = 'lib-d-yt-card' + (mediaThumb.kind === 'drive' ? ' is-drive' : '');
      card.href = it.url;
      card.target = '_blank';
      card.rel = 'noopener';

      const img = document.createElement('img');
      img.alt = '';
      img.loading = 'lazy';
      img.decoding = 'async';
      img.referrerPolicy = 'no-referrer';
      img.onerror = () => {
        _failedThumbs.add(mediaThumb.src);
        const pill = attachInlineTrigger(
          makeMediaPill(it.url, 'media-pill-video', SVG_ICONS.play, 'اسمع / فيديو'),
          it.url,
          false
        );
        card.replaceWith(pill);
      };
      img.src = mediaThumb.src;

      const overlay = document.createElement('div');
      overlay.className = 'lib-d-yt-overlay';
      overlay.innerHTML = `<span class="lib-d-yt-play">${SVG_ICONS.play}</span><span>اسمع / شوف الفيديو</span>`;
      card.append(img, overlay);
      actions.appendChild(attachInlineTrigger(card, it.url, false));
    } else {
      actions.appendChild(attachInlineTrigger(
        makeMediaPill(it.url, 'media-pill-video', SVG_ICONS.play, 'اسمع / فيديو'),
        it.url,
        false
      ));
    }
  }

  if (it.pdfUrl) {
    actions.appendChild(attachInlineTrigger(
      makeMediaPill(it.pdfUrl, 'media-pill-pdf', SVG_ICONS.doc, 'ملف PDF'),
      it.pdfUrl,
      true
    ));
  }

  const wWrap = $('lib-d-words-wrap');
  if (it.text) {
    wWrap.hidden = false;
    $('lib-d-words-body').textContent = it.text;
    $('lib-d-words-body').style.fontSize = libSheetFontSize + 'px';
  } else {
    wWrap.hidden = true;
  }

  // Prev / Next navigation inside the drawer
  const nav = $('lib-d-nav');
  const idx = libLastFiltered.findIndex(x => x.cat === it.cat && x.title === it.title);
  if (nav && libLastFiltered.length > 1 && idx !== -1) {
    nav.hidden = false;
    $('lib-d-pos').textContent = `${idx + 1} / ${libLastFiltered.length}`;
    $('lib-d-prev').disabled = idx <= 0;
    $('lib-d-next').disabled = idx >= libLastFiltered.length - 1;
    $('lib-d-prev').onclick = () => { if (idx > 0) openLibraryPieceSheet(libLastFiltered[idx - 1], -1); };
    $('lib-d-next').onclick = () => { if (idx < libLastFiltered.length - 1) openLibraryPieceSheet(libLastFiltered[idx + 1], 1); };
  } else if (nav) {
    nav.hidden = true;
  }

  sheet.classList.remove('anim-enter', 'anim-next', 'anim-prev');
  if (_drawerTargetEl === sheet) {
    $('side-drawer-title').textContent = it.title;
    void sheet.offsetWidth;
    sheet.classList.add(dir < 0 ? 'anim-prev' : 'anim-next');
  } else {
    openSideDrawer(it.title, sheet);
    void sheet.offsetWidth;
    sheet.classList.add('anim-enter');
  }
}

function renderStudentLibrary() {
  const wrap = $('lib-list');
  if (!wrap) return;
  const studentName = $('name').value;
  const q = norm($('lib-search') ? $('lib-search').value : '');
  const words = q.split(' ').filter(Boolean);
  const now = Date.now();

  const allItems = [];
  ['مردات', 'ألحان'].forEach((cat, catIdx) => {
    const remSet = new Set((studentName && userPiecesMap[studentName] && userPiecesMap[studentName][cat]) || []);
    const closedSet = new Set((studentName && closedMap[studentName] && closedMap[studentName][cat]) || []);
    const srcList = (allPiecesMap && allPiecesMap[cat] && allPiecesMap[cat].length)
      ? allPiecesMap[cat]
      : ((window._lastAllPiecesByCat && window._lastAllPiecesByCat[cat]) || []).map(title => ({
          title,
          url: (linksMap[cat] && linksMap[cat][title]) || '',
          pdfUrl: (linksMap._pdf && linksMap._pdf[cat] && linksMap._pdf[cat][title]) || '',
          coupons: (pieceCouponsMap[cat] && pieceCouponsMap[cat][title]) || 0,
          closed: closedSet.has(title)
        }));

    srcList.forEach((p, idx) => {
      const url = p.url || (linksMap[cat] && linksMap[cat][p.title]) || '';
      const pdfUrl = p.pdfUrl || (linksMap._pdf && linksMap._pdf[cat] && linksMap._pdf[cat][p.title]) || '';
      const text = (textsMap[cat] && textsMap[cat][p.title]) || '';
      const isClosed = Boolean(p.closed || closedSet.has(p.title));
      const isRem = remSet.has(p.title);
      const status = isPublicLibraryMode ? 'public' : (isRem ? 'open' : (isClosed ? 'closed' : 'done'));
      const expMs = (!isPublicLibraryMode && cat === 'ألحان' && status === 'open') ? (expiryMap[p.title] || 0) : 0;
      const expRem = expMs > now ? (expMs - now) : 0;

      allItems.push({
        cat,
        catIdx,
        idx,
        title: p.title,
        url,
        pdfUrl,
        yearLabel: p.yearLabel || '',
        text,
        coupons: isPublicLibraryMode ? 0 : (Number(p.coupons) || 0),
        status,
        expRem
      });
    });
  });

  // Update Vault Hero stats & circular progress ring
  const totalCount = allItems.length;
  const maradCount = allItems.filter(x => x.cat === 'مردات').length;
  const alhanCount = allItems.filter(x => x.cat === 'ألحان').length;
  const doneCount = allItems.filter(x => x.status === 'done').length;
  const openItems = allItems.filter(x => x.status === 'open');
  const availableCount = doneCount + openItems.length;
  const openCoupons = openItems.reduce((sum, x) => sum + x.coupons, 0);
  const pct = availableCount > 0 ? Math.round((doneCount / availableCount) * 100) : 0;

  if (isPublicLibraryMode) {
    if ($('lib-pub-cohort')) $('lib-pub-cohort').textContent = `دفعة ${getCohortLabel(currentCohort)}`;
    if ($('lib-pub-counts')) $('lib-pub-counts').textContent = `${maradCount} مرد • ${alhanCount} لحن`;
  } else {
    if ($('lib-ring')) {
      const ringCol = progColor(pct);
      $('lib-ring').style.background = `conic-gradient(${ringCol} ${pct * 3.6}deg, rgba(148,163,184,0.22) 0deg)`;
      $('lib-ring-pct').textContent = pct + '%';
      $('lib-ring-pct').style.color = ringCol;
    }
    if ($('lib-stat-done')) $('lib-stat-done').textContent = doneCount;
    if ($('lib-stat-open')) $('lib-stat-open').textContent = openItems.length;
  }

  // Live counts on filter pills
  const pillCounts = {
    ALL: totalCount,
    OPEN: openItems.length,
    'مردات': maradCount,
    'ألحان': alhanCount,
    DONE: doneCount
  };
  const pillLabels = { ALL: 'الكل', OPEN: 'فاضل', 'مردات': 'مردات', 'ألحان': 'ألحان', DONE: 'خلّصتهم' };
  document.querySelectorAll('#lib-filter-pills .lib-pill').forEach(b => {
    const k = b.dataset.lfilter;
    if (pillLabels[k]) b.textContent = `${pillLabels[k]} (${pillCounts[k] || 0})`;
  });
  if ($('lib-stat-coup-wrap')) {
    $('lib-stat-coup-wrap').hidden = isPublicLibraryMode || openCoupons <= 0;
    $('lib-stat-coupons').textContent = '+' + openCoupons;
  }

  // Up Next spotlight: prioritize soonest-expiring open piece, else first open piece
  const upNextBtn = $('lib-upnext');
  if (upNextBtn) {
    const expiring = openItems.filter(x => x.expRem > 0).sort((a, b) => a.expRem - b.expRem)[0];
    const spotlight = !isPublicLibraryMode ? (expiring || openItems[0] || null) : null;
    if (spotlight) {
      upNextBtn.hidden = false;
      upNextBtn.classList.toggle('is-urgent', Boolean(expiring && expiring.expRem < 86400000));
      $('lib-upnext-kicker').textContent = expiring ? 'هيقفل قريب • الحق سمّعه' : 'ابدأ بده دلوقتي';
      $('lib-upnext-title').textContent = spotlight.title;
      $('lib-upnext-meta').innerHTML = expiring
        ? `${SVG_ICONS.hourglass} ${fmtShortRemaining(expiring.expRem)}`
        : (spotlight.coupons > 0 ? `${SVG_ICONS.ticket} +${spotlight.coupons}` : spotlight.cat);
      upNextBtn.onclick = () => openLibraryPieceSheet(spotlight);
    } else {
      upNextBtn.hidden = true;
    }
  }

  // Render prominent Year Bar (only if at least one piece has a year)
  const yearBar = $('lib-year-bar');
  const presentYears = [...new Set(allItems.map(x => x.yearLabel).filter(Boolean))]
    .sort((a, b) => yearRank(a) - yearRank(b));

  if (yearBar) {
    if (!presentYears.length) {
      yearBar.hidden = true;
      libYearMode = false;
      libSelectedYear = '';
    } else {
      yearBar.hidden = false;
      if (libSelectedYear && !presentYears.includes(libSelectedYear)) libSelectedYear = '';
      yearBar.replaceChildren();

      const groupBtn = document.createElement('button');
      groupBtn.type = 'button';
      groupBtn.className = 'lib-year-special' + (libYearMode && !libSelectedYear ? ' active' : '');
      groupBtn.innerHTML = '<span>✦</span> عرض بالسنين';
      groupBtn.onclick = () => {
        if (libSelectedYear) {
          libSelectedYear = '';
          libYearMode = true;
        } else {
          libYearMode = !libYearMode;
        }
        renderStudentLibrary();
      };
      yearBar.appendChild(groupBtn);

      presentYears.forEach(yr => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'lib-year-chip' + (libSelectedYear === yr ? ' active' : '');
        chip.textContent = yr;
        chip.onclick = () => {
          libSelectedYear = (libSelectedYear === yr) ? '' : yr;
          if (libSelectedYear) libYearMode = false;
          renderStudentLibrary();
        };
        yearBar.appendChild(chip);
      });
    }
  }

  // Apply filter + year + search + sort
  let filtered = allItems.filter(it => {
    if (libFilter === 'OPEN' && it.status !== 'open') return false;
    if (libFilter === 'DONE' && it.status !== 'done') return false;
    if ((libFilter === 'مردات' || libFilter === 'ألحان') && it.cat !== libFilter) return false;
    if (libSelectedYear && it.yearLabel !== libSelectedYear) return false;
    if (!q) return true;
    const hay = norm(it.title + ' ' + it.cat + ' ' + (it.yearLabel || ''));
    return words.every(w => hay.includes(w));
  });

  const statusRank = { open: 0, public: 0, done: 1, closed: 2 };
  const isGroupedByYear = libYearMode && !libSelectedYear;
  if (isGroupedByYear) {
    filtered.sort((a, b) =>
      (yearRank(a.yearLabel) - yearRank(b.yearLabel)) ||
      (statusRank[a.status] - statusRank[b.status]) ||
      (a.catIdx - b.catIdx) ||
      (a.idx - b.idx)
    );
  } else if (libSortBy === 'alpha') {
    filtered.sort((a, b) => a.title.localeCompare(b.title, 'ar'));
  } else if (libSortBy === 'status') {
    filtered.sort((a, b) =>
      (statusRank[a.status] - statusRank[b.status]) ||
      ((a.expRem ? 0 : 1) - (b.expRem ? 0 : 1)) ||
      (a.expRem - b.expRem) ||
      (a.catIdx - b.catIdx) ||
      (a.idx - b.idx)
    );
  } else {
    filtered.sort((a, b) => (a.catIdx - b.catIdx) || (a.idx - b.idx));
  }

  libLastFiltered = filtered;
  if ($('lib-count')) $('lib-count').textContent = filtered.length;
  wrap.replaceChildren();

  if (!filtered.length) {
    if (isPublicLibraryMode && !listsLoaded) {
      wrap.innerHTML = '<div class="skel-row" style="height:112px;border-radius:17px;"></div><div class="skel-row" style="height:112px;border-radius:17px;"></div><div class="skel-row" style="height:112px;border-radius:17px;"></div><div class="skel-row" style="height:112px;border-radius:17px;"></div>';
    } else {
      wrap.innerHTML = '<div class="lib-empty">مفيش حاجة بالاسم ده</div>';
    }
    return;
  }

  const yearCounts = {};
  if (isGroupedByYear) {
    filtered.forEach(x => {
      const k = x.yearLabel || 'عام';
      yearCounts[k] = (yearCounts[k] || 0) + 1;
    });
  }

  const frag = document.createDocumentFragment();
  let lastYearGroup = null;
  filtered.forEach(it => {
    if (isGroupedByYear) {
      const grp = it.yearLabel || 'عام';
      if (grp !== lastYearGroup) {
        lastYearGroup = grp;
        const head = document.createElement('div');
        head.className = 'lib-year-head';
        head.innerHTML = `<span>${grp}</span><small>${yearCounts[grp]}</small>`;
        frag.appendChild(head);
      }
    }
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'lib-tile' +
      (it.status === 'public' ? ' is-public' : (it.status === 'done' ? ' is-done' : (it.status === 'closed' ? ' is-closed' : ' is-open'))) +
      (it.cat === 'ألحان' ? ' is-alhan' : ' is-marad');

    const primaryThumb = getMediaThumb(it.url, 'sm');
    const fallbackThumb = getMediaThumb(it.pdfUrl, 'sm');
    const chosenThumb = primaryThumb || fallbackThumb;
    if (chosenThumb) {
      const thumbImg = document.createElement('img');
      thumbImg.className = 'lt-thumb-img';
      thumbImg.alt = '';
      thumbImg.loading = 'lazy';
      thumbImg.decoding = 'async';
      thumbImg.referrerPolicy = 'no-referrer';
      thumbImg.onload = () => thumbImg.classList.add('is-loaded');
      thumbImg.onerror = () => {
        _failedThumbs.add(thumbImg.dataset.src || '');
        if (primaryThumb && fallbackThumb && thumbImg.dataset.src === primaryThumb.src && !_failedThumbs.has(fallbackThumb.src)) {
          thumbImg.dataset.src = fallbackThumb.src;
          thumbImg.src = fallbackThumb.src;
        } else {
          thumbImg.remove();
        }
      };
      thumbImg.dataset.src = chosenThumb.src;
      thumbImg.src = chosenThumb.src;
      if (thumbImg.complete && thumbImg.naturalWidth > 0) thumbImg.classList.add('is-loaded');
      tile.appendChild(thumbImg);
    }

    const topRow = document.createElement('div');
    topRow.className = 'lt-top';

    const catTag = document.createElement('span');
    catTag.className = 'lt-cat';
    catTag.textContent = it.cat === 'ألحان' ? 'لحن' : 'مرد';

    const statusIcon = document.createElement('span');
    statusIcon.className = 'lt-state';
    statusIcon.innerHTML = it.status === 'done'
      ? SVG_ICONS.check
      : (it.status === 'closed' ? 'مراجعة' : '<span class="lt-dot"></span>');

    topRow.append(catTag, statusIcon);

    const titleEl = document.createElement('div');
    titleEl.className = 'lt-title';
    titleEl.textContent = it.title;

    const foot = document.createElement('div');
    foot.className = 'lt-foot';

    const icons = document.createElement('div');
    icons.className = 'lt-icons';
    if (it.url) icons.innerHTML += `<span class="lt-ic lt-ic-vid" title="فيديو">${SVG_ICONS.play}</span>`;
    if (it.pdfUrl) icons.innerHTML += `<span class="lt-ic lt-ic-pdf" title="PDF">${SVG_ICONS.doc}</span>`;
    if (it.text) icons.innerHTML += `<span class="lt-ic lt-ic-txt" title="كلمات">☰</span>`;

    const rightTag = document.createElement('div');
    rightTag.className = 'lt-right';
    if (it.expRem > 0) {
      rightTag.innerHTML = `<span class="lt-exp${it.expRem < 86400000 ? ' urgent' : ''}">${fmtShortRemaining(it.expRem)}</span>`;
    } else if (it.coupons > 0) {
      rightTag.innerHTML = `<span class="lt-coup">${SVG_ICONS.ticket}${it.coupons}</span>`;
    }

    foot.append(icons, rightTag);
    tile.append(topRow, titleEl, foot);
    tile.onclick = () => openLibraryPieceSheet(it);
    frag.appendChild(tile);
  });

  wrap.appendChild(frag);
  staggerAnim(wrap, '.lib-tile', 14, 150);
}

function initPublicLibraryMode() {
  if (!isPublicLibraryMode) return;
  document.body.classList.add('public-lib-mode');
  ['login-screen', 'admin-dashboard', 'recite-tab', 'profile-tab', 'games-tab', 'bottom-bar', 'admin-bottom-bar', 'install-banner', 'lib-ring', 'lib-vault-stats', 'lib-upnext'].forEach(id => {
    if ($(id)) $(id).hidden = true;
  });
  document.querySelectorAll('#lib-filter-pills .lib-pill').forEach(b => {
    if (b.dataset.lfilter === 'OPEN' || b.dataset.lfilter === 'DONE') b.hidden = true;
  });
  if ($('lib-pub-meta')) $('lib-pub-meta').hidden = false;
  if ($('library-tab')) $('library-tab').hidden = false;
  renderStudentLibrary();
}
if (isPublicLibraryMode) initPublicLibraryMode();

function backToGameSelector() {
  $('game-board-wrap').hidden = true;
  $('quiz-board-wrap').hidden = true;
  $('catch-board-wrap').hidden = true;
  $('duel-board-wrap').hidden = true;
  activeDuelId = null;
  duelLockedInArena = false;
  showDuelMsg('');
  if (duelPollTimer) { clearInterval(duelPollTimer); duelPollTimer = null; }
  $('game-selector').hidden = false;
  $('game-loader').hidden = true;

  catchIsActive = false;
  if (catchAnimationFrame) cancelAnimationFrame(catchAnimationFrame);
  if (catchSpawner) clearInterval(catchSpawner);
  if (catchCountdownTimer) clearInterval(catchCountdownTimer);
  if ($('login-screen').hidden) $('bottom-bar').hidden = false;
}

function handleDuelBack() {
  backToGameSelector();
}

function normGameText(txt) {
  return String(txt ?? '')
    .normalize('NFC')
    .replace(/[\u200E\u200F\u061C\u202A-\u202E\u2066-\u2069\uFEFF]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/* ==================================================
   Game 1: Word Sort
================================================== */
let currentGameTarget = "";
let currentWords = [];
let remainingGameTries = 2;
let gameSubmitting = false;
let gameFinished = false;

$('btn-load-game').onclick = () => {
  $('game-selector').hidden = true;
  $('game-board-wrap').hidden = true;
  $('game-loader').hidden = false;
  const n = $('name').value;

  fetch(API, { method: 'POST', body: JSON.stringify({ action: 'getGame', name: n }) })
    .then(r => r.json())
    .then(d => {
      $('game-loader').hidden = true;
      if (d.error) {
        $('game-selector').hidden = false;
        $('g-setup-msg').textContent = d.error;
        $('g-setup-msg').style.color = '#dc2626';
        return;
      }
      setupGameBoard(d.game);
    })
    .catch(() => {
      $('game-loader').hidden = true;
      $('game-selector').hidden = false;
      alert('خطأ في الاتصال بالانترنت');
    });
};

function setupGameBoard(game) {
  $('bottom-bar').hidden = true;
  $('games-tab').scrollIntoView({ behavior: 'smooth', block: 'start' });
  $('game-selector').hidden = true;
  $('game-board-wrap').hidden = false;
  $('g-piece-title').textContent = game.title;
  $('g-piece-title').dir = 'auto';

  currentGameTarget = normGameText(game.text);
  remainingGameTries = 2;
  gameSubmitting = false;
  gameFinished = false;

  const words = currentGameTarget.split(' ').filter(Boolean);
  const partsCount = words.length <= 5
    ? words.length
    : 5 + Math.floor(Math.random() * (Math.min(10, words.length) - 4));

  const sizes = Array(partsCount).fill(Math.floor(words.length / partsCount));
  for (let i = 0; i < words.length % partsCount; i++) sizes[i]++;
  for (let i = sizes.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [sizes[i], sizes[j]] = [sizes[j], sizes[i]];
  }

  let position = 0;
  currentWords = sizes.map(size => {
    const part = words.slice(position, position + size).join(' ');
    position += size;
    return part;
  });

  const shuffled = currentWords.map((text, index) => ({ text, index }));
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  if (shuffled.length > 1 && shuffled.every((part, i) => part.index === i)) {
    [shuffled[0], shuffled[1]] = [shuffled[1], shuffled[0]];
  }

  $('g-answer-area').replaceChildren();
  $('g-answer-area').dir = 'ltr';
  $('g-msg').textContent = '';
  $('g-msg').style.color = 'var(--fg)';
  $('g-answer-area').className = 'area-box';

  $('g-check-btn').disabled = false;
  $('g-check-btn').textContent = 'تحقق من الإجابة';
  $('g-retry-btn').hidden = true;
  $('g-next-game-btn').hidden = true;

  if (!shuffled.length) {
    $('g-check-btn').hidden = true;
    $('g-msg').textContent = 'لا يوجد نص للحن في الجدول.';
    return;
  }

  shuffled.forEach(part => {
    $('g-answer-area').appendChild(createGamePart(part.text, part.index));
  });
  updateGameCheckButton();
}

function attachFloatingDrag(item, word, container, canDragFn) {
  word.addEventListener('pointerdown', (e) => {
    if (!canDragFn()) return;
    e.preventDefault();
    initAudio();
    if (navigator.vibrate) navigator.vibrate(14);

    const rect = item.getBoundingClientRect();
    const startY = e.clientY;
    const activePointerId = e.pointerId;

    const placeholder = document.createElement('div');
    placeholder.className = 'game-part-placeholder';
    placeholder.style.height = rect.height + 'px';
    container.insertBefore(placeholder, item);

    item.classList.add('floating-drag');
    item.style.width = rect.width + 'px';
    item.style.left = rect.left + 'px';
    item.style.top = rect.top + 'px';
    item.style.transform = 'translate3d(0, 0, 0)';
    document.body.appendChild(item);

    const onMove = (ev) => {
      if (ev.pointerId !== activePointerId) return;
      const dy = ev.clientY - startY;
      item.style.transform = `translate3d(0, ${dy}px, 0)`;

      const siblings = [...container.children].filter(el => el !== placeholder);
      const nextSibling = siblings.find(sib => {
        const box = sib.getBoundingClientRect();
        return ev.clientY < box.top + box.height / 2;
      }) || null;

      if (placeholder.nextElementSibling !== nextSibling) {
        container.insertBefore(placeholder, nextSibling);
      }
    };

    const onUp = (ev) => {
      if (ev.pointerId !== activePointerId) return;
      item.classList.remove('floating-drag');
      item.style.width = '';
      item.style.left = '';
      item.style.top = '';
      item.style.transform = '';
      container.insertBefore(item, placeholder);
      placeholder.remove();
      item.classList.add('just-dropped');
      setTimeout(() => item.classList.remove('just-dropped'), 260);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  });
}

function createGamePart(text, index, container = $('g-answer-area'), canDragFn = () => !gameSubmitting && !gameFinished && remainingGameTries > 0) {
  const item = document.createElement('div');
  item.className = 'game-part';
  item.dataset.text = text;
  item.dataset.index = String(index);

  const word = document.createElement('button');
  word.type = 'button';
  word.className = 'word-btn';
  word.style.touchAction = 'none';
  word.dir = 'auto';

  const label = document.createElement('span');
  label.textContent = text;
  label.style.flex = '1';

  const handle = document.createElement('span');
  handle.className = 'drag-handle';
  handle.textContent = '⋮⋮';
  handle.setAttribute('aria-hidden', 'true');

  word.append(label, handle);
  item.append(word);
  attachFloatingDrag(item, word, container, canDragFn);
  return item;
}

function updateGameCheckButton() {
  $('g-check-btn').hidden =
    $('g-answer-area').children.length !== currentWords.length ||
    !$('g-retry-btn').hidden ||
    !$('g-next-game-btn').hidden ||
    remainingGameTries <= 0 ||
    gameSubmitting || gameFinished;
}

$('g-check-btn').onclick = () => {
  if (gameSubmitting || gameFinished || remainingGameTries <= 0) return;
  const answerParts = [...$('g-answer-area').children];
  if (answerParts.length !== currentWords.length) return;

  const userSentence = answerParts.map(part => part.dataset.text).join(' ');
  const correctOrder = answerParts.every((part, i) => Number(part.dataset.index) === i);
  const correctText = normGameText(userSentence) === currentGameTarget;
  const isWin = correctOrder || correctText;

  const ansBox = $('g-answer-area');
  const msg = $('g-msg');
  gameSubmitting = true;
  $('g-check-btn').disabled = true;
  $('g-check-btn').textContent = 'جارٍ التحقق...';

  fetch(API, {
    method: 'POST',
    body: JSON.stringify({
      action: 'submitGame',
      name: $('name').value,
      piece: $('g-piece-title').textContent,
      isWin: isWin
    })
  })
    .then(r => r.json())
    .then(d => {
      gameSubmitting = false;
      $('g-check-btn').disabled = false;
      $('g-check-btn').textContent = 'تحقق من الإجابة';

      if (d.error) {
        msg.textContent = d.error;
        msg.style.color = '#ef4444';
        $('g-check-btn').hidden = true;
        return;
      }

      if (isWin) {
        gameFinished = true;
        ansBox.classList.add('correct-anim');
        msg.textContent = 'برافو عليك! كسبت 5 كوبون';
        msg.style.color = '#10b981';
        $('g-check-btn').hidden = true;
        $('g-retry-btn').hidden = true;
        playWinSound();
        launchConfetti();
        fetchAttendance($('name').value);
        setTimeout(() => { backToGameSelector(); }, 3000);
      } else {
        remainingGameTries--;
        ansBox.classList.add('wrong-anim');
        msg.style.color = '#ef4444';
        $('g-check-btn').hidden = true;

        if (remainingGameTries > 0) {
          msg.textContent = 'إجابة خاطئة. متبقي محاولة واحدة، عدّل الترتيب وجرب تاني.';
          $('g-retry-btn').hidden = false;
        } else {
          gameFinished = true;
          msg.textContent = 'إجابة خاطئة. انتهت محاولاتك في اللحن ده.';
          $('g-retry-btn').hidden = true;
          $('g-next-game-btn').hidden = false;
        }
        setTimeout(() => ansBox.classList.remove('wrong-anim'), 1000);
      }
    })
    .catch(() => {
      gameSubmitting = false;
      $('g-check-btn').disabled = false;
      $('g-check-btn').textContent = 'تحقق من الإجابة';
      updateGameCheckButton();
      alert('خطأ في الاتصال بالانترنت');
    });
};

$('g-retry-btn').onclick = () => {
  if (gameFinished || gameSubmitting || remainingGameTries <= 0) return;
  $('g-retry-btn').hidden = true;
  $('g-answer-area').classList.remove('wrong-anim');
  $('g-msg').textContent = 'اسحب القطع لتعديل الترتيب ثم تحقق من الإجابة.';
  $('g-msg').style.color = 'var(--fg)';
  updateGameCheckButton();
};

$('g-next-game-btn').onclick = () => {
  $('g-next-game-btn').hidden = true;
  $('btn-load-game').click();
};

/* ==================================================
   Game 2: Word Catch
================================================== */
let catchAnimationFrame, catchSpawner, catchCountdownTimer;
let catchBasketX = 50;
let catchItems = [];
let catchTargetWords = [];
let catchCurrentIdx = 0;
let catchLives = 3;
let catchSpeed = 145;
let catchIsActive = false;
let catchGamePiece = "";
let catchCombo = 0;
let catchScore = 0;
let catchMissSinceTarget = 0;
let catchLastX = 50;
let catchLastTime = 0;
let catchAreaW = 360, catchAreaH = 430;
const catchKeys = { left: false, right: false };

function getCatchBest() {
  try { return Number(localStorage.getItem('catch_best_score') || 0); } catch (e) { return 0; }
}
function saveCatchBest(score) {
  if (score > getCatchBest()) {
    try { localStorage.setItem('catch_best_score', String(score)); } catch (e) {}
  }
  $('c-best').textContent = 'أفضل نتيجة: ' + Math.max(score, getCatchBest());
}

$('btn-catch-game').onclick = () => {
  $('game-selector').hidden = true;
  $('catch-board-wrap').hidden = true;
  $('game-loader').hidden = false;
  const n = $('name').value;

  fetch(API, { method: 'POST', body: JSON.stringify({ action: 'getGame', name: n }) })
    .then(r => r.json())
    .then(d => {
      $('game-loader').hidden = true;
      if (d.error) {
        $('game-selector').hidden = false;
        $('g-setup-msg').textContent = d.error;
        $('g-setup-msg').style.color = '#dc2626';
        return;
      }
      initCatchGame(d.game);
    })
    .catch(() => {
      $('game-loader').hidden = true;
      $('game-selector').hidden = false;
      alert('خطأ في الاتصال بالانترنت');
    });
};

function initCatchGame(game) {
  $('bottom-bar').hidden = true;
  $('games-tab').scrollIntoView({ behavior: 'smooth', block: 'start' });
  if (catchAnimationFrame) cancelAnimationFrame(catchAnimationFrame);
  if (catchSpawner) clearInterval(catchSpawner);
  if (catchCountdownTimer) clearInterval(catchCountdownTimer);

  catchGamePiece = game.title;
  $('c-piece-title').textContent = catchGamePiece;

  let fullWords = normGameText(game.text).split(' ').filter(Boolean);
  catchTargetWords = fullWords.length > 20 ? fullWords.slice(0, 20) : fullWords;

  if (catchTargetWords.length === 0) {
    alert('لا توجد كلمات لهذا اللحن.');
    backToGameSelector();
    return;
  }

  catchCurrentIdx = 0;
  catchLives = 3;
  catchCombo = 0;
  catchScore = 0;
  catchMissSinceTarget = 0;
  catchSpeed = 145;
  catchItems.forEach(i => i.el.remove());
  catchItems = [];
  catchIsActive = false;

  $('c-target-msg').innerHTML = 'القادمة: <span id="c-next-word" style="font-size:17px; color:var(--accent-bright);"></span>';
  $('c-next-word').textContent = catchTargetWords[0];
  $('c-lives').innerHTML = renderLivesHtml(3);
  $('c-progress-txt').textContent = `0 / ${catchTargetWords.length}`;
  $('c-prog-fill').style.width = '0%';
  $('c-combo').innerHTML = '';
  $('c-best').textContent = 'أفضل نتيجة: ' + getCatchBest();
  $('c-built').textContent = '';
  $('c-built').hidden = true;
  $('c-msg').textContent = '';
  $('c-next-game-btn').hidden = true;
  $('catch-board-wrap').hidden = false;

  catchAreaW = $('catch-area').clientWidth || 360;
  catchAreaH = $('catch-area').clientHeight || 430;

  catchBasketX = 50;
  $('catch-basket').style.left = '50%';
  initAudio();

  let count = 3;
  const ov = $('catch-overlay');
  ov.textContent = count;
  ov.hidden = false;
  playTick();

  catchCountdownTimer = setInterval(() => {
    count--;
    if (count > 0) {
      ov.textContent = count;
      playTick();
    } else {
      clearInterval(catchCountdownTimer);
      ov.hidden = true;
      catchIsActive = true;
      catchLastTime = performance.now();
      catchAnimationFrame = requestAnimationFrame(catchLoop);
      spawnCatchItem();
      catchSpawner = setInterval(spawnCatchItem, 950);
    }
  }, 650);
}

function spawnCatchItem() {
  if (!catchIsActive) return;

  let forceTarget = catchMissSinceTarget >= 2;
  let isCorrect = forceTarget || Math.random() < 0.48;
  let targetWord = catchTargetWords[catchCurrentIdx];
  let wordToSpawn = targetWord;

  if (isCorrect) {
    catchMissSinceTarget = 0;
  } else {
    catchMissSinceTarget++;
    let distractors = catchTargetWords.filter(w => w !== targetWord);
    wordToSpawn = distractors.length
      ? distractors[Math.floor(Math.random() * distractors.length)]
      : targetWord;
  }

  let el = document.createElement('div');
  el.className = 'catch-item';
  el.textContent = wordToSpawn;
  el.dir = 'auto';

  let xPos = 16 + Math.random() * 68;
  if (Math.abs(xPos - catchLastX) < 22) xPos = (xPos + 35) % 68 + 16;
  catchLastX = xPos;

  el.style.left = xPos + '%';
  el.style.transform = `translate3d(-50%, -50px, 0)`;
  $('catch-area').appendChild(el);

  catchItems.push({
    el,
    xPx: (xPos / 100) * catchAreaW,
    y: -50,
    halfW: (el.offsetWidth || 70) / 2,
    h: el.offsetHeight || 40,
    text: wordToSpawn
  });
}

function catchLoop(now) {
  if (!catchIsActive) return;
  const dt = Math.min((now - catchLastTime) / 1000, 0.05);
  catchLastTime = now;

  if (catchKeys.left || catchKeys.right) {
    const move = 115 * dt;
    if (catchKeys.left) catchBasketX = Math.max(10, catchBasketX - move);
    if (catchKeys.right) catchBasketX = Math.min(90, catchBasketX + move);
    $('catch-basket').style.left = catchBasketX + '%';
  }

  const basketCenterX = (catchBasketX / 100) * catchAreaW;
  const basketHalfW = 24;
  const basketTop = catchAreaH - 52;
  const basketBottom = catchAreaH - 14;

  for (let i = catchItems.length - 1; i >= 0; i--) {
    let item = catchItems[i];
    item.y += catchSpeed * dt;
    item.el.style.transform = `translate3d(-50%, ${item.y}px, 0)`;

    const hit =
      (item.xPx + item.halfW) > (basketCenterX - basketHalfW) &&
      (item.xPx - item.halfW) < (basketCenterX + basketHalfW) &&
      (item.y + item.h) > basketTop &&
      item.y < basketBottom;

    if (hit) {
      item.el.remove();
      catchItems.splice(i, 1);
      handleCatchCollision(item, item.xPx, item.y);
    } else if (item.y > catchAreaH + 20) {
      item.el.remove();
      catchItems.splice(i, 1);
    }
  }
  catchAnimationFrame = requestAnimationFrame(catchLoop);
}

function showCatchPop(html, color, x, y) {
  let pop = document.createElement('div');
  pop.className = 'c-pop';
  pop.style.left = x + 'px';
  pop.style.top = y + 'px';
  pop.style.color = color;
  pop.innerHTML = html;
  $('catch-area').appendChild(pop);
  setTimeout(() => pop.remove(), 600);
}

function handleCatchCollision(item, x, y) {
  const basket = $('catch-basket');
  if (item.text === catchTargetWords[catchCurrentIdx]) {
    catchCurrentIdx++;
    catchCombo++;
    catchScore += 10 + (catchCombo * 2);
    catchSpeed = Math.min(290, catchSpeed + 7);
    saveCatchBest(catchScore);

    if (navigator.vibrate) navigator.vibrate(18);
    basket.style.background = 'linear-gradient(180deg, rgba(16, 185, 129, 0.75), rgba(5, 150, 105, 0.4))';
    basket.style.borderColor = '#34d399';
    showCatchPop(catchCombo >= 3 ? `${SVG_ICONS.flame} x${catchCombo}` : '+1', '#10b981', x, y);

    setTimeout(() => {
      if (basket) {
        basket.style.background = 'linear-gradient(180deg, rgba(59, 130, 246, 0.55), rgba(37, 99, 235, 0.25))';
        basket.style.borderColor = 'rgba(147, 197, 253, 0.75)';
      }
    }, 200);

    const pct = Math.round((catchCurrentIdx / catchTargetWords.length) * 100);
    $('c-progress-txt').textContent = `${catchCurrentIdx} / ${catchTargetWords.length}`;
    $('c-prog-fill').style.width = pct + '%';
    $('c-combo').innerHTML = catchCombo >= 2 ? `${SVG_ICONS.flame} x${catchCombo}` : '';

    $('c-built').hidden = false;
    $('c-built').textContent = catchTargetWords.slice(0, catchCurrentIdx).join(' ');

    if (catchCurrentIdx >= catchTargetWords.length) {
      winCatchGame();
    } else {
      $('c-next-word').textContent = catchTargetWords[catchCurrentIdx];
      playTick();
    }
  } else {
    catchLives--;
    catchCombo = 0;
    $('c-combo').innerHTML = '';
    $('c-lives').innerHTML = renderLivesHtml(catchLives);

    if (navigator.vibrate) navigator.vibrate([40, 30, 40]);
    basket.style.background = 'linear-gradient(180deg, rgba(239, 68, 68, 0.75), rgba(185, 28, 28, 0.4))';
    basket.style.borderColor = '#f87171';
    $('catch-area').classList.add('hit-shake');
    showCatchPop(SVG_ICONS.close, '#ef4444', x, y);

    setTimeout(() => {
      $('catch-area').classList.remove('hit-shake');
      if (basket) {
        basket.style.background = 'linear-gradient(180deg, rgba(59, 130, 246, 0.55), rgba(37, 99, 235, 0.25))';
        basket.style.borderColor = 'rgba(147, 197, 253, 0.75)';
      }
    }, 320);
    playLoseSound();

    if (catchLives <= 0) loseCatchGame();
  }
}

function winCatchGame() {
  catchIsActive = false;
  clearInterval(catchSpawner);
  $('c-target-msg').innerHTML = '<span style="color:#10b981;">اكتمل اللحن!</span>';
  $('c-msg').textContent = `أداء ممتاز برافو عليك (النقاط: ${catchScore})`;
  $('c-msg').style.color = '#10b981';
  playWinSound();
  launchConfetti();
  $('c-next-game-btn').hidden = false;
  $('c-next-game-btn').textContent = 'جرب لحن جديد';
}

function loseCatchGame() {
  catchIsActive = false;
  clearInterval(catchSpawner);
  $('c-target-msg').innerHTML = '<span style="color:#ef4444;">انتهت المحاولات</span>';
  $('c-msg').textContent = `حاول تركز أكتر المرة الجاية! (النقاط: ${catchScore})`;
  $('c-msg').style.color = '#ef4444';
  $('c-next-game-btn').hidden = false;
  $('c-next-game-btn').textContent = 'حاول مرة تانية';
}

let moveBasket = (e) => {
  if (!catchIsActive) return;
  if (e.cancelable) e.preventDefault();
  let rect = $('catch-area').getBoundingClientRect();
  let clientX = e.touches ? e.touches[0].clientX : e.clientX;
  let x = clientX - rect.left;
  catchBasketX = Math.max(10, Math.min(90, (x / rect.width) * 100));
  $('catch-basket').style.left = catchBasketX + '%';
};
$('catch-area').addEventListener('touchmove', moveBasket, { passive: false });
$('catch-area').addEventListener('mousemove', moveBasket);

window.addEventListener('keydown', (e) => {
  if (!catchIsActive) return;
  if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') { catchKeys.left = true; e.preventDefault(); }
  if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') { catchKeys.right = true; e.preventDefault(); }
});
window.addEventListener('keyup', (e) => {
  if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') catchKeys.left = false;
  if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') catchKeys.right = false;
});
window.addEventListener('resize', () => {
  if (catchIsActive) {
    catchAreaW = $('catch-area').clientWidth || 360;
    catchAreaH = $('catch-area').clientHeight || 430;
  }
});

$('c-next-game-btn').onclick = () => {
  $('c-next-game-btn').hidden = true;
  $('btn-catch-game').click();
};

/* ==================================================
   Game 3: Quiz
================================================== */
let currentQuizAnswer = "";

$('btn-quiz-game').onclick = loadQuiz;
$('btn-next-quiz').onclick = loadQuiz;

function loadQuiz() {
  $('bottom-bar').hidden = true;
  $('games-tab').scrollIntoView({ behavior: 'smooth', block: 'start' });
  $('game-selector').hidden = true;
  $('game-board-wrap').hidden = true;
  $('catch-board-wrap').hidden = true;
  $('quiz-board-wrap').hidden = false;

  $('q-situation').textContent = 'جارٍ التحميل...';
  $('q-priest').textContent = '';
  $('q-choices').innerHTML = '';
  $('q-msg').textContent = '';
  $('btn-next-quiz').hidden = true;

  const currentPriestTxt = $('q-priest') ? $('q-priest').textContent : '';
  fetch(API, { method: 'POST', body: JSON.stringify({ action: 'getQuiz', last: currentPriestTxt }) })
    .then(r => r.json())
    .then(d => {
      if (d.error) {
        $('q-situation').textContent = 'تنبيه';
        $('q-priest').textContent = d.error;
        return;
      }

      $('q-situation').textContent = d.situation || 'اختبر معلوماتك';
      $('q-priest').textContent = d.priest;
      currentQuizAnswer = d.correctAnswer;

      d.choices.forEach(c => {
        const btn = document.createElement('button');
        btn.className = 'quiz-choice';
        btn.textContent = c;
        btn.onclick = () => checkQuizAnswer(btn, c);
        $('q-choices').appendChild(btn);
      });
    })
    .catch(() => {
      $('q-situation').textContent = 'خطأ في الاتصال بالانترنت';
    });
}

function checkQuizAnswer(btn, chosen) {
  Array.from($('q-choices').children).forEach(b => b.disabled = true);

  if (chosen === currentQuizAnswer) {
    btn.classList.add('correct');
    $('q-msg').textContent = 'إجابة صحيحة! برافو عليك';
    $('q-msg').style.color = '#10b981';
    playWinSound();
  } else {
    btn.classList.add('wrong');
    $('q-msg').textContent = 'للأسف إجابة خاطئة';
    $('q-msg').style.color = '#ef4444';

    Array.from($('q-choices').children).forEach(b => {
      if (b.textContent === currentQuizAnswer) b.classList.add('quiz-correct-ans');
    });
  }
  $('btn-next-quiz').hidden = false;
}

/* --- Challenge --- */
$('chal-trig').onclick = () => { $('chal-card').hidden = false; $('chal-trig').hidden = true; };
function renderChallengeData(d) {
  $('chal-content').hidden = true; $('chal-play').hidden = true; $('chal-msg').hidden = true;
  if (!d || d.error || !d.active) return;
  if (d.status === 'None' || d.status === 'Submitted' || d.status === 'Approved') {
    $('chal-content').hidden = false; $('chal-open').textContent = 'افتح الصندوق الآن!';
  } else if (d.status === 'Pending') {
    applyChalState(d);
  }
}
function loadChallenge(name) {
  $('chal-content').hidden = true; $('chal-play').hidden = true; $('chal-msg').hidden = true;
  fetch(API + '?action=getChallenge&name=' + encodeURIComponent(name)).then(r => r.json()).then(renderChallengeData);
}
function doRoll() {
  initAudio(); const btn = $('chal-reroll'); btn.disabled = true; $('chal-open').textContent = 'جارٍ تشغيل العجلة...';
  $('chal-content').hidden = true; $('chal-play').hidden = false; $('chal-actions').hidden = true; $('chal-pname').hidden = true; $('spinner-window').classList.remove('win'); document.querySelector('.chal-rew').style.opacity = '0';
  let pool = ['اسجدوا لله بخوف', 'أجيوس', 'طاي شوري', 'مرد الإنجيل']; if (linksMap && linksMap['مردات']) { const keys = Object.keys(linksMap['مردات']); if (keys.length > 0) pool = keys; }
  const track = $('spinner-track'); track.style.transition = 'none'; track.style.transform = 'translateY(0px)'; track.innerHTML = ''; track.classList.add('spinning');
  const spinCount = 50; for (let i = 0; i < spinCount; i++) { const div = document.createElement('div'); div.className = 'spinner-item'; div.textContent = pool[Math.floor(Math.random() * pool.length)]; track.appendChild(div); }
  $('spinner-window').hidden = false;
  let tickCount = 0; let tickInterval = setInterval(() => { if (tickCount < 15) { playTick(); tickCount++; } }, 120);
  fetch(API, { method: 'POST', body: JSON.stringify({ action: 'rollChallenge', name: $('name').value }) }).then(r => r.json()).then(d => {
    if (d.error) { clearInterval(tickInterval); alert(d.error); $('chal-open').textContent = 'افتح الصندوق الآن!'; $('chal-content').hidden = false; $('chal-play').hidden = true; btn.disabled = false; $('spinner-window').hidden = true; return; }
    const targetIndex = spinCount - 3; track.children[targetIndex].textContent = d.state.piece; void track.offsetWidth;
    track.style.transition = 'transform 3.5s cubic-bezier(0.1, 0.9, 0.2, 1.15)'; track.style.transform = `translateY(-${targetIndex * 70}px)`;
    setTimeout(() => { clearInterval(tickInterval); track.classList.remove('spinning'); $('spinner-window').classList.add('win'); track.children[targetIndex].style.color = '#fbbf24'; playWinSound(); setTimeout(() => { $('spinner-window').hidden = true; $('chal-pname').hidden = false; applyChalState(d.state, true); }, 1500); }, 3500);
  });
}
function applyChalState(d, fromSpin = false) {
  chalPiece = d.piece;
  const chalUrl = linksMap && linksMap['مردات'] && linksMap['مردات'][d.piece];
  $('chal-plink').hidden = !chalUrl;
  if (chalUrl) $('chal-plink').href = chalUrl;
  const pName = $('chal-pname'); pName.textContent = d.piece; $('chal-cval').textContent = d.coupons; const rem = 2 - d.rolls; $('chal-rem').textContent = rem; $('chal-reroll').disabled = (rem <= 0);
  $('chal-content').hidden = true; $('chal-play').hidden = false; if (!fromSpin) { $('spinner-window').hidden = true; pName.hidden = false; } $('chal-actions').hidden = false; document.querySelector('.chal-rew').style.transition = 'opacity 0.8s'; document.querySelector('.chal-rew').style.opacity = '1';
  if (fromSpin) { pName.style.color = '#fbbf24'; pName.style.transform = 'scale(1.15)'; pName.style.transition = 'all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275)'; setTimeout(() => { pName.style.transform = 'scale(1)'; }, 400); } else { pName.style.color = '#ffffff'; }
}
$('chal-open').onclick = () => doRoll(); $('chal-reroll').onclick = () => doRoll();
$('chal-rec-btn').onclick = () => { isChallengeRec = true; $('regular-inputs').hidden = true; $('chal-card').style.border = '2px solid #10b981'; say('تحدي المردات: ' + chalPiece, 'ok', 'اضغط على الميكروفون للتسجيل.'); };

/* --- History & Attendance --- */


function renderHistoryData(data) {
  $('history').hidden = false;
  $('history-list').replaceChildren();
  if (!data || !data.length) {
    const empty = document.createElement('div');
    empty.className = 'h-card'; empty.style.textAlign = 'center'; empty.style.opacity = '0.7';
    empty.textContent = 'لا يوجد سجل سابق';
    $('history-list').append(empty);
    return;
  }
  data.forEach(item => {
    const card = document.createElement('div'); card.className = 'h-card';
    let statusText = 'قيد المراجعة', statusClass = 's-pending';
    if (item.status === 'Approved') { statusText = 'مقبول'; statusClass = 's-approved'; }
    if (item.status === 'Rejected') {
      if (item.category === 'تحدي المردات') statusText = 'محاولة خاسرة';
      else if (item.category === 'مواجهة 1 ضد 1') statusText = 'لم يحالفك الفوز';
      else statusText = 'يحتاج إعادة';
      statusClass = 's-rejected';
    }
    const playBtn = item.url ? `<button class="mini-play" data-url="${item.url}">${iconPlay}</button>` : '';
    let html = `<div class="h-title"><div style="display: flex; align-items: center; gap: 6px;">${playBtn}<span>${item.category} - ${item.piece}</span></div><span class="${statusClass}">${statusText}</span></div>`;
    if (item.comment) html += `<div class="h-comment">تعليق: ${item.comment}</div>`;
    card.innerHTML = html; $('history-list').append(card);
  });
  staggerAnim($('history-list'), '.h-card');
}

function fetchHistory(name) {
  if (!name) { $('history').hidden = true; return; }
  $('history').hidden = false;
  $('history-list').innerHTML = '<div class="skel-row"></div><div class="skel-row"></div>';
  fetch(API + '?action=history&name=' + encodeURIComponent(name))
    .then(r => r.json())
    .then(h => {
      renderHistoryData(h);
      checkStatusChanges(name, h);
    });
}

function animateValue(obj, start, end, duration) {
  if (!obj) return;
  if (obj._animRafId) {
    window.cancelAnimationFrame(obj._animRafId);
    obj._animRafId = null;
  }
  const seq = (obj._animSeq || 0) + 1;
  obj._animSeq = seq;
  const from = (obj._animActive && Number.isFinite(Number(obj.textContent))) ? Number(obj.textContent) : start;
  if (from === end || duration <= 0) {
    obj._animActive = false;
    obj.textContent = end;
    return;
  }
  obj._animActive = true;
  let startTimestamp = null;
  const step = (timestamp) => {
    if (obj._animSeq !== seq) return;
    if (!startTimestamp) startTimestamp = timestamp;
    const progress = Math.min((timestamp - startTimestamp) / duration, 1);
    const easeOut = 1 - Math.pow(1 - progress, 3);
    obj.textContent = Math.round(easeOut * (end - from) + from);
    if (progress < 1) {
      obj._animRafId = window.requestAnimationFrame(step);
    } else {
      obj._animRafId = null;
      obj._animActive = false;
      obj.textContent = end;
    }
  };
  obj._animRafId = window.requestAnimationFrame(step);
}

function updateChart(records) {
  const chronological = [...records].reverse(), labels = chronological.map(r => r.date);
  const hasTasbeha = chronological.some(r => r.hasTasbeha);
  let vScore = 0, hScore = 0, lScore = 0, tScore = 0;
  const vData = [], hData = [], lData = [], tData = [];
  const step = (present, held) => held === false ? 0 : (present ? 1 : -1);
  chronological.forEach(r => {
    vScore += step(r.vespers, r.vespersHeld);
    hScore += step(r.hymns, r.hymnsHeld);
    lScore += step(r.liturgy, r.liturgyHeld);
    lData.push(lScore);
    hData.push(hScore + 0.15);
    vData.push(vScore - 0.15);
    if (hasTasbeha) {
      tScore += step(r.tasbeha, r.hasTasbeha ? r.tasbehaHeld : false);
      tData.push(tScore + 0.3);
    }
  });
  const datasets = [
    { label: 'قداس', data: lData, borderColor: '#3b82f6', backgroundColor: '#3b82f6', tension: 0.3, borderWidth: 2, pointRadius: 3, order: 4 },
    { label: 'ألحان', data: hData, borderColor: '#16a34a', backgroundColor: '#16a34a', tension: 0.3, borderWidth: 2, pointRadius: 3, borderDash: [8, 6], order: 3 },
    { label: 'عشية', data: vData, borderColor: '#d97706', backgroundColor: '#d97706', tension: 0.3, borderWidth: 2, pointRadius: 3, borderDash: [2, 4], order: 2 }
  ];
  if (hasTasbeha) {
    datasets.push({ label: 'تسبحة', data: tData, borderColor: '#8b5cf6', backgroundColor: '#8b5cf6', tension: 0.3, borderWidth: 2, pointRadius: 3, borderDash: [4, 4], order: 1 });
  }
  const ctx = document.getElementById('attendanceChart').getContext('2d');
  if (attChart) attChart.destroy();
  attChart = new Chart(ctx, { type: 'line', data: { labels: labels, datasets }, options: { responsive: true, plugins: { legend: { labels: { font: { family: 'Cairo' } } } }, scales: { y: { ticks: { stepSize: 1, precision: 0 } }, x: { ticks: { font: { size: 10, family: 'Cairo' } } } } } });
}

function renderAttendanceData(data) {
  $('attendance').hidden = false;
  $('attendance-list').replaceChildren();
  const records = (data && data.records) || [];
  const coupons = (data && data.coupons !== undefined) ? Number(data.coupons) : 0;
  $('coupons-box').classList.add('show');
  if (coupons > lastDisplayedCoupons && lastDisplayedCoupons > 0) {
    $('coupons-box').classList.remove('coupons-pulse');
    void $('coupons-box').offsetWidth;
    $('coupons-box').classList.add('coupons-pulse');
  }
  animateValue($('c-val'), lastDisplayedCoupons, coupons, lastDisplayedCoupons === 0 ? 1000 : 400);
  lastDisplayedCoupons = coupons;
  const tgBtn = $('btn-link-tg');
  if (tgBtn) {
    if (data && data.tgEnabled) {
      tgBtn.hidden = false;
      if (data.tgLinked) {
        tgBtn.innerHTML = `${SVG_ICONS.checkCircle} إشعارات تليجرام مفعّلة (إعادة ربط)`;
        tgBtn.style.background = 'linear-gradient(135deg, #10b981, #059669)';
      } else {
        tgBtn.innerHTML = `${SVG_ICONS.send} ربط إشعارات تليجرام`;
        tgBtn.style.background = 'linear-gradient(135deg, #0088cc, #229ED9)';
      }
    } else {
      tgBtn.hidden = true;
    }
  }
  if (!records.length) { $('graph-section').hidden = true; return; }
  $('graph-section').hidden = false;
  updateChart(records);
  records.forEach(item => {
    const card = document.createElement('div');
    card.className = 'att-card';
    const getTag = (eventName, isPresent, held) => {
      const cls = held === false ? 'att-na' : (isPresent ? 'att-yes' : 'att-no');
      return `<span class="att-tag ${cls}">${eventName}</span>`;
    };
    const tasbehaTag = item.hasTasbeha ? getTag('تسبحة', item.tasbeha, item.tasbehaHeld) : '';
    card.innerHTML = `<span class="att-date">${item.date}</span><div class="att-tags">${tasbehaTag}${getTag('عشية', item.vespers, item.vespersHeld)}${getTag('ألحان', item.hymns, item.hymnsHeld)}${getTag('قداس', item.liturgy, item.liturgyHeld)}</div>`;
    $('attendance-list').append(card);
  });
  staggerAnim($('attendance-list'), '.att-card');
}

function fetchAttendance(name) {
  if (!name) { $('attendance').hidden = true; $('coupons-box').classList.remove('show'); return; }
  $('attendance').hidden = false;
  $('attendance-list').innerHTML = '<div class="skel-row"></div><div class="skel-row"></div>';
  $('coupons-box').classList.remove('show');
  fetch(API + '?action=attendance&name=' + encodeURIComponent(name)).then(r => r.json()).then(renderAttendanceData);
}

function renderStudentAnnouncement(ann) {
  const box = $('student-announcement');
  if (!box) return;
  if (!ann || !ann.text) {
    box.hidden = true;
    return;
  }
  const dismissKey = 'ann_dismissed_' + currentCohort;
  let dismissedId = '';
  try { dismissedId = localStorage.getItem(dismissKey) || ''; } catch (e) {}
  if (String(ann.id) === dismissedId) {
    box.hidden = true;
    return;
  }
  $('student-ann-text').textContent = ann.text;
  box.hidden = false;
  if ($('btn-dismiss-ann')) {
    $('btn-dismiss-ann').onclick = () => {
      box.hidden = true;
      try { localStorage.setItem(dismissKey, String(ann.id)); } catch (e) {}
    };
  }
}

function fetchStudentBundle(name) {
  if (!name) return;
  const cacheKey = 'student_bundle_' + currentCohort + '_' + name;
  let hadCache = false;
  try {
    const cached = JSON.parse(localStorage.getItem(cacheKey));
    if (cached && cached.attendance) {
      hadCache = true;
      renderHistoryData(cached.history || []);
      renderAttendanceData(cached.attendance);
      if (cached.challenge) renderChallengeData(cached.challenge);
      renderStudentAnnouncement(cached.announcement);
    }
  } catch (e) {}

  if (!hadCache) {
    $('history').hidden = false;
    $('history-list').innerHTML = '<div class="skel-row"></div><div class="skel-row"></div>';
    $('attendance').hidden = false;
    $('attendance-list').innerHTML = '<div class="skel-row"></div><div class="skel-row"></div>';
    $('coupons-box').classList.remove('show');
  }

  fetch(API + '?action=studentBundle&name=' + encodeURIComponent(name) + '&t=' + Date.now(), { cache: 'no-store' })
    .then(r => r.json())
    .then(b => {
      if (!b || b.error) return;
      try { localStorage.setItem(cacheKey, JSON.stringify(b)); } catch (e) {}
      if ($('name').value !== name) return;
      renderHistoryData(b.history || []);
      renderAttendanceData(b.attendance || { records: [], coupons: 0 });
      if (b.challenge) renderChallengeData(b.challenge);
      renderStudentAnnouncement(b.announcement);
      checkStatusChanges(name, b.history || []);
      if (b.duelInbox) syncDuelInboxNotifs(name, b.duelInbox.incoming || []);
    })
    .catch(() => {});
}

let _lastSilentCouponSync = 0;
function refreshStudentCouponsSilently(force = false) {
  const n = $('name') && $('name').value;
  if (!n || !allNames.includes(n) || !$('login-screen').hidden || !$('admin-dashboard').hidden) return;
  const now = Date.now();
  if (!force && now - _lastSilentCouponSync < 8000) return;
  _lastSilentCouponSync = now;
  const cacheKey = 'student_bundle_' + currentCohort + '_' + n;
  fetch(API + '?action=attendance&silent=1&name=' + encodeURIComponent(n) + '&t=' + now, { cache: 'no-store' })
    .then(r => r.json())
    .then(att => {
      if (!att || att.error || $('name').value !== n) return;
      renderAttendanceData(att);
      try {
        const cached = JSON.parse(localStorage.getItem(cacheKey)) || {};
        cached.attendance = att;
        localStorage.setItem(cacheKey, JSON.stringify(cached));
      } catch (e) {}
    })
    .catch(() => {});
}

let currentPlayBtn = null; const sharedAudio = $('preview');
$('history-list').addEventListener('click', e => {
  const btn = e.target.closest('.mini-play'); if (!btn) return;
  const rawUrl = btn.dataset.url; const idMatch = rawUrl.match(/[-\w]{25,}/); if (!idMatch) return;
  if (currentPlayBtn === btn && !sharedAudio.paused) { sharedAudio.pause(); btn.innerHTML = iconPlay; return; }
  if (currentPlayBtn && currentPlayBtn !== btn) { currentPlayBtn.innerHTML = iconPlay; }
  currentPlayBtn = btn; btn.innerHTML = iconLoad;
  fetch(API + '?action=play&id=' + idMatch[0])
    .then(r => r.json())
    .then(d => {
      if (!d || !d.ok) throw new Error('play failed');
      sharedAudio.src = 'data:' + d.mime + ';base64,' + d.data;
      sharedAudio.load();
      return sharedAudio.play();
    })
    .then(() => { btn.innerHTML = iconPause; })
    .catch(() => { btn.innerHTML = iconPlay; });
  sharedAudio.onended = () => { btn.innerHTML = iconPlay; };
});

function launchConfetti() {
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9999;';
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const isXmas = document.documentElement.getAttribute('data-season') === 'christmas';
  const colors = isXmas
    ? ['#dc2626', '#16a34a', '#fbbf24', '#ffffff', '#b91c1c', '#22c55e']
    : ['#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#fde047'];
  const pieces = Array.from({ length: 85 }, () => ({
    x: canvas.width * (0.2 + Math.random() * 0.6), y: canvas.height * 0.35 + (Math.random() - 0.5) * 60,
    vx: (Math.random() - 0.5) * 14, vy: -6 - Math.random() * 10,
    size: 6 + Math.random() * 6, color: colors[Math.floor(Math.random() * colors.length)],
    rot: Math.random() * Math.PI * 2, vrot: (Math.random() - 0.5) * 0.25, life: 1
  }));
  function frame() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let alive = false;
    pieces.forEach(p => {
      if (p.life <= 0) return;
      alive = true;
      p.x += p.vx; p.y += p.vy; p.vy += 0.35; p.vx *= 0.99; p.rot += p.vrot; p.life -= 0.012;
      ctx.save(); ctx.globalAlpha = Math.max(0, p.life); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillStyle = p.color; ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6); ctx.restore();
    });
    if (alive) requestAnimationFrame(frame); else canvas.remove();
  }
  requestAnimationFrame(frame);
}

let deferredInstallPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  try { if (!localStorage.getItem('install_dismissed')) $('install-banner').hidden = false; } catch (err) { $('install-banner').hidden = false; }
});
$('btn-install-app').onclick = async () => {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  $('install-banner').hidden = true;
};
$('btn-dismiss-install').onclick = () => {
  $('install-banner').hidden = true;
  try { localStorage.setItem('install_dismissed', '1'); } catch (e) {}
};
window.addEventListener('appinstalled', () => { $('install-banner').hidden = true; deferredInstallPrompt = null; });

function updateMetaThemeColor() {
  const dark = document.documentElement.getAttribute('data-theme') === 'dark';
  const xmas = document.documentElement.getAttribute('data-season') === 'christmas';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) return;
  if (xmas) meta.setAttribute('content', dark ? '#05130e' : '#14532d');
  else meta.setAttribute('content', dark ? '#020b1c' : '#0f2d59');
}

function applyTheme(t) {
  const dark = t === 'dark';
  document.documentElement.setAttribute('data-theme', t);
  updateMetaThemeColor();
  const btn = $('theme-toggle');
  if (btn) btn.setAttribute('aria-label', dark ? 'التبديل للوضع الفاتح' : 'التبديل للوضع الداكن');
  if (typeof Chart !== 'undefined') {
    const text = dark ? '#cbd5e1' : '#475569';
    const grid = dark ? 'rgba(148,163,184,0.18)' : 'rgba(15,23,42,0.1)';
    Chart.defaults.color = text; Chart.defaults.borderColor = grid;
    if (attChart) {
      const o = attChart.options;
      o.plugins.legend.labels.color = text; o.scales.x.ticks.color = text; o.scales.y.ticks.color = text;
      o.scales.x.grid = { color: grid }; o.scales.y.grid = { color: grid }; attChart.update();
    }
  }
}
$('theme-toggle').onclick = () => {
  const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('theme', next); } catch (e) {}
  applyTheme(next);
};
applyTheme(document.documentElement.getAttribute('data-theme') || 'light');

try {
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => {
    let saved = null;
    try { saved = localStorage.getItem('theme'); } catch (_) {}
    if (!saved) applyTheme(e.matches ? 'dark' : 'light');
  });
} catch (e) {}

if ('serviceWorker' in navigator) window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {}); });
if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
  let swReloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!swReloading) { swReloading = true; location.reload(); }
  });
}
/* ==================================================
   Seasonal Theme (Christmas) + Snowfall + Global Sync
================================================== */
let snowRaf = null;
let snowFlakes = [];

function startSnow() {
  const canvas = $('snow-canvas');
  if (!canvas || snowRaf) return;
  const ctx = canvas.getContext('2d');

  const resize = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  };
  resize();
  window.addEventListener('resize', resize);
  canvas._onResize = resize;

  const count = Math.min(48, Math.max(24, Math.floor(window.innerWidth / 24)));
  snowFlakes = Array.from({ length: count }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    r: 1.5 + Math.random() * 2.6,
    vy: 0.45 + Math.random() * 0.9,
    vx: (Math.random() - 0.5) * 0.4,
    phase: Math.random() * Math.PI * 2,
    alpha: 0.35 + Math.random() * 0.5
  }));

  const draw = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    ctx.fillStyle = isDark ? '#ffffff' : '#cbd5e1';

    for (let i = 0; i < snowFlakes.length; i++) {
      const f = snowFlakes[i];
      f.phase += 0.015;
      f.y += f.vy;
      f.x += f.vx + Math.sin(f.phase) * 0.35;

      if (f.y > canvas.height + 6) {
        f.y = -6;
        f.x = Math.random() * canvas.width;
      }
      if (f.x > canvas.width + 6) f.x = -6;
      if (f.x < -6) f.x = canvas.width + 6;

      ctx.globalAlpha = f.alpha;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    snowRaf = requestAnimationFrame(draw);
  };
  snowRaf = requestAnimationFrame(draw);
}

function stopSnow() {
  if (snowRaf) {
    cancelAnimationFrame(snowRaf);
    snowRaf = null;
  }
  const canvas = $('snow-canvas');
  if (canvas) {
    if (canvas._onResize) window.removeEventListener('resize', canvas._onResize);
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
}

function applySeason(season) {
  const isXmas = season === 'christmas';
  if (isXmas) {
    document.documentElement.setAttribute('data-season', 'christmas');
    startSnow();
  } else {
    document.documentElement.removeAttribute('data-season');
    stopSnow();
  }
  try { localStorage.setItem('season_theme', isXmas ? 'christmas' : 'default'); } catch (e) {}
  updateMetaThemeColor();
  const lbl = $('season-status-lbl');
  if (lbl) lbl.textContent = isXmas ? 'ثيم الكريسماس' : 'التصميم العادي';
}

applySeason(document.documentElement.getAttribute('data-season') === 'christmas' ? 'christmas' : 'default');

fetch(API + '?action=getSeason&t=' + Date.now())
  .then(r => r.json())
  .then(d => { if (d && d.ok && d.season) applySeason(d.season); })
  .catch(() => {});

/* ==================================================
   Admin Dashboard (Review + Students + Attendance + Pieces + Curriculum)
================================================== */
let adminPinCache = '';
let adminStudents = [];
let adminPendingItems = [];
let adminDuelsItems = [];
let adminCompletedNames = [];
let adminSortBy = 'name';
let adminAuditSortBy = 'time';
let adminCurrentStudent = '';
const ATT_QUEUE_KEY = 'admin_att_queue_v1';
let attQueueSyncing = false;

let adminTgLinked = false;

function updateAdminTgBtn(enabled, linked) {
  const btn = $('btn-admin-tg');
  if (!btn) return;
  adminTgLinked = Boolean(linked);
  btn.hidden = !enabled;
  if (adminTgLinked) {
    btn.innerHTML = `${SVG_ICONS.checkCircle} إشعاراتي`;
    btn.style.color = '#10b981';
  } else {
    btn.innerHTML = `${SVG_ICONS.send} إشعاراتي`;
    btn.style.color = '';
  }
}

if ($('btn-admin-tg')) {
  $('btn-admin-tg').onclick = async () => {
    const btn = $('btn-admin-tg');
    if (adminTgLinked) {
      const unlink = await showConfirmModal(
        'إشعارات تليجرام',
        'إشعاراتك مفعّلة حالياً. هل تريد إيقاف الإشعارات الخاصة؟',
        'إيقاف الإشعارات'
      );
      if (!unlink) return;
      btn.disabled = true;
      fetch(API, { method: 'POST', body: JSON.stringify({ action: 'adminUnlinkTg', pin: adminPinCache }) })
        .then(r => r.json())
        .then(d => {
          btn.disabled = false;
          if (d.ok) { updateAdminTgBtn(true, false); alert('تم إيقاف إشعارات تليجرام'); }
        })
        .catch(() => { btn.disabled = false; });
      return;
    }

    btn.disabled = true;
    fetch(API, { method: 'POST', body: JSON.stringify({ action: 'adminGetTgLink', pin: adminPinCache }) })
      .then(r => r.json())
      .then(d => {
        btn.disabled = false;
        if (!d.ok || !d.url) { alert(d.error || 'تعذر إنشاء الرابط'); return; }
        const w = window.open(d.url, '_blank');
        if (!w) window.location.href = d.url;
      })
      .catch(() => { btn.disabled = false; alert('خطأ في الاتصال بالانترنت'); });
  };
}

function saveAdminCache(adminName) {
  try {
    localStorage.setItem('admin_bundle_v1_' + currentCohort, JSON.stringify({
      adminName: adminName || $('admin-name-lbl').textContent || '',
      adminTgLinked,
      tgEnabled: $('btn-admin-tg') ? !$('btn-admin-tg').hidden : false,
      cohort: currentCohort,
      canSwitchCohort: $('admin-cohort-bar') ? !$('admin-cohort-bar').hidden : false,
      students: adminStudents,
      pending: adminPendingItems,
      completed: adminCompletedNames
    }));
  } catch (e) {}
}

function applyCohortsList(list) {
  if (!Array.isArray(list) || !list.length) return;
  COHORTS_LIST = list;
  try { localStorage.setItem('cohorts_list_v1', JSON.stringify(list)); } catch (e) {}
  ['cohort-select', 'admin-cohort-select'].forEach(id => {
    const sel = $(id);
    if (!sel) return;
    sel.replaceChildren(...list.map(c => new Option(c.label, c.key)));
    if (list.some(c => c.key === currentCohort)) sel.value = currentCohort;
  });
  syncCustomSelect('cohort-select');
  syncCustomSelect('admin-cohort-select');
  if (isPublicLibraryMode && $('lib-pub-cohort')) {
    $('lib-pub-cohort').textContent = `دفعة ${getCohortLabel(currentCohort)}`;
  }
}

function applyAdminBundle(d, switchTabDefault = false) {
  if (d.cohorts && d.cohorts.length) applyCohortsList(d.cohorts);
  if (d.cohort && d.cohort !== currentCohort) {
    setCohortUI(d.cohort);
    refreshLists().catch(() => {});
    loadLinksForCohort();
  }
  if ($('admin-cohort-bar')) {
    $('admin-cohort-bar').hidden = !d.canSwitchCohort;
    if ($('admin-cohort-select')) {
    $('admin-cohort-select').value = currentCohort;
    syncCustomSelect('admin-cohort-select');
  }
  }
  if ($('btn-open-admin-season')) {
    $('btn-open-admin-season').hidden = !d.canSwitchCohort;
  }
  if ($('stats-scope-wrap')) {
    $('stats-scope-wrap').hidden = !d.canSwitchCohort;
  }
  $('admin-name-lbl').textContent = d.adminName || '';
  if (d.attCoupons) {
    adminAttCoupons = d.attCoupons;
    syncQrSessionLabels();
  }
  if (d.tgEnabled !== undefined) updateAdminTgBtn(d.tgEnabled, d.adminTgLinked);
  if (d.avatarsMap) avatarsMap = Object.assign({}, avatarsMap, d.avatarsMap);
  adminStudents = d.students || [];
  adminPendingItems = d.pending || [];
  adminCompletedNames = d.completed || [];
  adminAnnouncement = d.announcement || null;
  if ($('btn-open-admin-ann')) {
    $('btn-open-admin-ann').style.borderColor = adminAnnouncement ? 'rgba(245, 158, 11, 0.7)' : '';
  }

  $('login-screen').hidden = true;
  $('login-step-admin').hidden = true;
  $('login-step-name').hidden = false;
  $('admin-dashboard').hidden = false;
  $('admin-bottom-bar').hidden = false;

  renderAdminList();
  renderAdminAudit();
  renderAdminDone(adminCompletedNames);
  updateAdminOfflineBar();

  if (switchTabDefault) {
    showAdminStudentsSubView('list');
    $('admin-search').value = '';
    switchAdminTab('audit');
  }
}

$('btn-admin-entry').onclick = () => {
  $('login-step-name').hidden = true;
  $('login-step-admin').hidden = false;
  $('admin-pin-input').value = '';
  $('admin-pin-error').textContent = '';
  $('admin-pin-input').focus();
};

$('admin-pin-back').onclick = () => {
  $('login-step-admin').hidden = true;
  $('login-step-name').hidden = false;
};

$('admin-pin-input').addEventListener('keydown', e => {
  if (e.key === 'Enter') { e.preventDefault(); $('admin-pin-submit').click(); }
});

function loginAsAdmin(pin, isAuto = false) {
  let shownFromCache = false;
  if (isAuto) {
    try {
      const cached = JSON.parse(localStorage.getItem('admin_bundle_v1_' + currentCohort));
      if (cached && Array.isArray(cached.students)) {
        adminPinCache = pin;
        applyAdminBundle(cached, true);
        shownFromCache = true;
      }
    } catch (e) {}
  } else {
    $('admin-pin-submit').disabled = true;
    $('admin-pin-submit').textContent = 'جارٍ التحميل...';
    $('admin-pin-error').textContent = '';
  }

  fetch(API, { method: 'POST', body: JSON.stringify({ action: 'adminOverview', pin }) })
    .then(r => r.json())
    .then(d => {
      if (!isAuto) {
        $('admin-pin-submit').disabled = false;
        $('admin-pin-submit').textContent = 'دخول للوحة المتابعة';
      }
      if (!d.ok) {
        if (isAuto) {
          try {
            localStorage.removeItem('saved_admin_pin');
            localStorage.removeItem('admin_bundle_v1_' + currentCohort);
          } catch (e) {}
          $('admin-dashboard').hidden = true;
          $('admin-bottom-bar').hidden = true;
          $('login-screen').hidden = false;
        } else {
          $('admin-pin-error').textContent = d.error || 'كلمة السر غير صحيحة';
        }
        return;
      }
      try { localStorage.setItem('saved_admin_pin', pin); } catch (e) {}
      adminPinCache = pin;
      applyAdminBundle(d, !shownFromCache);
      loadAdminDuels();
      saveAdminCache(d.adminName);
      populateQrDates();
      if (navigator.onLine) { flushQrQueue(); flushAttQueue(); }
      
    })
    .catch(() => {
      if (!isAuto) {
        $('admin-pin-submit').disabled = false;
        $('admin-pin-submit').textContent = 'دخول للوحة المتابعة';
        $('admin-pin-error').textContent = 'خطأ في الاتصال بالانترنت';
      } else if (!shownFromCache) {
        $('login-screen').hidden = false;
      }
    });
}

$('admin-pin-submit').onclick = () => {
  const pin = String($('admin-pin-input').value || '')
    .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).trim();
  if (!pin) { $('admin-pin-error').textContent = 'اكتب كلمة السر'; return; }
  loginAsAdmin(pin, false);
};

document.querySelectorAll('.btn-admin-exit-all').forEach(btn => {
  btn.onclick = () => {
    closeSideDrawer();
    try {
      localStorage.removeItem('saved_admin_pin');
      localStorage.removeItem('admin_bundle_v1_' + currentCohort);
    } catch (e) {}
    adminPinCache = '';
    adminCurrLoaded = false;
    $('admin-change-pin-box').hidden = true;
    $('admin-season-box').hidden = true;
    $('admin-dashboard').hidden = true;
    $('admin-bottom-bar').hidden = true;
    $('login-screen').hidden = false;
  };
});



/* --- Admin Cohort Announcement Controls --- */
let adminAnnouncement = null;

if ($('btn-open-admin-ann')) {
  $('btn-open-admin-ann').onclick = () => {
    $('admin-change-pin-box').hidden = true;
    $('admin-season-box').hidden = true;
    $('admin-ann-msg').textContent = '';
    $('admin-ann-input').value = (adminAnnouncement && adminAnnouncement.text) || '';
    $('admin-ann-tg').checked = false;
    $('btn-clear-ann').hidden = !(adminAnnouncement && adminAnnouncement.text);
    $('admin-ann-box').hidden = !$('admin-ann-box').hidden;
    if (!$('admin-ann-box').hidden) {
      $('admin-ann-box').classList.remove('ui-anim-box');
      void $('admin-ann-box').offsetWidth;
      $('admin-ann-box').classList.add('ui-anim-box');
      $('admin-ann-input').focus();
    }
  };
}
if ($('btn-cancel-ann')) $('btn-cancel-ann').onclick = () => { $('admin-ann-box').hidden = true; };

if ($('btn-save-ann')) {
  $('btn-save-ann').onclick = () => {
    const text = $('admin-ann-input').value.trim();
    const sendTelegram = $('admin-ann-tg').checked;
    $('admin-ann-msg').textContent = '';
    if (!text) { $('admin-ann-msg').textContent = 'اكتب نص الإعلان أولاً'; $('admin-ann-input').focus(); return; }
    const btn = $('btn-save-ann');
    btn.disabled = true;
    btn.textContent = sendTelegram ? 'جارٍ النشر والإرسال...' : 'جارٍ النشر...';
    fetch(API, { method: 'POST', body: JSON.stringify({ action: 'adminSetAnnouncement', pin: adminPinCache, text, sendTelegram }) })
      .then(r => r.json())
      .then(d => {
        btn.disabled = false;
        btn.textContent = 'نشر الإعلان';
        if (!d.ok) { $('admin-ann-msg').textContent = d.error || 'تعذر الحفظ'; return; }
        adminAnnouncement = d.announcement;
        $('btn-clear-ann').hidden = !adminAnnouncement;
        if ($('btn-open-admin-ann')) $('btn-open-admin-ann').style.borderColor = 'rgba(245, 158, 11, 0.7)';
        $('admin-ann-box').hidden = true;
        alert(sendTelegram ? `تم نشر الإعلان وإرساله لـ ${d.tgSent || 0} شماس على تليجرام` : 'تم نشر الإعلان بنجاح');
      })
      .catch(() => {
        btn.disabled = false;
        btn.textContent = 'نشر الإعلان';
        $('admin-ann-msg').textContent = 'خطأ في الاتصال بالانترنت';
      });
  };
}

if ($('btn-clear-ann')) {
  $('btn-clear-ann').onclick = async () => {
    const ok = await showConfirmModal('حذف الإعلان', 'هل أنت متأكد من حذف الإعلان المثبت حالياً؟', 'حذف');
    if (!ok) return;
    const btn = $('btn-clear-ann');
    btn.disabled = true;
    fetch(API, { method: 'POST', body: JSON.stringify({ action: 'adminSetAnnouncement', pin: adminPinCache, text: '' }) })
      .then(r => r.json())
      .then(d => {
        btn.disabled = false;
        if (!d.ok) { alert(d.error || 'تعذر الحذف'); return; }
        adminAnnouncement = null;
        $('admin-ann-input').value = '';
        btn.hidden = true;
        if ($('btn-open-admin-ann')) $('btn-open-admin-ann').style.borderColor = '';
        $('admin-ann-box').hidden = true;
        alert('تم حذف الإعلان');
      })
      .catch(() => { btn.disabled = false; alert('خطأ في الاتصال بالانترنت'); });
  };
}

/* --- Superadmin Seasonal Theme Controls (Direct Options) --- */
function syncSeasonOptionBtns() {
  const cur = document.documentElement.getAttribute('data-season') === 'christmas' ? 'christmas' : 'default';
  $('season-status-lbl').textContent = cur === 'christmas' ? 'ثيم الكريسماس' : 'التصميم العادي';
  document.querySelectorAll('#season-options-switch .cat-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.seasonOpt === cur);
  });
}

$('btn-open-admin-season').onclick = () => {
  $('admin-change-pin-box').hidden = true;
  $('admin-season-msg').textContent = '';
  syncSeasonOptionBtns();
  $('admin-season-box').hidden = !$('admin-season-box').hidden;
  if (!$('admin-season-box').hidden) { $('admin-season-box').classList.remove('ui-anim-box'); void $('admin-season-box').offsetWidth; $('admin-season-box').classList.add('ui-anim-box'); }
};

$('btn-cancel-season').onclick = () => { $('admin-season-box').hidden = true; };

document.querySelectorAll('#season-options-switch .cat-btn').forEach(btn => {
  btn.onclick = () => {
    const next = btn.dataset.seasonOpt;
    $('admin-season-msg').textContent = '';
    const allBtns = document.querySelectorAll('#season-options-switch .cat-btn');
    allBtns.forEach(b => b.disabled = true);

    fetch(API, { method: 'POST', body: JSON.stringify({ action: 'setSeason', pin: adminPinCache, season: next }) })
      .then(r => r.json())
      .then(d => {
        allBtns.forEach(b => b.disabled = false);
        if (!d.ok) { $('admin-season-msg').textContent = d.error || 'غير مصرح'; return; }
        applySeason(d.season);
        syncSeasonOptionBtns();
        if (d.season === 'christmas') launchConfetti();
      })
      .catch(() => {
        allBtns.forEach(b => b.disabled = false);
        $('admin-season-msg').textContent = 'خطأ في الاتصال بالانترنت';
      });
  };
});

function showAdminStudentsSubView(view) {
  $('admin-list-view').hidden = (view !== 'list');
  $('admin-detail-view').hidden = (view !== 'detail');
}

function showAdminAttSubView(view) {
  $('admin-att-dates-view').hidden = (view !== 'dates');
  $('admin-att-day-view').hidden = (view !== 'day');
}

function getChallengeStatusBadge(s) {
  if (s.progress < 100) return '';
  if (s.chalStatus === 'Pending' && s.chalActivePiece) {
    return `<span class="a-badge a-purple">${SVG_ICONS.dice} جاري: ${s.chalActivePiece}</span>`;
  }
  if ((s.chalPending || 0) > 0) {
    return `<span class="a-badge a-gold">${SVG_ICONS.dice} قيد المراجعة (${s.chalPending})</span>`;
  }
  if ((s.chalDone || 0) > 0 && (s.chalRem || 0) === 0) {
    return `<span class="a-badge a-prog">${SVG_ICONS.dice} أتم التحدي</span>`;
  }
  if ((s.chalDone || 0) > 0) {
    return `<span class="a-badge a-ok">${SVG_ICONS.dice} ${s.chalDone} / متبقي ${s.chalRem}</span>`;
  }
  return `<span class="a-badge a-ok">${SVG_ICONS.dice} لم يبدأ التحدي</span>`;
}

$('admin-search').addEventListener('input', () => {
  if ($('btn-admin-search-clear')) $('btn-admin-search-clear').hidden = !$('admin-search').value;
  renderAdminList();
});
if ($('btn-admin-search-clear')) {
  $('btn-admin-search-clear').onclick = () => {
    $('admin-search').value = '';
    $('btn-admin-search-clear').hidden = true;
    renderAdminList();
    $('admin-search').focus();
  };
}
document.querySelectorAll('.admin-sort-btn[data-sort]').forEach(btn => {
  btn.onclick = () => {
    adminSortBy = btn.dataset.sort;
    document.querySelectorAll('.admin-sort-btn[data-sort]').forEach(b => b.classList.toggle('active', b === btn));
    renderAdminList();
  };
});

function renderAdminList() {
  const q = norm($('admin-search').value);
  const words = q.split(' ').filter(Boolean);
  let list = adminStudents.filter(s => {
    if (!q) return true;
    const n = norm(s.name);
    if (n.includes(q)) return true;
    return words.every(w => n.split(' ').some(part => part.startsWith(w)));
  });

  if (adminSortBy === 'name') list.sort((a, b) => a.name.localeCompare(b.name, 'ar'));
  else if (adminSortBy === 'coupons') list.sort((a, b) => b.coupons - a.coupons);
  else if (adminSortBy === 'progress') {
    list.sort((a, b) => (a.remMarad + a.remAlhan) - (b.remMarad + b.remAlhan) || b.progress - a.progress);
  }

  $('admin-count').textContent = list.length;
  const wrap = $('admin-students-list');
  const fragment = document.createDocumentFragment();

  const keepHiddenName = (
    _drawerTargetEl === $('admin-detail-view') &&
    $('side-drawer') && !$('side-drawer').hidden &&
    !$('side-drawer').classList.contains('is-closing') &&
    adminCurrentStudent
  ) ? adminCurrentStudent : '';
  if (keepHiddenName) _hiddenAdminStudentSources = [];

  list.forEach(s => {
    const card = document.createElement('div');
    card.className = 'admin-student-card' + (s.enteredAltar ? ' has-altar' : '');
    const totalRem = s.remMarad + s.remAlhan;
    const totalGame = (s.gameDone ?? 0) + (s.gameRem ?? 0);
    const chalBadge = getChallengeStatusBadge(s);
    const hasTg = Boolean(s.tgLinked ?? s.hasTg);
    const statusIcons = `${s.enteredAltar ? `<span class="a-badge a-altar a-icon-only" title="دخل الهيكل">${SVG_ICONS.crown}</span>` : ''}${s.hasPin ? `<span class="a-badge a-ok a-icon-only" title="محمي برقم سري">${SVG_ICONS.lock}</span>` : ''}${hasTg ? `<span class="a-badge a-tg a-icon-only" title="مفعّل إشعارات تليجرام">${SVG_ICONS.telegram}</span>` : ''}`;
    card.innerHTML = `
      <div class="stu-card-bar">
        <div class="stu-card-icons">${statusIcons}</div>
        <span class="a-badge a-gold stu-card-coupons">${SVG_ICONS.ticket} ${s.coupons}</span>
      </div>
      <div class="admin-st-name">
        ${avatarImgHtml(s.name, 'avatar-sm')}
        <span>${s.name}</span>
      </div>
      <div class="admin-st-badges">
        <span class="a-badge a-prog">مردات ${s.progress}%</span>
        <span class="a-badge ${totalRem ? 'a-rem' : 'a-ok'}">${totalRem ? `${s.remMarad} مرد · ${s.remAlhan} لحن` : 'مخلّص كله'}</span>
        <span class="a-badge a-ok">${SVG_ICONS.puzzle} ${s.gameDone ?? 0}${totalGame ? '/' + totalGame : ''}</span>
        ${chalBadge}
      </div>
    `;
    if (keepHiddenName && s.name === keepHiddenName) {
      const av = card.querySelector('.admin-st-name .avatar-sm');
      const nm = card.querySelector('.admin-st-name span');
      [av, nm].forEach(el => {
        if (el) {
          el.style.visibility = 'hidden';
          _hiddenAdminStudentSources.push(el);
        }
      });
    }
    card.onclick = () => openAdminStudent(s, card);
    fragment.appendChild(card);
  });
  wrap.replaceChildren(fragment);
  staggerAnim(wrap, '.admin-student-card', 20, 180);
}

function renderAdminTgStatus(linked) {
  const el = $('ad-tg-status');
  if (!el) return;
  if (linked === undefined || linked === null) {
    el.hidden = true;
    el.replaceChildren();
    return;
  }
  el.hidden = false;
  el.className = linked ? 'a-badge a-tg' : 'a-badge a-muted';
  el.innerHTML = linked
    ? `${SVG_ICONS.telegram} تليجرام`
    : `${SVG_ICONS.telegram} بدون تليجرام`;
}

function renderAdminStudentDetails(data) {
  if (data && data.attendance && data.attendance.tgLinked !== undefined) {
    const linked = Boolean(data.attendance.tgLinked);
    renderAdminTgStatus(linked);
    const st = adminStudents.find(x => x.name === adminCurrentStudent);
    if (st && st.tgLinked !== linked) {
      st.tgLinked = linked;
      saveAdminCache();
      if (!_adminStudentMotionNodes.length) renderAdminList();
    }
  }
  const records = (data.attendance && data.attendance.records) || [];
  const attEl = $('ad-att-list');
  if (!records.length) {
    attEl.textContent = 'لا يوجد سجل حضور';
  } else {
    const frag = document.createDocumentFragment();
    records.forEach(item => {
      const card = document.createElement('div');
      card.className = 'att-card';
      const tag = (lbl, ok, held) => `<span class="att-tag ${held === false ? 'att-na' : (ok ? 'att-yes' : 'att-no')}">${lbl}</span>`;
      const tasbehaTag = item.hasTasbeha ? tag('تسبحة', item.tasbeha, item.tasbehaHeld) : '';
      card.innerHTML = `<span class="att-date">${item.date}</span><div class="att-tags">${tasbehaTag}${tag('عشية', item.vespers, item.vespersHeld)}${tag('ألحان', item.hymns, item.hymnsHeld)}${tag('قداس', item.liturgy, item.liturgyHeld)}</div>`;
      frag.appendChild(card);
    });
    attEl.replaceChildren(frag);
  }

  const hist = data.history || [];
  const histEl = $('ad-hist-list');
  if (!hist.length) {
    histEl.textContent = 'لا يوجد سجل تسميع';
  } else {
    const frag = document.createDocumentFragment();
    hist.forEach(item => {
      const card = document.createElement('div');
      card.className = 'h-card';
      let st = 'قيد المراجعة', cls = 's-pending';
      if (item.status === 'Approved') { st = 'مقبول'; cls = 's-approved'; }
      if (item.status === 'Rejected') { st = 'يحتاج إعادة'; cls = 's-rejected'; }
      const playBtn = item.url ? `<button class="mini-play" data-url="${item.url}">${iconPlay}</button>` : '';
      card.innerHTML = `<div class="h-title"><div style="display:flex;align-items:center;gap:6px;">${playBtn}<span>${item.category} - ${item.piece}</span></div><span class="${cls}">${st}</span></div>` +
        (item.comment ? `<div class="h-comment">تعليق: ${item.comment}</div>` : '');
      frag.appendChild(card);
    });
    histEl.replaceChildren(frag);
  }
}

function renderAdminCouponLogs(data) {
  let adCBox = $('ad-coupon-logs-sec');
  if (!adCBox) {
    adCBox = document.createElement('div');
    adCBox.id = 'ad-coupon-logs-sec';
    adCBox.className = 'admin-subsec';
    adCBox.innerHTML = `
      <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:8px;">
        <h4 style="margin:0;">تفاصيل وسجل الكوبونات</h4>
        <button type="button" id="btn-ad-toggle-clogs" class="switch-user-btn" style="padding:3px 10px; font-size:11.5px;">عرض السجل</button>
      </div>
      <div id="ad-coupon-chips" class="admin-st-badges"></div>
      <div id="ad-coupon-list" hidden style="max-height:200px; overflow-y:auto; margin-top:8px; padding-top:8px; border-top:1px dashed var(--line);"></div>
    `;
    $('ad-att-list').closest('.admin-subsec').insertAdjacentElement('beforebegin', adCBox);
  }

  const sum = (data && data.summary) || {};
  const cats = [
    { k: 'attendance', lbl: 'الحضور', cls: 'a-ok' },
    { k: 'recitation', lbl: 'التسميع', cls: 'a-prog' },
    { k: 'challenge', lbl: 'التحدي', cls: 'a-purple' },
    { k: 'game', lbl: 'الألعاب', cls: 'a-gold' },
    { k: 'duel', lbl: 'المواجهات', cls: 'a-gold' },
    { k: 'manual', lbl: 'تعديل يدوي', cls: 'a-rem' }
  ];
  const chips = $('ad-coupon-chips');
  chips.replaceChildren();
  cats.forEach(c => {
    const v = Number(sum[c.k]) || 0;
    if (v === 0 && (c.k === 'manual' || c.k === 'duel')) return;
    const sp = document.createElement('span');
    sp.className = `a-badge ${c.cls}`;
    sp.textContent = `${c.lbl}: ${v > 0 ? '+' + v : v}`;
    chips.appendChild(sp);
  });

  const listEl = $('ad-coupon-list');
  const items = (data && data.items) || [];
  let listRendered = false;

  const renderLogItems = () => {
    if (listRendered) return;
    listRendered = true;
    if (!items.length) {
      listEl.innerHTML = '<div style="text-align:center;opacity:0.65;font-size:12.5px;padding:8px 0;">لا يوجد سجل عمليات بعد</div>';
      return;
    }
    const frag = document.createDocumentFragment();
    items.forEach(it => {
      const row = document.createElement('div');
      row.className = 'att-card';
      row.style.padding = '7px 2px';
      const pos = it.delta >= 0;
      const badge = `<span class="a-badge ${pos ? 'a-prog' : 'a-rem'}" dir="ltr">${pos ? '+' + it.delta : it.delta}</span>`;
      const tm = it.time ? `<div style="font-size:10.5px;opacity:0.65;">${it.time}</div>` : '';
      row.innerHTML = `<div style="min-width:0;"><div style="font-weight:700;font-size:12.5px;">${it.note || it.source}</div>${tm}</div>${badge}`;
      frag.appendChild(row);
    });
    listEl.replaceChildren(frag);
  };

  if (!listEl.hidden) renderLogItems();
  else listEl.replaceChildren();

  const tBtn = $('btn-ad-toggle-clogs');
  tBtn.onclick = () => {
    const show = listEl.hidden;
    if (show) renderLogItems();
    listEl.hidden = !show;
    tBtn.textContent = show ? 'إخفاء السجل' : 'عرض السجل';
  };
}

function loadAdminCouponLogs(name) {
  const cKey = 'admin_clogs_' + currentCohort + '_' + name;
  try {
    const cached = JSON.parse(localStorage.getItem(cKey));
    if (cached && cached.summary) renderAdminCouponLogs(cached);
  } catch (e) {}

  fetch(API, { method: 'POST', body: JSON.stringify({ action: 'adminCouponLogs', pin: adminPinCache, name }) })
    .then(r => r.json())
    .then(d => {
      if (!d || !d.ok) return;
      try { localStorage.setItem(cKey, JSON.stringify(d)); } catch (e) {}
      if (adminCurrentStudent !== name) return;
      renderAdminCouponLogs(d);
    })
    .catch(() => {});
}

let _adminStudentOpenSeq = 0;
let _adminStudentMotionNodes = [];
let _hiddenAdminStudentSources = [];

function _restoreAdminStudentSources(fade = false) {
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  _hiddenAdminStudentSources.forEach(el => {
    if (!el) return;
    el.style.visibility = '';
    if (fade && !reducedMotion && el.isConnected && typeof el.animate === 'function') {
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
    }
  });
  _hiddenAdminStudentSources = [];
}

function _clearAdminStudentMotion() {
  if ($('btn-admin-change-avatar')) $('btn-admin-change-avatar').classList.remove('is-entering');
  _adminStudentMotionNodes.forEach(node => {
    try { node.getAnimations().forEach(animation => animation.cancel()); } catch (e) {}
    if (node._restoreTargets) {
      node._restoreTargets.forEach(target => { target.style.visibility = ''; });
    }
    node.remove();
  });
  _adminStudentMotionNodes = [];
}

function openAdminStudent(s, sourceCard, fromTransition = false) {
  if (!fromTransition && sourceCard) {
    const sourceAvatar = sourceCard.querySelector('.admin-st-name .avatar-sm');
    const sourceName = sourceCard.querySelector('.admin-st-name span');

    if (sourceAvatar && sourceName) {
      _clearAdminStudentMotion();
      _restoreAdminStudentSources(false);
      const drawer = $('side-drawer');
      const backdrop = $('side-drawer-backdrop');

      // Prepare the destination content first, without starting the drawer motion.
      openAdminStudent(s, sourceCard, true);
      if ($('btn-admin-change-avatar')) $('btn-admin-change-avatar').classList.add('is-entering');
      const seq = ++_adminStudentOpenSeq;

      if (backdrop) {
        backdrop.hidden = false;
        requestAnimationFrame(() => backdrop.classList.add('open'));
      }
      if (drawer) {
        drawer.hidden = false;
        drawer.classList.remove('open', 'is-closing');
        drawer.setAttribute('aria-hidden', 'false');
      }

      // Let the backdrop blur render before moving the sheet.
      window.setTimeout(() => {
        if (seq !== _adminStudentOpenSeq || !_drawerTargetEl || !drawer) return;

        const destAvatar = $('ad-avatar');
        const destName = $('ad-name');
        if (!destAvatar || !destName) {
          drawer.classList.add('open');
          return;
        }

        const pairs = [
          [sourceAvatar, destAvatar],
          [sourceName, destName]
        ];
        const clones = [];

        // Measure the destination while the sheet is closed, then subtract
        // the drawer's closed translate offset to get its final on-screen position.
        const drawerRect = drawer.getBoundingClientRect();
        const isMobile = window.matchMedia('(max-width: 640px)').matches;
        const drawerTransform = getComputedStyle(drawer).transform;
        let offsetX = isMobile ? 0 : -drawerRect.width;
        let offsetY = isMobile ? drawerRect.height : 0;
        if (drawerTransform === 'none') {
          offsetX = 0;
          offsetY = 0;
        } else if (drawerTransform && typeof DOMMatrixReadOnly === 'function') {
          const matrix = new DOMMatrixReadOnly(drawerTransform);
          offsetX = matrix.m41;
          offsetY = matrix.m42;
        }

        pairs.forEach(([source, destination]) => {
          const from = source.getBoundingClientRect();
          const to = destination.getBoundingClientRect();
          if (!from.width || !from.height || !to.width || !to.height) return;

          const endX = to.left - offsetX;
          const endY = to.top - offsetY;
          const endRight = to.right - offsetX;

          const clone = destination.cloneNode(true);
          clone.removeAttribute('id');
          const srcComputed = getComputedStyle(source);
          const dstComputed = getComputedStyle(destination);
          const isName = source === sourceName;
          const isRtl = dstComputed.direction !== 'ltr';

          Object.assign(clone.style, {
            position: 'fixed',
            left: `${endX}px`,
            top: `${endY}px`,
            width: `${to.width}px`,
            height: `${to.height}px`,
            boxSizing: 'border-box',
            margin: '0',
            zIndex: '2000',
            pointerEvents: 'none',
            transformOrigin: isName && isRtl ? 'top right' : 'top left',
            willChange: 'transform',
            transition: 'none'
          });

          if (isName) {
            const dstFont = parseFloat(dstComputed.fontSize) || 19;
            clone.style.font = dstComputed.font;
            clone.style.fontFamily = dstComputed.fontFamily;
            clone.style.fontSize = dstComputed.fontSize;
            clone.style.fontWeight = dstComputed.fontWeight;
            clone.style.lineHeight = dstComputed.lineHeight;
            clone.style.letterSpacing = dstComputed.letterSpacing;
            clone.style.textAlign = dstComputed.textAlign;
            clone.style.direction = dstComputed.direction;
            clone.style.whiteSpace = to.height < dstFont * 2.5 ? 'nowrap' : dstComputed.whiteSpace;
            clone.style.wordBreak = dstComputed.wordBreak;
            clone.style.color = dstComputed.color;
          } else if (source.currentSrc || source.src) {
            clone.src = source.currentSrc || source.src;
          }

          let startTransform;
          if (isName) {
            const srcFont = parseFloat(srcComputed.fontSize) || 15;
            const dstFont = parseFloat(dstComputed.fontSize) || 19;
            const uniformScale = srcFont / dstFont;
            const dx = isRtl ? (from.right - endRight) : (from.left - endX);
            const dy = from.top - endY;
            startTransform = `translate(${dx}px, ${dy}px) scale(${uniformScale})`;
          } else {
            const dx = from.left - endX;
            const dy = from.top - endY;
            const sx = from.width / to.width;
            const sy = from.height / to.height;
            startTransform = `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`;
          }

          clone._restoreTargets = [destination];
          document.body.appendChild(clone);
          clones.push({
            clone,
            source,
            destination,
            isName,
            startTransform,
            startColor: srcComputed.color,
            endColor: dstComputed.color
          });
          source.style.visibility = 'hidden';
          _hiddenAdminStudentSources.push(source);
          destination.style.visibility = 'hidden';
        });

        _adminStudentMotionNodes = clones.map(item => item.clone);
        drawer.classList.add('open');

        const waitForDrawer = () => {
          try {
            const anims = drawer.getAnimations().filter(a => a.playState === 'running');
            if (anims.length) return Promise.all(anims.map(a => a.finished.catch(() => {})));
          } catch (e) {}
          return Promise.resolve();
        };

        clones.forEach(({ clone, destination, isName, startTransform }) => {
          const keyframes = [
            { transform: startTransform },
            { transform: 'translate(0, 0) scale(1, 1)' }
          ];

          const animation = clone.animate(keyframes, {
            duration: 560,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            fill: 'forwards'
          });

          animation.finished.catch(() => {}).then(waitForDrawer).then(() => {
            if (seq !== _adminStudentOpenSeq) return;
            destination.style.visibility = '';
            clone.remove();
            _adminStudentMotionNodes = _adminStudentMotionNodes.filter(node => node !== clone);
            if (!isName && $('btn-admin-change-avatar')) {
              $('btn-admin-change-avatar').classList.remove('is-entering');
            }
          });
        });

        // If no usable source/destination geometry was available, still open normally.
        if (!clones.length) {
          if ($('btn-admin-change-avatar')) $('btn-admin-change-avatar').classList.remove('is-entering');
          drawer.classList.add('open');
        }
      }, 180);

      return;
    }
  }

  adminCurrentStudent = s.name;
  openSideDrawer(s.name, $('admin-detail-view'), fromTransition);
  $('ad-name').textContent = s.name;
  if ($('ad-avatar')) {
    $('ad-avatar').onerror = () => { $('ad-avatar').onerror = null; $('ad-avatar').src = 'default_avatar.png'; };
    $('ad-avatar').src = getAvatarUrl(s.name);
  }
  const syncAdminAvatarBtns = () => {
    const hasAvatar = Boolean(avatarsMap[s.name]);
    if ($('btn-admin-del-avatar')) $('btn-admin-del-avatar').hidden = !hasAvatar;
    if ($('btn-admin-upload-avatar')) $('btn-admin-upload-avatar').textContent = hasAvatar ? 'تغيير الصورة' : 'إضافة صورة';
  };
  syncAdminAvatarBtns();

  const triggerAdminAvatarPick = () => {
    const inp = $('admin-avatar-file-input');
    if (inp) inp.click();
  };
  if ($('btn-admin-change-avatar')) {
    $('btn-admin-change-avatar').onclick = triggerAdminAvatarPick;
    $('btn-admin-change-avatar').onkeydown = e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); triggerAdminAvatarPick(); }
    };
  }
  if ($('btn-admin-upload-avatar')) {
    $('btn-admin-upload-avatar').onclick = triggerAdminAvatarPick;
  }
  if ($('admin-avatar-file-input')) {
    $('admin-avatar-file-input').onchange = async () => {
      const inp = $('admin-avatar-file-input');
      const file = inp.files && inp.files[0];
      inp.value = '';
      if (!file || adminCurrentStudent !== s.name) return;
      if (!file.type.startsWith('image/')) { alert('اختر ملف صورة صالح'); return; }

      const wrap = $('btn-admin-change-avatar');
      const upBtn = $('btn-admin-upload-avatar');
      if (wrap) wrap.classList.add('is-uploading');
      if (upBtn) { upBtn.disabled = true; upBtn.textContent = 'جارٍ الرفع...'; }
      try {
        const b64 = await compressAvatarFile(file);
        const res = await fetch(API, {
          method: 'POST',
          body: JSON.stringify({ action: 'uploadAvatar', name: s.name, adminPin: adminPinCache, data: b64 })
        }).then(r => r.json());
        if (!res.ok) throw new Error(res.error || 'تعذر رفع الصورة');
        avatarsMap[s.name] = res.avatarKey;
        if (adminCurrentStudent === s.name && $('ad-avatar')) {
          $('ad-avatar').src = getAvatarUrl(s.name);
        }
        renderAdminList();
        renderAdminAudit();
        refreshLists().catch(() => {});
      } catch (e) {
        alert(e.message || 'خطأ في رفع الصورة');
      } finally {
        if (wrap) wrap.classList.remove('is-uploading');
        if (upBtn) upBtn.disabled = false;
        syncAdminAvatarBtns();
      }
    };
  }
  if ($('btn-admin-del-avatar')) {
    $('btn-admin-del-avatar').onclick = async () => {
      const ok = await showConfirmModal('حذف صورة الشماس', `حذف الصورة الشخصية لـ <strong>${s.name}</strong>؟`, 'حذف');
      if (!ok) return;
      fetch(API, { method: 'POST', body: JSON.stringify({ action: 'deleteAvatar', name: s.name, adminPin: adminPinCache }) })
        .then(r => r.json())
        .then(res => {
          if (!res.ok) { alert(res.error || 'تعذر الحذف'); return; }
          delete avatarsMap[s.name];
          if ($('ad-avatar')) $('ad-avatar').src = 'default_avatar.png';
          syncAdminAvatarBtns();
          renderAdminList();
          renderAdminAudit();
          refreshLists().catch(() => {});
          alert('تم حذف الصورة');
        })
        .catch(() => alert('خطأ في الاتصال بالانترنت'));
    };
  }
  const setAdminCouponsDisplay = (val, animateFrom = null) => {
    const badge = $('ad-coupons');
    if (!badge) return;
    let numEl = $('ad-coupons-num');
    if (!numEl) {
      badge.innerHTML = `${SVG_ICONS.ticket} <span id="ad-coupons-num">${val}</span>`;
      numEl = $('ad-coupons-num');
    }
    if (animateFrom !== null && animateFrom !== val) {
      animateValue(numEl, animateFrom, val, 380);
      const cls = val > animateFrom ? 'ad-coup-up' : 'ad-coup-down';
      badge.classList.remove('ad-coup-up', 'ad-coup-down');
      void badge.offsetWidth;
      badge.classList.add(cls);
    } else {
      animateValue(numEl, val, val, 0);
    }
  };
  setAdminCouponsDisplay(s.coupons);
  let adjBox = $('ad-coupons-adj');
  if (!adjBox) {
    adjBox = document.createElement('div');
    adjBox.id = 'ad-coupons-adj';
    adjBox.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:6px;width:100%;';
    adjBox.innerHTML = `
      <button type="button" id="btn-coup-minus" class="switch-user-btn" aria-label="خصم" style="width:30px;height:30px;padding:0;justify-content:center;color:#ef4444;flex-shrink:0;"><svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M5 11h14v2H5z"/></svg></button>
      <input type="text" id="ad-coup-delta" value="0" inputmode="numeric" dir="ltr" autocomplete="off" style="width:60px;text-align:center;padding:4px;border-radius:8px;border:1px solid var(--line);background:var(--bg);color:var(--fg);font-family:monospace;font-weight:800;">
      <button type="button" id="btn-coup-plus" class="switch-user-btn" aria-label="إضافة" style="width:30px;height:30px;padding:0;justify-content:center;color:#10b981;flex-shrink:0;"><svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z"/></svg></button>
      <input type="text" id="ad-coup-reason" placeholder="سبب التعديل (اختياري)..." style="flex:1;min-width:120px;padding:4px 8px;font-size:12px;border-radius:8px;">
    `;
    $('ad-coupons').parentElement.insertAdjacentElement('afterend', adjBox);
    const inp = $('ad-coup-delta');
    inp.addEventListener('input', () => {
      inp.value = inp.value
        .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
        .replace(/\D/g, '');
    });
    inp.addEventListener('focus', () => {
      if (inp.value === '0') inp.select();
    });
    inp.addEventListener('blur', () => {
      if (!inp.value.trim()) inp.value = '0';
    });
  }
  if ($('ad-coup-delta')) $('ad-coup-delta').value = '0';
  if ($('ad-coup-reason')) $('ad-coup-reason').value = '';
  const applyCouponDelta = async (sign) => {
    const raw = String($('ad-coup-delta').value || '')
      .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
      .replace(/\D/g, '');
    const amt = Math.abs(Math.trunc(Number(raw) || 0));
    if (!amt) return;
    const reason = $('ad-coup-reason') ? $('ad-coup-reason').value.trim() : '';
    const isAdd = sign > 0;
    const ok = await showConfirmModal(
      isAdd ? 'تأكيد إضافة الكوبونات' : 'تأكيد خصم الكوبونات',
      isAdd
        ? `هل أنت متأكد من إضافة <strong style="color:#10b981;">+${amt} كوبون</strong> إلى <strong>${s.name}</strong>؟${reason ? `<br>السبب: ${reason}` : ''}`
        : `هل أنت متأكد من خصم <strong style="color:#ef4444;">-${amt} كوبون</strong> من <strong>${s.name}</strong>؟${reason ? `<br>السبب: ${reason}` : ''}`,
      isAdd ? `إضافة (+${amt})` : `خصم (-${amt})`
    );
    if (!ok) return;
    const delta = sign * amt;
    $('btn-coup-plus').disabled = $('btn-coup-minus').disabled = true;
    fetch(API, { method: 'POST', body: JSON.stringify({ action: 'adminAdjustCoupons', pin: adminPinCache, name: s.name, delta, reason }) })
      .then(r => r.json())
      .then(d => {
        $('btn-coup-plus').disabled = $('btn-coup-minus').disabled = false;
        if (!d.ok) { alert(d.error || 'تعذر التعديل'); return; }
        const prevCoupons = Number(s.coupons) || 0;
        s.coupons = d.coupons;
        setAdminCouponsDisplay(s.coupons, prevCoupons);
        if ($('ad-coup-delta')) $('ad-coup-delta').value = '0';
        if ($('ad-coup-reason')) $('ad-coup-reason').value = '';
        renderAdminList();
        saveAdminCache();
        loadAdminCouponLogs(s.name);
      })
      .catch(() => {
        $('btn-coup-plus').disabled = $('btn-coup-minus').disabled = false;
        alert('خطأ في الاتصال بالانترنت');
      });
  };
  $('btn-coup-plus').onclick = () => applyCouponDelta(1);
  $('btn-coup-minus').onclick = () => applyCouponDelta(-1);
  $('ad-prog-text').textContent = `نسبة حفظ مردات الهيكل: ${s.progress}%`;
  const knownTg = s.tgLinked !== undefined ? Boolean(s.tgLinked) : (s.hasTg !== undefined ? Boolean(s.hasTg) : undefined);
  renderAdminTgStatus(knownTg);
  const altarCb = $('ad-altar-toggle');
  altarCb.checked = !!s.enteredAltar;
  altarCb.onchange = () => {
    const val = altarCb.checked;
    altarCb.disabled = true;
    fetch(API, {
      method: 'POST',
      body: JSON.stringify({ action: 'adminToggleAltar', pin: adminPinCache, cohort: currentCohort, name: s.name, val })
    })
      .then(r => r.json())
      .then(d => {
        altarCb.disabled = false;
        if (!d.ok) {
          altarCb.checked = !val;
          alert(d.error || 'تعذر التعديل');
          return;
        }
        s.enteredAltar = val;
        if (typeof loadAdminAudit === 'function') loadAdminAudit();
        else { renderAdminList(); saveAdminCache(); }
      })
      .catch(() => {
        altarCb.disabled = false;
        altarCb.checked = !val;
        alert('خطأ في الاتصال بالانترنت');
      });
  };
  $('btn-admin-reset-pin').hidden = !s.hasPin;
  if ($('admin-pin-status-lbl')) {
    $('admin-pin-status-lbl').textContent = s.hasPin
      ? 'يوجد رقم سري حالي — اكتب 4 أرقام لتغييره أو امسحه'
      : 'تعيين رقم سري للشماس (4 أرقام)';
  }
  if ($('admin-set-pin-box')) $('admin-set-pin-box').hidden = true;
  if ($('admin-set-pin-inp')) $('admin-set-pin-inp').value = '';
  const drawerCloseBtn = $('side-drawer-close');
  let delStBtn = $('btn-admin-delete-student');
  if (!delStBtn) {
    delStBtn = document.createElement('button');
    delStBtn.type = 'button';
    delStBtn.id = 'btn-admin-delete-student';
    delStBtn.className = 'switch-user-btn';
    delStBtn.style.cssText = 'color:#ef4444; border-color:rgba(239,68,68,0.45); padding:4px 10px; font-size:12px;';
    delStBtn.textContent = 'حذف من الكشف';
    if (drawerCloseBtn) {
      drawerCloseBtn.parentElement.style.display = 'flex';
      drawerCloseBtn.parentElement.style.alignItems = 'center';
      drawerCloseBtn.parentElement.style.gap = '6px';
      drawerCloseBtn.insertAdjacentElement('beforebegin', delStBtn);
    }
  }
  delStBtn.hidden = false;
  delStBtn.hidden = false;
  delStBtn.disabled = false;
  delStBtn.onclick = async () => {
    const targetName = adminCurrentStudent;
    const ok = await showConfirmModal(
      'حذف شماس',
      `هل أنت متأكد من حذف <strong>${targetName}</strong> نهائياً؟<br>سيتم مسح حضوره وتسميعه وكوبوناته ولا يمكن التراجع.`,
      'حذف نهائي'
    );
    if (!ok) return;
    delStBtn.disabled = true;
    fetch(API, { method: 'POST', body: JSON.stringify({ action: 'adminDeleteStudent', pin: adminPinCache, name: targetName }) })
      .then(r => r.json())
      .then(d => {
        delStBtn.disabled = false;
        if (!d.ok) { alert(d.error || 'تعذر الحذف'); return; }
        adminStudents = adminStudents.filter(x => x.name !== targetName);
        adminPendingItems = adminPendingItems.filter(x => x.name !== targetName);
        adminCompletedNames = adminCompletedNames.filter(x => x !== targetName);
        allNames = allNames.filter(x => x !== targetName);
        delete userPiecesMap[targetName];
        delete progressMap[targetName];
        delete closedMap[targetName];
        closeSideDrawer();
        renderAdminList();
        renderAdminAudit();
        renderAdminDone(adminCompletedNames);
        saveAdminCache();
        refreshLists().catch(() => {});
        alert('تم حذف الشماس بنجاح');
      })
      .catch(() => {
        delStBtn.disabled = false;
        alert('خطأ في الاتصال بالانترنت');
      });
  };
  const chalRemVal = s.chalRem ?? 0;
  const gameRemVal = s.gameRem ?? 0;
  $('ad-chal-done').textContent = s.chalDone ?? 0;
  $('ad-chal-rem').textContent = chalRemVal;
  $('ad-game-done').textContent = s.gameDone ?? 0;
  $('ad-game-rem').textContent = gameRemVal;
  if ($('ad-chal-rem').parentElement) {
    $('ad-chal-rem').parentElement.classList.toggle('a-rem', chalRemVal > 0);
    $('ad-chal-rem').parentElement.classList.toggle('a-ok', chalRemVal === 0);
  }
  if ($('ad-game-rem').parentElement) {
    $('ad-game-rem').parentElement.classList.toggle('a-rem', gameRemVal > 0);
    $('ad-game-rem').parentElement.classList.toggle('a-ok', gameRemVal === 0);
  }

  const liveBox = $('ad-chal-live');
  if (s.progress < 100) {
    liveBox.textContent = 'حالة التحدي: غير متاح حتى إتمام مردات الهيكل 100%.';
  } else if (s.chalStatus === 'Pending' && s.chalActivePiece) {
    liveBox.textContent = `حالة التحدي: جاري التسجيل لمرد "${s.chalActivePiece}" (المكافأة: ${s.chalCoupons || 0} كوبون، التبديلات المستخدمة: ${s.chalRolls || 0}/2).`;
  } else if ((s.chalPending || 0) > 0) {
    liveBox.textContent = `حالة التحدي: يوجد ${s.chalPending} تسجيل تحدي بانتظار المراجعة هذا الأسبوع (مقبول: ${s.chalApproved || 0}).`;
  } else if ((s.chalDone || 0) > 0 && (s.chalRem || 0) === 0) {
    liveBox.textContent = `حالة التحدي: أتم جميع مردات التحدي لهذا الأسبوع (مقبول: ${s.chalApproved || 0}).`;
  } else if ((s.chalDone || 0) > 0) {
    liveBox.textContent = `حالة التحدي: جاهز لسحب مرد جديد (مقبول هذا الأسبوع: ${s.chalApproved || 0}، التبديلات: ${s.chalRolls || 0}/2).`;
  } else {
    liveBox.textContent = 'حالة التحدي: لم يفتح صندوق التحدي هذا الأسبوع بعد.';
  }

  const edWrap = $('ad-pieces-editor-list');
  const edBtn = $('btn-ad-toggle-edit-pieces');

  const renderEditablePieces = (editMode, justOpenedEdit = false) => {
    edWrap.replaceChildren();
    const categories = ['مردات', 'ألحان'];

    if (!editMode) {
      const wrap = document.createElement('div');
      wrap.className = 'ad-pieces-summary';
      categories.forEach(cat => {
        const remList = (userPiecesMap[s.name] && userPiecesMap[s.name][cat]) || [];
        const closedList = (closedMap[s.name] && closedMap[s.name][cat]) || [];
        const allRem = Array.from(new Set([...remList, ...closedList]));
        const remSet = new Set(remList);
        const remCount = cat === 'ألحان' ? remList.length : allRem.length;
        const doneCount = (window._lastAllPiecesByCat && window._lastAllPiecesByCat[cat])
          ? window._lastAllPiecesByCat[cat].filter(t => !remSet.has(t) && !closedList.includes(t)).length
          : 0;
        const totalCount = doneCount + remCount;
        const pct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;
        const isDone = totalCount > 0 && remCount === 0;
        const statusCls = remCount ? 'a-rem' : (isDone ? 'a-prog' : 'a-muted');
        const statusTxt = remCount ? `متبقي ${remCount}` : (isDone ? 'مخلّص ✓' : 'لا يوجد مفتوح');
        const icon = cat === 'مردات' ? SVG_ICONS.book : SVG_ICONS.music;
        const row = document.createElement('div');
        row.className = 'ad-piece-prog-row';
        row.setAttribute('role', 'button');
        row.tabIndex = 0;
        row.innerHTML = `
          <div class="ad-pp-top">
            <span class="ad-pp-title">${icon} ${cat}</span>
            <span class="ad-pp-meta">
              <span class="ad-pp-frac">${doneCount}/${totalCount} (${pct}%)</span>
              <span class="a-badge ${statusCls}">${statusTxt}</span>
            </span>
          </div>
          <div class="ad-pp-track">
            <div class="ad-pp-fill${isDone ? ' is-done' : ''}" style="width:${pct}%;"></div>
          </div>
        `;
        const openEdit = () => { if (edBtn && !isPieceEditMode) edBtn.click(); };
        row.onclick = openEdit;
        row.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openEdit(); } };
        wrap.appendChild(row);
      });
      edWrap.appendChild(wrap);
      return;
    }

    let animIdx = 0;

    categories.forEach((cat, catIdx) => {
      const remList = (userPiecesMap[s.name] && userPiecesMap[s.name][cat]) || [];
      const closedList = (closedMap[s.name] && closedMap[s.name][cat]) || [];
      const allCatPieces = Array.from(new Set([...remList, ...closedList]));
      const remSet = new Set(remList);
      const totalRemCount = allCatPieces.length;

      const knownDone = (window._lastAllPiecesByCat && window._lastAllPiecesByCat[cat])
        ? window._lastAllPiecesByCat[cat].filter(t => !remSet.has(t) && !closedList.includes(t))
        : [];
      const combined = Array.from(new Set([...knownDone, ...allCatPieces]));

      const sec = document.createElement('div');
      if (catIdx > 0) sec.style.marginTop = '8px';
      sec.innerHTML = `<div style="font-size:12.5px;font-weight:800;opacity:0.8;margin-bottom:4px;">${cat} (متبقي ${totalRemCount}):</div>`;

      if (!combined.length) {
        const doneMsg = document.createElement('div');
        doneMsg.style.cssText = 'font-size:12.5px;color:#10b981;font-weight:700;';
        doneMsg.textContent = cat === 'مردات' ? 'مخلّص كل المردات' : 'مخلّص كل الألحان';
        sec.appendChild(doneMsg);
        edWrap.appendChild(sec);
        return;
      }

      const chips = document.createElement('div');
      chips.className = 'admin-chips';

      combined.forEach(title => {
        const isDone = !remSet.has(title) && !closedList.includes(title);
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'admin-chip' + (isDone ? ' done-chip' : '');
        if (justOpenedEdit) {
          chip.classList.add('piece-drop-in');
          chip.style.animationDelay = `${Math.min(animIdx++ * 22, 320)}ms`;
        }
        chip.style.cssText += ';width:auto;margin:0;padding:4px 10px;font-size:12px;line-height:1.35;cursor:pointer;';
        chip.textContent = (isDone ? '✓ ' : '') + title;

        chip.onclick = async () => {
          const nextDone = !isDone;
          const cVal = (pieceCouponsMap[cat] && pieceCouponsMap[cat][title]) || 0;
          const coupMsg = cVal > 0
            ? `<br><span style="color:#d97706;">سيتم ${nextDone ? 'إضافة +' + cVal : 'خصم -' + cVal} كوبون.</span>`
            : '';

          const ok = await showConfirmModal(
            nextDone ? 'تأكيد إتمام التسميع' : 'تأكيد إلغاء التسميع',
            `هل تريد ${nextDone ? 'اعتبار' : 'إلغاء إتمام'} <strong>${title}</strong> (${cat}) للشماس <strong>${s.name}</strong>؟${coupMsg}`,
            nextDone ? 'تأكيد الإتمام' : 'إلغاء التسميع'
          );
          if (!ok) return;

          chip.disabled = true;
          fetch(API, {
            method: 'POST',
            body: JSON.stringify({
              action: 'adminTogglePiece',
              pin: adminPinCache,
              name: s.name,
              category: cat,
              title,
              completed: nextDone,
              awardCoupons: true
            })
          })
            .then(r => r.json())
            .then(res => {
              chip.disabled = false;
              if (!res.ok) { alert(res.error || 'تعذر الحفظ'); return; }

              if (nextDone) {
                userPiecesMap[s.name][cat] = (userPiecesMap[s.name][cat] || []).filter(x => x !== title);
              } else {
                if (!userPiecesMap[s.name][cat].includes(title)) {
                  userPiecesMap[s.name][cat].push(title);
                }
              }

              if (res.coupons !== undefined) {
                const prevCoupons = Number(s.coupons) || 0;
                s.coupons = res.coupons;
                setAdminCouponsDisplay(s.coupons, prevCoupons);
              }

              const mLeft = (userPiecesMap[s.name]['مردات'] || []).length;
              const aLeft = (userPiecesMap[s.name]['ألحان'] || []).length;
              s.remMarad = mLeft;
              s.remAlhan = aLeft;
              const mClosed = (closedMap[s.name] && closedMap[s.name]['مردات']) || [];
              const mAll = Array.from(new Set([
                ...((window._lastAllPiecesByCat && window._lastAllPiecesByCat['مردات']) || []),
                ...(userPiecesMap[s.name]['مردات'] || []),
                ...mClosed
              ]));
              const mDoneCount = mAll.filter(t => !(userPiecesMap[s.name]['مردات'] || []).includes(t) && !mClosed.includes(t)).length;
              if (cat === 'مردات' && mAll.length > 0) {
                s.progress = Math.round((mDoneCount / mAll.length) * 100);
                progressMap[s.name] = s.progress;
                $('ad-prog-text').textContent = `نسبة حفظ مردات الهيكل: ${s.progress}%`;
              }

              renderEditablePieces(true, false);
              renderAdminList();
              saveAdminCache();
              if (res.couponDelta) loadAdminCouponLogs(s.name);
            })
            .catch(() => {
              chip.disabled = false;
              alert('خطأ في الاتصال بالانترنت');
            });
        };
        chips.appendChild(chip);
      });

      sec.appendChild(chips);
      edWrap.appendChild(sec);
    });
  };

  let isPieceEditMode = false;
  if (edBtn) {
    edBtn.textContent = 'عرض وتعديل';
    edBtn.onclick = () => {
      isPieceEditMode = !isPieceEditMode;
      edBtn.textContent = isPieceEditMode ? 'إخفاء' : 'عرض وتعديل';
      renderEditablePieces(isPieceEditMode, isPieceEditMode);
    };
  }
  // Let the drawer's opening frame render before building the potentially large
  // editable-pieces list. This changes no styles or animation; it moves work
  // off the synchronous click handler so the opening interaction stays responsive.
  requestAnimationFrame(() => {
    if (adminCurrentStudent === s.name) renderEditablePieces(false, false);
  });

  $('ad-att-list').innerHTML = '<div class="skel-row"></div><div class="skel-row"></div>';
  $('ad-hist-list').innerHTML = '<div class="skel-row"></div><div class="skel-row"></div>';
  if ($('ad-coupon-list')) {
    $('ad-coupon-list').hidden = true;
    $('ad-coupon-list').replaceChildren();
    if ($('btn-ad-toggle-clogs')) $('btn-ad-toggle-clogs').textContent = 'عرض السجل';
  }

  const cacheKey = 'student_bundle_' + currentCohort + '_' + s.name;
  setTimeout(() => {
    if (adminCurrentStudent !== s.name) return;
    try {
      const cached = JSON.parse(localStorage.getItem(cacheKey));
      if (cached && cached.attendance) renderAdminStudentDetails(cached);
    } catch (e) {}

    loadAdminCouponLogs(s.name);
    fetch(API + '?action=studentBundle&noChal=1&name=' + encodeURIComponent(s.name) + '&t=' + Date.now(), { cache: 'no-store' })
      .then(r => r.json())
      .then(b => {
        if (!b || b.error) return;
        try { localStorage.setItem(cacheKey, JSON.stringify(b)); } catch (e) {}
        if (adminCurrentStudent !== s.name) return;
        renderAdminStudentDetails(b);
      })
      .catch(() => {});
  }, fromTransition ? 760 : 220);
}



$('btn-admin-reset-pin').onclick = async () => {
  const ok = await showConfirmModal(
    'مسح الرقم السري',
    `هل أنت متأكد من مسح الرقم السري بتاع <strong>${adminCurrentStudent}</strong>؟`,
    'مسح'
  );
  if (!ok) return;
  $('btn-admin-reset-pin').disabled = true;
  fetch(API, { method: 'POST', body: JSON.stringify({ action: 'adminResetPin', pin: adminPinCache, name: adminCurrentStudent }) })
    .then(r => r.json())
    .then(d => {
      $('btn-admin-reset-pin').disabled = false;
      if (d.ok) {
        const st = adminStudents.find(x => x.name === adminCurrentStudent);
        if (st) st.hasPin = false;
        $('btn-admin-reset-pin').hidden = true;
        renderAdminList();
        saveAdminCache();
        alert('تم مسح الرقم السري بنجاح');
      } else {
        alert(d.error || 'حدث خطأ');
      }
    });
};
if ($('btn-admin-pin-mgr')) {
  $('btn-admin-pin-mgr').onclick = () => {
    const st = adminStudents.find(x => x.name === adminCurrentStudent);
    $('btn-admin-reset-pin').hidden = !(st && st.hasPin);
    $('admin-set-pin-box').hidden = !$('admin-set-pin-box').hidden;
    if (!$('admin-set-pin-box').hidden) {
      $('admin-set-pin-box').classList.remove('ui-anim-box');
      void $('admin-set-pin-box').offsetWidth;
      $('admin-set-pin-box').classList.add('ui-anim-box');
      $('admin-set-pin-inp').value = '';
      $('admin-set-pin-inp').focus();
    }
  };
}
if ($('btn-admin-set-pin-cancel')) {
  $('btn-admin-set-pin-cancel').onclick = () => { $('admin-set-pin-box').hidden = true; };
}
if ($('btn-admin-set-pin-save')) {
  $('btn-admin-set-pin-save').onclick = () => {
    const newPin = cleanPin($('admin-set-pin-inp').value);
    if (newPin.length !== 4) { alert('اكتب 4 أرقام فقط'); $('admin-set-pin-inp').focus(); return; }
    const btn = $('btn-admin-set-pin-save');
    btn.disabled = true;
    fetch(API, { method: 'POST', body: JSON.stringify({ action: 'adminSetPin', pin: adminPinCache, name: adminCurrentStudent, newPin }) })
      .then(r => r.json())
      .then(d => {
        btn.disabled = false;
        if (!d.ok) { alert(d.error || 'تعذر الحفظ'); return; }
        const st = adminStudents.find(x => x.name === adminCurrentStudent);
        if (st) st.hasPin = true;
        $('btn-admin-reset-pin').hidden = false;
        $('admin-set-pin-box').hidden = true;
        renderAdminList();
        saveAdminCache();
        alert(`تم تعيين الرقم السري (${newPin}) بنجاح`);
      })
      .catch(() => {
        btn.disabled = false;
        alert('خطأ في الاتصال بالانترنت');
      });
  };
}
$('ad-hist-list').addEventListener('click', e => {
  const btn = e.target.closest('.mini-play'); if (!btn) return;
  const idMatch = btn.dataset.url.match(/[-\w]{25,}/); if (!idMatch) return;
  if (currentPlayBtn === btn && !sharedAudio.paused) { sharedAudio.pause(); btn.innerHTML = iconPlay; return; }
  if (currentPlayBtn && currentPlayBtn !== btn) currentPlayBtn.innerHTML = iconPlay;
  currentPlayBtn = btn; btn.innerHTML = iconLoad;
  fetch(API + '?action=play&id=' + idMatch[0])
    .then(r => r.json())
    .then(d => {
      if (!d || !d.ok) throw new Error('play failed');
      sharedAudio.src = 'data:' + d.mime + ';base64,' + d.data;
      sharedAudio.load();
      return sharedAudio.play();
    })
    .then(() => { btn.innerHTML = iconPause; })
    .catch(() => { btn.innerHTML = iconPlay; });
  sharedAudio.onended = () => { btn.innerHTML = iconPlay; };
});


function getAttQueue() {
  try { return JSON.parse(localStorage.getItem(ATT_QUEUE_KEY) || '[]'); } catch (e) { return []; }
}
function saveAttQueue(q) {
  try { localStorage.setItem(ATT_QUEUE_KEY, JSON.stringify(q)); } catch (e) {}
  updateAdminOfflineBar();
}
function queueAttCell(cohortKey, row, col, val) {
  const q = getAttQueue();
  const idx = q.findIndex(x => x.cohort === cohortKey && x.row === row && x.col === col);
  const entry = { cohort: cohortKey, row, col, val };
  if (idx > -1) q[idx] = entry;
  else q.push(entry);
  saveAttQueue(q);
}

function getPendingOfflineCount() {
  let qrCount = 0;
  try { qrCount = JSON.parse(localStorage.getItem(qrQueueKey()) || '[]').length; } catch (e) {}
  return qrCount + getAttQueue().length;
}

function updateAdminOfflineBar() {
  const bar = $('admin-offline-bar');
  if (!bar) return;
  const offline = !navigator.onLine;
  const pending = getPendingOfflineCount();
  bar.hidden = !offline && pending === 0;
  if (bar.hidden) return;

  if (offline) {
    $('admin-offline-txt').innerHTML = pending > 0
      ? `${SVG_ICONS.wifiOff} أوفلاين — ${pending} تعديل حضور بانتظار الإنترنت`
      : `${SVG_ICONS.wifiOff} وضع الأوفلاين — الحضور والشمامسة يعملون محلياً`;
    $('btn-admin-sync-now').hidden = true;
  } else {
    $('admin-offline-txt').innerHTML = `${SVG_ICONS.cloudUpload} يوجد ${pending} تعديل حضور بانتظار المزامنة`;
    $('btn-admin-sync-now').hidden = false;
  }
}

async function flushAttQueue() {
  if (attQueueSyncing || !navigator.onLine || !adminPinCache) return;
  const q = getAttQueue();
  if (!q.length) return;
  attQueueSyncing = true;
  try {
    while (q.length > 0) {
      const item = q[0];
      const res = await fetch(API, {
        method: 'POST',
        body: JSON.stringify({
          action: 'adminSetAttCell',
          pin: adminPinCache,
          cohort: item.cohort,
          row: item.row,
          col: item.col,
          val: item.val
        })
      }).then(r => r.json());
      if (!res || !res.ok) break;
      q.shift();
      saveAttQueue(q);
    }
    if (typeof loadAdminAudit === 'function') loadAdminAudit();
  } catch (e) {
  } finally {
    attQueueSyncing = false;
    updateAdminOfflineBar();
  }
}

if ($('btn-admin-sync-now')) {
  $('btn-admin-sync-now').onclick = () => {
    flushQrQueue();
    flushAttQueue();
  };
}
window.addEventListener('offline', updateAdminOfflineBar);
window.addEventListener('online', () => {
  updateAdminOfflineBar();
  flushQrQueue();
  flushAttQueue();
});
/* --- Admin Manual Attendance Editor --- */
let adminAttCoupons = { 'قداس': 50, 'ألحان': 30, 'عشية': 20, 'تسبحة': 25 };

function syncQrSessionLabels() {
  const sel = $('qr-session-select');
  if (!sel) return;
  [...sel.options].forEach(o => {
    const val = adminAttCoupons[o.value];
    if (val !== undefined) o.textContent = `${o.value} (+${val})`;
  });
  syncCustomSelect('qr-session-select');
}

if ($('btn-edit-att-coupons')) {
  $('btn-edit-att-coupons').onclick = () => {
    const box = $('admin-att-coupons-box');
    box.hidden = !box.hidden;
    if (!box.hidden) {
      $('ac-liturgy').value = adminAttCoupons['قداس'] ?? 50;
      $('ac-hymns').value = adminAttCoupons['ألحان'] ?? 30;
      $('ac-vespers').value = adminAttCoupons['عشية'] ?? 20;
      $('ac-tasbeha').value = adminAttCoupons['تسبحة'] ?? 25;
      box.classList.remove('ui-anim-box');
      void box.offsetWidth;
      box.classList.add('ui-anim-box');
    }
  };
}

if ($('btn-cancel-att-coupons')) {
  $('btn-cancel-att-coupons').onclick = () => { $('admin-att-coupons-box').hidden = true; };
}

if ($('btn-save-att-coupons')) {
  $('btn-save-att-coupons').onclick = () => {
    const coupons = {
      'قداس': Math.max(0, Math.trunc(Number($('ac-liturgy').value) || 0)),
      'ألحان': Math.max(0, Math.trunc(Number($('ac-hymns').value) || 0)),
      'عشية': Math.max(0, Math.trunc(Number($('ac-vespers').value) || 0)),
      'تسبحة': Math.max(0, Math.trunc(Number($('ac-tasbeha').value) || 0))
    };
    const btn = $('btn-save-att-coupons');
    btn.disabled = true;
    btn.textContent = 'جارٍ الحفظ...';
    fetch(API, { method: 'POST', body: JSON.stringify({ action: 'adminSaveAttCoupons', pin: adminPinCache, coupons }) })
      .then(r => r.json())
      .then(d => {
        btn.disabled = false;
        btn.textContent = 'حفظ';
        if (!d.ok) { alert(d.error || 'تعذر الحفظ'); return; }
        adminAttCoupons = d.attCoupons || coupons;
        syncQrSessionLabels();
        $('admin-att-coupons-box').hidden = true;
        alert('تم حفظ كوبونات الحضور بنجاح');
      })
      .catch(() => {
        btn.disabled = false;
        btn.textContent = 'حفظ';
        alert('خطأ في الاتصال بالانترنت');
      });
  };
}

let adminAttDatesCache = [];
let adminAttCurrentDay = null;
let adminAttDayStudents = [];

/* --- Admin Statistics Dashboard --- */
let statsScope = 'CURRENT';
let statsDays = 0;
let statsActiveTab = 'overview';

function switchStatsTab(tab) {
  statsActiveTab = tab;
  document.querySelectorAll('#stats-tabs-bar .stats-tab-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.stab === tab);
  });
  document.querySelectorAll('#stats-content .stats-panel').forEach(p => {
    const show = (p.dataset.spanel === tab);
    p.hidden = !show;
    p.classList.remove('ui-anim-panel');
    if (show) { void p.offsetWidth; p.classList.add('ui-anim-panel'); }
  });
  // Resize Chart.js canvases once their panel becomes visible
  requestAnimationFrame(() => {
    if (tab === 'att' && statsAttChart) statsAttChart.resize();
    if (tab === 'subs' && statsSubChart) statsSubChart.resize();
    if (tab === 'games' && statsCoupChart) statsCoupChart.resize();
  });
}

document.querySelectorAll('#stats-tabs-bar .stats-tab-btn').forEach(btn => {
  btn.onclick = () => switchStatsTab(btn.dataset.stab);
});
let statsPieceCat = 'مردات';
let statsPieceSort = 'subs';
let statsDataCache = null;
let statsAttChart = null, statsSubChart = null, statsCoupChart = null;
/* --- Bulk Printable QR Cards (Custom Template) --- */
if ($('btn-print-qrs')) {
  $('btn-print-qrs').onclick = () => {
    if (!adminStudents || !adminStudents.length) {
      alert('لا يوجد شمامسة في هذه الدفعة');
      return;
    }
    const list = [...adminStudents].sort((a, b) => a.name.localeCompare(b.name, 'ar'));
    const cohObj = COHORTS_LIST.find(c => c.key === currentCohort);
    const cohLabel = cohObj ? cohObj.label : currentCohort;
    const bgUrl = new URL('qr_bg.jpg', location.href).href;

    const w = window.open('', '_blank');
    if (!w) {
      alert('اسمح بفتح النوافذ المنبثقة (Pop-ups) لطباعة الكروت');
      return;
    }

    const esc = s => String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
    const cardsHtml = list.map(s => {
      const qrUrl = 'https://api.qrserver.com/v1/create-qr-code/?size=320x320&margin=2&data=' + encodeURIComponent(s.name);
      const len = s.name.length;
      const nameSize = len > 24 ? '14px' : (len > 18 ? '16px' : '19px');
      return `
        <div class="card">
          <img class="bg" src="${bgUrl}" alt="">
          <div class="class-id">${esc(currentCohort)}</div>
          <div class="name-bar"><span style="font-size:${nameSize};">${esc(s.name)}</span></div>
          <div class="qr-box"><img class="qr" src="${qrUrl}" alt="QR"></div>
        </div>
      `;
    }).join('');

    w.document.write(`<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="utf-8">
  <title>كروت الحضور - ${esc(cohLabel)}</title>
  <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@800;900&family=Kalam:wght@700&display=swap" rel="stylesheet">
  <style>
    @page { size: A4; margin: 7mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body { font-family: 'Cairo', Tahoma, Arial, sans-serif; margin: 0; padding: 12px; background: #e2e8f0; color: #0d3b4c; }
    .toolbar {
      position: sticky; top: 0; z-index: 20; display: flex; justify-content: space-between; align-items: center;
      background: #0f2d59; color: #fff; padding: 10px 16px; border-radius: 12px; margin-bottom: 14px;
    }
    .toolbar button {
      background: #10b981; color: #fff; border: none; padding: 8px 18px; border-radius: 8px;
      font: inherit; font-weight: 800; cursor: pointer;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(3, 62mm);
      justify-content: center;
      gap: 4mm;
    }
    .card {
      position: relative;
      width: 62mm;
      height: 88mm;
      border-radius: 3mm;
      overflow: hidden;
      border: 0.4mm dashed #94a3b8;
      break-inside: avoid;
      page-break-inside: avoid;
      background: #fff;
    }
    .card .bg {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      z-index: 1;
    }
    .class-id {
      position: absolute;
      top: 1.5%;
      left: 3.5%;
      z-index: 2;
      direction: ltr;
      font-family: 'Kalam', 'Cairo', cursive;
      font-size: 33px;
      font-weight: 700;
      color: #0d3b4c;
      line-height: 1;
      letter-spacing: 1px;
    }
    .name-bar {
      position: absolute;
      top: 18%;
      left: 5%;
      right: 5%;
      height: 11.5%;
      z-index: 2;
      display: flex;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 0 6px;
    }
    .name-bar span {
      font-weight: 900;
      color: #0d3b4c;
      line-height: 1.2;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .qr-box {
      position: absolute;
      top: 34.5%;
      left: 12.5%;
      width: 75%;
      height: 52.5%;
      z-index: 2;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 2mm;
    }
    .qr-box .qr {
      width: 100%;
      height: 100%;
      object-fit: contain;
      display: block;
    }
    @media print {
      body { background: #fff; padding: 0; }
      .toolbar { display: none !important; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <span>كروت الحضور — ${esc(cohLabel)} (${esc(currentCohort)}) • ${list.length} شماس</span>
    <button onclick="window.print()" style="display:inline-flex;align-items:center;gap:6px;"><svg style="width:16px;height:16px;fill:currentColor;" viewBox="0 0 24 24"><path d="M19 8H5c-1.66 0-3 1.34-3 3v6h4v4h12v-4h4v-6c0-1.66-1.34-3-3-3zm-3 11H8v-5h8v5zm3-7c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1zm-1-9H6v4h12V3z"/></svg> طباعة / حفظ PDF</button>
  </div>
  <div class="grid">${cardsHtml}</div>
</body>
</html>`);
    w.document.close();
  };
}

/* --- Custom Activity Ranking / Trip Filter --- */
let rankPeriodMode = 'range';
let rankLastItems = [];
const RANK_LABELS = {
  'قداس': 'قداس',
  'ألحان': 'ألحان',
  'عشية': 'عشية',
  'تسبحة': 'تسبحة',
  sub_marad: 'تسميع مردات',
  sub_alhan: 'تسميع ألحان',
  challenge: 'تحدي',
  games: 'ألعاب',
  duels: 'مواجهات'
};

if ($('btn-open-ranking')) {
  $('btn-open-ranking').onclick = () => {
    const today = new Date();
    const prev = new Date(today.getTime() - 30 * 86400000);
    const fmtIso = dt => `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    if (!$('rank-from').value) $('rank-from').value = fmtIso(prev);
    if (!$('rank-to').value) $('rank-to').value = fmtIso(today);
    $('rank-error').textContent = '';
    openSideDrawer('ترتيب الشمامسة حسب النشاط', $('admin-ranking-box'));
  };
}

document.querySelectorAll('#rank-period-switch .cat-btn').forEach(btn => {
  btn.onclick = () => {
    rankPeriodMode = btn.dataset.rperiod;
    document.querySelectorAll('#rank-period-switch .cat-btn').forEach(b => b.classList.toggle('active', b === btn));
    $('rank-dates-row').hidden = (rankPeriodMode === 'all');
  };
});

if ($('btn-rank-toggle-all')) {
  $('btn-rank-toggle-all').onclick = () => {
    const cbs = [...document.querySelectorAll('.rank-ev-cb')];
    const allChecked = cbs.every(c => c.checked);
    cbs.forEach(c => { c.checked = !allChecked; });
    $('btn-rank-toggle-all').textContent = allChecked ? 'تحديد الكل' : 'إلغاء الكل';
  };
}

if ($('btn-rank-run')) {
  $('btn-rank-run').onclick = () => {
    const events = [...document.querySelectorAll('.rank-ev-cb:checked')].map(c => c.value);
    const allTime = rankPeriodMode === 'all';
    const fromDate = $('rank-from').value;
    const toDate = $('rank-to').value;
    $('rank-error').textContent = '';

    if (!events.length) { $('rank-error').textContent = 'اختر نشاط واحد على الأقل'; return; }
    if (!allTime && (!fromDate || !toDate)) { $('rank-error').textContent = 'اختر تاريخ البداية والنهاية'; return; }
    if (!allTime && fromDate > toDate) { $('rank-error').textContent = 'تاريخ البداية لازم يكون قبل تاريخ النهاية'; return; }

    const btn = $('btn-rank-run');
    btn.disabled = true;
    btn.textContent = 'جارٍ الحساب...';
    $('rank-results-bar').hidden = true;
    $('rank-results-list').innerHTML = '<div class="skel-row"></div><div class="skel-row"></div><div class="skel-row"></div>';

    fetch(API, {
      method: 'POST',
      body: JSON.stringify({
        action: 'adminRankReport',
        pin: adminPinCache,
        allTime,
        fromDate,
        toDate,
        events
      })
    })
      .then(r => r.json())
      .then(d => {
        btn.disabled = false;
        btn.textContent = 'عرض الترتيب';
        if (!d.ok) {
          $('rank-results-list').replaceChildren();
          $('rank-error').textContent = d.error || 'تعذر تحميل الترتيب';
          return;
        }
        rankLastItems = d.items || [];
        const wrap = $('rank-results-list');
        wrap.replaceChildren();

        const activeCnt = rankLastItems.filter(x => x.total > 0).length;
        $('rank-results-summary').textContent = `الإجمالي: ${rankLastItems.length} شماس (${activeCnt} لديهم نشاط)`;
        $('rank-results-bar').hidden = rankLastItems.length === 0;

        rankLastItems.forEach((it, idx) => {
          const card = document.createElement('div');
          card.className = 'admin-student-card';
          card.style.cursor = 'default';
          const medalColors = ['#f59e0b', '#94a3b8', '#b45309'];
          const medal = (idx < 3 && it.total > 0)
            ? `<span style="color:${medalColors[idx]}; margin-left:4px;">${SVG_ICONS.trophy}</span>`
            : `${idx + 1}. `;
          const chips = events
            .filter(ev => (it.breakdown && it.breakdown[ev]) > 0)
            .map(ev => `<span class="a-badge a-ok">${RANK_LABELS[ev] || ev}: ${it.breakdown[ev]}</span>`)
            .join('');
          card.innerHTML = `
            <div class="admin-st-top" style="margin-bottom:${chips ? '6px' : '0'};">
              <span class="admin-st-name">${medal}${it.name}</span>
              <span class="a-badge ${it.total > 0 ? 'a-prog' : 'a-rem'}" style="font-size:13px;">${it.total}</span>
            </div>
            ${chips ? `<div class="admin-st-badges">${chips}</div>` : ''}
          `;
          wrap.appendChild(card);
        });
      })
      .catch(() => {
        btn.disabled = false;
        btn.textContent = 'عرض الترتيب';
        $('rank-results-list').replaceChildren();
        $('rank-error').textContent = 'خطأ في الاتصال بالانترنت';
      });
  };
}

if ($('btn-rank-copy')) {
  $('btn-rank-copy').onclick = async () => {
    if (!rankLastItems.length) return;
    const lines = rankLastItems.map((it, i) => `${i + 1}. ${it.name} — ${it.total}`);
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      alert(`تم نسخ ترتيب ${rankLastItems.length} شماس بنجاح`);
    } catch (e) {
      alert('تعذر النسخ');
    }
  };
}

if ($('btn-open-stats')) {
  $('btn-open-stats').onclick = () => {
    switchAdminTab('stats');
    loadAdminStats();
  };
}
if ($('btn-stats-back')) $('btn-stats-back').onclick = () => switchAdminTab('students');
if ($('btn-stats-refresh')) $('btn-stats-refresh').onclick = () => loadAdminStats();

document.querySelectorAll('#stats-scope-wrap .cat-btn').forEach(btn => {
  btn.onclick = () => {
    statsScope = btn.dataset.sscope;
    document.querySelectorAll('#stats-scope-wrap .cat-btn').forEach(b => b.classList.toggle('active', b === btn));
    loadAdminStats();
  };
});
document.querySelectorAll('#stats-days-row .admin-sort-btn').forEach(btn => {
  btn.onclick = () => {
    statsDays = Number(btn.dataset.sdays) || 0;
    document.querySelectorAll('#stats-days-row .admin-sort-btn').forEach(b => b.classList.toggle('active', b === btn));
    loadAdminStats();
  };
});
document.querySelectorAll('#stats-piece-cat-switch .cat-btn').forEach(btn => {
  btn.onclick = () => {
    statsPieceCat = btn.dataset.spcat;
    document.querySelectorAll('#stats-piece-cat-switch .cat-btn').forEach(b => b.classList.toggle('active', b === btn));
    renderStatsPieces();
  };
});
document.querySelectorAll('#stats-piece-sort-row .admin-sort-btn').forEach(btn => {
  btn.onclick = () => {
    statsPieceSort = btn.dataset.spsort;
    document.querySelectorAll('#stats-piece-sort-row .admin-sort-btn').forEach(b => b.classList.toggle('active', b === btn));
    renderStatsPieces();
  };
});

function loadAdminStats() {
  if (!adminPinCache) return;
  $('stats-loader').hidden = false;
  $('stats-content').hidden = true;
  fetch(API, {
    method: 'POST',
    body: JSON.stringify({ action: 'adminStats', pin: adminPinCache, scope: statsScope, days: statsDays })
  })
    .then(r => r.json())
    .then(d => {
      $('stats-loader').hidden = true;
      if (!d.ok) { alert(d.error || 'تعذر تحميل الإحصائيات'); return; }
      statsDataCache = d;
      $('stats-content').hidden = false;
      renderAdminStats(d);
      switchStatsTab(statsActiveTab);
    })
    .catch(() => {
      $('stats-loader').hidden = true;
      alert('خطأ في الاتصال بالانترنت');
    });
}

function renderAdminStats(d) {
  const k = d.kpi;
  $('stats-filter-note').textContent =
    `الشمامسة النشطون: ${k.activeStudents} من ${k.totalRoster} (تم استبعاد ${k.excludedCount} حضروا 0 أو 1 مرة فقط)`;

  const sub = d.submissions.summary;
  const appRate = sub.total > 0 ? Math.round((sub.approved / sub.total) * 100) : 0;
  $('stats-kpi-grid').innerHTML = `
    <div class="stat-kpi"><b>${k.activeStudents}</b><span>شماس نشط</span><small>تليجرام: ${k.tgLinked} • PIN: ${k.hasPin}</small></div>
    <div class="stat-kpi"><b>${k.avgAttPct}%</b><span>متوسط الحضور</span><small>للشمامسة النشطين</small></div>
    <div class="stat-kpi"><b>${sub.total}</b><span>إجمالي التسجيلات</span><small>نسبة القبول: ${appRate}%</small></div>
    <div class="stat-kpi"><b>${k.marad100}</b><span>أتموا مردات الهيكل</span><small>دخل الهيكل: ${k.enteredAltar}</small></div>
  `;

  // Cohort comparison (Superadmin + ALL)
  const cmpSec = $('stats-cohort-cmp-sec');
  if (d.cohortComparison && d.cohortComparison.length) {
    cmpSec.hidden = false;
    $('stats-cohort-cmp-list').innerHTML = d.cohortComparison.map(c => `
      <div class="stats-row">
        <strong>${c.label}</strong>
        <div class="admin-st-badges">
          <span class="a-badge a-ok">نشط: ${c.active}</span>
          <span class="a-badge a-purple">تسجيلات: ${c.subs}</span>
          <span class="a-badge a-prog">مردات: ${c.avgMarad}%</span>
        </div>
      </div>
    `).join('');
  } else {
    cmpSec.hidden = true;
  }

  // Attendance badges + chart
  const sa = d.attendance.sessionAvg;
  $('stats-sess-badges').innerHTML = `
    <span class="a-badge a-ok">قداس: ${sa['قداس'] || 0}%</span>
    <span class="a-badge a-prog">ألحان: ${sa['ألحان'] || 0}%</span>
    <span class="a-badge a-gold">عشية: ${sa['عشية'] || 0}%</span>
    <span class="a-badge a-purple">تسبحة: ${sa['تسبحة'] || 0}%</span>
  `;

  if (statsAttChart) statsAttChart.destroy();
  const tr = d.attendance.trend || [];
  statsAttChart = new Chart($('statsAttChart').getContext('2d'), {
    type: 'line',
    data: {
      labels: tr.map(x => x.date.slice(0, 5)),
      datasets: [
        { label: 'قداس', data: tr.map(x => x['قداس']), borderColor: '#3b82f6', tension: 0.3, borderWidth: 2 },
        { label: 'ألحان', data: tr.map(x => x['ألحان']), borderColor: '#10b981', tension: 0.3, borderWidth: 2 },
        { label: 'عشية', data: tr.map(x => x['عشية']), borderColor: '#f59e0b', tension: 0.3, borderWidth: 2 },
        { label: 'تسبحة', data: tr.map(x => x['تسبحة']), borderColor: '#8b5cf6', tension: 0.3, borderWidth: 2 }
      ]
    },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { font: { family: 'Cairo', size: 11 } } } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } }
  });

  $('stats-top-att').innerHTML = (d.attendance.topAttendees || []).map((x, i) =>
    `<div class="stats-mini-row"><span>${i + 1}. ${x.name}</span><span class="a-badge a-prog">${x.sessions} حضور (${x.days} يوم)</span></div>`
  ).join('') || '<div class="stats-empty">لا توجد بيانات</div>';

  $('stats-absences').innerHTML = (d.attendance.recentAbsences || []).map(x =>
    `<div class="stats-mini-row"><span>${x.name}</span><span class="a-badge a-rem">غاب ${x.missed}</span></div>`
  ).join('') || '<div class="stats-empty">لا يوجد غياب متكرر</div>';

  // Submissions badges + weekly bar chart
  $('stats-sub-badges').innerHTML = `
    <span class="a-badge a-prog">مقبول: ${sub.approved}</span>
    <span class="a-badge a-rem">مرفوض: ${sub.rejected}</span>
    <span class="a-badge a-gold">منتظر: ${sub.pending}</span>
    <span class="a-badge a-ok">مردات: ${sub.byCat['مردات']}</span>
    <span class="a-badge a-purple">ألحان: ${sub.byCat['ألحان']}</span>
    <span class="a-badge a-gold">تحدي: ${sub.byCat['تحدي المردات']}</span>
  `;

  if (statsSubChart) statsSubChart.destroy();
  const wk = d.submissions.weekly || [];
  statsSubChart = new Chart($('statsSubChart').getContext('2d'), {
    type: 'bar',
    data: {
      labels: wk.map(x => x.week),
      datasets: [{ label: 'التسجيلات الأسبوعية', data: wk.map(x => x.count), backgroundColor: '#3b82f6', borderRadius: 6 }]
    },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } }
  });

  renderStatsPieces();

  // Games & Duels
  const gm = d.games;
  $('stats-games-box').innerHTML = `
    <div class="admin-st-badges" style="margin-bottom:8px;">
      <span class="a-badge a-gold">مواجهات: ${gm.duels.total} (تسميع ${gm.duels.audio} • كلمات ${gm.duels.sort})</span>
      <span class="a-badge a-prog">مكتملة: ${gm.duels.done}</span>
      <span class="a-badge a-ok">لعبة الكلمات: ${gm.wordSort.wins}/${gm.wordSort.total} (${gm.wordSort.winRate}%)</span>
      <span class="a-badge a-purple">تحدي الأسبوع: ${gm.chalThisWeek}</span>
    </div>
    ${gm.topDuelWinners.length ? '<div class="stats-sub-lbl">أكثر الفائزين في المواجهات</div>' + gm.topDuelWinners.map((w, i) => `<div class="stats-mini-row"><span>${i + 1}. ${w.name}</span><span class="a-badge a-gold">${w.wins} فوز</span></div>`).join('') : ''}
  `;

  // Coupons Doughnut + Top 5
  const cs = d.coupons.sources;
  if (statsCoupChart) statsCoupChart.destroy();
  statsCoupChart = new Chart($('statsCoupChart').getContext('2d'), {
    type: 'doughnut',
    data: {
      labels: ['الحضور', 'التسميع', 'التحدي', 'الألعاب', 'المواجهات', 'يدوي'],
      datasets: [{ data: [cs.attendance, cs.recitation, cs.challenge, cs.game, cs.duel, cs.manual], backgroundColor: ['#3b82f6', '#10b981', '#8b5cf6', '#f59e0b', '#ec4899', '#64748b'] }]
    },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { font: { family: 'Cairo', size: 10 }, boxWidth: 10 } } } }
  });
  $('stats-top-coupons').innerHTML = (d.coupons.topCoupons || []).map((x, i) =>
    `<div class="stats-mini-row"><span>${i + 1}. ${x.name}</span><span class="a-badge a-gold">${x.coupons}</span></div>`
  ).join('') || '<div class="stats-empty">لا توجد بيانات</div>';

  // Admin Activity
  $('stats-admins-list').innerHTML = (d.adminActivity || []).map(a =>
    `<div class="stats-mini-row"><strong>${a.name}</strong><div class="admin-st-badges"><span class="a-badge a-ok">تسجيلات: ${a.subs}</span><span class="a-badge a-gold">مواجهات: ${a.duels}</span></div></div>`
  ).join('') || '<div class="stats-empty">لا توجد مراجعات مسجلة</div>';

  // R2 Storage (Superadmin only)
  if (d.r2) {
    $('stats-r2-sec').hidden = false;
    const usedMB = (d.r2.usedBytes / (1024 * 1024)).toFixed(1);
    const maxGB = (d.r2.maxBytes / (1024 * 1024 * 1024)).toFixed(0);
    const pct = Math.min(100, Math.round((d.r2.usedBytes / d.r2.maxBytes) * 100));
    $('stats-r2-bar').innerHTML = `
      <div style="display:flex; justify-content:space-between; font-size:12.5px; font-weight:800; margin-bottom:6px;">
        <span>المستخدم: ${usedMB} MB</span><span>الحد: ${maxGB} GB (${pct}%)</span>
      </div>
      <div class="curr-prog-bg"><div class="curr-prog-fill" style="width:${pct}%"></div></div>
    `;
  } else {
    $('stats-r2-sec').hidden = true;
  }
}

function renderStatsPieces() {
  if (!statsDataCache) return;
  let list = (statsDataCache.submissions.pieces || []).filter(p => p.category === statsPieceCat);
  if (statsPieceSort === 'subs') list.sort((a, b) => b.doneActive - a.doneActive || b.pct - a.pct);
  else if (statsPieceSort === 'least') list.sort((a, b) => a.doneActive - b.doneActive || a.pct - b.pct);
  else list.sort((a, b) => a.title.localeCompare(b.title, 'ar'));

  $('stats-pieces-list').innerHTML = list.map(p => `
    <div class="stats-piece-card">
      <div class="admin-st-top" style="margin-bottom:4px;">
        <span style="font-weight:800; font-size:13.5px;">${p.title}</span>
        <span class="a-badge ${p.pct >= 70 ? 'a-prog' : 'a-rem'}">${p.doneActive}/${p.totalActive} (${p.pct}%)</span>
      </div>
      <div class="curr-prog-bg" style="height:5px; margin-bottom:6px;"><div class="curr-prog-fill" style="width:${p.pct}%"></div></div>
      <div class="admin-st-badges">
        <span class="a-badge a-ok">الكل: ${p.totalSubs}</span>
        <span class="a-badge a-prog">مقبول: ${p.approved}</span>
        <span class="a-badge a-rem">مرفوض: ${p.rejected}</span>
        ${p.pending ? `<span class="a-badge a-gold">منتظر: ${p.pending}</span>` : ''}
        ${p.avgScore !== null ? `<span class="a-badge a-purple">متوسط التقييم: ${p.avgScore}%</span>` : ''}
      </div>
    </div>
  `).join('') || '<div class="stats-empty">لا توجد محفوظات</div>';
}
$('btn-att-dates-refresh').onclick = () => loadAdminAttDates();
$('btn-att-back-dates').onclick = () => {
  showAdminAttSubView('dates');
  loadAdminAttDates();
};
$('btn-open-add-att-date').onclick = () => {
  const box = $('admin-add-att-date-box');
  box.hidden = !box.hidden;
  if (!box.hidden) { box.classList.remove('ui-anim-box'); void box.offsetWidth; box.classList.add('ui-anim-box'); }
  $('add-att-date-msg').textContent = '';
  if (!box.hidden && !$('new-att-date').value) {
    const now = new Date();
    const p = n => String(n).padStart(2, '0');
    $('new-att-date').value = `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
  }
};

$('btn-cancel-add-att-date').onclick = () => {
  $('admin-add-att-date-box').hidden = true;
};

$('btn-save-add-att-date').onclick = () => {
  const date = $('new-att-date').value;
  const sessions = [...document.querySelectorAll('.att-sess-cb:checked')].map(cb => cb.value);
  $('add-att-date-msg').textContent = '';
  if (!date) { $('add-att-date-msg').textContent = 'اختر التاريخ'; return; }
  if (!sessions.length) { $('add-att-date-msg').textContent = 'اختر نشاط واحد على الأقل'; return; }

  const btn = $('btn-save-add-att-date');
  btn.disabled = true;
  btn.textContent = 'جارٍ الإضافة...';

  fetch(API, {
    method: 'POST',
    body: JSON.stringify({ action: 'adminAddAttDate', pin: adminPinCache, date, sessions })
  })
    .then(r => r.json())
    .then(d => {
      btn.disabled = false;
      btn.textContent = 'إضافة';
      if (!d.ok) { $('add-att-date-msg').textContent = d.error || 'تعذر الإضافة'; return; }
      $('admin-add-att-date-box').hidden = true;
      loadAdminAttDates();
      alert(`تمت إضافة تاريخ ${d.date} بنجاح`);
    })
    .catch(() => {
      btn.disabled = false;
      btn.textContent = 'إضافة';
      $('add-att-date-msg').textContent = 'خطأ في الاتصال بالانترنت';
    });
};
if ($('btn-edit-att-day')) {
  $('btn-edit-att-day').onclick = () => {
    if (!adminAttCurrentDay) return;
    const box = $('admin-edit-att-day-box');
    box.hidden = !box.hidden;
    $('edit-att-day-msg').textContent = '';
    if (!box.hidden) {
      const activeMap = {
        'قداس': !!adminAttCurrentDay.liturgyCol,
        'ألحان': !!adminAttCurrentDay.hymnsCol,
        'عشية': !!adminAttCurrentDay.vespersCol,
        'تسبحة': !!adminAttCurrentDay.tasbehaCol
      };
      document.querySelectorAll('.edit-att-sess-cb').forEach(cb => {
        cb.checked = !!activeMap[cb.value];
      });
      box.classList.remove('ui-anim-box');
      void box.offsetWidth;
      box.classList.add('ui-anim-box');
    }
  };
}

if ($('btn-cancel-edit-att-day')) {
  $('btn-cancel-edit-att-day').onclick = () => {
    $('admin-edit-att-day-box').hidden = true;
  };
}

if ($('btn-save-edit-att-day')) {
  $('btn-save-edit-att-day').onclick = async () => {
    if (!adminAttCurrentDay) return;
    if (!navigator.onLine) {
      $('edit-att-day-msg').textContent = 'تحتاج إلى اتصال بالإنترنت';
      return;
    }

    const sessions = [...document.querySelectorAll('.edit-att-sess-cb:checked')].map(cb => cb.value);
    $('edit-att-day-msg').textContent = '';
    if (!sessions.length) {
      $('edit-att-day-msg').textContent = 'اختر نشاط واحد على الأقل (أو احذف التاريخ من القائمة)';
      return;
    }

    const sessMeta = [
      { label: 'قداس', colKey: 'liturgyCol', stKey: 'liturgy' },
      { label: 'ألحان', colKey: 'hymnsCol', stKey: 'hymns' },
      { label: 'عشية', colKey: 'vespersCol', stKey: 'vespers' },
      { label: 'تسبحة', colKey: 'tasbehaCol', stKey: 'tasbeha' }
    ];

    const removedWithData = sessMeta.filter(
      m => adminAttCurrentDay[m.colKey] && !sessions.includes(m.label) && adminAttDayStudents.some(s => s[m.stKey])
    );

    if (removedWithData.length) {
      const names = removedWithData.map(m => m.label).join('، ');
      const ok = await showConfirmModal(
        'حذف نشاط به حضور',
        `سيتم حذف نشاط (<strong>${names}</strong>) ومسح حضوره وخصم كوبوناته من الشمامسة. متأكد؟`,
        'تأكيد'
      );
      if (!ok) return;
    }

    const btn = $('btn-save-edit-att-day');
    btn.disabled = true;
    btn.textContent = 'جارٍ الحفظ...';

    fetch(API, {
      method: 'POST',
      body: JSON.stringify({
        action: 'adminUpdateAttDate',
        pin: adminPinCache,
        date: adminAttCurrentDay.date,
        sessions
      })
    })
      .then(r => r.json())
      .then(d => {
        btn.disabled = false;
        btn.textContent = 'حفظ';
        if (!d.ok) {
          $('edit-att-day-msg').textContent = d.error || 'تعذر الحفظ';
          return;
        }

        const dt = adminAttCurrentDay.date;
        sessMeta.forEach(m => {
          const has = sessions.includes(m.label);
          adminAttCurrentDay[m.colKey] = has ? `${dt}|${m.label}` : 0;
          if (!has) {
            adminAttDayStudents.forEach(s => { s[m.stKey] = false; });
          }
        });

        try {
          localStorage.setItem('admin_att_day_' + currentCohort + '_' + dt, JSON.stringify(adminAttDayStudents));
          localStorage.setItem('admin_att_dates_' + currentCohort, JSON.stringify(adminAttDatesCache));
        } catch (e) {}

        $('admin-edit-att-day-box').hidden = true;
        renderAdminAttDay();
        if (d.removed && d.removed.length && typeof loadAdminAudit === 'function') loadAdminAudit();
        alert('تم تحديث أنشطة اليوم بنجاح');
      })
      .catch(() => {
        btn.disabled = false;
        btn.textContent = 'حفظ';
        $('edit-att-day-msg').textContent = 'خطأ في الاتصال بالانترنت';
      });
  };
}


function loadAdminAttDates() {
  const wrap = $('admin-att-dates-list');
  const cacheKey = 'admin_att_dates_' + currentCohort;
  let hadCache = false;
  try {
    const cached = JSON.parse(localStorage.getItem(cacheKey));
    if (Array.isArray(cached) && cached.length) {
      adminAttDatesCache = cached;
      hadCache = true;
      renderAdminAttDates();
    }
  } catch (e) {}

  if (!navigator.onLine) {
    if (!hadCache) wrap.innerHTML = `${SVG_ICONS.wifiOff} لا توجد تواريخ محفوظة للأوفلاين بعد`;
    return;
  }
  if (!hadCache) {
    wrap.innerHTML = '<div class="skel-row"></div><div class="skel-row"></div><div class="skel-row"></div>';
  }

  fetch(API, { method: 'POST', body: JSON.stringify({ action: 'adminGetAttDates', pin: adminPinCache }) })
    .then(r => r.json())
    .then(d => {
      if (!d.ok) { if (!hadCache) wrap.textContent = d.error || 'تعذر التحميل'; return; }
      if (d.attCoupons) {
        adminAttCoupons = d.attCoupons;
        syncQrSessionLabels();
      }
      adminAttDatesCache = d.dates || [];
      try { localStorage.setItem(cacheKey, JSON.stringify(adminAttDatesCache)); } catch (e) {}
      renderAdminAttDates();
    })
    .catch(() => { if (!hadCache) wrap.textContent = 'خطأ في الاتصال بالانترنت'; });
}

function renderAdminAttDates() {
  populateQrDates();
  const wrap = $('admin-att-dates-list');
  wrap.replaceChildren();
  if (!adminAttDatesCache.length) {
    wrap.textContent = 'لا توجد تواريخ حضور مسجلة';
    return;
  }
  adminAttDatesCache.forEach(item => {
    const card = document.createElement('div');
    card.className = 'att-date-card';
    const badges = [];
    if (item.tasbehaCol) badges.push(`<span class="a-badge a-purple">تسبحة: ${item.counts.tasbeha}/${item.total}</span>`);
    if (item.vespersCol) badges.push(`<span class="a-badge a-gold">عشية: ${item.counts.vespers}/${item.total}</span>`);
    if (item.hymnsCol) badges.push(`<span class="a-badge a-prog">ألحان: ${item.counts.hymns}/${item.total}</span>`);
    if (item.liturgyCol) badges.push(`<span class="a-badge a-ok">قداس: ${item.counts.liturgy}/${item.total}</span>`);
    card.innerHTML = `
      <div class="admin-st-top">
        <span class="admin-st-name">${SVG_ICONS.calendar} ${item.date}</span>
        <button type="button" class="switch-user-btn btn-del-att-date" style="color:#ef4444; border-color:rgba(239,68,68,0.4); padding:3px 10px; font-size:12px;">حذف</button>
      </div>
      <div class="admin-st-badges">${badges.join('')}</div>
    `;
    const delBtn = card.querySelector('.btn-del-att-date');
    delBtn.onclick = async (e) => {
      e.stopPropagation();
      const ok = await showConfirmModal(
        'حذف تاريخ حضور',
        `هل أنت متأكد من حذف تاريخ <strong>${item.date}</strong> بالكامل؟<br>سيتم مسح حضور هذا اليوم وخصم كوبوناته من الشمامسة.`,
        'حذف'
      );
      if (!ok) return;
      delBtn.disabled = true;
      fetch(API, {
        method: 'POST',
        body: JSON.stringify({ action: 'adminDeleteAttDate', pin: adminPinCache, date: item.date })
      })
        .then(r => r.json())
        .then(d => {
          delBtn.disabled = false;
          if (!d.ok) { alert(d.error || 'تعذر الحذف'); return; }
          adminAttDatesCache = adminAttDatesCache.filter(x => x.date !== item.date);
          renderAdminAttDates();
          if (typeof loadAdminAudit === 'function') loadAdminAudit();
          alert('تم حذف التاريخ بنجاح');
        })
        .catch(() => {
          delBtn.disabled = false;
          alert('خطأ في الاتصال بالانترنت');
        });
    };
    card.onclick = () => openAdminAttDay(item);
    wrap.appendChild(card);
  });
}

function openAdminAttDay(dayObj) {
  adminAttCurrentDay = dayObj;
  showAdminAttSubView('day');
  $('att-day-title').textContent = dayObj.date;
  $('att-day-search').value = '';
  if ($('admin-edit-att-day-box')) $('admin-edit-att-day-box').hidden = true;
  const wrap = $('admin-att-day-list');
  const dayCacheKey = 'admin_att_day_' + currentCohort + '_' + dayObj.date;

  let hadCache = false;
  try {
    const cached = JSON.parse(localStorage.getItem(dayCacheKey));
    if (Array.isArray(cached)) {
      adminAttDayStudents = cached;
      hadCache = true;
      renderAdminAttDay();
    }
  } catch (e) {}

  if (!navigator.onLine) {
    if (!hadCache) wrap.innerHTML = `${SVG_ICONS.wifiOff} افتح هذا التاريخ مرة واحدة بالإنترنت لحفظه للأوفلاين`;
    return;
  }
  if (!hadCache) {
    wrap.innerHTML = '<div class="skel-row"></div><div class="skel-row"></div><div class="skel-row"></div>';
  }

  fetch(API, {
    method: 'POST',
    body: JSON.stringify({
      action: 'adminGetAttDay',
      pin: adminPinCache,
      liturgyCol: dayObj.liturgyCol,
      hymnsCol: dayObj.hymnsCol,
      vespersCol: dayObj.vespersCol,
      tasbehaCol: dayObj.tasbehaCol
    })
  })
    .then(r => r.json())
    .then(d => {
      if (!d.ok) { if (!hadCache) wrap.textContent = d.error || 'تعذر التحميل'; return; }
      adminAttDayStudents = d.students || [];
      // Re-apply any unsynced local toggles on top of server data
      const colKeyMap = {
        [dayObj.liturgyCol]: 'liturgy',
        [dayObj.hymnsCol]: 'hymns',
        [dayObj.vespersCol]: 'vespers',
        [dayObj.tasbehaCol]: 'tasbeha'
      };
      getAttQueue().forEach(q => {
        if (q.cohort !== currentCohort) return;
        const k = colKeyMap[q.col];
        const st = k && adminAttDayStudents.find(s => s.row === q.row);
        if (st) st[k] = q.val;
      });
      try { localStorage.setItem(dayCacheKey, JSON.stringify(adminAttDayStudents)); } catch (e) {}
      renderAdminAttDay();
    })
    .catch(() => { if (!hadCache) wrap.textContent = 'خطأ في الاتصال بالانترنت'; });
}

$('att-day-search').addEventListener('input', renderAdminAttDay);

function updateAttDaySummary() {
  if (!adminAttCurrentDay) return;
  const total = adminAttDayStudents.length;
  const sum = [];
  if (adminAttCurrentDay.tasbehaCol) {
    const c = adminAttDayStudents.filter(s => s.tasbeha).length;
    sum.push(`<span class="a-badge a-purple">تسبحة: ${c}/${total}</span>`);
  }
  if (adminAttCurrentDay.vespersCol) {
    const c = adminAttDayStudents.filter(s => s.vespers).length;
    sum.push(`<span class="a-badge a-gold">عشية: ${c}/${total}</span>`);
  }
  if (adminAttCurrentDay.hymnsCol) {
    const c = adminAttDayStudents.filter(s => s.hymns).length;
    sum.push(`<span class="a-badge a-prog">ألحان: ${c}/${total}</span>`);
  }
  if (adminAttCurrentDay.liturgyCol) {
    const c = adminAttDayStudents.filter(s => s.liturgy).length;
    sum.push(`<span class="a-badge a-ok">قداس: ${c}/${total}</span>`);
  }
  $('att-day-summary').innerHTML = sum.join('');
}

function renderAdminAttDay() {
  updateAttDaySummary();
  const q = norm($('att-day-search').value);
  const words = q.split(' ').filter(Boolean);
  const list = adminAttDayStudents.filter(s => words.every(w => norm(s.name).includes(w)));
  const wrap = $('admin-att-day-list');
  wrap.replaceChildren();

  const cols = [];
  if (adminAttCurrentDay.tasbehaCol) cols.push({ label: 'تسبحة', key: 'tasbeha', col: adminAttCurrentDay.tasbehaCol });
  if (adminAttCurrentDay.vespersCol) cols.push({ label: 'عشية', key: 'vespers', col: adminAttCurrentDay.vespersCol });
  if (adminAttCurrentDay.hymnsCol) cols.push({ label: 'ألحان', key: 'hymns', col: adminAttCurrentDay.hymnsCol });
  if (adminAttCurrentDay.liturgyCol) cols.push({ label: 'قداس', key: 'liturgy', col: adminAttCurrentDay.liturgyCol });

  if (!list.length) {
    const empty = document.createElement('div');
    empty.style.cssText = 'text-align:center; opacity:0.65; font-size:13px; font-weight:700; padding:18px 0;';
    empty.textContent = 'لا يوجد شماس مطابق';
    wrap.appendChild(empty);
    return;
  }

  const grid = document.createElement('div');
  grid.className = 'att-matrix';
  const gridCols = `minmax(0, 1fr) repeat(${cols.length}, 46px)`;

  const head = document.createElement('div');
  head.className = 'att-m-head';
  head.style.gridTemplateColumns = gridCols;
  head.innerHTML = `<span class="att-m-name-h">الشماس</span>` +
    cols.map(c => `<span class="att-m-col-h">${c.label}</span>`).join('');
  grid.appendChild(head);

  list.forEach(st => {
    const row = document.createElement('div');
    row.className = 'att-m-row';
    row.style.gridTemplateColumns = gridCols;

    const nameEl = document.createElement('div');
    nameEl.className = 'att-m-name';
    nameEl.textContent = st.name;
    row.appendChild(nameEl);

    cols.forEach(c => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'att-m-chk' + (st[c.key] ? ' on' : '');
      b.setAttribute('aria-label', `${st.name} - ${c.label}`);
      b.innerHTML = SVG_ICONS.check;
      b.onclick = () => {
        const nextVal = !st[c.key];
        st[c.key] = nextVal;
        b.classList.toggle('on', nextVal);
        updateAttDaySummary();
        try {
          localStorage.setItem('admin_att_day_' + currentCohort + '_' + adminAttCurrentDay.date, JSON.stringify(adminAttDayStudents));
        } catch (e) {}

        if (!navigator.onLine) {
          queueAttCell(currentCohort, st.row, c.col, nextVal);
          return;
        }

        b.disabled = true;
        fetch(API, {
          method: 'POST',
          body: JSON.stringify({ action: 'adminSetAttCell', pin: adminPinCache, row: st.row, col: c.col, val: nextVal })
        })
          .then(r => r.json())
          .then(res => {
            b.disabled = false;
            if (!res.ok) {
              st[c.key] = !nextVal;
              b.classList.toggle('on', !nextVal);
              updateAttDaySummary();
              alert(res.error || 'تعذر الحفظ');
            } else if (res.delta) {
              const sObj = adminStudents.find(x => x.name === st.name);
              if (sObj) {
                sObj.coupons = Math.max(0, (sObj.coupons || 0) + Number(res.delta));
                renderAdminList();
                saveAdminCache();
              }
            }
          })
          .catch(() => {
            b.disabled = false;
            queueAttCell(currentCohort, st.row, c.col, nextVal);
          });
      };
      row.appendChild(b);
    });

    grid.appendChild(row);
  });

  wrap.appendChild(grid);
}

/* --- Enclosed Admin QR Scanner --- */
let qrItems = [];
let qrStream = null, qrRunning = false, qrTrack = null, qrTorchOn = false, qrUseFront = false;
let qrDetector = null, qrCodeGoneTimer = null;
let qrLastAddedText = '', qrLastAddedTime = 0, qrLastErrorText = '';
let qrSyncing = false;
const qrCanvas = document.createElement('canvas');
const qrCtx = qrCanvas.getContext('2d', { willReadFrequently: true });

try { if ('BarcodeDetector' in window) qrDetector = new BarcodeDetector({ formats: ['qr_code'] }); } catch (e) {}

function qrCurrentSession() {
  return ($('qr-session-select') && $('qr-session-select').value) || 'قداس';
}
function qrStorageKey(session = qrCurrentSession()) {
  return 'qr_list_v2_' + currentCohort + '_' + session;
}
function qrQueueKey() { return 'qr_queue_v2_' + currentCohort; }

function readQrListFor(session = qrCurrentSession()) {
  let list = [];
  try { list = JSON.parse(localStorage.getItem(qrStorageKey(session)) || '[]'); } catch (e) { list = []; }
  if (!Array.isArray(list)) list = [];
  const cutoff = Date.now() - 24 * 3600 * 1000;
  const before = list.length;
  // Clear only already-registered items older than 24h; keep offline/unsynced items intact
  list = list.filter(it => !((it.bc === 'ok' || it.bc === 'already') && it.t && it.t < cutoff));
  if (list.length !== before) {
    try { localStorage.setItem(qrStorageKey(session), JSON.stringify(list)); } catch (e) {}
  }
  return list;
}

function loadQrItems(session = qrCurrentSession()) {
  qrItems = readQrListFor(session);
}

function saveQrItems(session = qrCurrentSession(), list = qrItems) {
  try { localStorage.setItem(qrStorageKey(session), JSON.stringify(list)); } catch (e) {}
}

function setQrStatus(msg, isErr = false) {
  const el = $('qr-status');
  if (!el) return;
  el.textContent = msg || '';
  el.className = 'qr-status' + (isErr ? ' err' : '');
}

function renderQrList() {
  loadQrItems();
  $('qr-count').textContent = qrItems.length;
  $('qr-overlay-count').textContent = qrItems.length;
  const list = $('qr-list');
  list.replaceChildren();
  if (!qrItems.length) {
    const empty = document.createElement('div');
    empty.style.cssText = 'text-align:center; opacity:0.65; font-size:13px; font-weight:700; padding:14px 0;';
    empty.textContent = 'لا يوجد مسح بعد في هذه الدفعة.';
    list.appendChild(empty);
    return;
  }
  qrItems.forEach((it, idx) => {
    const row = document.createElement('div');
    row.className = 'qr-log-item';
    const info = document.createElement('div');
    info.style.cssText = 'flex:1; min-width:0; overflow-wrap:anywhere; font-weight:700;';
    info.textContent = it.text;
    if (it.b) {
      const b = document.createElement('span');
      b.className = 'qr-sync-badge ' + (it.bc || '');
      b.innerHTML = it.b;
      info.appendChild(b);
    }
    const tm = document.createElement('div');
    tm.style.cssText = 'font-size:11.5px; opacity:0.7; margin-top:2px;';
    tm.textContent = new Date(it.t).toLocaleTimeString('ar-EG') + (it.m ? ' (يدوي)' : '');
    info.appendChild(tm);

    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'switch-user-btn';
    del.style.color = '#ef4444';
    del.textContent = 'حذف';
    del.onclick = () => {
      qrItems.splice(idx, 1);
      saveQrItems();
      renderQrList();
    };
    row.append(info, del);
    list.appendChild(row);
  });
  staggerAnim(list, '.qr-log-item', 20, 150);
}

function setQrItemStatus(text, badgeText, cls, session = qrCurrentSession()) {
  const list = readQrListFor(session);
  const it = list.find(x => x.text === text);
  if (it) {
    it.b = badgeText;
    it.bc = cls || '';
    saveQrItems(session, list);
    if (session === qrCurrentSession()) renderQrList();
  }
}

function applyQrCouponRefresh(res) {
  if (!res || !res.ok || res.already || !res.name) return;
  const sObj = adminStudents.find(x => x.name === res.name);
  if (!sObj) return;
  if (res.coupons !== null && res.coupons !== undefined) {
    sObj.coupons = Number(res.coupons) || 0;
  } else if (res.delta) {
    sObj.coupons = Math.max(0, (sObj.coupons || 0) + Number(res.delta));
  }
  renderAdminList();
  saveAdminCache();
}

function playQrBeep(isErr) {
  try {
    initAudio();
    const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.type = isErr ? 'sawtooth' : 'sine';
    osc.frequency.setValueAtTime(isErr ? 300 : 1500, audioCtx.currentTime);
    gain.gain.setValueAtTime(0.25, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + (isErr ? 0.3 : 0.1));
    osc.start(); osc.stop(audioCtx.currentTime + (isErr ? 0.3 : 0.1));
  } catch (e) {}
}

async function flushQrQueue() {
  if (qrSyncing) return;
  let q = [];
  try { q = JSON.parse(localStorage.getItem(qrQueueKey()) || '[]'); } catch (e) {}
  if (!q.length) return;
  qrSyncing = true;
  try {
    while (q.length > 0) {
      const item = q[0];
      const res = await fetch(API + '?' + new URLSearchParams(item)).then(r => r.json());
      const val = item.name || item.code;
      const sess = item.session || qrCurrentSession();
      if (res && res.ok && res.already) setQrItemStatus(val, `${SVG_ICONS.check} (مسجل مسبقاً)`, 'already', sess);
      else if (res && res.ok) {
        setQrItemStatus(val, SVG_ICONS.check, 'ok', sess);
        applyQrCouponRefresh(res);
      } else {
        setQrItemStatus(val, `${SVG_ICONS.close} (${(res && res.error) || 'فشل'})`, 'err', sess);
      }
      q.shift();
      try { localStorage.setItem(qrQueueKey(), JSON.stringify(q)); } catch (e) {}
    }
  } catch (e) {
  } finally {
    qrSyncing = false;
    updateAdminOfflineBar();
  }
}


async function submitQrAttendance(text, manual, isForgot) {
  const session = qrCurrentSession();
  setQrItemStatus(text, SVG_ICONS.load, 'syncing', session);
  const params = {
    action: 'qrMark',
    pin: adminPinCache,
    cohort: currentCohort,
    session,
    date: $('qr-date-select') ? $('qr-date-select').value : '',
    forgotCard: manual && isForgot ? 'true' : 'false'
  };
  if (manual) params.name = text;
  else params.code = text;

  try {
    if (!navigator.onLine) throw new Error('offline');
    const r = await fetch(API + '?' + new URLSearchParams(params)).then(res => res.json());
    if (r.ok && r.already) {
      setQrItemStatus(text, `${SVG_ICONS.check} (مسجل مسبقاً)`, 'already', session);
      const cam = $('qr-cam');
      cam.classList.remove('flash-err'); void cam.offsetWidth; cam.classList.add('flash-err');
      setTimeout(() => cam.classList.remove('flash-err'), 400);
    } else if (r.ok) {
      setQrItemStatus(text, SVG_ICONS.check, 'ok', session);
      applyQrCouponRefresh(r);
    } else {
      setQrItemStatus(text, SVG_ICONS.close, 'err', session);
      setQrStatus(r.error || 'تعذر التسجيل', true);
    }
  } catch (e) {
    let q = [];
    try { q = JSON.parse(localStorage.getItem(qrQueueKey()) || '[]'); } catch (_) {}
    q.push(params);
    try { localStorage.setItem(qrQueueKey(), JSON.stringify(q)); } catch (_) {}
    setQrItemStatus(text, `${SVG_ICONS.cloudUpload} (غير متصل)`, 'syncing', session);
    updateAdminOfflineBar();
  }
}

function addQrEntry(rawText, manual = false) {
  const text = String(rawText || '').replace(/\s+/g, ' ').trim();
  if (!text) return;
  loadQrItems();
  const now = Date.now();
  const isForgot = $('qr-forgot').checked;
  const cam = $('qr-cam');

  if (qrItems.some(it => it.text === text)) {
    if (manual) {
      setQrStatus('موجود بالفعل في القائمة: ' + text, true);
      cam.classList.remove('hold-err', 'flash-err'); void cam.offsetWidth; cam.classList.add('flash-err');
      setTimeout(() => cam.classList.remove('flash-err'), 400);
      playQrBeep(true);
    } else {
      if (text === qrLastAddedText && now - qrLastAddedTime < 5000) { qrLastErrorText = text; return; }
      cam.classList.add('hold-err');
      if (text !== qrLastErrorText) {
        setQrStatus('موجود بالفعل: ' + text, true);
        playQrBeep(true);
        if (navigator.vibrate) navigator.vibrate([100, 50, 100]);
      }
    }
    qrLastErrorText = text;
    return;
  }

  qrLastAddedText = text;
  qrLastAddedTime = now;
  qrLastErrorText = text;

  const entry = { text, t: now };
  if (manual) entry.m = 1;
  qrItems.unshift(entry);
  saveQrItems();
  renderQrList();
  playQrBeep(false);
  if (navigator.vibrate) navigator.vibrate(60);

  cam.classList.remove('hold-err');
  cam.classList.add('flash');
  setTimeout(() => cam.classList.remove('flash'), 400);
  setQrStatus('تمت الإضافة: ' + text, false);

  submitQrAttendance(text, manual, isForgot);
}

async function qrTick() {
  if (!qrRunning) return;
  const video = $('qr-video');
  if (video.readyState === 2 || video.readyState === 4) {
    try {
      let text = null;
      if (qrDetector) {
        const res = await qrDetector.detect(video);
        if (res && res.length) text = res[0].rawValue;
      } else if (window.jsQR) {
        const w = video.videoWidth, h = video.videoHeight, s = Math.min(1, 640 / Math.max(w, h));
        qrCanvas.width = Math.round(w * s);
        qrCanvas.height = Math.round(h * s);
        qrCtx.drawImage(video, 0, 0, qrCanvas.width, qrCanvas.height);
        const d = qrCtx.getImageData(0, 0, qrCanvas.width, qrCanvas.height);
        const r = jsQR(d.data, d.width, d.height, { inversionAttempts: 'dontInvert' });
        if (r && r.data) text = r.data;
      }
      if (text) {
        clearTimeout(qrCodeGoneTimer);
        addQrEntry(text, false);
        qrCodeGoneTimer = setTimeout(() => {
          $('qr-cam').classList.remove('hold-err');
          qrLastErrorText = '';
        }, 600);
      }
    } catch (e) {}
  }
  setTimeout(() => { if (qrRunning) requestAnimationFrame(qrTick); }, 120);
}

async function startQrScanner() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    setQrStatus('الكاميرا غير مدعومة على هذا المتصفح.', true);
    return;
  }
  try {
    const constraints = qrUseFront
      ? { video: { facingMode: 'user' }, audio: false }
      : { video: { facingMode: { ideal: 'environment' } }, audio: false };
    qrStream = await navigator.mediaDevices.getUserMedia(constraints);
    qrTrack = qrStream.getVideoTracks()[0];
    $('qr-video').srcObject = qrStream;
    await $('qr-video').play();

    qrRunning = true;
    $('qr-cam').classList.add('on');
    $('qr-toggle').textContent = 'إيقاف الكاميرا';
    $('qr-flip').hidden = false;
    setQrStatus('جارٍ المسح...');
    const caps = (qrTrack.getCapabilities && qrTrack.getCapabilities()) || {};
    $('qr-torch').hidden = !caps.torch;
    qrTick();
  } catch (e) {
    setQrStatus('تم رفض إذن الكاميرا أو الكاميرا مشغولة.', true);
  }
}

function stopQrScanner() {
  qrRunning = false;
  qrTorchOn = false;
  if ($('qr-torch')) { $('qr-torch').hidden = true; $('qr-torch').classList.remove('primary'); }
  if ($('qr-flip')) $('qr-flip').hidden = true;
  if (qrStream) { qrStream.getTracks().forEach(t => t.stop()); qrStream = null; }
  qrTrack = null;
  if ($('qr-video')) $('qr-video').srcObject = null;
  if ($('qr-cam')) $('qr-cam').classList.remove('on');
  if ($('qr-toggle')) $('qr-toggle').textContent = 'تشغيل الكاميرا';
  setQrStatus('');
}

function populateQrDates() {
  const sel = $('qr-date-select');
  if (!sel) return;
  const fillOpts = (dates) => {
    const keep = sel.value;
    sel.replaceChildren(
      new Option('اليوم (تلقائي)', ''),
      ...(dates || []).map(d => new Option(d.date, d.date))
    );
    if (keep && [...sel.options].some(o => o.value === keep)) sel.value = keep;
    else if (dates && dates.length) sel.value = dates[0].date;
    syncCustomSelect('qr-date-select');
  };

  if (!adminAttDatesCache.length) {
    try {
      const cached = JSON.parse(localStorage.getItem('admin_att_dates_' + currentCohort));
      if (Array.isArray(cached) && cached.length) adminAttDatesCache = cached;
    } catch (e) {}
  }

  if (adminAttDatesCache.length) fillOpts(adminAttDatesCache);

  if (adminPinCache && navigator.onLine) {
    fetch(API, { method: 'POST', body: JSON.stringify({ action: 'adminGetAttDates', pin: adminPinCache }) })
      .then(r => r.json())
      .then(d => {
        if (d.ok) {
          adminAttDatesCache = d.dates || [];
          try { localStorage.setItem('admin_att_dates_' + currentCohort, JSON.stringify(adminAttDatesCache)); } catch (e) {}
          fillOpts(adminAttDatesCache);
        }
      }).catch(() => {});
  }
}

function setAdminAttMode(mode) {
  document.querySelectorAll('#admin-att-mode-switch .cat-btn').forEach(b => b.classList.toggle('active', b.dataset.attmode === mode));
  $('admin-att-qr-wrap').hidden = (mode !== 'qr');
  $('admin-att-dates-wrap').hidden = (mode !== 'dates');
  const activeWrap = mode === 'qr' ? $('admin-att-qr-wrap') : $('admin-att-dates-wrap');
  activeWrap.classList.remove('ui-anim-panel');
  void activeWrap.offsetWidth;
  activeWrap.classList.add('ui-anim-panel');
  if (mode === 'qr') {
    renderQrList();
    populateQrDates();
  } else {
    stopQrScanner();
    showAdminAttSubView('dates');
    loadAdminAttDates();
  }
}

document.querySelectorAll('#admin-att-mode-switch .cat-btn').forEach(btn => {
  btn.onclick = () => setAdminAttMode(btn.dataset.attmode);
});

$('qr-session-select').onchange = () => {
  $('qr-overlay-session').textContent = $('qr-session-select').value;
  qrLastAddedText = '';
  qrLastAddedTime = 0;
  qrLastErrorText = '';
  setQrStatus('');
  renderQrList();
};
$('qr-toggle').onclick = () => { qrRunning ? stopQrScanner() : startQrScanner(); };
$('qr-flip').onclick = () => { qrUseFront = !qrUseFront; if (qrRunning) { stopQrScanner(); startQrScanner(); } };
$('qr-torch').onclick = async () => {
  if (!qrTrack) return;
  try {
    qrTorchOn = !qrTorchOn;
    await qrTrack.applyConstraints({ advanced: [{ torch: qrTorchOn }] });
    $('qr-torch').style.background = qrTorchOn ? 'var(--accent-bright)' : '';
    $('qr-torch').style.color = qrTorchOn ? '#fff' : '';
  } catch (e) {
    qrTorchOn = false;
    setQrStatus('الفلاش غير مدعوم على هذه العدسة.', true);
  }
};

function handleQrManualAdd() {
  const val = $('qr-manual').value.trim();
  if (!val) { setQrStatus('اكتب اسم الشماس أولاً.', true); $('qr-manual').focus(); return; }
  const before = qrItems.length;
  addQrEntry(val, true);
  if (qrItems.length > before) $('qr-manual').value = '';
  $('qr-manual').focus();
}
$('qr-add-manual').onclick = handleQrManualAdd;
$('qr-manual').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); handleQrManualAdd(); } });

$('qr-copy-all').onclick = async () => {
  if (!qrItems.length) { setQrStatus('القائمة فارغة.', true); return; }
  const txt = qrItems.slice().reverse().map(i => i.text).join('\n');
  try { await navigator.clipboard.writeText(txt); setQrStatus('تم نسخ ' + qrItems.length + ' اسم.'); }
  catch (e) { setQrStatus('تعذر النسخ.', true); }
};

$('qr-clear').onclick = async () => {
  if (!qrItems.length) return;
  const ok = await showConfirmModal('مسح القائمة', `مسح جميع الأسماء المسجلة (${qrItems.length}) من الشاشة؟`, 'مسح');
  if (!ok) return;
  qrItems = [];
  saveQrItems();
  renderQrList();
  setQrStatus('تم مسح القائمة.');
};

/* --- Admin Pieces Manager (ألحان / مردات) --- */
let adminPiecesData = { 'ألحان': [], 'مردات': [] };
let adminPiecesTotalStudents = 0;
let adminPiecesActiveSheet = 'ألحان';
let adminPiecesLoaded = false;
let editingPieceCol = 0;


function loadAdminPieces() {
  if (!navigator.onLine) {
    $('admin-pieces-list').innerHTML = `<div style="text-align:center; padding:24px 0; font-weight:800; opacity:0.8;">${SVG_ICONS.wifiOff} هذه الصفحة تحتاج إلى اتصال بالإنترنت</div>`;
    return;
  }
  const wrap = $('admin-pieces-list');
  wrap.innerHTML = '<div class="skel-row"></div><div class="skel-row"></div><div class="skel-row"></div>';
  fetch(API, { method: 'POST', body: JSON.stringify({ action: 'adminGetPieces', pin: adminPinCache }) })
    .then(r => r.json())
    .then(d => {
      if (!d.ok) { wrap.textContent = d.error || 'تعذر التحميل'; return; }
      adminPiecesLoaded = true;
      adminPiecesData = d.pieces || { 'ألحان': [], 'مردات': [] };
      adminPiecesTotalStudents = Number(d.totalStudents) || 0;
      renderAdminPieces();
    })
    .catch(() => { wrap.textContent = 'خطأ في الاتصال بالانترنت'; });
}

document.querySelectorAll('#admin-pieces-switch .cat-btn').forEach(btn => {
  btn.onclick = () => {
    adminPiecesActiveSheet = btn.dataset.sheet;
    document.querySelectorAll('#admin-pieces-switch .cat-btn').forEach(b => b.classList.toggle('active', b === btn));
    closeSideDrawer();
    renderAdminPieces();
  };
});

$('ap-search').addEventListener('input', () => {
  $('btn-ap-search-clear').hidden = !$('ap-search').value;
  renderAdminPieces();
});

$('btn-ap-search-clear').onclick = () => {
  $('ap-search').value = '';
  $('btn-ap-search-clear').hidden = true;
  renderAdminPieces();
};

$('ap-year-filter').addEventListener('change', renderAdminPieces);

$('btn-pieces-refresh').onclick = () => loadAdminPieces();

if ($('btn-share-cohort-lib')) {
  $('btn-share-cohort-lib').onclick = async () => {
    const btn = $('btn-share-cohort-lib');
    const u = new URL(window.location.href);
    u.search = '?library=' + encodeURIComponent(currentCohort);
    u.hash = '';
    const shareUrl = u.toString();
    const label = getCohortLabel(currentCohort);

    if (navigator.share) {
      try {
        await navigator.share({
          title: `مكتبة الألحان — ${label}`,
          text: `مكتبة ألحان ومردات دفعة ${label}`,
          url: shareUrl
        });
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') return;
      }
    }

    const oldHtml = btn.innerHTML;
    try {
      await navigator.clipboard.writeText(shareUrl);
      btn.innerHTML = `${SVG_ICONS.check} تم النسخ`;
      setTimeout(() => { btn.innerHTML = oldHtml; }, 2200);
    } catch (e) {
      window.prompt('انسخ رابط المكتبة للمشاركة:', shareUrl);
    }
  };
}





/* --- Admin Quiz Manager (Cohort-Scoped) --- */
let adminQuizItems = [];

function renderAdminQuiz() {
  $('qz-count').textContent = adminQuizItems.length;
  const wrap = $('admin-quiz-list');
  wrap.replaceChildren();
  if (!adminQuizItems.length) {
    wrap.innerHTML = '<div style="text-align:center; opacity:0.65; font-size:13px; font-weight:700; padding:14px 0;">لا توجد أسئلة لهذه الدفعة بعد (تحتاج 3 أسئلة على الأقل لتشغيل اللعبة)</div>';
    return;
  }
  const frag = document.createDocumentFragment();
  adminQuizItems.forEach(q => {
    const card = document.createElement('div');
    card.className = 'piece-mgr-card';
    card.style.cssText = 'padding:10px 12px; gap:4px;';
    card.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
        <div style="flex:1; min-width:0;">
          ${q.situation ? `<div style="font-size:11.5px; color:#8b5cf6; font-weight:800;">${q.situation}</div>` : ''}
          <div style="font-size:13.5px; font-weight:800;">${q.priest}</div>
          <div style="font-size:13px; color:#10b981; font-weight:700; margin-top:2px;">↳ ${q.answer}</div>
        </div>
        <button type="button" class="switch-user-btn btn-del-qz" style="color:#ef4444; padding:3px 9px; font-size:12px;">حذف</button>
      </div>
    `;
    card.querySelector('.btn-del-qz').onclick = async () => {
      const ok = await showConfirmModal('حذف سؤال', `حذف السؤال <strong>${q.priest}</strong>؟`, 'حذف');
      if (!ok) return;
      fetch(API, { method: 'POST', body: JSON.stringify({ action: 'adminDeleteQuiz', pin: adminPinCache, id: q.id }) })
        .then(r => r.json())
        .then(d => {
          if (!d.ok) { alert(d.error || 'تعذر الحذف'); return; }
          adminQuizItems = adminQuizItems.filter(x => x.id !== q.id);
          renderAdminQuiz();
        })
        .catch(() => alert('خطأ في الاتصال بالانترنت'));
    };
    frag.appendChild(card);
  });
  wrap.appendChild(frag);
}

function loadAdminQuiz() {
  const wrap = $('admin-quiz-list');
  wrap.innerHTML = '<div class="skel-row"></div><div class="skel-row"></div>';
  fetch(API, { method: 'POST', body: JSON.stringify({ action: 'adminGetQuiz', pin: adminPinCache }) })
    .then(r => r.json())
    .then(d => {
      if (!d.ok) { wrap.textContent = d.error || 'تعذر التحميل'; return; }
      adminQuizItems = d.items || [];
      renderAdminQuiz();
    })
    .catch(() => { wrap.textContent = 'خطأ في الاتصال بالانترنت'; });
}

if ($('btn-open-quiz-mgr')) {
  $('btn-open-quiz-mgr').onclick = () => {
    $('qz-situation').value = '';
    $('qz-priest').value = '';
    $('qz-answer').value = '';
    $('qz-error').textContent = '';
    openSideDrawer('أسئلة اختبر معلوماتك', $('admin-quiz-box'));
    loadAdminQuiz();
  };
}

if ($('btn-qz-save')) {
  $('btn-qz-save').onclick = () => {
    const situation = $('qz-situation').value.trim();
    const priest = $('qz-priest').value.trim();
    const answer = $('qz-answer').value.trim();
    $('qz-error').textContent = '';
    if (!priest || !answer) {
      $('qz-error').textContent = 'اكتب السؤال والإجابة الصحيحة';
      return;
    }
    const btn = $('btn-qz-save');
    btn.disabled = true;
    btn.textContent = 'جارٍ الإضافة...';
    fetch(API, { method: 'POST', body: JSON.stringify({ action: 'adminAddQuiz', pin: adminPinCache, situation, priest, answer }) })
      .then(r => r.json())
      .then(d => {
        btn.disabled = false;
        btn.textContent = 'إضافة السؤال';
        if (!d.ok) { $('qz-error').textContent = d.error || 'تعذر الإضافة'; return; }
        adminQuizItems.unshift(d.item);
        $('qz-situation').value = '';
        $('qz-priest').value = '';
        $('qz-answer').value = '';
        renderAdminQuiz();
        $('qz-priest').focus();
      })
      .catch(() => {
        btn.disabled = false;
        btn.textContent = 'إضافة السؤال';
        $('qz-error').textContent = 'خطأ في الاتصال بالانترنت';
      });
  };
}

function toLocalDatetimeValue(ms) {
  const dt = new Date(ms);
  const pad = n => String(n).padStart(2, '0');
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
}

function fmtCloseDateShort(ms) {
  if (!ms) return '';
  const dt = new Date(ms);
  const pad = n => String(n).padStart(2, '0');
  return `${dt.getDate()}/${dt.getMonth() + 1} ${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
}

function syncCloseAtVisibility() {
  const isAlhan = adminPiecesActiveSheet === 'ألحان';
  const isOpen = $('pf-closed').checked;
  const alwaysOpen = $('pf-always-open') && $('pf-always-open').checked;
  $('pf-close-at-wrap').hidden = !(isAlhan && isOpen);
  if ($('pf-close-at-date-row')) $('pf-close-at-date-row').hidden = alwaysOpen;
  if (isAlhan && isOpen && !alwaysOpen && !$('pf-close-at').value) {
    $('pf-close-at').value = toLocalDatetimeValue(Date.now() + 7 * 24 * 3600 * 1000);
  }
}

if ($('pf-always-open')) {
  $('pf-always-open').addEventListener('change', syncCloseAtVisibility);
}

$('pf-closed').addEventListener('change', () => {
  $('pf-closed-lbl').textContent = $('pf-closed').checked ? 'مفتوح للتسميع' : 'مغلق (مخفي)';
  syncCloseAtVisibility();
});

if ($('btn-pf-week')) {
  $('btn-pf-week').onclick = () => {
    $('pf-close-at').value = toLocalDatetimeValue(Date.now() + 7 * 24 * 3600 * 1000);
  };
}

function openPieceForm(pieceObj) {
  editingPieceCol = pieceObj ? pieceObj.col : 0;
  editingPieceTitle = pieceObj ? pieceObj.title : '';
  editingPieceHasRef = !!(pieceObj && pieceObj.hasRef);
  const isAlhan = adminPiecesActiveSheet === 'ألحان';
  $('pf-heading').textContent = pieceObj
    ? `تعديل (${adminPiecesActiveSheet})`
    : `إضافة جديد في (${adminPiecesActiveSheet})`;
  $('pf-title').value = pieceObj ? pieceObj.title : '';
  if ($('pf-year')) $('pf-year').value = pieceObj ? (pieceObj.yearLabel || '') : '';
  $('pf-url').value = pieceObj ? (pieceObj.url || '') : '';
  if ($('pf-pdf-url')) $('pf-pdf-url').value = pieceObj ? (pieceObj.pdfUrl || '') : '';
  $('pf-gametext').value = pieceObj ? (pieceObj.gameText || '') : '';
  $('pf-in-game').checked = pieceObj ? !!pieceObj.inGame : false;
  $('pf-piece-coupons-lbl').textContent = isAlhan ? 'كوبونات اللحن' : 'كوبونات المرد';
  $('pf-piece-coupons').value = pieceObj ? (pieceObj.pieceCoupons || 0) : 0;
  $('pf-coupons').value = pieceObj ? (pieceObj.challengeCoupons || 0) : 0;

  $('pf-closed').checked = pieceObj ? !pieceObj.closed : true;
  $('pf-closed-lbl').textContent = $('pf-closed').checked ? 'مفتوح للتسميع' : 'مغلق (مخفي)';

  if (isAlhan) {
    if (pieceObj && pieceObj.closeAt) {
      if ($('pf-always-open')) $('pf-always-open').checked = false;
      $('pf-close-at').value = toLocalDatetimeValue(pieceObj.closeAt);
    } else if (pieceObj && !pieceObj.closed && !pieceObj.closeAt) {
      if ($('pf-always-open')) $('pf-always-open').checked = true;
      $('pf-close-at').value = '';
    } else {
      if ($('pf-always-open')) $('pf-always-open').checked = false;
      $('pf-close-at').value = toLocalDatetimeValue(Date.now() + 7 * 24 * 3600 * 1000);
    }
  } else {
    if ($('pf-always-open')) $('pf-always-open').checked = false;
    $('pf-close-at').value = '';
  }

  $('pf-ref-file').value = '';
  if ($('pf-ref-drop-txt')) $('pf-ref-drop-txt').textContent = 'اسحب ملف الصوت هنا أو اضغط للاختيار';
  if ($('pf-ref-dropzone')) $('pf-ref-dropzone').classList.remove('has-file', 'is-dragover');
  $('pf-ref-status').textContent = editingPieceHasRef
    ? 'يوجد تسجيل مرجعي محفوظ. اسحب أو اختر ملفاً جديداً لو عايز تستبدله.'
    : 'لا يوجد تسجيل مرجعي بعد.';
  $('btn-pf-ref-del').hidden = !editingPieceHasRef;

  $('pf-closed-wrap').hidden = !isAlhan;
  syncCloseAtVisibility();
  $('pf-coupons-wrap').hidden = isAlhan;
  $('pf-error').textContent = '';
  openSideDrawer(
    pieceObj ? `تعديل (${adminPiecesActiveSheet})` : `إضافة جديد في (${adminPiecesActiveSheet})`,
    $('piece-form-box')
  );
  $('pf-title').focus();
}

$('btn-piece-add-new').onclick = () => openPieceForm(null);
$('btn-pf-cancel').onclick = () => { closeSideDrawer(); };

(function initRefDropzone() {
  const dz = $('pf-ref-dropzone');
  const inp = $('pf-ref-file');
  const txt = $('pf-ref-drop-txt');
  if (!dz || !inp || !txt) return;

  const setPickedFile = (file) => {
    if (!file) return;
    if (!file.type.startsWith('audio/') && !/\.(mp3|m4a|wav|ogg|webm|aac|flac)$/i.test(file.name)) {
      $('pf-error').textContent = 'اختر ملف صوتي صالح (MP3, M4A, WAV, OGG)';
      return;
    }
    $('pf-error').textContent = '';
    const dt = new DataTransfer();
    dt.items.add(file);
    inp.files = dt.files;
    txt.textContent = file.name;
    dz.classList.add('has-file');
  };

  dz.onclick = () => inp.click();
  dz.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inp.click(); } };

  inp.onchange = () => {
    const f = inp.files && inp.files[0];
    if (f) {
      txt.textContent = f.name;
      dz.classList.add('has-file');
    } else {
      txt.textContent = 'اسحب ملف الصوت هنا أو اضغط للاختيار';
      dz.classList.remove('has-file');
    }
  };

  ['dragenter', 'dragover'].forEach(ev => {
    dz.addEventListener(ev, (e) => {
      e.preventDefault();
      e.stopPropagation();
      dz.classList.add('is-dragover');
    });
  });

  ['dragleave', 'drop'].forEach(ev => {
    dz.addEventListener(ev, (e) => {
      e.preventDefault();
      e.stopPropagation();
      dz.classList.remove('is-dragover');
    });
  });

  dz.addEventListener('drop', (e) => {
    const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (f) setPickedFile(f);
  });
})();

$('btn-pf-save').onclick = async () => {
  const title = $('pf-title').value.trim();
  const yearLabel = $('pf-year') ? $('pf-year').value : '';
  const url = $('pf-url').value.trim();
  const pdfUrl = $('pf-pdf-url') ? $('pf-pdf-url').value.trim() : '';
  const gameText = $('pf-gametext').value.trim();
  const inGame = $('pf-in-game').checked;
  const pieceCoupons = Number($('pf-piece-coupons').value) || 0;
  const challengeCoupons = Number($('pf-coupons').value) || 0;
  const closed = !$('pf-closed').checked;
  const alwaysOpen = adminPiecesActiveSheet === 'ألحان' && !closed && $('pf-always-open') && $('pf-always-open').checked;
  const closeAtRaw = (adminPiecesActiveSheet === 'ألحان' && !closed && !alwaysOpen) ? $('pf-close-at').value : '';
  const closeAt = closeAtRaw ? new Date(closeAtRaw).getTime() : 0;
  const refFile = $('pf-ref-file').files && $('pf-ref-file').files[0];

  if (!title) { $('pf-error').textContent = 'اكتب اسم المحفوظ'; $('pf-title').focus(); return; }
  if (inGame && !gameText) { $('pf-error').textContent = 'اكتب كلمات المحفوظ الأول عشان تضيفه للعبة الكلمات'; $('pf-gametext').focus(); return; }
  if (refFile && refFile.size > 10 * 1024 * 1024) { $('pf-error').textContent = 'ملف المرجع كبير (أكتر من 10 ميجا)، حوّله m4a أو mp3.'; return; }
  $('pf-error').textContent = '';
  const btn = $('btn-pf-save');
  btn.disabled = true;
  btn.textContent = 'جارٍ الحفظ...';
  let refMsg = '';

  try {
    if (editingPieceCol && editingPieceHasRef && editingPieceTitle && editingPieceTitle !== title) {
      await postJson({ action: 'adminRenameRef', pin: adminPinCache, sheet: adminPiecesActiveSheet, oldTitle: editingPieceTitle, newTitle: title });
      delete refCache[currentCohort + '|' + adminPiecesActiveSheet + '|' + editingPieceTitle];
    }

    const d = await postJson({
      action: 'adminSavePiece', pin: adminPinCache, sheet: adminPiecesActiveSheet,
      col: editingPieceCol, title, yearLabel, url, pdfUrl, gameText, inGame, pieceCoupons, challengeCoupons, closed, closeAt, alwaysOpen
    });
    if (!d.ok) throw new Error(d.error || 'تعذر الحفظ');
    if (d.col) editingPieceCol = d.col;
    editingPieceTitle = title;

    if (refFile) {
      try {
        btn.textContent = 'جارٍ فحص التسجيل المرجعي...';
        if (!window.Melody) throw new Error('ملف melody.js مش محمّل');
        const feat = await Melody.analyze(await blobToArrayBuffer(refFile));
        if (feat.voicedCount < Melody.CFG.MIN_VOICED) throw new Error('الملف مفيهوش لحن أو صوت واضح');
        btn.textContent = 'جارٍ رفع المرجع...';
        const up = await postJson({
          action: 'adminSaveRef', pin: adminPinCache, sheet: adminPiecesActiveSheet, title,
          mime: refFile.type || 'audio/mp4', audio: await fileToB64(refFile)
        });
        if (!up.ok) throw new Error(up.error || 'تعذر رفع المرجع');
        delete refCache[currentCohort + '|' + adminPiecesActiveSheet + '|' + title];
        refDbDel(currentCohort + '|' + adminPiecesActiveSheet + '|' + title);
        editingPieceHasRef = true;
      } catch (e) {
        refMsg = 'تم حفظ المحفوظ لكن المرجع لم يُحفظ: ' + (e.message || e) + '\nجرّب ملف m4a أو mp3.';
      }
    }

    if (refMsg) $('pf-error').textContent = refMsg;
    else closeSideDrawer();
    loadAdminPieces();
    refreshLists().catch(() => {});
  } catch (e) {
    $('pf-error').textContent = e.message || 'خطأ في الاتصال بالانترنت';
  } finally {
    btn.disabled = false;
    btn.textContent = 'حفظ';
  }
};

function renderAdminPieces() {
  $('ap-count-alhan').textContent = (adminPiecesData['ألحان'] || []).length;
  $('ap-count-marad').textContent = (adminPiecesData['مردات'] || []).length;

  const isAlhan = adminPiecesActiveSheet === 'ألحان';
  const rawList = adminPiecesData[adminPiecesActiveSheet] || [];
  const q = norm($('ap-search') ? $('ap-search').value : '');
  const words = q.split(' ').filter(Boolean);
  const yrFilter = $('ap-year-filter') ? $('ap-year-filter').value : '';

  const list = rawList.filter(p => {
    if (yrFilter === '__NONE__' && p.yearLabel) return false;
    if (yrFilter && yrFilter !== '__NONE__' && p.yearLabel !== yrFilter) return false;
    if (!q) return true;
    const hay = norm(`${p.title} ${p.yearLabel || ''}`);
    return words.every(w => hay.includes(w));
  });

  const wrap = $('admin-pieces-list');
  wrap.style.gap = '8px';
  wrap.replaceChildren();

  if (!list.length) {
    wrap.textContent = rawList.length ? 'لا توجد محفوظات مطابقة للفلتر' : 'لا توجد محفوظات في هذا القسم حالياً';
    return;
  }

  const bStyle = 'padding:2px 7px; font-size:11px; line-height:1.35;';

  list.forEach(p => {
    const card = document.createElement('div');
    card.className = 'piece-mgr-card' + (isAlhan && p.closed ? ' is-closed' : '');
    card.style.cssText = 'padding:10px 12px; gap:7px;';

    // Row 1: Title + Toggle + Edit button
    const top = document.createElement('div');
    top.style.cssText = 'display:flex; align-items:center; justify-content:space-between; gap:8px;';

    const titleEl = document.createElement('div');
    titleEl.className = 'piece-mgr-title';
    titleEl.style.cssText = 'font-size:14px; font-weight:800; line-height:1.3; flex:1; min-width:0;';
    titleEl.textContent = p.title;

    const ctrls = document.createElement('div');
    ctrls.style.cssText = 'display:flex; align-items:center; gap:6px; flex-shrink:0;';

    if (isAlhan) {
      const lbl = document.createElement('label');
      lbl.className = 'toggle-switch';
      lbl.style.cssText = 'gap:4px; font-size:11px;';
      const inp = document.createElement('input');
      inp.type = 'checkbox';
      inp.checked = !p.closed;
      const track = document.createElement('span');
      track.className = 'toggle-track';
      const txt = document.createElement('span');
      txt.textContent = p.closed ? 'مغلق' : 'مفتوح';
      inp.onchange = () => {
        const nextClosed = !inp.checked;
        p.closed = nextClosed;
        txt.textContent = nextClosed ? 'مغلق' : 'مفتوح';
        card.classList.toggle('is-closed', nextClosed);
        inp.disabled = true;
        fetch(API, {
          method: 'POST',
          body: JSON.stringify({ action: 'adminTogglePieceClosed', pin: adminPinCache, col: p.col, closed: nextClosed })
        })
          .then(r => r.json())
          .then(res => {
            inp.disabled = false;
            if (!res.ok) {
              p.closed = !nextClosed;
              inp.checked = !p.closed;
              txt.textContent = p.closed ? 'مغلق' : 'مفتوح';
              card.classList.toggle('is-closed', p.closed);
              alert(res.error || 'تعذر التحديث');
            } else {
              refreshLists().catch(() => {});
            }
          })
          .catch(() => {
            inp.disabled = false;
            p.closed = !nextClosed;
            inp.checked = !p.closed;
            txt.textContent = p.closed ? 'مغلق' : 'مفتوح';
            card.classList.toggle('is-closed', p.closed);
            alert('خطأ في الاتصال بالانترنت');
          });
      };
      lbl.append(inp, track, txt);
      ctrls.appendChild(lbl);
    }

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'switch-user-btn';
    editBtn.style.cssText = 'padding:4px 9px; font-size:11.5px;';
    editBtn.innerHTML = `${SVG_ICONS.edit} تعديل`;
    editBtn.onclick = () => openPieceForm(p);
    ctrls.appendChild(editBtn);

    top.append(titleEl, ctrls);

    // Row 2: Compact single-line badges
    const meta = document.createElement('div');
    meta.className = 'piece-mgr-meta';
    meta.style.cssText = 'display:flex; flex-wrap:wrap; align-items:center; gap:5px; margin:0;';

    const sent = Number(p.sentCount ?? p.doneCount ?? 0);
    const pend = Number(p.pendingCount || 0);
    const tot = typeof adminPiecesTotalStudents !== 'undefined' ? adminPiecesTotalStudents : 0;
    const sentTxt = tot > 0 ? `${SVG_ICONS.users} ${sent}/${tot}` : `${SVG_ICONS.users} ${sent}`;
    const pendTxt = pend > 0 ? ` (+${pend})` : '';
    if (p.yearLabel) {
      meta.innerHTML += `<span class="a-badge a-ok" style="${bStyle}">${p.yearLabel}</span>`;
    }
    meta.innerHTML += `<span class="a-badge ${sent > 0 ? 'a-prog' : 'a-rem'}" style="${bStyle}">${sentTxt}${pendTxt}</span>`;
    meta.innerHTML += `<span class="a-badge a-gold" style="${bStyle}">${SVG_ICONS.ticket} ${p.pieceCoupons || 0}</span>`;
    if (!isAlhan) {
      meta.innerHTML += `<span class="a-badge a-purple" style="${bStyle}">${SVG_ICONS.dice} ${p.challengeCoupons || 0}</span>`;
    }
    if (p.hasRef) {
      meta.innerHTML += `<span class="a-badge a-prog" style="${bStyle}">${SVG_ICONS.music} مرجع</span>`;
    }
    if (p.url) {
      meta.innerHTML += `<a class="a-badge a-ok" href="${p.url}" target="_blank" rel="noopener" title="رابط الاستماع" style="text-decoration:none;${bStyle}">${SVG_ICONS.link}</a>`;
    }
    if (p.pdfUrl) {
      meta.innerHTML += `<a class="a-badge a-rem" href="${p.pdfUrl}" target="_blank" rel="noopener" title="ملف PDF" style="text-decoration:none;${bStyle}">${SVG_ICONS.doc} PDF</a>`;
    }
    if (p.gameText) {
      meta.innerHTML += `<span class="a-badge a-ok" title="كلمات" style="${bStyle}">${SVG_ICONS.doc}</span>`;
    }
    if (p.inGame) {
      meta.innerHTML += `<span class="a-badge a-purple" title="في اللعبة" style="${bStyle}">${SVG_ICONS.puzzle}</span>`;
    }
    if (isAlhan && !p.closed) {
      if (p.closeAt) {
        meta.innerHTML += `<span class="a-badge a-rem" style="${bStyle}">${SVG_ICONS.hourglass} ${fmtCloseDateShort(p.closeAt)}</span>`;
      } else {
        meta.innerHTML += `<span class="a-badge a-prog" style="${bStyle}">${SVG_ICONS.infinity} مفتوح دائماً</span>`;
      }
    }

    card.append(top, meta);
    wrap.appendChild(card);
  });
}

/* --- Admin Tabs, Audit, Change Password & Curriculum (Synced) --- */
function switchAdminTab(tab) {
  closeSideDrawer(true);
  if (tab !== 'att' && typeof stopQrScanner === 'function') stopQrScanner();
  const aMap = {
    audit: $('admin-tab-audit'),
    students: $('admin-tab-students'),
    att: $('admin-tab-att'),
    pieces: $('admin-tab-pieces'),
    curr: $('admin-tab-curr'),
    stats: $('admin-tab-stats')
  };
  Object.entries(aMap).forEach(([k, el]) => {
    if (!el) return;
    const show = (k === tab);
    el.hidden = !show;
    el.classList.remove('ui-anim-tab');
    if (show) { void el.offsetWidth; el.classList.add('ui-anim-tab'); }
  });
  document.querySelectorAll('#admin-bottom-bar .tab-item').forEach(el => {
    el.classList.toggle('active', el.dataset.atab === tab);
  });
  if (tab === 'att' && typeof renderQrList === 'function') { renderQrList(); populateQrDates(); }
  if (tab === 'pieces' && !adminPiecesLoaded) loadAdminPieces();
  if (tab === 'curr' && !adminCurrLoaded) loadAdminCurriculum();
}

$('btn-open-admin-cpin').onclick = () => {
  $('admin-season-box').hidden = true;
  $('admin-new-pin').value = '';
  $('admin-new-pin-conf').value = '';
  $('admin-cpin-msg').textContent = '';
  $('admin-change-pin-box').hidden = !$('admin-change-pin-box').hidden;
  if (!$('admin-change-pin-box').hidden) { $('admin-change-pin-box').classList.remove('ui-anim-box'); void $('admin-change-pin-box').offsetWidth; $('admin-change-pin-box').classList.add('ui-anim-box'); }
  if (!$('admin-change-pin-box').hidden) $('admin-new-pin').focus();
};

$('btn-cancel-admin-pin').onclick = () => { $('admin-change-pin-box').hidden = true; };

$('btn-save-admin-pin').onclick = () => {
  const clean = v => String(v || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).trim();
  const p1 = clean($('admin-new-pin').value);
  const p2 = clean($('admin-new-pin-conf').value);
  $('admin-cpin-msg').textContent = '';

  if (p1.length < 4 || p1.length > 24) { $('admin-cpin-msg').textContent = 'كلمة السر لازم تكون من 4 إلى 24 حرف أو رقم'; return; }
  if (p1 !== p2) { $('admin-cpin-msg').textContent = 'كلمتين السر مش متطابقين'; return; }

  $('btn-save-admin-pin').disabled = true;
  $('btn-save-admin-pin').textContent = 'جارٍ الحفظ...';

  fetch(API, { method: 'POST', body: JSON.stringify({ action: 'adminChangePin', pin: adminPinCache, newPin: p1 }) })
    .then(r => r.json())
    .then(d => {
      $('btn-save-admin-pin').disabled = false;
      $('btn-save-admin-pin').textContent = 'حفظ كلمة السر';
      if (!d.ok) { $('admin-cpin-msg').textContent = d.error || 'حدث خطأ'; return; }
      adminPinCache = p1;
      try { localStorage.setItem('saved_admin_pin', p1); } catch (e) {}
      $('admin-change-pin-box').hidden = true;
      alert('تم تغيير كلمة السر بنجاح');
    })
    .catch(() => {
      $('btn-save-admin-pin').disabled = false;
      $('btn-save-admin-pin').textContent = 'حفظ كلمة السر';
      $('admin-cpin-msg').textContent = 'خطأ في الاتصال بالانترنت';
    });
};

const QUICK_COMMENTS = [
  'تحفة برافو',
  'جيد، لكن راجع النطق',
  'جيد، لكن راجع لحن المرد',
  'حاول مرة أخرى بتركيز أكثر',
  'محتاج نحفظه من الأول تاني'
];

function updatePendingBadge(count) {
  const b = $('admin-pending-badge');
  b.textContent = count;
  b.hidden = count <= 0;
}

document.querySelectorAll('.admin-audit-sort-btn').forEach(btn => {
  btn.onclick = () => {
    adminAuditSortBy = btn.dataset.asort;
    document.querySelectorAll('.admin-audit-sort-btn').forEach(b => b.classList.toggle('active', b === btn));
    renderAdminAudit();
  };
});

function loadAdminAudit() {
  if (!adminPinCache) return;
  $('admin-audit-list').innerHTML = '<div class="skel-row"></div><div class="skel-row"></div>';
  $('admin-audit-empty').hidden = true;

  fetch(API, { method: 'POST', body: JSON.stringify({ action: 'adminOverview', pin: adminPinCache, force: true }) })
    .then(r => r.json())
    .then(d => {
      if (!d.ok) return;
      applyAdminBundle(d, false);
      loadAdminDuels();
      saveAdminCache(d.adminName);
    })
    .catch(() => { $('admin-audit-list').textContent = 'تعذر تحميل التسجيلات'; });
}
$('btn-audit-refresh').onclick = () => {
  if (adminAuditMode === 'recents') loadAdminRecents();
  else loadAdminAudit();
};
if ($('btn-students-refresh')) {
  $('btn-students-refresh').onclick = () => {
    loadAdminAudit();
    refreshLists().catch(() => {});
  };
}

function renderAdminDone(names) {
  const box = $('admin-done-list');
  box.replaceChildren(...names.map(n => Object.assign(document.createElement('div'), { className: 'done-item', textContent: n })));
  $('admin-done-card').hidden = names.length === 0;
}

function buildDuelJudgeCard(m) {
  const card = document.createElement('div');
  card.className = 'audit-card duel-judge-card';
  card.innerHTML = `
    <div class="duel-j-title">${avatarImgHtml(m.p1, 'avatar-xs')} ${m.p1} <span class="duel-vs-badge">VS</span> ${avatarImgHtml(m.p2, 'avatar-xs')} ${m.p2}</div>
    <div class="audit-meta">${m.category} — ${m.piece} — ${m.time}</div>
    <div class="duel-admin-box">
      <div class="duel-admin-p">
        <div class="duel-p-head">
          <strong class="duel-p-name">${m.p1}</strong>
          <div class="d-sc1 audit-score" style="margin:0;"></div>
        </div>
        <div class="d-slot1" style="margin-top:8px;">
          <button type="button" class="btn-play-aud duel-play-btn">${SVG_ICONS.play} تشغيل صوت ${m.p1}</button>
        </div>
      </div>
      <div class="duel-admin-p duel-p-sep">
        <div class="duel-p-head">
          <strong class="duel-p-name">${m.p2}</strong>
          <div class="d-sc2 audit-score" style="margin:0;"></div>
        </div>
        <div class="d-slot2" style="margin-top:8px;">
          <button type="button" class="btn-play-aud duel-play-btn">${SVG_ICONS.play} تشغيل صوت ${m.p2}</button>
        </div>
      </div>
    </div>
    <div class="duel-judge-grid">
      <button type="button" class="btn-ok-aud duel-j-btn" data-out="P1">${SVG_ICONS.check} <span>فوز ${m.p1} <b dir="ltr">(+5)</b></span></button>
      <button type="button" class="btn-ok-aud duel-j-btn" data-out="P2">${SVG_ICONS.check} <span>فوز ${m.p2} <b dir="ltr">(+5)</b></span></button>
      <button type="button" class="duel-draw-btn duel-j-btn" data-out="DRAW">تعادل</button>
      <button type="button" class="btn-no-aud duel-j-btn" data-out="CANCEL">${SVG_ICONS.close} <span>إلغاء</span></button>
    </div>
  `;
  renderScoreBadges(card.querySelector('.d-sc1'), m.p1Scores);
  renderScoreBadges(card.querySelector('.d-sc2'), m.p2Scores);

  const bindPlay = (slotSel, playerKey, playerName) => {
    const slot = card.querySelector(slotSel);
    const btn = slot.querySelector('button');
    btn.onclick = () => {
      btn.disabled = true;
      btn.innerHTML = `${SVG_ICONS.load} جارٍ...`;
      fetch(API, { method: 'POST', body: JSON.stringify({ action: 'adminDuelAudio', pin: adminPinCache, duelId: m.duelId, player: playerKey }) })
        .then(r => r.json())
        .then(a => {
          if (!a.ok) throw new Error(a.error || 'خطأ');
          mountCustomAudioPlayer(slot, 'data:' + a.mime + ';base64,' + a.data, true);
        })
        .catch(e => { alert(e.message); btn.disabled = false; btn.innerHTML = `${SVG_ICONS.play} تشغيل صوت ${playerName}`; });
    };
  };
  bindPlay('.d-slot1', 'P1', m.p1);
  bindPlay('.d-slot2', 'P2', m.p2);

  card.querySelectorAll('button[data-out]').forEach(b => {
    b.onclick = () => {
      card.querySelectorAll('button[data-out]').forEach(x => x.disabled = true);
      fetch(API, { method: 'POST', body: JSON.stringify({ action: 'adminDuelJudge', pin: adminPinCache, duelId: m.duelId, outcome: b.dataset.out }) })
        .then(r => r.json())
        .then(res => {
          if (!res.ok) { alert(res.error || 'تعذر الحفظ'); card.querySelectorAll('button[data-out]').forEach(x => x.disabled = false); return; }
          adminDuelsItems = adminDuelsItems.filter(x => x.duelId !== m.duelId);
          renderAdminAudit();
        })
        .catch(() => { alert('خطأ في الاتصال'); card.querySelectorAll('button[data-out]').forEach(x => x.disabled = false); });
    };
  });

  return card;
}

function parseAuditTs(x) {
  const raw = Number(x.ts ?? x.created_at ?? x.createdAt);
  if (raw > 1e11) return raw;
  if (raw > 1e9) return raw * 1000;
  if (x.time) {
    const s = String(x.time)
      .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
      .replace(/ص/g, 'AM')
      .replace(/م/g, 'PM')
      .trim();
    const m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})(?:[,\s]+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?)?/i);
    if (m) {
      let [, d, mo, y, h = '0', mi = '0', se = '0', ap = ''] = m;
      y = y.length === 2 ? 2000 + Number(y) : Number(y);
      let hr = Number(h);
      if (ap) {
        ap = ap.toUpperCase();
        if (ap === 'PM' && hr < 12) hr += 12;
        if (ap === 'AM' && hr === 12) hr = 0;
      }
      const parsed = new Date(y, Number(mo) - 1, Number(d), hr, Number(mi), Number(se)).getTime();
      if (!Number.isNaN(parsed)) return parsed;
    }
    const d2 = Date.parse(s);
    if (!Number.isNaN(d2)) return d2;
  }
  return Number(x.row) || 0;
}

function renderAdminAudit() {
  if ($('admin-duels-section')) $('admin-duels-section').hidden = true;
  const list = $('admin-audit-list');
  list.replaceChildren();

  const items = [
    ...adminPendingItems.map(x => ({ ...x, _kind: 'sub', _ts: parseAuditTs(x), _who: x.name || '' })),
    ...adminDuelsItems.map(x => ({ ...x, _kind: 'duel', _ts: parseAuditTs(x), _who: x.p1 || '' }))
  ];
  const isExtra = it => (it._kind === 'duel' || String(it.category || '').includes('تحدي')) ? 1 : 0;

  if (adminAuditSortBy === 'time') {
    items.sort((a, b) => (a._ts - b._ts) || ((a.row || 0) - (b.row || 0)));
  } else if (adminAuditSortBy === 'priority') {
    items.sort((a, b) => (isExtra(a) - isExtra(b)) || (a._ts - b._ts) || ((a.row || 0) - (b.row || 0)));
  } else if (adminAuditSortBy === 'piece') {
    items.sort((a, b) => String(a.piece || '').localeCompare(String(b.piece || ''), 'ar') || (a._ts - b._ts));
  } else if (adminAuditSortBy === 'student') {
    items.sort((a, b) => String(a._who || '').localeCompare(String(b._who || ''), 'ar') || (a._ts - b._ts));
  }

  updatePendingBadge(items.length);
  $('admin-audit-empty').hidden = items.length > 0;

  items.forEach(it => {
    if (it._kind === 'duel') {
      list.appendChild(buildDuelJudgeCard(it));
      return;
    }
    const c = document.createElement('div');
    c.className = 'audit-card';
    c.innerHTML = `
      <div class="audit-who"></div>
      <div class="audit-meta"></div>
      <div class="audit-score"></div>
      <div class="audit-slot"></div>
      <div class="audit-cmp"></div>
      <div class="quick-chips"></div>
      <input class="audit-comment" type="text" placeholder="اكتب تعليقاً (اختياري)...">
      <div class="audit-actions">
        <button type="button" class="btn-play-aud">${SVG_ICONS.play} تشغيل</button>
        <button type="button" class="btn-ok-aud">${SVG_ICONS.check} قبول</button>
        <button type="button" class="btn-no-aud">${SVG_ICONS.close} رفض</button>
      </div>
    `;
    c.querySelector('.audit-who').innerHTML = `<span style="display:inline-flex; align-items:center; gap:8px;">${avatarImgHtml(it.name, 'avatar-sm')}<span></span></span>`;
    c.querySelector('.audit-who span span').textContent = it.name;
    c.querySelector('.audit-meta').textContent = `${it.category} — ${it.piece} — ${it.time}`;
    renderScoreBadges(c.querySelector('.audit-score'), it.scores);

    const commentInput = c.querySelector('.audit-comment');
    const chipsWrap = c.querySelector('.quick-chips');
    QUICK_COMMENTS.forEach(txt => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'q-chip';
      chip.textContent = txt;
      chip.onclick = () => { commentInput.value = txt; };
      chipsWrap.appendChild(chip);
    });

    c.querySelector('.btn-play-aud').onclick = e => playAdminAudio(it, c, e.currentTarget);
    c.querySelector('.btn-ok-aud').onclick = () => actAdminAudit('adminApprove', it.row, c, commentInput.value);
    c.querySelector('.btn-no-aud').onclick = () => actAdminAudit('adminReject', it.row, c, commentInput.value);
    list.appendChild(c);
  });
  staggerAnim(list, '.audit-card');
}

let _activeCustomAudios = [];

function mountCustomAudioPlayer(container, src, autoplay = true) {
  container.replaceChildren();
  const au = new Audio();
  au.preload = 'metadata';
  au.src = src;
  _activeCustomAudios.push(au);

  const player = document.createElement('div');
  player.className = 'g-audio-player';

  const mainRow = document.createElement('div');
  mainRow.className = 'g-ap-main';

  const playBtn = document.createElement('button');
  playBtn.type = 'button';
  playBtn.className = 'g-ap-play';
  playBtn.setAttribute('aria-label', 'تشغيل أو إيقاف');
  playBtn.innerHTML = iconPlay;

  const trackWrap = document.createElement('div');
  trackWrap.className = 'g-ap-track-wrap';

  const seek = document.createElement('input');
  seek.type = 'range';
  seek.className = 'g-ap-seek';
  seek.min = '0';
  seek.max = '100';
  seek.step = '0.1';
  seek.value = '0';

  const times = document.createElement('div');
  times.className = 'g-ap-times';
  const curLbl = document.createElement('span');
  curLbl.textContent = '0:00';
  const durLbl = document.createElement('span');
  durLbl.textContent = '0:00';
  times.append(curLbl, durLbl);

  trackWrap.append(seek, times);

  const muteBtn = document.createElement('button');
  muteBtn.type = 'button';
  muteBtn.className = 'g-ap-mute';
  muteBtn.setAttribute('aria-label', 'كتم الصوت');
  muteBtn.innerHTML = '<svg class="ic ic-sm" viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02z"/></svg>';

  mainRow.append(playBtn, trackWrap, muteBtn);

  const spWrap = document.createElement('div');
  spWrap.className = 'speed-controls';
  spWrap.style.margin = '0';
  [1, 1.5, 2].forEach(sp => {
    const spBtn = document.createElement('button');
    spBtn.type = 'button';
    spBtn.className = 'speed-btn' + (sp === 1 ? ' active' : '');
    spBtn.textContent = sp + 'x';
    spBtn.onclick = () => {
      au.playbackRate = sp;
      spWrap.querySelectorAll('.speed-btn').forEach(b => b.classList.remove('active'));
      spBtn.classList.add('active');
    };
    spWrap.appendChild(spBtn);
  });

  player.append(mainRow, spWrap);
  container.appendChild(player);

  const syncDuration = () => {
    if (Number.isFinite(au.duration) && au.duration > 0) {
      durLbl.textContent = fmt(Math.floor(au.duration));
    }
  };
  au.addEventListener('loadedmetadata', syncDuration);
  au.addEventListener('durationchange', syncDuration);

  let seeking = false;
  au.addEventListener('timeupdate', () => {
    if (!Number.isFinite(au.duration) || au.duration <= 0) return;
    curLbl.textContent = fmt(Math.floor(au.currentTime));
    if (!seeking) seek.value = String((au.currentTime / au.duration) * 100);
  });

  seek.addEventListener('input', () => {
    seeking = true;
    if (Number.isFinite(au.duration) && au.duration > 0) {
      curLbl.textContent = fmt(Math.floor((Number(seek.value) / 100) * au.duration));
    }
  });
  const commitSeek = () => {
    if (Number.isFinite(au.duration) && au.duration > 0) {
      au.currentTime = (Number(seek.value) / 100) * au.duration;
    }
    seeking = false;
  };
  seek.addEventListener('change', commitSeek);
  seek.addEventListener('pointerup', commitSeek);

  playBtn.onclick = () => {
    if (au.paused) {
      _activeCustomAudios.forEach(other => { if (other !== au) other.pause(); });
      au.play().catch(() => {});
    } else {
      au.pause();
    }
  };
  au.addEventListener('play', () => { playBtn.innerHTML = iconPause; });
  au.addEventListener('pause', () => { playBtn.innerHTML = iconPlay; });
  au.addEventListener('ended', () => { playBtn.innerHTML = iconPlay; seek.value = '0'; curLbl.textContent = '0:00'; });

  muteBtn.onclick = () => {
    au.muted = !au.muted;
    muteBtn.classList.toggle('muted', au.muted);
  };

  if (autoplay) {
    _activeCustomAudios.forEach(other => { if (other !== au) other.pause(); });
    au.play().catch(() => {});
  }
  return au;
}

function playAdminAudio(it, card, btn) {
  if (!navigator.onLine) { alert('تحتاج إلى اتصال بالإنترنت'); return; }
  btn.disabled = true; btn.innerHTML = `${SVG_ICONS.load} جارٍ...`;
  fetch(API, { method: 'POST', body: JSON.stringify({ action: 'adminAudio', pin: adminPinCache, row: it.row }) })
    .then(r => r.json())
    .then(a => {
      if (!a.ok) throw new Error(a.error || 'خطأ');
      const slot = card.querySelector('.audit-slot');
      mountCustomAudioPlayer(slot, 'data:' + a.mime + ';base64,' + a.data, true);
      btn.remove();
      const hasScores = it.scores && (it.scores.overall !== null || it.scores.melody !== null);
      if (hasScores) {
        const box = card.querySelector('.audit-cmp');
        if (box) {
          const cmpBtn = document.createElement('button');
          cmpBtn.type = 'button';
          cmpBtn.className = 'switch-user-btn';
          cmpBtn.style.cssText = 'width:100%; justify-content:center; padding:6px 10px;';
          cmpBtn.textContent = 'عرض رسم المقارنة مع المرجع';
          cmpBtn.onclick = () => runAdminComparison(it, card, a.data);
          box.replaceChildren(cmpBtn);
        }
      } else {
        runAdminComparison(it, card, a.data);
      }
    })
    .catch(e => { alert(e.message); btn.disabled = false; btn.innerHTML = `${SVG_ICONS.play} تشغيل`; });
}

function actAdminAudit(action, row, card, comment) {
  if (!navigator.onLine) { alert('تحتاج إلى اتصال بالإنترنت'); return; }
  const list = $('admin-audit-list');
  const next = card.nextSibling;
  const removedIdx = adminPendingItems.findIndex(x => x.row === row);
  const removedItem = removedIdx > -1 ? adminPendingItems.splice(removedIdx, 1)[0] : null;
  const exitCls = action === 'adminApprove' ? 'is-approved' : 'is-rejected';

  card.classList.add('is-exiting', exitCls);
  updatePendingBadge(adminPendingItems.length);
  saveAdminCache();

  const removeTimer = window.setTimeout(() => {
    if (card.classList.contains('is-exiting')) {
      card.remove();
      $('admin-audit-empty').hidden = adminPendingItems.length > 0;
    }
  }, 240);

  fetch(API, { method: 'POST', body: JSON.stringify({ action, pin: adminPinCache, row, comment }) })
    .then(r => r.json())
    .then(d => {
      if (!d.ok) throw new Error(d.error || 'حدث خطأ');
      adminPiecesLoaded = false;
      refreshLists().catch(() => {});
    })
    .catch(e => {
      clearTimeout(removeTimer);
      card.classList.remove('is-exiting', 'is-approved', 'is-rejected');
      alert(e.message);
      if (removedItem) adminPendingItems.splice(removedIdx, 0, removedItem);
      if (card.parentNode !== list) {
        list.insertBefore(card, next && next.parentNode === list ? next : null);
      }
      updatePendingBadge(adminPendingItems.length);
      $('admin-audit-empty').hidden = true;
      saveAdminCache();
    });
}
/* --- Admin Recent Submissions --- */
let adminAuditMode = 'pending';
let adminRecentsLimit = 20;

document.querySelectorAll('#admin-audit-mode-switch .cat-btn').forEach(btn => {
  btn.onclick = () => {
    adminAuditMode = btn.dataset.amode;
    document.querySelectorAll('#admin-audit-mode-switch .cat-btn').forEach(b => b.classList.toggle('active', b === btn));
    $('admin-audit-pending-wrap').hidden = (adminAuditMode !== 'pending');
    $('admin-audit-recents-wrap').hidden = (adminAuditMode !== 'recents');
    if (adminAuditMode === 'recents') loadAdminRecents();
  };
});

document.querySelectorAll('.admin-recents-limit-btn').forEach(btn => {
  btn.onclick = () => {
    adminRecentsLimit = Number(btn.dataset.limit) || 20;
    document.querySelectorAll('.admin-recents-limit-btn').forEach(b => b.classList.toggle('active', b === btn));
    loadAdminRecents();
  };
});

function loadAdminRecents() {
  if (!adminPinCache) return;
  const list = $('admin-recents-list');
  list.innerHTML = '<div class="skel-row"></div><div class="skel-row"></div><div class="skel-row"></div>';
  $('admin-recents-empty').hidden = true;

  fetch(API, {
    method: 'POST',
    body: JSON.stringify({ action: 'adminRecents', pin: adminPinCache, limit: adminRecentsLimit })
  })
    .then(r => r.json())
    .then(d => {
      if (!d.ok) { list.textContent = d.error || 'تعذر التحميل'; return; }
      renderAdminRecents(d.items || []);
    })
    .catch(() => { list.textContent = 'خطأ في الاتصال بالانترنت'; });
}

function renderAdminRecents(items) {
  const list = $('admin-recents-list');
  list.replaceChildren();
  $('admin-recents-empty').hidden = items.length > 0;

  items.forEach(it => {
    const c = document.createElement('div');
    c.className = 'audit-card';

    let stText = 'قيد المراجعة', stCls = 's-pending';
    if (it.status === 'Approved') { stText = 'مقبول'; stCls = 's-approved'; }
    else if (it.status === 'Rejected') { stText = 'مرفوض'; stCls = 's-rejected'; }

    c.innerHTML = `
      <div class="admin-st-top" style="margin-bottom:4px;">
        <div class="audit-who"></div>
        <span class="${stCls}">${stText}</span>
      </div>
      <div class="audit-meta"></div>
      <div class="audit-score"></div>
      <div class="audit-slot"></div>
      <div class="audit-cmp"></div>
      <div class="audit-actions">
        <button type="button" class="btn-play-aud">${SVG_ICONS.play} تشغيل</button>
      </div>
    `;

    c.querySelector('.audit-who').textContent = it.name;
    const revTxt = it.admin ? ` • راجعه: ${it.admin}` : '';
    c.querySelector('.audit-meta').textContent = `${it.category} — ${it.piece} — ${it.time}${revTxt}`;
    renderScoreBadges(c.querySelector('.audit-score'), it.scores);

    if (it.comment) {
      const com = document.createElement('div');
      com.className = 'h-comment';
      com.style.marginBottom = '8px';
      com.textContent = 'تعليق: ' + it.comment;
      c.insertBefore(com, c.querySelector('.audit-slot'));
    }

    const playBtn = c.querySelector('.btn-play-aud');
    if (it.hasAudio === false) {
      playBtn.closest('.audit-actions').remove();
    } else {
      playBtn.onclick = e => playAdminAudio(it, c, e.currentTarget);
    }
    list.appendChild(c);
  });
  staggerAnim(list, '.audit-card');
}

/* --- Curriculum (Synced across all admins) --- */
const curriculumData = {
  "الصف الأول الابتدائي": {
    "الترم الأول": ["بشفاعات (عربي)", "الشيروبيم (عربي)", "امين امين (عربي)", "مراجعة"],
    "الترم الثاني": ["بركتهم المقدسة (عربي)", "كما كان (عربي)", "سوتيس امين (دمج)", "تين اواوشت (دمج)", "مراجعة"],
    "الترم الثالث": ["اجيوس (٣)", "مرد الانجيل (٣)", "كرحمتك يا رب ٢", "و ننتظر قيامة ١", "مراجعة ١"]
  },
  "الصف الثاني الابتدائي": {
    "الترم الأول": ["الليلويا جي اف افميفني", "اريبو اسمو", "و ننتظر", "تين جوشت (باسيلي عشية / غريغوري)", "مراجعة"],
    "الترم الثاني": ["الليلويا فاي بي بي", "بشفاعات (قبطي)", "ذوكصاباتر (دمج)", "المسيح قام (زفة)", "مراجعة"],
    "الترم الثالث": ["مزمور ١٥٠ دمج", "الهيتينيات سنوي"]
  },
  "الصف الثالث الابتدائي": {
    "الترم الأول": ["ني شيروبيم", "امين امين طون", "مردات صلاة الصلح ق+ع", "الانافورا ق+ع", "مراجعة"],
    "الترم الثاني": ["اوس بيرين", "مردات مقدمة القسمة ق+ع", "مردات مستحق و عادل ق+ع", "مرد القارئون ق+ع", "الاعتراف عربي"],
    "الترم الثالث": ["مقدمة الذكصولوجيات", "مرد دورة القرابين ١", "طلبتك من عمق قلبي", "رشومات الحمل ٣", "مردات صلاة الشكر ٣", "مرد اوشية الانجيل ١"]
  },
  "الصف الرابع الابتدائي": {
    "الترم الأول": ["تي شوري", "مرد الابركسيس العذراء", "لحن سوتيس", "مرد المزمور السنوي", "مراجعة"],
    "الترم الثاني": ["طاي شوري", "مردات حلول الروح القدس ق+ع", "مرد قبلو ع", "مردات بعد القسمة ق+ع", "مراجعة"],
    "الترم الثالث": ["مقدمة ارباع الناقوس", "ارباع الناقوس", "ذ عذراء", "مراحمك يا الهي", "ذ يوحنا الحبيب", "كيرياليصون التسبحة", "ذ الرسل + السمائيين", "مرد انجيل عشية"]
  },
  "الصف الخامس الابتدائي": {
    "الترم الأول": ["ذ كيهك", "مردات انجيل كيهك", "اي بارثينوس", "بي جين ميسي", "مراجعة"],
    "الترم الثاني": ["ال اي ايه اي", "تي نيستيا", "نيف سينتي", "ايها الوحيد الجنس", "غلغوثا ع"],
    "الترم الثالث": ["ذ باكر", "هوس الثاني", "اجيوس استين", "هوس ثالث", "راشي ني", "حل و اغفر ع", "ختامات القداس السنوي"]
  },
  "الصف السادس الابتدائي": {
    "الترم الأول": ["مردات ابركسيس + هيتينيات كيهك", "الطريقة الاولي", "ذ الميلاد", "المحير", "مرد انجيل / مزمور / ابركسيس الميلاد"],
    "الترم الثاني": ["سوماتوس", "تي هيريني", "ايفلوجيمينوس كامل", "خريستوس الصغير", "مراجعة"],
    "الترم الثالث": ["سينا اتشو", "هوس الرابع", "فاي بي ابليمين", "اريبصالين", "بي نيشتي", "تين اويه انسوك (د)", "ال توزيع السنوي", "مجمع التسبحة"]
  },
  "الصف الأول الإعدادي": {
    "الترم الأول": ["ال التوزيع الكيهكي", "الطريقة التانية", "ابورو", "هيتين الصغير"],
    "الترم الثاني": ["شاريه افنوتي", "فاي ايطاف انف", "ذ القيامة", "مرد مزمور / انجیل / ابركسيس قيامة", "مراجعة"],
    "الترم الثالث": ["ايها الرب", "هوس الأول", "افرحي", "لبش الهوس الاول", "بي اويك", "لبش الهوس الثاني", "ال توزيع السنوي", "ثيؤطوكية ١ - ٢ - ٣"]
  },
  "الصف الثاني الإعدادي": {
    "الترم الأول": ["طريقة تالتة", "الطريقة الرابعة", "الطريقة الخامسة", "اجيوس الفرايحي", "بي اهموت غار"],
    "الترم الثاني": ["انثو تي تي شوري", "اجيوس الحزايني", "مردات الطرح", "خريستوس الكبير", "مراجعة"],
    "الترم الثالث": ["شيريه ثي اوطوكيه", "تين ثينو", "لحن البركة", "ای ناهتی", "مرد اطلبوا ق", "اي كوتي", "الاعتراف قبطي", "ثيؤطوكية ٤ - ٥ - ٦", "قبلوا قبطي"]
  },
  "الصف الثالث الإعدادي": {
    "الترم الأول": ["طريقة السادسة", "الطريقة السابعة", "التوزيع الفرايحي", "ني سافيف"],
    "الترم الثاني": ["التوزيع الصيامي", "كي اي بيرتو", "اثفيتي + تي ابيستولي", "جلجثة قبطي"],
    "الترم الثالث": ["ذفتي بانتيس", "شيريه القطعة ٧", "برلكس البركة", "سيموتی", "تون سينا", "اي كوتي", "توليثوس", "تكملة الثيؤطوكيات"]
  },
  "الصف الأول الثانوي": {
    "الترم الأول": ["سنجاري الميلاد", "اوران انشوشو + امويني", "التوزيع الفرايحي"],
    "الترم الثاني": ["اسبسمس انا اعرف", "اومونوجينيس", "تي شوري الحزايني", "طاي شوري الحزايني", "تمثيلية القيامة"],
    "الترم الثالث": ["كاتا ني خوروس", "اسمو ابتشويس", "خريستوس اناليمبسيس", "لحن ارى", "خريستوس افطونف", "لحن ليبون", "ابتجيك ايفول"]
  },
  "الصف الثاني الثانوي": {
    "الترم الأول": ["ال القربان", "مرد الابركسيس الكبير", "ذ الغطاس"],
    "الترم الثاني": ["بيك اثرونوس + افتشنون", "اوكاتي", "اونيم ناي", "جي افزماروؤت الصيامي", "مراجعة"],
    "الترم الثالث": ["بي ابنفما", "لحن تين ثينو", "اسباذيستي", "افشولیم", "افريك اتفي", "نيك ناي او بانوتي"]
  },
  "الصف الثالث الثانوي": {
    "الترم الأول": ["كيرياليصون الصيامي", "ابيك ران"],
    "الترم الثاني": ["بي مايرومي", "اونيشتي اميستيريون", "مراجعة"],
    "الترم الثالث": ["اطاي بارثينوس", "ميغالو", "بولس فرايحي", "الكاثوليكون الفرايحي", "الابركسيس الفرايحي"]
  }
};

let adminCurrState = {};
let adminCurrCustom = [];
let adminCurrLoaded = false;

function saveCurrCache() {
  try {
    localStorage.setItem('admin_curr_v2_' + currentCohort, JSON.stringify({
      state: adminCurrState,
      custom: adminCurrCustom
    }));
  } catch (e) {}
}

function getMergedTermItems(grade, term) {
  const base = ((curriculumData[grade] && curriculumData[grade][term]) || []).map((title, i) => ({
    title,
    order: (i + 1) * 10,
    customId: null
  }));
  const extra = (adminCurrCustom || [])
    .filter(c => c.year_key === grade && c.section_key === term)
    .map(c => ({
      title: c.title,
      order: Number(c.sort_order) || 0,
      customId: c.id
    }));
  return [...base, ...extra].sort((a, b) => (a.order - b.order) || ((a.customId || 0) - (b.customId || 0)));
}

function openAddCurrDrawer(grade, term) {
  let box = $('curr-add-box');
  if (!box) {
    box = document.createElement('div');
    box.id = 'curr-add-box';
    box.hidden = true;
    box.innerHTML = `
      <div id="curr-add-sub" style="font-weight:800; font-size:13.5px; margin-bottom:10px; opacity:0.85;"></div>
      <label class="field-lbl" style="display:block; margin-bottom:4px; font-weight:700;">اسم اللحن أو المرد</label>
      <input type="text" id="curr-add-title" placeholder="اكتب الاسم (أو أضف ق+ع للثنائي)..." style="width:100%; box-sizing:border-box; margin-bottom:12px;">
      <label class="field-lbl" style="display:block; margin-bottom:4px; font-weight:700;">المكان في القائمة</label>
      <select id="curr-add-pos" style="width:100%; box-sizing:border-box; margin-bottom:12px; font-weight:700;"></select>
      <div id="curr-add-err" style="color:#ef4444; font-size:12.5px; font-weight:700; margin-bottom:8px;"></div>
      <div style="display:flex; gap:8px;">
        <button type="button" id="btn-curr-add-save" class="send-btn" style="flex:1; margin:0;">إضافة للمنهج</button>
        <button type="button" id="btn-curr-add-cancel" class="switch-user-btn">إلغاء</button>
      </div>
    `;
    document.body.appendChild(box);
    $('btn-curr-add-cancel').onclick = () => closeSideDrawer();
    $('curr-add-title').addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); $('btn-curr-add-save').click(); }
    });
  }

  const merged = getMergedTermItems(grade, term);
  $('curr-add-sub').textContent = `${grade} — ${term}`;
  $('curr-add-title').value = '';
  $('curr-add-err').textContent = '';

  const posSel = $('curr-add-pos');
  posSel.replaceChildren(
    new Option('في البداية (أول عنصر)', 'START'),
    ...merged.map((it, idx) => new Option(`بعد: ${it.title}`, String(idx))),
    new Option('في النهاية (آخر عنصر)', 'END')
  );
  posSel.value = 'END';

  $('btn-curr-add-save').onclick = () => {
    const title = $('curr-add-title').value.trim();
    if (!title) { $('curr-add-err').textContent = 'اكتب اسم اللحن أو المرد'; $('curr-add-title').focus(); return; }

    const pos = posSel.value;
    let sortOrder = 10;
    if (merged.length) {
      if (pos === 'START') sortOrder = merged[0].order - 10;
      else if (pos === 'END') sortOrder = merged[merged.length - 1].order + 10;
      else {
        const idx = Number(pos);
        if (idx >= merged.length - 1) sortOrder = merged[merged.length - 1].order + 10;
        else sortOrder = (merged[idx].order + merged[idx + 1].order) / 2;
      }
    }

    const btn = $('btn-curr-add-save');
    btn.disabled = true;
    btn.textContent = 'جارٍ الإضافة...';
    $('curr-add-err').textContent = '';

    fetch(API, {
      method: 'POST',
      body: JSON.stringify({
        action: 'adminAddCurrItem',
        pin: adminPinCache,
        yearKey: grade,
        sectionKey: term,
        title,
        sortOrder
      })
    })
      .then(r => r.json())
      .then(d => {
        btn.disabled = false;
        btn.textContent = 'إضافة للمنهج';
        if (!d.ok) { $('curr-add-err').textContent = d.error || 'تعذر الإضافة'; return; }
        adminCurrCustom.push(d.item);
        saveCurrCache();
        closeSideDrawer();
        renderAdminCurriculum();
      })
      .catch(() => {
        btn.disabled = false;
        btn.textContent = 'إضافة للمنهج';
        $('curr-add-err').textContent = 'خطأ في الاتصال بالانترنت';
      });
  };

  openSideDrawer('إضافة للمنهج', box);
  $('curr-add-title').focus();
}

function loadAdminCurriculum() {
  const container = $('admin-curr-container');
  let hadCache = false;
  try {
    const cached = JSON.parse(localStorage.getItem('admin_curr_v2_' + currentCohort));
    if (cached && typeof cached === 'object' && cached.state) {
      adminCurrState = cached.state || {};
      adminCurrCustom = Array.isArray(cached.custom) ? cached.custom : [];
      hadCache = true;
      renderAdminCurriculum();
    }
  } catch (e) {}

  if (!hadCache) {
    container.innerHTML = '<div class="skel-row"></div><div class="skel-row"></div><div class="skel-row"></div>';
  }

  fetch(API, { method: 'POST', body: JSON.stringify({ action: 'adminGetCurr', pin: adminPinCache }) })
    .then(r => r.json())
    .then(d => {
      if (!d.ok) {
        if (!hadCache) container.textContent = d.error || 'تعذر التحميل';
        return;
      }
      adminCurrLoaded = true;
      adminCurrState = d.state || {};
      adminCurrCustom = Array.isArray(d.custom) ? d.custom : [];
      saveCurrCache();
      renderAdminCurriculum();
    })
    .catch(() => {
      if (!hadCache) container.textContent = 'خطأ في الاتصال بالانترنت';
    });
}

$('btn-curr-refresh').onclick = () => loadAdminCurriculum();

function toggleCurrItem(key, el, card) {
  const nextVal = !el.classList.contains('done');
  el.classList.toggle('done', nextVal);
  if (nextVal) adminCurrState[key] = 1;
  else delete adminCurrState[key];
  saveCurrCache();
  updateAdminCurrProgress(card, nextVal ? 1 : -1);

  fetch(API, {
    method: 'POST',
    body: JSON.stringify({ action: 'adminToggleCurr', pin: adminPinCache, key, val: nextVal })
  })
    .then(r => r.json())
    .then(d => {
      if (!d.ok) throw new Error(d.error || 'تعذر الحفظ');
    })
    .catch(() => {
      el.classList.toggle('done', !nextVal);
      if (!nextVal) adminCurrState[key] = 1;
      else delete adminCurrState[key];
      saveCurrCache();
      updateAdminCurrProgress(card, nextVal ? -1 : 1);
      alert('تعذر حفظ التعديل، تأكد من الإنترنت');
    });
}

function renderAdminCurriculum() {
  const container = $('admin-curr-container');
  const expandedGrades = new Set(
    [...container.querySelectorAll('.year-card.expanded')].map(c => c.dataset.grade)
  );
  container.replaceChildren();

  for (const grade in curriculumData) {
    let totalItems = 0, doneItems = 0;
    const card = document.createElement('div');
    card.className = 'year-card' + (expandedGrades.has(grade) ? ' expanded' : '');
    card.dataset.grade = grade;
    const detailsDiv = document.createElement('div');
    detailsDiv.className = 'year-details';

    const terms = curriculumData[grade];
    for (const term in terms) {
      const mergedItems = getMergedTermItems(grade, term);
      if (!mergedItems.length) continue;

      const tTitle = document.createElement('div');
      tTitle.className = 'term-title';
      tTitle.style.cssText = 'display:flex; justify-content:space-between; align-items:center; gap:8px;';
      const tLbl = document.createElement('span');
      tLbl.textContent = term;
      const addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className = 'switch-user-btn';
      addBtn.style.cssText = 'padding:2px 10px; font-size:11.5px;';
      addBtn.textContent = '+ إضافة';
      addBtn.onclick = e => {
        e.stopPropagation();
        openAddCurrDrawer(grade, term);
      };
      tTitle.append(tLbl, addBtn);
      detailsDiv.appendChild(tTitle);

      const tItems = document.createElement('div');
      tItems.className = 'term-items';

      mergedItems.forEach(entry => {
        const item = entry.title;
        const isCustom = entry.customId !== null;
        const keyPrefix = isCustom ? `curr_custom_${entry.customId}` : `curr_${grade}_${term}_${item}`;

        const mkDelBtn = () => {
          const del = document.createElement('button');
          del.type = 'button';
          del.textContent = '×';
          del.setAttribute('aria-label', 'حذف');
          del.style.cssText = 'width:auto; min-width:0; flex-shrink:0; margin:0; background:none; border:none; color:#ef4444; font-size:17px; font-weight:900; line-height:1; padding:0 4px; cursor:pointer;';
          del.onclick = async e => {
            e.stopPropagation();
            const ok = await showConfirmModal('حذف من المنهج', `حذف <strong>${item}</strong> من ${grade} (${term})؟`, 'حذف');
            if (!ok) return;
            fetch(API, {
              method: 'POST',
              body: JSON.stringify({ action: 'adminDeleteCurrItem', pin: adminPinCache, id: entry.customId })
            })
              .then(r => r.json())
              .then(res => {
                if (!res.ok) { alert(res.error || 'تعذر الحذف'); return; }
                adminCurrCustom = adminCurrCustom.filter(c => c.id !== entry.customId);
                delete adminCurrState[`curr_custom_${entry.customId}`];
                delete adminCurrState[`curr_custom_${entry.customId}_coptic`];
                delete adminCurrState[`curr_custom_${entry.customId}_arabic`];
                saveCurrCache();
                renderAdminCurriculum();
              })
              .catch(() => alert('خطأ في الاتصال بالانترنت'));
          };
          return del;
        };

        if (item.includes('ق+ع') || item.includes('ق + ع')) {
          totalItems += 2;
          const baseName = item.replace(/ق\s*\+\s*ع/g, '').trim();
          const el = document.createElement('div');
          el.className = 'curr-item-split';
          el.innerHTML = `<span>${baseName}</span>`;
          const mkBtn = (lbl, suf) => {
            const b = document.createElement('button');
            b.type = 'button'; b.className = 'split-btn'; b.textContent = lbl;
            const key = isCustom ? `curr_custom_${entry.customId}_${suf}` : `curr_${grade}_${term}_${baseName}_${suf}`;
            if (adminCurrState[key]) { b.classList.add('done'); doneItems++; }
            b.onclick = e => {
              e.stopPropagation();
              toggleCurrItem(key, b, card);
            };
            return b;
          };
          el.append(mkBtn('ق', 'coptic'), mkBtn('ع', 'arabic'));
          if (isCustom) el.appendChild(mkDelBtn());
          tItems.appendChild(el);
        } else {
          totalItems += 1;
          const el = document.createElement('div');
          el.className = 'curr-item';
          if (isCustom) {
            el.style.cssText = 'display:inline-flex; align-items:center; gap:6px;';
            const span = document.createElement('span');
            span.textContent = item;
            el.append(span, mkDelBtn());
          } else {
            el.textContent = item;
          }
          if (adminCurrState[keyPrefix]) { el.classList.add('done'); doneItems++; }
          el.onclick = e => {
            e.stopPropagation();
            toggleCurrItem(keyPrefix, el, card);
          };
          tItems.appendChild(el);
        }
      });
      detailsDiv.appendChild(tItems);
    }

    const header = document.createElement('div');
    header.className = 'year-header';
    const pct = totalItems > 0 ? (doneItems / totalItems) * 100 : 0;
    header.innerHTML = `
      <div class="year-title-row">
        <h3 class="year-title">${grade}</h3>
        <span class="year-fraction">${doneItems} / ${totalItems}</span>
      </div>
      <div class="curr-prog-bg"><div class="curr-prog-fill" style="width:${pct}%"></div></div>
    `;
    header.onclick = () => card.classList.toggle('expanded');
    card.dataset.done = doneItems;
    card.dataset.total = totalItems;
    card.append(header, detailsDiv);
    container.appendChild(card);
  }
}

function updateAdminCurrProgress(card, change) {
  const done = Number(card.dataset.done) + change;
  const total = Number(card.dataset.total);
  card.dataset.done = done;
  card.querySelector('.year-fraction').textContent = `${done} / ${total}`;
  card.querySelector('.curr-prog-fill').style.width = `${total > 0 ? (done / total) * 100 : 0}%`;
}

/* --- Admin Add Student --- */
$('btn-open-add-student').onclick = () => {
  $('new-student-name').value = '';
  $('add-student-msg').textContent = '';
  $('admin-add-student-box').hidden = !$('admin-add-student-box').hidden;
  if (!$('admin-add-student-box').hidden) { $('admin-add-student-box').classList.remove('ui-anim-box'); void $('admin-add-student-box').offsetWidth; $('admin-add-student-box').classList.add('ui-anim-box'); }
  if (!$('admin-add-student-box').hidden) $('new-student-name').focus();
};

$('btn-cancel-add-student').onclick = () => {
  $('admin-add-student-box').hidden = true;
};

$('btn-save-add-student').onclick = () => {
  const names = $('new-student-name').value
    .split(/\r?\n/)
    .map(s => s.replace(/\s+/g, ' ').trim())
    .filter(s => s.length >= 3);

  $('add-student-msg').textContent = '';
  if (!names.length) {
    $('add-student-msg').textContent = 'اكتب اسم شماس واحد على الأقل (3 أحرف فأكثر)';
    $('new-student-name').focus();
    return;
  }

  $('btn-save-add-student').disabled = true;
  $('btn-save-add-student').textContent = `جارٍ إضافة ${names.length}...`;

  fetch(API, { method: 'POST', body: JSON.stringify({ action: 'adminAddStudent', pin: adminPinCache, names }) })
    .then(r => r.json())
    .then(d => {
      $('btn-save-add-student').disabled = false;
      $('btn-save-add-student').textContent = 'إضافة للكشف';
      if (!d.ok) {
        $('add-student-msg').textContent = d.error || 'تعذر الإضافة';
        return;
      }
      $('admin-add-student-box').hidden = true;
      refreshLists().catch(() => {});
      loadAdminAudit();
      const skipTxt = d.skipped ? ` (تم تجاهل ${d.skipped} مكرر)` : '';
      alert(`تمت إضافة ${d.added} شماس بنجاح${skipTxt}`);
    })
    .catch(() => {
      $('btn-save-add-student').disabled = false;
      $('btn-save-add-student').textContent = 'إضافة للكشف';
      $('add-student-msg').textContent = 'خطأ في الاتصال بالانترنت';
    });
}; 

/* --- Certificate System --- */
function openCertificate(studentName, achievementText = 'لتميزه وتفوقه في حفظ مردات الكنيسة') {
  const modal = $('cert-modal');
  const canvas = $('cert-canvas');
  const ctx = canvas.getContext('2d');
  const W = canvas.width; // 1500
  const H = canvas.height; // 1000

  // 1. Draw loading state
  ctx.fillStyle = '#f4eedc';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#8b1e24';
  ctx.font = '32px Cairo, Tahoma, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.direction = 'rtl';
  ctx.fillText('جارٍ تجهيز الشهادة...', W / 2, H / 2);
  modal.hidden = false;

  // 2. Load background image
  const bgImg = new Image();
  bgImg.src = './cert_bg.png';
  bgImg.onload = () => {
    ctx.drawImage(bgImg, 0, 0, W, H);
    
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';

    // A. اسم الشماس (في النص العلوي جوه البرواز الدهبي)
    ctx.fillStyle = '#1e3a5f';
    ctx.font = 'bold 52px Cairo, Tahoma, Arial, sans-serif';
    ctx.shadowColor = 'rgba(255, 255, 255, 0.8)';
    ctx.shadowBlur = 4;
    ctx.fillText(`الشماس / ${studentName}`, W / 2, 650);

    ctx.shadowBlur = 0;

    // B. الإنجاز (تحت الاسم جوه نفس البرواز الدهبي)
    ctx.fillStyle = '#5c1216';
    ctx.font = 'bold 28px Cairo, Tahoma, Arial, sans-serif';
    ctx.fillText(achievementText, W / 2, 708);

    // C. التاريخ (في الفراغ بين البرواز والصليب)
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    const dateStr = new Date().toLocaleDateString('ar-EG', options);
    ctx.fillStyle = '#4b5563';
    ctx.font = 'bold 22px Cairo, Tahoma, Arial, sans-serif';
    ctx.fillText(`التاريخ: ${dateStr}`, W / 2, 780);
  };

  // Buttons actions
  $('btn-cert-download').onclick = () => {
    const a = document.createElement('a');
    a.download = `شهادة_تقدير_${studentName}.png`;
    a.href = canvas.toDataURL('image/png');
    a.click();
  };

  $('btn-cert-share').onclick = () => {
    canvas.toBlob(async blob => {
      const file = new File([blob], `شهادة_تقدير_${studentName}.png`, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            files: [file],
            title: 'شهادة تقدير',
            text: `مبروك للشماس البطل ${studentName} من كنيسة العذراء بجناكليس!`
          });
        } catch (_) {}
      } else {
        // Fallback to download if Web Share API not supported on this browser
        $('btn-cert-download').click();
      }
    }, 'image/png');
  };
}

$('btn-cert-close').onclick = () => {
  $('cert-modal').hidden = true;
};
$('btn-my-cert').onclick = () => {
  const studentName = $('profile-name-display').textContent.trim();
  if (!studentName || studentName === '---') return;
  openCertificate(studentName);
};

/* ==================================================
   Status notifications (approved / rejected)
================================================== */
const FINAL_STATUS = { Approved: 1, Rejected: 1 };

function getUnread(name) {
  try { return JSON.parse(localStorage.getItem('notif_unread_' + currentCohort + '_' + name)) || []; } catch (e) { return []; }
}
function setUnread(name, list) {
  try { localStorage.setItem('notif_unread_' + currentCohort + '_' + name, JSON.stringify(list.slice(-20))); } catch (e) {}
}

function showStatusToast(title, body, ok) {
  let wrap = $('toast-wrap');
  if (!wrap) {
    wrap = document.createElement('div');
    wrap.id = 'toast-wrap';
    document.body.appendChild(wrap);
  }
  const t = document.createElement('div');
  t.className = 'status-toast ' + (ok ? 'ok' : 'no');
  const b = document.createElement('b'); b.textContent = title;
  const s = document.createElement('span'); s.textContent = body;
  t.append(b, s);
  const dismiss = () => {
    if (t._leaving) return;
    t._leaving = true;
    t.classList.add('is-leaving');
    window.setTimeout(() => t.remove(), 200);
  };
  t.onclick = dismiss;
  wrap.appendChild(t);
  window.setTimeout(dismiss, 7000);
}

window.alert = function(msg) {
  const text = String(msg || '').trim();
  if (!text) return;
  const isOk = /(تم |تمت |بنجاح)/.test(text) && !/(لم يتم|تعذر|خطأ|غير)/.test(text);
  showStatusToast(isOk ? 'تم بنجاح' : 'تنبيه', text, isOk);
};
function showConfirmModal(title, htmlMsg, yesText = 'تأكيد') {
  return new Promise(resolve => {
    const modal = $('confirm-modal');
    const yesBtn = $('btn-confirm-yes');
    const noBtn = $('btn-confirm-no');
    if (!modal || !yesBtn || !noBtn) return resolve(false);

    $('confirm-modal-title').textContent = title;
    $('confirm-modal-msg').innerHTML = htmlMsg;
    yesBtn.textContent = yesText;
    modal.classList.remove('is-closing');
    modal.hidden = false;

    let done = false;
    const close = (ans) => {
      if (done) return;
      done = true;
      yesBtn.onclick = null;
      noBtn.onclick = null;
      modal.onclick = null;
      modal.classList.add('is-closing');
      window.setTimeout(() => {
        modal.hidden = true;
        modal.classList.remove('is-closing');
        resolve(ans);
      }, 150);
    };
    yesBtn.onclick = () => close(true);
    noBtn.onclick = () => close(false);
    modal.onclick = (e) => { if (e.target === modal) close(false); };
  });
}

function showSystemNotification(title, body, tag) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const opts = { body, tag, icon: 'logo_hifz_192.png', badge: 'logo_hifz_192.png', dir: 'rtl', lang: 'ar' };
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.ready
      .then(reg => reg.showNotification(title, opts))
      .catch(() => { try { new Notification(title, opts); } catch (e) {} });
  } else {
    try { new Notification(title, opts); } catch (e) {}
  }
}

function announceStatusChanges(name, changes) {
  if (!changes.length) return;

  const existing = getUnread(name);
  const seenSig = new Set(
    existing.map(x => [x.status || '', x.category || '', x.piece || '', x.comment || ''].join('||'))
  );

  const uniqueNew = [];
  changes.forEach(it => {
    const sig = [it.status || '', it.category || '', it.piece || '', it.comment || ''].join('||');
    if (!seenSig.has(sig)) {
      seenSig.add(sig);
      uniqueNew.push({
        status: it.status,
        category: it.category,
        piece: it.piece,
        comment: it.comment || '',
        seen: false
      });
    }
  });

  if (!uniqueNew.length) return;
  setUnread(name, [...existing, ...uniqueNew]);

  let title, body, ok;
  if (uniqueNew.length === 1) {
    const it = uniqueNew[0];
    const approved = it.status === 'Approved';
    const isChal = it.category === 'تحدي المردات';
    const isDuel = it.category === 'مواجهة 1 ضد 1';
    ok = approved;
    title = approved
      ? (isDuel ? 'مبروك! فزت في المواجهة' : 'تم قبول تسميعك')
      : (isChal ? 'محاولة التحدي لم تنجح' : (isDuel ? 'لم يحالفك الفوز في المواجهة' : 'تسميعك يحتاج إعادة'));
    body = it.piece + (it.comment ? ' — ' + it.comment : '');
  } else {
    const a = uniqueNew.filter(c => c.status === 'Approved').length;
    const r = uniqueNew.length - a;
    ok = r === 0;
    title = 'تمت مراجعة ' + uniqueNew.length + ' تسجيلات';
    body = [a ? a + ' مقبول' : '', r ? r + ' يحتاج إعادة' : ''].filter(Boolean).join(' • ');
  }

  if (document.visibilityState === 'visible') {
    showStatusToast(title, body, ok);
  } else {
    showSystemNotification(title, body, 'status-' + Date.now());
  }
}

function checkStatusChanges(name, history) {
  if (!name || !Array.isArray(history)) return 0;
  const storeKey = 'notif_seen_v2_' + currentCohort + '_' + name;
  let seen = null;
  try { seen = JSON.parse(localStorage.getItem(storeKey)); } catch (e) {}

  const merged = Object.assign({}, seen || {});
  const changes = [];

  history.forEach(it => {
    const k = it.id || [it.time || '', it.category || '', it.piece || ''].join('|');
    if (seen && FINAL_STATUS[it.status] && merged[k] !== it.status) {
      changes.push(it);
    }
    if (it.status) merged[k] = it.status;
  });

  try { localStorage.setItem(storeKey, JSON.stringify(merged)); } catch (e) {}
  announceStatusChanges(name, changes);
  renderStatusUpdates(name);
  return changes.length;
}

function syncDuelInboxNotifs(name, incoming) {
  const prevIds = new Set(pendingDuelInvites.map(x => x.id));
  pendingDuelInvites = Array.isArray(incoming) ? incoming : [];
  pendingDuelInvites.forEach(inv => {
    if (!prevIds.has(inv.id)) {
      const mTxt = inv.mode === 'sort' ? 'سباق ترتيب الكلمات' : 'تحدي تسميع (1 ضد 1)';
      if (document.visibilityState === 'visible') {
        showStatusToast('دعوة تحدي جديدة', `${inv.from} يتحداك في ${mTxt}`, true);
      } else {
        showSystemNotification('دعوة تحدي جديدة', `${inv.from} يتحداك في ${mTxt}`, 'duel-inv-' + inv.id);
      }
    }
  });
  renderStatusUpdates(name);
}

function renderStatusUpdates(name) {
  const bell = $('notif-bell'), list = $('notif-list');
  if (!bell || !list) return;
  const items = name ? getUnread(name) : [];
  const unseen = items.filter(it => !it.seen).length + pendingDuelInvites.length;

  bell.classList.toggle('has-unread', unseen > 0);
  const badge = $('notif-bell-count');
  badge.hidden = unseen === 0;
  badge.textContent = unseen > 9 ? '9+' : String(unseen);

  const totalCount = items.length + pendingDuelInvites.length;
  $('notif-empty').hidden = totalCount > 0;
  $('notif-clear').hidden = items.length === 0;
  list.replaceChildren();

  pendingDuelInvites.forEach(inv => {
    const row = document.createElement('div');
    row.className = 'su-row duel-inv fresh';
    
    const mTxt = inv.mode === 'sort'
      ? 'سباق ترتيب الكلمات'
      : (inv.piece ? `تسميع (${inv.piece})` : 'مواجهة تسميع (1 ضد 1)');
    row.innerHTML = `
      <div class="su-title">${SVG_ICONS.swords} ${inv.from} يتحداك في ${mTxt}</div>
      <div class="su-inv-actions">
        <button type="button" class="action-btn btn-n-acc">${inv.isAudioDuel ? 'دخول وتسجيل' : 'قبول التحدي'}</button>
        <button type="button" class="alt btn-n-rej">رفض</button>
      </div>
    `;
    row.querySelector('.btn-n-acc').onclick = () => {
      closeNotifPanel();
      if (inv.isAudioDuel) {
        switchTab('games');
        enterDuelDirect(inv.duelId, name);
        return;
      }
      fetch(API, { method: 'POST', body: JSON.stringify({ action: 'duelPresence', name, inviteId: inv.id, decision: 'accept' }) })
        .then(r => r.json())
        .then(res => {
          pendingDuelInvites = pendingDuelInvites.filter(x => x.id !== inv.id);
          renderStatusUpdates(name);
          if (!res.ok) { alert(res.error || 'تعذر قبول الدعوة'); return; }
          if (res.started && res.duelId) {
            switchTab('games');
            enterDuelDirect(res.duelId, name);
          }
        }).catch(() => alert('خطأ في الاتصال'));
    };
    row.querySelector('.btn-n-rej').onclick = () => {
      const payload = inv.isAudioDuel
        ? { action: 'duelPresence', name, cancelDuelId: inv.duelId }
        : { action: 'duelPresence', name, inviteId: inv.id, decision: 'reject' };
      fetch(API, { method: 'POST', body: JSON.stringify(payload) })
        .then(() => {
          pendingDuelInvites = pendingDuelInvites.filter(x => x.id !== inv.id);
          renderStatusUpdates(name);
        }).catch(() => {});
    };
    list.appendChild(row);
  });

  items.slice().reverse().forEach(it => {
    const approved = it.status === 'Approved';
    const isChal = it.category === 'تحدي المردات';
    const isDuel = it.category === 'مواجهة 1 ضد 1';
    const row = document.createElement('div');
    row.className = 'su-row ' + (approved ? 'ok' : 'no') + (it.seen ? '' : ' fresh');

    const t = document.createElement('div');
    t.className = 'su-title';
    const prefix = approved
      ? (isDuel ? 'فوز في مواجهة: ' : 'تم قبول: ')
      : (isChal ? 'محاولة التحدي لم تنجح: ' : (isDuel ? 'لم يحالفك الفوز في: ' : 'يحتاج إعادة: '));
    t.textContent = prefix + it.piece;
    row.appendChild(t);

    if (it.comment) {
      const c = document.createElement('div');
      c.className = 'su-comment';
      c.textContent = 'تعليق: ' + it.comment;
      row.appendChild(c);
    }
    list.appendChild(row);
  });
}

/* --- Notifications panel (bell next to "التسجيل") --- */
function openNotifPanel() {
  const n = $('name').value;
  const ov = $('notif-overlay');
  renderStatusUpdates(n);
  ov.hidden = false;
  requestAnimationFrame(() => requestAnimationFrame(() => ov.classList.add('open')));

  // opening = seen: the bell stops ringing and the counter goes away, the list stays
  const items = getUnread(n);
  if (items.some(it => !it.seen)) {
    setUnread(n, items.map(it => Object.assign({}, it, { seen: true })));
    $('notif-bell').classList.remove('has-unread');
    $('notif-bell-count').hidden = true;
  }
}

function closeNotifPanel() {
  const ov = $('notif-overlay');
  if (ov.hidden) return;
  ov.classList.remove('open');
  setTimeout(() => {
    if (ov.classList.contains('open')) return;
    ov.hidden = true;
    renderStatusUpdates($('name').value);
  }, 280);
}

$('notif-bell').onclick = openNotifPanel;
$('notif-close').onclick = closeNotifPanel;
$('notif-overlay').addEventListener('click', e => {
  if (e.target === $('notif-overlay')) closeNotifPanel();
});
$('notif-clear').onclick = () => {
  const n = $('name').value;
  setUnread(n, []);
  renderStatusUpdates(n);
};
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeNotifPanel(); closeSideDrawer(); } });

function hasPendingSeen(name) {
  try {
    const s = JSON.parse(localStorage.getItem('notif_seen_v2_' + currentCohort + '_' + name));
    return !!s && Object.values(s).includes('Pending');
  } catch (e) { return false; }
}

function pollStatus() {
  const n = $('name').value;
  if (!n || !allNames.includes(n) || !$('login-screen').hidden) return;
  fetch(API + '?action=duelInbox&name=' + encodeURIComponent(n) + '&t=' + Date.now())
    .then(r => r.json())
    .then(d => { if (d && d.ok && $('name').value === n) syncDuelInboxNotifs(n, d.incoming || []); })
    .catch(() => {});

  if (!hasPendingSeen(n)) return;
  fetch(API + '?action=history&name=' + encodeURIComponent(n) + '&t=' + Date.now())
    .then(r => r.json())
    .then(h => {
      if (!Array.isArray(h) || $('name').value !== n) return;
      if (checkStatusChanges(n, h) > 0) {
        fetchStudentBundle(n);
        refreshLists().catch(() => {});
      }
    })
    .catch(() => {});
}
setInterval(pollStatus, 60000);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    pollStatus();
    refreshStudentCouponsSilently();
  }
});

function updateNotifButton() {
  const b = $('btn-enable-notif');
  if (!b) return;
  b.hidden = !('Notification' in window) || Notification.permission !== 'default';
}
$('btn-enable-notif').onclick = async () => {
  try { await Notification.requestPermission(); } catch (e) {}
  updateNotifButton();
  if (Notification.permission === 'granted') {
    showSystemNotification('تم تفعيل الإشعارات', 'هتوصلك رسالة أول ما يتم مراجعة تسميعك', 'notif-on');
  }
};
updateNotifButton();

/* ==================================================
   مقارنة التسجيل بالمرجع (لحن + نطق)
================================================== */
const refCache = {};
let cmpResult = null;
let cmpToken = 0;
let editingPieceTitle = '';
let editingPieceHasRef = false;

const blobToArrayBuffer = b => new Response(b).arrayBuffer();
const postJson = body => fetch(API, { method: 'POST', body: JSON.stringify(body) }).then(r => r.json());
const fileToB64 = f => new Promise((res, rej) => {
  const fr = new FileReader();
  fr.onload = () => res(String(fr.result).split(',')[1]);
  fr.onerror = rej;
  fr.readAsDataURL(f);
});

const refDbPromise = ('indexedDB' in window)
  ? new Promise(res => {
      const req = indexedDB.open('tasmee3_ref_cache_v1', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('refs');
      req.onsuccess = () => res(req.result);
      req.onerror = () => res(null);
    })
  : Promise.resolve(null);

async function refDbGet(key) {
  const db = await refDbPromise;
  if (!db) return null;
  return new Promise(res => {
    const req = db.transaction('refs', 'readonly').objectStore('refs').get(key);
    req.onsuccess = () => res(req.result || null);
    req.onerror = () => res(null);
  });
}
async function refDbSet(key, val) {
  const db = await refDbPromise;
  if (!db) return;
  try { db.transaction('refs', 'readwrite').objectStore('refs').put(val, key); } catch (e) {}
}
async function refDbDel(key) {
  const db = await refDbPromise;
  if (!db) return;
  try { db.transaction('refs', 'readwrite').objectStore('refs').delete(key); } catch (e) {}
}

function loadRefFeatures(cat, piece) {
  if (!window.Melody || !cat || !piece) return Promise.resolve(null);
  const key = currentCohort + '|' + cat + '|' + piece;
  if (refCache[key]) return refCache[key];
  refCache[key] = (async () => {
    const cached = await refDbGet(key);
    if (cached) return cached;
    const d = await fetch(API + '?action=getRef&category=' + encodeURIComponent(cat) + '&piece=' + encodeURIComponent(piece) + '&t=' + Date.now()).then(r => r.json());
    if (d && d.none) return null;
    if (!d || !d.ok) throw new Error('ref failed');
    const feat = await Melody.analyze(Melody.b64ToArrayBuffer(d.data));
    if (feat) refDbSet(key, feat);
    return feat;
  })().catch(() => { delete refCache[key]; return null; });
  return refCache[key];
}

function renderScoreBadges(el, s) {
  if (!el) return;
  el.replaceChildren();
  if (!s) return;
  const mk = (label, v) => {
    if (v === null || v === undefined || v === '') return;
    const b = document.createElement('span');
    b.className = 'a-badge';
    const c = progColor(v);
    b.style.cssText = `border:1px solid ${c}; color:${c};`;
    b.textContent = `${label}: ${v}%`;
    el.appendChild(b);
  };
  mk('اللحن', s.melody);
  mk('النطق', s.words);
  mk('الإجمالي', s.overall);
}

function makeCmpView(res, isAdmin = false) {
  const wrap = document.createElement('div');
  wrap.className = 'cmp-view' + (isAdmin ? ' cmp-compact' : '');
  if (!res || !res.ok) {
    wrap.classList.add('cmp-fail');
    wrap.textContent = Melody.feedback(res, isAdmin) || 'تعذّرت المقارنة';
    return wrap;
  }
  const weakLabel = isAdmin ? 'مواضع الاختلاف:' : 'أكتر مواضع الاختلاف في التسجيل:';
  const weakHtml = (res.weak && res.weak.length)
    ? `<div class="cmp-weak">${weakLabel} ${res.weak.map(w => fmt(Math.floor(w.from)) + ' – ' + fmt(Math.ceil(w.to))).join(' ، ')}</div>`
    : '';

  if (isAdmin) {
    wrap.innerHTML = `
      <canvas class="cmp-canvas"></canvas>
      <div class="cmp-legend"><span class="lg-ref">المرجع</span><span class="lg-kid">التسجيل</span><span class="lg-bad">اختلاف</span></div>
      <div class="cmp-msg">${Melody.feedback(res, true)}</div>
      ${weakHtml}`;
    return wrap;
  }

  const color = progColor(res.overall);
  const bar = (label, val) => (val === null || val === undefined) ? '' :
    `<div class="cmp-bar-row"><span>${label}</span><div class="cmp-bar"><i style="width:${val}%;background:${progColor(val)}"></i></div><b>${val}%</b></div>`;
  wrap.innerHTML = `
    <div class="cmp-head">
      <div class="cmp-ring" style="background:conic-gradient(${color} ${res.overall * 3.6}deg, var(--line) 0)">
        <div class="cmp-ring-in"><b>${res.overall}</b><small>%</small></div>
      </div>
      <div class="cmp-bars">${bar('اللحن', res.melody)}${bar('النطق', res.words)}</div>
    </div>
    <canvas class="cmp-canvas"></canvas>
    <div class="cmp-legend"><span class="lg-ref">المرجع</span><span class="lg-kid">التسجيل</span><span class="lg-bad">اختلاف</span></div>
    <div class="cmp-msg">${Melody.feedback(res, false)}</div>
    ${weakHtml}
    <div class="cmp-note">مقارنة تقريبية بالكمبيوتر، والخادم هو اللي يقرر في الآخر.</div>`;
  return wrap;
}

function showCmp(container, res, isAdmin = false) {
  container.replaceChildren(makeCmpView(res, isAdmin));
  const cv = container.querySelector('.cmp-canvas');
  if (cv && res && res.ok) requestAnimationFrame(() => Melody.draw(cv, res));
}

async function runKidComparison() {
  const token = ++cmpToken;
  cmpResult = null;
  const card = $('cmp-card');
  card.hidden = true;
  const cat = isChallengeRec ? 'مردات' : $('category').value;
  const piece = isChallengeRec ? chalPiece : $('piece').value;
  if (!window.Melody || !blob || !piece) return;
  $('cmp-view').replaceChildren();
  $('cmp-loading').hidden = false;
  card.hidden = false;
  try {
    const refFeat = await loadRefFeatures(cat, piece);
    if (token !== cmpToken) return;
    if (!refFeat) { card.hidden = true; return; }
    const kidFeat = await Melody.analyze(await blobToArrayBuffer(blob));
    if (token !== cmpToken) return;
    const res = await Melody.compare(kidFeat, refFeat);
    if (token !== cmpToken) return;
    cmpResult = res;
    $('cmp-loading').hidden = true;
    showCmp($('cmp-view'), res);
  } catch (e) {
    if (token === cmpToken) card.hidden = true;
  }
}

async function runAdminComparison(it, card, b64) {
  const box = card.querySelector('.audit-cmp');
  if (!box || !window.Melody) return;
  const note = txt => box.replaceChildren(Object.assign(document.createElement('div'), { className: 'cmp-note', textContent: txt }));
  const cat = it.category === 'تحدي المردات' ? 'مردات' : it.category;
  note('جارٍ مقارنة التسجيل بالمرجع...');
  try {
    const refFeat = await loadRefFeatures(cat, it.piece);
    if (!refFeat) { note('لا يوجد تسجيل مرجعي لهذا المحفوظ.'); return; }
    const kidFeat = await Melody.analyze(Melody.b64ToArrayBuffer(b64));
    const res = await Melody.compare(kidFeat, refFeat);
    showCmp(box, res, true);
    if (res.ok) {
      it.scores = { melody: res.melody, words: res.words, overall: res.overall };
      renderScoreBadges(card.querySelector('.audit-score'), it.scores);
    }
  } catch (e) {
    note('تعذّرت المقارنة على هذا الجهاز (جرّب متصفح كروم). الأرقام اللي فوق جاية من جهاز الشماس.');
  }
}

$('btn-pf-ref-del').onclick = async () => {
  if (!editingPieceTitle) return;
  const ok = await showConfirmModal(
    'حذف التسجيل المرجعي',
    `هل أنت متأكد من حذف التسجيل المرجعي لـ <strong>(${editingPieceTitle})</strong>؟`,
    'حذف'
  );
  if (!ok) return;
  $('btn-pf-ref-del').disabled = true;
  try {
    const d = await postJson({ action: 'adminDeleteRef', pin: adminPinCache, sheet: adminPiecesActiveSheet, title: editingPieceTitle });
    if (!d.ok) throw new Error(d.error || 'تعذر الحذف');
    delete refCache[currentCohort + '|' + adminPiecesActiveSheet + '|' + editingPieceTitle];
    refDbDel(currentCohort + '|' + adminPiecesActiveSheet + '|' + editingPieceTitle);
    editingPieceHasRef = false;
    $('btn-pf-ref-del').hidden = true;
    $('pf-ref-status').textContent = 'لا يوجد تسجيل مرجعي بعد.';
    loadAdminPieces();
  } catch (e) {
    $('pf-error').textContent = e.message || 'خطأ في الاتصال بالانترنت';
  }
  $('btn-pf-ref-del').disabled = false;
};

/* ==================================================
   Game 4: Direct Duel (1v1) + Admin Judging
================================================== */
let duelPollTimer = null;
let duelSentInviteId = null;
let duelLobbyMode = 'audio';
let activeDuelId = null;
let activeDuelMode = 'audio';
let duelLockedInArena = false;
let duelMsgTimer = null;
function showDuelMsg(text) {
  const el = $('duel-ui-msg');
  if (!el) return;
  clearTimeout(duelMsgTimer);
  if (!text) { el.hidden = true; el.textContent = ''; return; }
  el.textContent = text;
  el.hidden = false;
  el.classList.remove('wrong-anim');
  void el.offsetWidth;
  el.classList.add('wrong-anim');
  duelMsgTimer = setTimeout(() => { el.hidden = true; }, 5000);
}
function setBtnLoading(btn, on, loadingText = 'جارٍ...') {
  if (!btn) return;
  if (on) {
    if (btn.dataset.origHtml === undefined) btn.dataset.origHtml = btn.innerHTML;
    btn.disabled = true;
    btn.classList.add('is-loading');
    btn.innerHTML = `${SVG_ICONS.load} ${loadingText}`;
  } else {
    btn.disabled = false;
    btn.classList.remove('is-loading');
    if (btn.dataset.origHtml !== undefined) {
      btn.innerHTML = btn.dataset.origHtml;
      delete btn.dataset.origHtml;
    }
  }
}
let activeDuelCat = '';
let activeDuelPiece = '';
let duelSortTarget = '';
let duelSortWords = [];
let duelSortInitializedId = '';
let duelSortFinished = false;
let duelRecorder = null;
let duelChunks = [];
let duelBlob = null;
let duelMime = '';
let duelTimer = null;
let duelSecs = 0;
let duelCmpResult = null;
let duelCmpToken = 0;

function populateDuelAnySelect(me) {
  const sel = $('duel-any-select');
  if (!sel) return;
  const keep = sel.value;
  const peers = allNames.filter(x => x !== me).sort((a, b) => a.localeCompare(b, 'ar'));
  sel.replaceChildren(new Option('اختر زميلك...', ''), ...peers.map(p => new Option(p, p)));
  if (peers.includes(keep)) sel.value = keep;
  syncCustomSelect('duel-any-select');
}

document.querySelectorAll('#duel-mode-switch .cat-btn').forEach(btn => {
  btn.onclick = () => {
    duelLobbyMode = btn.dataset.dmode;
    document.querySelectorAll('#duel-mode-switch .cat-btn').forEach(b => b.classList.toggle('active', b === btn));
    $('duel-offline-wrap').hidden = (duelLobbyMode !== 'audio');
    $('duel-mode-hint').textContent = duelLobbyMode === 'sort'
      ? 'سباق ترتيب الكلمات يتطلب تواجدكما معاً في الساحة الآن — والأسرع يكسب 5 كوبونات!'
      : 'تقدر تتحدى أي زميل حتى لو مش فاتح دلوقتي (هتوصله دعوة في الإشعارات).';
  };
});

if ($('btn-duel-invite-any')) {
  $('btn-duel-invite-any').onclick = () => {
    const n = $('name').value;
    const target = $('duel-any-select').value;
    if (!target) { showDuelMsg('اختار اسم زميلك الأول'); return; }
    duelPresenceTick(n, { inviteTo: target, mode: 'audio' }, $('btn-duel-invite-any'));
  };
}

function startDuelPolling(n) {
  clearInterval(duelPollTimer);
  duelPollTimer = setInterval(() => {
    if ($('duel-board-wrap').hidden) { clearInterval(duelPollTimer); return; }
    if (activeDuelId) pollDuelArena(n);
    else duelPresenceTick(n);
  }, 5000);
}

function enterDuelDirect(duelId, name) {
  $('bottom-bar').hidden = true;
  $('games-tab').scrollIntoView({ behavior: 'smooth', block: 'start' });
  $('game-selector').hidden = true;
  $('game-board-wrap').hidden = true;
  $('catch-board-wrap').hidden = true;
  $('quiz-board-wrap').hidden = true;
  $('duel-board-wrap').hidden = false;
  openDuelArena(duelId, name);
  startDuelPolling(name);
}

if ($('btn-duel-game')) {
  $('btn-duel-game').onclick = () => {
    $('duel-quota-bar').hidden = false;
    const n = $('name').value;
    if (!n || !allNames.includes(n)) return;
    $('bottom-bar').hidden = true;
    $('games-tab').scrollIntoView({ behavior: 'smooth', block: 'start' });
    $('game-selector').hidden = true;
    $('game-board-wrap').hidden = true;
    $('catch-board-wrap').hidden = true;
    $('quiz-board-wrap').hidden = true;
    $('duel-board-wrap').hidden = false;

    activeDuelId = null;
    duelSortInitializedId = '';
    $('duel-lobby-view').hidden = false;
    $('duel-arena-view').hidden = true;
    $('duel-sent-box').hidden = true;
    $('duel-incoming-card').hidden = true;
    $('duel-online-list').innerHTML = '<div class="skel-row"></div><div class="skel-row"></div>';
    populateDuelAnySelect(n);

    duelPresenceTick(n);
    startDuelPolling(n);
  };
}

function duelPresenceTick(name, extra = {}, triggerBtn = null) {
  if (triggerBtn) setBtnLoading(triggerBtn, true);
  fetch(API, {
    method: 'POST',
    body: JSON.stringify(Object.assign({ action: 'duelPresence', name, inviteId: duelSentInviteId }, extra))
  })
    .then(r => r.json())
    .then(d => {
      if (triggerBtn) setBtnLoading(triggerBtn, false);
      if (!d.ok) {
        if (extra.inviteTo || extra.decision || extra.cancelDuelId) showDuelMsg(d.error || 'حدث خطأ');
        return;
      }
      if (extra.inviteTo || extra.decision || extra.cancelDuelId) showDuelMsg('');
      if (d.cancelled) {
        duelSentInviteId = null;
        $('duel-sent-box').hidden = true;
        duelPresenceTick(name);
        return;
      }
      if (d.weeklyLimit) {
        $('duel-quota-bar').textContent = `مواجهاتك هذا الأسبوع: ${d.weeklyUsed || 0} / ${d.weeklyLimit} • جائزة الفوز: 5 كوبون`;
      }
      if (d.started && d.duelId) {
        duelSentInviteId = null;
        openDuelArena(d.duelId, name);
        return;
      }
      if (d.invited && d.inviteId) {
        duelSentInviteId = d.inviteId;
      }
      if (d.sentStatus) {
        duelSentInviteId = null;
        if (d.sentStatus.status === 'accepted' && d.sentStatus.duelId) {
          $('duel-sent-box').hidden = true;
          openDuelArena(d.sentStatus.duelId, name);
          return;
        } else if (d.sentStatus.status === 'rejected') {
          $('duel-sent-box').hidden = false;
          $('duel-sent-box').textContent = d.sentStatus.reason || 'تم رفض الدعوة';
        }
      }

      if (d.outgoing) {
        duelSentInviteId = d.outgoing.id;
        const mTxt = d.outgoing.mode === 'sort' ? 'سباق ترتيب الكلمات' : 'مواجهة تسميع';
        $('duel-sent-box').hidden = false;
        $('duel-sent-box').innerHTML = `
          <div>دعوتك المعلقة إلى <b>${d.outgoing.to}</b> (${mTxt})...</div>
          <button type="button" id="btn-cancel-duel-inv" class="switch-user-btn" style="margin-top:6px; color:#ef4444;">إلغاء الدعوة</button>
        `;
        $('btn-cancel-duel-inv').onclick = () => duelPresenceTick(name, { cancelInviteId: d.outgoing.id }, $('btn-cancel-duel-inv'));
      } else if (!d.sentStatus) {
        $('duel-sent-box').hidden = true;
      }

      if (Array.isArray(d.activeDuels) && d.activeDuels.length) {
        $('duel-active-matches').hidden = false;
        const aList = $('duel-active-list');
        aList.replaceChildren();
        d.activeDuels.forEach(m => {
          const row = document.createElement('div');
          row.className = 'duel-peer-row';
          row.innerHTML = `<span>${m.mode === 'sort' ? SVG_ICONS.puzzle : SVG_ICONS.mic} ضد ${m.opponent} — ${m.piece}</span>`;
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'switch-user-btn';
          btn.textContent = m.myDone ? 'متابعة' : 'دخول';
          btn.onclick = () => openDuelArena(m.duelId, name);
          row.appendChild(btn);
          aList.appendChild(row);
        });
      } else {
        $('duel-active-matches').hidden = true;
      }

      if (Array.isArray(d.incomingList)) {
        pendingDuelInvites = d.incomingList;
        renderStatusUpdates(name);
      }

      if (d.incoming) {
        const mTxt = d.incoming.mode === 'sort'
          ? 'سباق ترتيب الكلمات'
          : (d.incoming.piece ? `تسميع (${d.incoming.piece})` : 'تحدي تسميع');
        $('duel-incoming-card').hidden = false;
        $('duel-incoming-msg').innerHTML = `${SVG_ICONS.swords} ${d.incoming.from} يتحداك في ${mTxt}!`;
        $('btn-duel-accept').textContent = d.incoming.isAudioDuel ? 'دخول وتسجيل' : 'قبول التحدي';
        $('btn-duel-accept').onclick = () => {
          if (d.incoming.isAudioDuel) {
            $('duel-incoming-card').hidden = true;
            openDuelArena(d.incoming.duelId, name);
          } else {
            duelPresenceTick(name, { inviteId: d.incoming.id, decision: 'accept' }, $('btn-duel-accept'));
          }
        };
        $('btn-duel-reject').onclick = () => {
          if (d.incoming.isAudioDuel) duelPresenceTick(name, { cancelDuelId: d.incoming.duelId }, $('btn-duel-reject'));
          else duelPresenceTick(name, { inviteId: d.incoming.id, decision: 'reject' }, $('btn-duel-reject'));
        };
      } else {
        $('duel-incoming-card').hidden = true;
      }

      const list = $('duel-online-list');
      list.replaceChildren();
      const online = d.online || [];
      if (!online.length) {
        const empty = document.createElement('div');
        empty.style.cssText = 'text-align:center; opacity:0.65; font-size:13px; font-weight:700; padding:18px 0;';
        empty.textContent = 'لا يوجد شماس آخر متواجد في الساحة الآن';
        list.appendChild(empty);
      } else {
        online.forEach(peer => {
          const row = document.createElement('div');
          row.className = 'duel-peer-row';
          const nm = document.createElement('span');
          nm.innerHTML = `<span style="display:inline-flex; align-items:center; gap:7px;"><span class="online-dot"></span>${avatarImgHtml(peer, 'avatar-xs')}<span>${peer}</span></span>`;
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'switch-user-btn';
          btn.innerHTML = duelLobbyMode === 'sort' ? `${SVG_ICONS.puzzle} سباق كلمات` : `${SVG_ICONS.swords} تحدي تسميع`;
          btn.onclick = () => duelPresenceTick(name, { inviteTo: peer, mode: duelLobbyMode }, btn);
          row.append(nm, btn);
          list.appendChild(row);
        });
      }
    })
    .catch(() => {
      if (triggerBtn) setBtnLoading(triggerBtn, false);
      if (triggerBtn) showDuelMsg('خطأ في الاتصال بالانترنت');
    });
}

function openDuelArena(duelId, name) {
  $('duel-quota-bar').hidden = true;
  showDuelMsg('');
  activeDuelId = duelId;
  duelBlob = null;
  duelCmpResult = null;
  duelSortInitializedId = '';
  duelSortFinished = false;
  $('duel-lobby-view').hidden = true;
  $('duel-arena-view').hidden = false;
  $('duel-preview').hidden = true;
  $('duel-after').hidden = true;
  $('duel-cmp-card').hidden = true;
  $('duel-recwrap').hidden = false;
  $('duel-sort-section').hidden = true;
  $('duel-wait-box').hidden = true;
  $('duel-done-box').hidden = true;
  
  pollDuelArena(name);
}

function setupDuelSortBoard(duelId, text) {
  duelSortInitializedId = duelId;
  duelSortFinished = false;
  duelSortTarget = normGameText(text);
  const words = duelSortTarget.split(' ').filter(Boolean);
  const partsCount = words.length <= 5 ? words.length : Math.min(8, Math.max(5, Math.ceil(words.length / 2)));
  const sizes = Array(partsCount).fill(Math.floor(words.length / partsCount));
  for (let i = 0; i < words.length % partsCount; i++) sizes[i]++;

  let pos = 0;
  duelSortWords = sizes.map(sz => {
    const p = words.slice(pos, pos + sz).join(' ');
    pos += sz;
    return p;
  });

  const shuffled = duelSortWords.map((t, idx) => ({ text: t, index: idx }));
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  if (shuffled.length > 1 && shuffled.every((p, i) => p.index === i)) [shuffled[0], shuffled[1]] = [shuffled[1], shuffled[0]];

  const area = $('duel-sort-area');
  area.replaceChildren();
  area.className = 'area-box';
  $('duel-sort-msg').textContent = '';
  $('duel-sort-check').disabled = false;
  $('duel-sort-check').hidden = false;
  $('duel-sort-check').textContent = 'تحقق من الإجابة';

  shuffled.forEach(p => {
    area.appendChild(createGamePart(p.text, p.index, area, () => !duelSortFinished));
  });
}

if ($('duel-sort-check')) {
  $('duel-sort-check').onclick = () => {
    if (duelSortFinished || !activeDuelId) return;
    const parts = [...$('duel-sort-area').children];
    const userSentence = parts.map(p => p.dataset.text).join(' ');
    const isWin = parts.every((p, i) => Number(p.dataset.index) === i) || normGameText(userSentence) === duelSortTarget;

    if (!isWin) {
      $('duel-sort-area').classList.add('wrong-anim');
      $('duel-sort-msg').textContent = 'الترتيب غير صحيح — عدّل بسرعة وجرب تاني!';
      $('duel-sort-msg').style.color = '#ef4444';
      playLoseSound();
      setTimeout(() => $('duel-sort-area').classList.remove('wrong-anim'), 500);
      return;
    }

    duelSortFinished = true;
    $('duel-sort-check').disabled = true;
    $('duel-sort-check').textContent = 'جارٍ تسجيل النتيجة...';
    const me = $('name').value;

    fetch(API, { method: 'POST', body: JSON.stringify({ action: 'duelSortWin', duelId: activeDuelId, name: me }) })
      .then(r => r.json())
      .then(d => {
        $('duel-sort-check').hidden = true;
        if (d.won) {
          $('duel-sort-area').classList.add('correct-anim');
          $('duel-sort-msg').innerHTML = `${SVG_ICONS.trophy} مبروك! خلّصت الأول وكسبت 5 كوبونات!`;
          $('duel-sort-msg').style.color = '#10b981';
          playWinSound();
          launchConfetti();
          fetchAttendance(me);
        } else {
          $('duel-sort-msg').textContent = `للأسف سبقك ${d.winner} بثواني!`;
          $('duel-sort-msg').style.color = '#ef4444';
          playLoseSound();
        }
      })
      .catch(() => {
        duelSortFinished = false;
        $('duel-sort-check').disabled = false;
        $('duel-sort-check').textContent = 'تحقق من الإجابة';
        showDuelMsg('خطأ في الاتصال بالانترنت');
      });
  };
}

function pollDuelArena(name) {
  if (!activeDuelId) return;
  fetch(API, { method: 'POST', body: JSON.stringify({ action: 'duelState', duelId: activeDuelId, name }) })
    .then(r => r.json())
    .then(d => {
      if (!d.ok) return;
      $('duel-p1-lbl').textContent = d.p1;
      $('duel-p2-lbl').textContent = d.p2;
      if ($('duel-p1-av')) { $('duel-p1-av').onerror = () => { $('duel-p1-av').src = 'default_avatar.png'; }; $('duel-p1-av').src = getAvatarUrl(d.p1); }
      if ($('duel-p2-av')) { $('duel-p2-av').onerror = () => { $('duel-p2-av').src = 'default_avatar.png'; }; $('duel-p2-av').src = getAvatarUrl(d.p2); }
      $('duel-cat-lbl').textContent = d.category;
      $('duel-piece-lbl').textContent = d.piece;
      activeDuelMode = d.mode || 'audio';
      activeDuelCat = d.category;
      activeDuelPiece = d.piece;

      if (activeDuelMode === 'sort') {
        duelLockedInArena = false;
        $('duel-task-sub').textContent = 'سباق ترتيب الكلمات (1 ضد 1)';
        $('duel-plink').hidden = true;
        $('duel-rec-section').hidden = true;
        $('duel-wait-box').hidden = true;
        $('duel-sort-section').hidden = false;

        if (duelSortInitializedId !== d.duelId && d.gameText) {
          setupDuelSortBoard(d.duelId, d.gameText);
        }
        if (d.status === 'Done') {
          duelSortFinished = true;
          $('duel-sort-check').hidden = true;
          $('duel-sort-msg').textContent = '';
          $('duel-done-box').hidden = false;
          $('duel-done-box').innerHTML = d.winner === name
            ? `${SVG_ICONS.trophy} مبروك! فزت بالسباق وحصلت على 5 كوبونات!`
            : `انتهى السباق — فاز ${d.winner} هذه المرة!`;
        } else {
          $('duel-done-box').hidden = true;
        }
        return;
      }

      $('duel-task-sub').innerHTML = `المطلوب تسميعه (<span id="duel-cat-lbl">${d.category}</span>)`;
      $('duel-sort-section').hidden = true;
      const u = linksMap[d.category] && linksMap[d.category][d.piece];
      $('duel-plink').hidden = !u;
      if (u) $('duel-plink').href = u;

      const iAmDone = (d.role === 'P1' && d.p1Done) || (d.role === 'P2' && d.p2Done);
      if (d.status === 'Expired' || d.status === 'Cancelled') {
        duelLockedInArena = false;
        $('duel-rec-section').hidden = true;
        $('btn-duel-forfeit').hidden = true;
        $('duel-wait-box').hidden = true;
        $('duel-done-box').hidden = false;
        $('duel-done-box').textContent = d.status === 'Expired'
          ? 'انتهت مهلة هذه المواجهة (مر أسبوع بدون رد).'
          : 'تم إلغاء هذه المواجهة.';
      } else if (d.status === 'PendingReview' || d.status === 'Done') {
        duelLockedInArena = false;
        $('duel-rec-section').hidden = true;
        $('btn-duel-forfeit').hidden = true;
        $('duel-wait-box').hidden = true;
        $('duel-done-box').hidden = false;
        if (d.status === 'Done' && d.coupons < 0) {
          $('duel-done-box').textContent = d.winner === name
            ? 'تم انسحابك من المواجهة وخصم 5 كوبونات.'
            : `انسحب ${d.winner} من المواجهة.`;
        } else {
          $('duel-done-box').textContent = 'تم إرسال تسجيلكما للخادم! سيصلك إشعار فور إعلان الفائز بـ 5 كوبونات.';
        }
      } else if (iAmDone) {
        duelLockedInArena = false;
        $('duel-rec-section').hidden = true;
        $('btn-duel-forfeit').hidden = true;
        $('duel-wait-box').hidden = false;
        $('duel-done-box').hidden = true;
      } else {
        duelLockedInArena = (d.role === 'P1' || d.role === 'P2');
        $('duel-rec-section').hidden = false;
        $('btn-duel-forfeit').hidden = !duelLockedInArena;
        $('duel-wait-box').hidden = true;
        $('duel-done-box').hidden = true;
      }
    })
    .catch(() => {});
}

function setDuelRec(on, text) {
  $('duel-rec').classList.toggle('on', on);
  $('duel-lbl').classList.toggle('on', on);
  $('duel-lbl').textContent = text;
}

$('duel-rec').onclick = async () => {
  if (duelRecorder && duelRecorder.state === 'recording') return duelRecorder.stop();
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
  catch (e) { showDuelMsg('لم يتم السماح بالميكروفون'); return; }

  duelMime = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg'].find(t => MediaRecorder.isTypeSupported(t)) || '';
  const rec = new MediaRecorder(stream, duelMime ? { mimeType: duelMime } : {});
  duelRecorder = rec;
  duelChunks = [];
  rec.ondataavailable = e => duelChunks.push(e.data);
  rec.onstop = async () => {
    clearInterval(duelTimer);
    stream.getTracks().forEach(t => t.stop());
    duelBlob = new Blob(duelChunks, { type: rec.mimeType });
    duelMime = rec.mimeType;
    $('duel-preview').src = URL.createObjectURL(duelBlob);
    $('duel-preview').hidden = false;
    $('duel-after').hidden = false;
    $('duel-recwrap').hidden = true;
    setDuelRec(false, 'اضغط للتسجيل');

    const token = ++duelCmpToken;
    duelCmpResult = null;
    if (window.Melody && activeDuelPiece) {
      $('duel-cmp-view').replaceChildren();
      $('duel-cmp-loading').hidden = false;
      $('duel-cmp-card').hidden = false;
      try {
        const refFeat = await loadRefFeatures(activeDuelCat, activeDuelPiece);
        if (token !== duelCmpToken) return;
        if (!refFeat) { $('duel-cmp-card').hidden = true; return; }
        const kidFeat = await Melody.analyze(await blobToArrayBuffer(duelBlob));
        if (token !== duelCmpToken) return;
        const res = await Melody.compare(kidFeat, refFeat);
        if (token !== duelCmpToken) return;
        duelCmpResult = res;
        $('duel-cmp-loading').hidden = true;
        showCmp($('duel-cmp-view'), res);
      } catch (e) {
        if (token === duelCmpToken) $('duel-cmp-card').hidden = true;
      }
    }
  };

  rec.start();
  loadRefFeatures(activeDuelCat, activeDuelPiece);
  clearInterval(duelTimer);
  duelSecs = 0;
  setDuelRec(true, 'جارٍ التسجيل 0:00 — اضغط للإيقاف');
  duelTimer = setInterval(() => {
    if (rec.state !== 'recording') return clearInterval(duelTimer);
    duelSecs++;
    $('duel-lbl').textContent = 'جارٍ التسجيل ' + fmt(duelSecs) + ' — اضغط للإيقاف';
    if (duelSecs >= MAX_SECONDS) rec.stop();
  }, 1000);
};
if ($('btn-duel-forfeit')) {
  $('btn-duel-forfeit').onclick = async () => {
    if (!activeDuelId) return;
    const ok = await showConfirmModal(
      'تأكيد الانسحاب',
      'هل أنت متأكد من الانسحاب من المواجهة؟<br>سيتم خصم <strong style="color:#ef4444;">5 كوبونات</strong> من رصيدك.',
      'تأكيد (-5)'
    );
    if (!ok) return;

    const n = $('name').value;
    const btn = $('btn-duel-forfeit');
    setBtnLoading(btn, true, 'جارٍ الانسحاب...');

    fetch(API, { method: 'POST', body: JSON.stringify({ action: 'duelForfeit', duelId: activeDuelId, name: n }) })
      .then(r => r.json())
      .then(d => {
        setBtnLoading(btn, false);
        if (!d.ok) { showDuelMsg(d.error || 'تعذر الانسحاب'); return; }
        duelLockedInArena = false;
        fetchAttendance(n);
        backToGameSelector();
      })
      .catch(() => {
        setBtnLoading(btn, false);
        showDuelMsg('خطأ في الاتصال بالانترنت');
      });
  };
}

$('duel-redo').onclick = () => {
  duelCmpToken++;
  duelCmpResult = null;
  $('duel-cmp-card').hidden = true;
  $('duel-preview').hidden = true;
  $('duel-after').hidden = true;
  $('duel-recwrap').hidden = false;
  setDuelRec(false, 'اضغط للتسجيل');
};

$('duel-send').onclick = () => {
  if (!duelBlob || !activeDuelId) return;
  const n = $('name').value;
  $('duel-send').disabled = true;
  $('duel-redo').disabled = true;
  $('duel-send').textContent = 'جارٍ الإرسال...';

  const fr = new FileReader();
  fr.onload = () => {
    const sc = (duelCmpResult && duelCmpResult.ok)
      ? { melody: duelCmpResult.melody, words: duelCmpResult.words, overall: duelCmpResult.overall }
      : null;
    fetch(API, {
      method: 'POST',
      body: JSON.stringify({
        action: 'duelSubmit',
        duelId: activeDuelId,
        name: n,
        mime: duelMime,
        audio: String(fr.result || '').split(',')[1],
        scores: sc
      })
    })
      .then(r => r.json())
      .then(d => {
        $('duel-send').disabled = false;
        $('duel-redo').disabled = false;
        $('duel-send').textContent = 'إرسال تسجيلي';
        if (!d.ok) { showDuelMsg(d.error || 'فشل الإرسال'); return; }
        pollDuelArena(n);
      })
      .catch(() => {
        $('duel-send').disabled = false;
        $('duel-redo').disabled = false;
        $('duel-send').textContent = 'إرسال تسجيلي';
        showDuelMsg('خطأ في الاتصال بالانترنت');
      });
  };
  fr.readAsDataURL(duelBlob);
};
/* --- Admin Duels Judging --- */
function loadAdminDuels() {
  if (!adminPinCache) return;
  fetch(API, { method: 'POST', body: JSON.stringify({ action: 'adminDuels', pin: adminPinCache }) })
    .then(r => r.json())
    .then(d => {
      if (!d.ok) return;
      adminDuelsItems = d.items || [];
      renderAdminAudit();
    })
    .catch(() => {});
}

/* --- Side Drawer (Pop-up Sheet) --- */
let _drawerTargetEl = null;
let _drawerHomeParent = null;
let _drawerHomeNext = null;
let _drawerCloseTimer = null;

function _finalizeCloseSideDrawer() {
  clearTimeout(_drawerCloseTimer);
  _drawerCloseTimer = null;
  _restoreAdminStudentSources(false);
  const backdrop = $('side-drawer-backdrop');
  const drawer = $('side-drawer');
  if (drawer) {
    drawer.classList.remove('open', 'is-closing');
    drawer.setAttribute('aria-hidden', 'true');
    drawer.hidden = true;
  }
  if (backdrop) {
    backdrop.classList.remove('open');
    backdrop.hidden = true;
  }
  if (!_drawerTargetEl) return;

  if (_drawerTargetEl === $('lib-detail-sheet') && $('lib-d-actions')) {
    $('lib-d-actions').replaceChildren();
  }

  _drawerTargetEl.hidden = true;
  if (_drawerHomeParent) {
    _drawerHomeParent.insertBefore(_drawerTargetEl, _drawerHomeNext);
  }
  _drawerTargetEl = null;
  _drawerHomeParent = null;
  _drawerHomeNext = null;
}

function openSideDrawer(titleText, targetEl, deferOpenAnimation = false) {
  const backdrop = $('side-drawer-backdrop');
  const drawer = $('side-drawer');
  const body = $('side-drawer-body');
  if (!backdrop || !drawer || !body || !targetEl) return;

  if (_drawerCloseTimer || _drawerTargetEl) _finalizeCloseSideDrawer();

  _drawerTargetEl = targetEl;
  _drawerHomeParent = targetEl.parentNode;
  _drawerHomeNext = targetEl.nextSibling;

  $('side-drawer-title').textContent = titleText || '';
  targetEl.hidden = false;
  body.replaceChildren(targetEl);
  body.scrollTop = 0;

  backdrop.hidden = false;
  backdrop.classList.remove('open');
  drawer.hidden = false;
  drawer.classList.remove('open', 'is-closing');
  drawer.setAttribute('aria-hidden', 'false');
  requestAnimationFrame(() => {
    backdrop.classList.add('open');
    if (!deferOpenAnimation) {
      requestAnimationFrame(() => drawer.classList.add('open'));
    }
  });
}

function closeSideDrawer(immediate = false) {
  _adminStudentOpenSeq++;
  _clearAdminStudentMotion();
  const delStBtn = $('btn-admin-delete-student');
  if (delStBtn) delStBtn.hidden = true;
  const backdrop = $('side-drawer-backdrop');
  const drawer = $('side-drawer');
  if (!drawer || !_drawerTargetEl) {
    _finalizeCloseSideDrawer();
    return;
  }

  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (immediate || reducedMotion || drawer.hidden) {
    _finalizeCloseSideDrawer();
    return;
  }

  clearTimeout(_drawerCloseTimer);
  _restoreAdminStudentSources(true);
  drawer.classList.add('is-closing');
  drawer.classList.remove('open');
  drawer.setAttribute('aria-hidden', 'true');
  if (backdrop) backdrop.classList.remove('open');

  _drawerCloseTimer = window.setTimeout(_finalizeCloseSideDrawer, 330);
}

if ($('side-drawer-close')) $('side-drawer-close').onclick = () => closeSideDrawer(false);
if ($('side-drawer-backdrop')) $('side-drawer-backdrop').onclick = () => closeSideDrawer(false);

/* Mobile swipe-down-to-close gesture for #side-drawer */
(function initSideDrawerSwipe() {
  const drawer = $('side-drawer');
  const backdrop = $('side-drawer-backdrop');
  const body = $('side-drawer-body');
  if (!drawer || !body) return;

  let startY = 0, startX = 0, startTime = 0, curDy = 0;
  let dragging = false, locked = false;

  drawer.addEventListener('touchstart', e => {
    if (e.touches.length !== 1) return;
    if (!window.matchMedia('(max-width: 640px)').matches) return;
    if (drawer.hidden || !drawer.classList.contains('open') || drawer.classList.contains('is-closing')) return;
    const inHead = Boolean(e.target.closest('.side-drawer-head'));
    if (!inHead && body.scrollTop > 1) return;
    if (e.target.closest('input, textarea, select, button')) return;

    startY = e.touches[0].clientY;
    startX = e.touches[0].clientX;
    startTime = Date.now();
    curDy = 0;
    dragging = false;
    locked = false;
  }, { passive: true });

  drawer.addEventListener('touchmove', e => {
    if (!startTime || e.touches.length !== 1) return;
    const dy = e.touches[0].clientY - startY;
    const dx = e.touches[0].clientX - startX;

    if (!dragging && !locked) {
      if (Math.abs(dy) < 8 && Math.abs(dx) < 8) return;
      if (dy > 0 && dy > Math.abs(dx) * 1.2 && (e.target.closest('.side-drawer-head') || body.scrollTop <= 1)) {
        dragging = true;
        drawer.classList.add('is-dragging');
        if (backdrop) backdrop.classList.add('is-dragging');
      } else {
        locked = true;
        return;
      }
    }
    if (!dragging) return;

    curDy = Math.max(0, dy);
    drawer.style.transform = `translateY(${curDy}px)`;
    if (backdrop) {
      const h = drawer.offsetHeight || window.innerHeight * 0.8;
      backdrop.style.opacity = String(Math.max(0.08, 1 - curDy / h));
    }
    if (e.cancelable) e.preventDefault();
  }, { passive: false });

  const finishDrag = () => {
    if (!startTime) return;
    const wasDragging = dragging;
    const dy = curDy;
    const dt = Date.now() - startTime;
    startTime = 0;
    curDy = 0;
    dragging = false;
    locked = false;
    if (!wasDragging) return;

    drawer.classList.remove('is-dragging');
    if (backdrop) backdrop.classList.remove('is-dragging');

    const shouldClose = dy > 90 || (dy > 42 && dt < 220);
    drawer.style.transform = '';
    if (backdrop) backdrop.style.opacity = '';
    if (shouldClose) closeSideDrawer(false);
  };

  drawer.addEventListener('touchend', finishDrag, { passive: true });
  drawer.addEventListener('touchcancel', finishDrag, { passive: true });
})();

/* --- Multi-Cohort Switching --- */
function loadLinksForCohort() {
  try { linksMap = JSON.parse(localStorage.getItem('links_v1_' + currentCohort)) || {}; } catch (e) { linksMap = {}; }
  fetch(API + '?action=links&t=' + Date.now()).then(r => r.json()).then(l => {
    linksMap = l || {};
    try { localStorage.setItem('links_v1_' + currentCohort, JSON.stringify(linksMap)); } catch (e) {}
    showLink();
    if (isPublicLibraryMode) renderStudentLibrary();
  }).catch(() => {});
}

function setCohortUI(key) {
  if (!COHORTS_LIST.some(c => c.key === key)) key = '2024S';
  currentCohort = key;
  try { localStorage.setItem('saved_cohort_key', currentCohort); } catch (e) {}
  if ($('cohort-select')) {
    $('cohort-select').value = currentCohort;
    syncCustomSelect('cohort-select');
  }
  if ($('admin-cohort-select')) {
    $('admin-cohort-select').value = currentCohort;
    syncCustomSelect('admin-cohort-select');
  }
}

if (!isPublicLibraryMode) setCohortUI(currentCohort);



const supExpandedGroups = new Set();

function loadSuperManager() {
  const tree = $('sup-tree-list');
  if (tree && !tree.children.length) {
    tree.innerHTML = '<div class="skel-row"></div><div class="skel-row"></div>';
  }

  fetch(API, { method: 'POST', body: JSON.stringify({ action: 'adminGetSuper', pin: adminPinCache }) })
    .then(r => r.json())
    .then(d => {
      if (!d.ok) { alert(d.error || 'تعذر التحميل'); return; }
      const cohorts = d.cohorts || [];
      const admins = d.admins || [];
      applyCohortsList(cohorts);

      tree.replaceChildren();

      const groups = [
        { key: 'ALL', label: 'خدام كل الدفعات', isAll: true },
        ...cohorts.map(c => ({ key: c.key, label: c.label, isAll: false }))
      ];

      groups.forEach(g => {
        const gAdmins = admins.filter(a => a.cohort_scope === g.key);
        const card = document.createElement('div');
        card.className = 'year-card' + (supExpandedGroups.has(g.key) ? ' expanded' : '');
        card.style.marginBottom = '0';

        // Card header
        const head = document.createElement('div');
        head.className = 'year-header';
        head.style.padding = '12px 14px';
        head.innerHTML = `
          <div class="year-title-row">
            <div style="display:flex; align-items:center; gap:6px; min-width:0;">
              <h3 class="year-title" style="font-size:15px;">${g.isAll ? SVG_ICONS.crown + ' ' : ''}${g.label}</h3>
              ${g.isAll ? '' : `<span style="font-size:11px; opacity:0.6; font-weight:700;" dir="ltr">(${g.key})</span>`}
            </div>
            <span class="year-fraction">${gAdmins.length} خادم</span>
          </div>
        `;
        head.onclick = () => {
          const open = card.classList.toggle('expanded');
          if (open) supExpandedGroups.add(g.key);
          else supExpandedGroups.delete(g.key);
        };

        // Card body
        const bodyWrap = document.createElement('div');
        bodyWrap.className = 'year-details';
        const body = document.createElement('div');
        body.className = 'year-details-inner';
        bodyWrap.appendChild(body);

        // Action row inside the class
        const actions = document.createElement('div');
        actions.style.cssText = 'display:flex; gap:6px; flex-wrap:wrap; margin-bottom:10px;';

        const addAdmBtn = document.createElement('button');
        addAdmBtn.type = 'button';
        addAdmBtn.className = 'switch-user-btn';
        addAdmBtn.style.cssText = 'background:var(--accent-bright); color:#fff; border-color:transparent;';
        addAdmBtn.textContent = '+ إضافة خادم هنا';
        actions.appendChild(addAdmBtn);

        const inlineSlot = document.createElement('div');

        if (!g.isAll) {
          const renBtn = document.createElement('button');
          renBtn.type = 'button';
          renBtn.className = 'switch-user-btn';
          renBtn.textContent = 'تعديل اسم الدفعة';
          renBtn.onclick = () => {
            if (inlineSlot.dataset.mode === 'rename') { inlineSlot.replaceChildren(); inlineSlot.dataset.mode = ''; return; }
            inlineSlot.dataset.mode = 'rename';
            inlineSlot.innerHTML = `
              <div class="piece-form-box" style="margin:0 0 10px; padding:10px;">
                <div style="font-size:12.5px; font-weight:800; opacity:0.8;">تعديل اسم الدفعة (${g.key})</div>
                <input type="text" class="sup-in-lbl" value="${g.label}" placeholder="الاسم الجديد" autocomplete="off">
                <div style="display:flex; gap:6px;">
                  <button type="button" class="send-btn sup-save-lbl" style="margin:0; flex:1; padding:8px;">حفظ</button>
                  <button type="button" class="alt sup-cancel-in" style="margin:0; width:auto; padding:8px 14px;">إلغاء</button>
                </div>
              </div>
            `;
            inlineSlot.querySelector('.sup-cancel-in').onclick = () => { inlineSlot.replaceChildren(); inlineSlot.dataset.mode = ''; };
            inlineSlot.querySelector('.sup-save-lbl').onclick = (e) => {
              const newLbl = inlineSlot.querySelector('.sup-in-lbl').value.trim();
              if (!newLbl) { alert('اكتب اسم الدفعة'); return; }
              e.currentTarget.disabled = true;
              fetch(API, { method: 'POST', body: JSON.stringify({ action: 'adminAddCohort', pin: adminPinCache, key: g.key, label: newLbl }) })
                .then(r => r.json())
                .then(res => {
                  if (!res.ok) { alert(res.error || 'تعذر الحفظ'); e.currentTarget.disabled = false; return; }
                  alert('تم تحديث اسم الدفعة');
                  loadSuperManager();
                })
                .catch(() => { e.currentTarget.disabled = false; alert('خطأ في الاتصال بالانترنت'); });
            };
          };
          actions.appendChild(renBtn);

          const delCohBtn = document.createElement('button');
          delCohBtn.type = 'button';
          delCohBtn.className = 'switch-user-btn';
          delCohBtn.style.cssText = 'color:#ef4444; border-color:rgba(239,68,68,0.4);';
          delCohBtn.textContent = 'حذف الدفعة';
          delCohBtn.onclick = async () => {
            const ok = await showConfirmModal(
              'حذف دفعة',
              `هل أنت متأكد من حذف دفعة <strong>${g.label}</strong> (${g.key})؟<br>لن يتم الحذف إلا إذا كانت فارغة تماماً.`,
              'حذف'
            );
            if (!ok) return;
            delCohBtn.disabled = true;
            fetch(API, { method: 'POST', body: JSON.stringify({ action: 'adminDeleteCohort', pin: adminPinCache, key: g.key }) })
              .then(r => r.json())
              .then(res => {
                delCohBtn.disabled = false;
                if (!res.ok) { alert(res.error || 'تعذر الحذف'); return; }
                if (res.cohorts) applyCohortsList(res.cohorts);
                if (currentCohort === g.key && res.cohorts && res.cohorts.length) {
                  setCohortUI(res.cohorts[0].key);
                  loadAdminAudit();
                }
                loadSuperManager();
                alert('تم حذف الدفعة بنجاح');
              })
              .catch(() => { delCohBtn.disabled = false; alert('خطأ في الاتصال بالانترنت'); });
          };
          actions.appendChild(delCohBtn);
        }

        addAdmBtn.onclick = () => {
          if (inlineSlot.dataset.mode === 'addAdm') { inlineSlot.replaceChildren(); inlineSlot.dataset.mode = ''; return; }
          inlineSlot.dataset.mode = 'addAdm';
          inlineSlot.innerHTML = `
            <div class="piece-form-box" style="margin:0 0 10px; padding:10px;">
              <div style="font-size:12.5px; font-weight:800; color:var(--accent);">إضافة خادم في (${g.label})</div>
              <input type="text" class="sup-new-name" placeholder="اسم الخادم" autocomplete="off">
              <input type="text" class="sup-new-pin" placeholder="كلمة السر (4 أحرف أو أرقام فأكثر)" dir="ltr" autocomplete="off">
              <div style="display:flex; gap:6px;">
                <button type="button" class="send-btn sup-save-new" style="margin:0; flex:1; padding:8px;">حفظ الخادم</button>
                <button type="button" class="alt sup-cancel-in" style="margin:0; width:auto; padding:8px 14px;">إلغاء</button>
              </div>
            </div>
          `;
          inlineSlot.querySelector('.sup-cancel-in').onclick = () => { inlineSlot.replaceChildren(); inlineSlot.dataset.mode = ''; };
          inlineSlot.querySelector('.sup-save-new').onclick = (e) => {
            const name = inlineSlot.querySelector('.sup-new-name').value.trim();
            const adminPin = inlineSlot.querySelector('.sup-new-pin').value.trim();
            if (!name || adminPin.length < 4) { alert('اكتب الاسم وكلمة السر (4 أحرف على الأقل)'); return; }
            e.currentTarget.disabled = true;
            fetch(API, { method: 'POST', body: JSON.stringify({ action: 'adminSaveAdmin', pin: adminPinCache, name, adminPin, scope: g.key }) })
              .then(r => r.json())
              .then(res => {
                if (!res.ok) { alert(res.error || 'تعذر الحفظ'); e.currentTarget.disabled = false; return; }
                alert('تمت إضافة الخادم بنجاح');
                loadSuperManager();
              })
              .catch(() => { e.currentTarget.disabled = false; alert('خطأ في الاتصال بالانترنت'); });
          };
        };

        body.append(actions, inlineSlot);

        // Admins list under this class
        if (!gAdmins.length) {
          const empty = document.createElement('div');
          empty.style.cssText = 'text-align:center; font-size:12.5px; opacity:0.65; padding:8px 0; font-weight:700;';
          empty.textContent = 'لا يوجد خدام مضافون لهذه الدفعة';
          body.appendChild(empty);
        } else {
          gAdmins.forEach(a => {
            const wrap = document.createElement('div');
            wrap.style.marginBottom = '8px';

            const row = document.createElement('div');
            row.className = 'duel-peer-row';
            row.style.marginBottom = '0';
            row.innerHTML = `
              <div style="min-width:0;">
                <strong>${a.name}</strong>
                <div style="font-size:11.5px; opacity:0.75;" dir="ltr">PIN: ${a.pin}</div>
              </div>
              <div style="display:flex; gap:6px; flex-shrink:0;">
                <button type="button" class="switch-user-btn btn-ed-adm">تعديل</button>
                <button type="button" class="switch-user-btn btn-del-adm" style="color:#ef4444;">حذف</button>
              </div>
            `;

            const editSlot = document.createElement('div');

            row.querySelector('.btn-ed-adm').onclick = () => {
              if (editSlot.children.length) { editSlot.replaceChildren(); return; }
              const scopeOpts = [
                `<option value="ALL" ${a.cohort_scope === 'ALL' ? 'selected' : ''}>كل الدفعات (ALL)</option>`,
                ...cohorts.map(c => `<option value="${c.key}" ${a.cohort_scope === c.key ? 'selected' : ''}>${c.label} (${c.key})</option>`)
              ].join('');

              editSlot.innerHTML = `
                <div class="piece-form-box" style="margin:6px 0 0; padding:10px;">
                  <div style="font-size:12px; font-weight:800; opacity:0.8;">تعديل بيانات (${a.name})</div>
                  <input type="text" class="ed-adm-pin" value="${a.pin}" placeholder="كلمة السر الجديدة" dir="ltr" autocomplete="off">
                  <select class="ed-adm-scope">${scopeOpts}</select>
                  <div style="display:flex; gap:6px;">
                    <button type="button" class="send-btn ed-adm-save" style="margin:0; flex:1; padding:8px;">حفظ</button>
                    <button type="button" class="alt ed-adm-cancel" style="margin:0; width:auto; padding:8px 14px;">إلغاء</button>
                  </div>
                </div>
              `;
              editSlot.querySelector('.ed-adm-cancel').onclick = () => editSlot.replaceChildren();
              editSlot.querySelector('.ed-adm-save').onclick = (e) => {
                const adminPin = editSlot.querySelector('.ed-adm-pin').value.trim();
                const scope = editSlot.querySelector('.ed-adm-scope').value;
                if (adminPin.length < 4) { alert('كلمة السر 4 أحرف على الأقل'); return; }
                e.currentTarget.disabled = true;
                fetch(API, { method: 'POST', body: JSON.stringify({ action: 'adminSaveAdmin', pin: adminPinCache, name: a.name, adminPin, scope }) })
                  .then(r => r.json())
                  .then(res => {
                    if (!res.ok) { alert(res.error || 'تعذر الحفظ'); e.currentTarget.disabled = false; return; }
                    supExpandedGroups.add(scope);
                    alert('تم حفظ التعديل بنجاح');
                    loadSuperManager();
                  })
                  .catch(() => { e.currentTarget.disabled = false; alert('خطأ في الاتصال بالانترنت'); });
              };
            };

            row.querySelector('.btn-del-adm').onclick = async () => {
              const ok = await showConfirmModal('حذف خادم', `حذف الخادم <strong>${a.name}</strong>؟`, 'حذف');
              if (!ok) return;
              fetch(API, { method: 'POST', body: JSON.stringify({ action: 'adminDeleteAdmin', pin: adminPinCache, name: a.name }) })
                .then(r => r.json())
                .then(res => {
                  if (!res.ok) { alert(res.error || 'تعذر الحذف'); return; }
                  loadSuperManager();
                });
            };

            wrap.append(row, editSlot);
            body.appendChild(wrap);
          });
        }

        card.append(head, bodyWrap);
        tree.appendChild(card);
      });
    });
}

if ($('btn-open-super-mgr')) {
  $('btn-open-super-mgr').onclick = () => {
    $('sup-new-coh-form').hidden = true;
    $('sup-coh-key').value = '';
    $('sup-coh-label').value = '';
    supExpandedGroups.clear();
    supExpandedGroups.add(currentCohort);
    openSideDrawer('إدارة الدفعات والخدام', $('admin-super-box'));
    loadSuperManager();
  };
}

if ($('btn-sup-toggle-new-coh')) {
  $('btn-sup-toggle-new-coh').onclick = () => {
    $('sup-new-coh-form').hidden = !$('sup-new-coh-form').hidden;
    if (!$('sup-new-coh-form').hidden) $('sup-coh-key').focus();
  };
}

if ($('btn-sup-cancel-coh')) {
  $('btn-sup-cancel-coh').onclick = () => {
    $('sup-new-coh-form').hidden = true;
  };
}

if ($('btn-sup-add-coh')) {
  $('btn-sup-add-coh').onclick = () => {
    const key = $('sup-coh-key').value.trim();
    const label = $('sup-coh-label').value.trim();
    if (!key || !label) { alert('اكتب كود الدفعة واسمها'); return; }
    fetch(API, { method: 'POST', body: JSON.stringify({ action: 'adminAddCohort', pin: adminPinCache, key, label }) })
      .then(r => r.json())
      .then(d => {
        if (!d.ok) { alert(d.error || 'تعذر الحفظ'); return; }
        $('sup-coh-key').value = '';
        $('sup-coh-label').value = '';
        $('sup-new-coh-form').hidden = true;
        supExpandedGroups.add(key);
        if (d.cohorts) applyCohortsList(d.cohorts);
        loadSuperManager();
        alert('تمت إضافة الدفعة بنجاح');
      });
  };
}

try {
  const cachedCoh = JSON.parse(localStorage.getItem('cohorts_list_v1'));
  if (cachedCoh) applyCohortsList(cachedCoh);
} catch (e) {}
fetch(API + '?action=cohorts&t=' + Date.now())
  .then(r => r.json())
  .then(d => { if (d && d.ok && d.cohorts) applyCohortsList(d.cohorts); })
  .catch(() => {});

if ($('cohort-select')) {
  $('cohort-select').onchange = () => {
    setCohortUI($('cohort-select').value);
    listsLoaded = false;
    allNames = [];
    userPiecesMap = {};
    progressMap = {};
    closedMap = {};
    expiryMap = {};
    pieceCouponsMap = {};
    textsMap = {};
    $('name').value = '';
    $('name').disabled = true;
    $('names').hidden = true;
    let cached = null;
    try { cached = JSON.parse(localStorage.getItem('lists_v1_' + currentCohort)); } catch (e) {}
    if (!cached || !cached.userPieces) {
      $('name').hidden = true;
      if ($('name-skel')) $('name-skel').hidden = false;
    } else {
      applyLists(cached);
    }
    refreshLists().catch(() => {
      if (!listsLoaded) {
        if ($('name-skel')) $('name-skel').hidden = true;
        $('name').hidden = false;
        $('name').placeholder = 'تعذّر التحميل';
      }
    });
    loadLinksForCohort();
  };
}

if ($('admin-cohort-select')) {
  $('admin-cohort-select').onchange = () => {
    setCohortUI($('admin-cohort-select').value);
    closeSideDrawer();
    adminAttDatesCache = [];
    adminPiecesLoaded = false;
    adminCurrLoaded = false;
    listsLoaded = false;
    if (!$('admin-tab-att').hidden) populateQrDates();
    refreshLists().catch(() => {});
    loadLinksForCohort();
    loadAdminAudit();
    if (!$('admin-tab-pieces').hidden) loadAdminPieces();
    if (!$('admin-tab-curr').hidden) loadAdminCurriculum();
    if ($('admin-tab-stats') && !$('admin-tab-stats').hidden) loadAdminStats();
  };
}

if ($('btn-link-tg')) {
  $('btn-link-tg').onclick = () => {
    const n = $('name').value;
    if (!n) return;
    const btn = $('btn-link-tg');
    const oldTxt = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'جارٍ تجهيز رابط تليجرام...';

    fetch(API, { method: 'POST', body: JSON.stringify({ action: 'getTgLink', name: n }) })
      .then(r => r.json())
      .then(d => {
        btn.disabled = false;
        btn.textContent = oldTxt;
        if (!d.ok || !d.url) { alert(d.error || 'تعذر إنشاء الرابط'); return; }
        const w = window.open(d.url, '_blank');
        if (!w) window.location.href = d.url;
      })
      .catch(() => {
        btn.disabled = false;
        btn.textContent = oldTxt;
        alert('خطأ في الاتصال بالانترنت');
      });
  };
}

document.addEventListener('click', e => {
  if (e.target.closest('button') && navigator.vibrate) navigator.vibrate(10);
});

if (!isPublicLibraryMode) {
  try {
    const savedAdminPin = localStorage.getItem('saved_admin_pin');
    if (savedAdminPin) {
      $('login-screen').hidden = true;
      loginAsAdmin(savedAdminPin, true);
    }
  } catch (e) {}
}



const pullRefresh = initPullRefresh({
  canPull: () => {
    if (!$('confirm-modal').hidden) return false;
    if (isPublicLibraryMode) return $('side-drawer').hidden && window.scrollY <= 2;
    // الخادم
    if (!$('admin-dashboard').hidden) {
      return $('side-drawer').hidden &&
        [...document.querySelectorAll('#admin-dashboard audio')].every(a => a.paused) &&
        _activeCustomAudios.every(a => a.paused) &&
        [...document.querySelectorAll('.audit-comment')].every(i => !i.value);
    }
    // شاشة الدخول (اختيار الاسم)
    if (!$('login-screen').hidden) {
      return !$('login-step-name').hidden && $('login-step-pin').hidden && $('login-step-admin').hidden && window.scrollY <= 2;
    }
    // الشماس
    return !$('bottom-bar').hidden && $('games-tab').hidden &&
      $('after').hidden && recorder?.state !== 'recording' &&
      $('notif-overlay').hidden && $('cert-modal').hidden;
  },
  onRefresh: () => {
    if('serviceWorker' in navigator){
      navigator.serviceWorker.getRegistration().then(reg => reg && reg.update()).catch(() => {});
    }
    if (isPublicLibraryMode) {
      loadLinksForCohort();
      return refreshLists();
    }
    if (!$('login-screen').hidden) {
      return Promise.all([
        refreshLists(),
        fetch(API + '?action=cohorts&t=' + Date.now())
          .then(r => r.json())
          .then(d => { if (d && d.ok && d.cohorts) applyCohortsList(d.cohorts); })
          .catch(() => {})
      ]);
    }
    if ($('admin-dashboard').hidden) {
      fetchStudentBundle($('name').value);
      return refreshLists();
    }
    if (!$('admin-tab-pieces').hidden) loadAdminPieces();
    if (!$('admin-tab-curr').hidden) loadAdminCurriculum();
    if (adminAuditMode === 'recents') loadAdminRecents();
    return postJson({ action: 'adminOverview', pin: adminPinCache, force: true }).then(d => {
      if (!d.ok) throw new Error(d.error);
      applyAdminBundle(d, false);
      loadAdminDuels();
      saveAdminCache(d.adminName);
    });
  }
});

(function () {
  const BARS = '.ios-bottom-bar';

  function ensurePill(bar) {
    let pill = bar.querySelector('.nav-glide-pill');
    if (!pill) {
      pill = document.createElement('span');
      pill.className = 'nav-glide-pill';
      pill.setAttribute('aria-hidden', 'true');
      bar.prepend(pill);
    }
    return pill;
  }

    function positionPill(bar, instant = false) {
    const pill = ensurePill(bar);
    const activeTab = bar.querySelector('.tab-item.active:not([hidden])');
    if (!activeTab || activeTab.offsetWidth === 0) {
      pill.style.opacity = '0';
      return;
    }

    if (instant) pill.style.transition = 'none';

    pill.style.width = `${activeTab.offsetWidth}px`;
    pill.style.height = `${activeTab.offsetHeight}px`;
    pill.style.transform = `translate3d(${activeTab.offsetLeft}px, ${activeTab.offsetTop}px, 0)`;
    pill.style.opacity = '1';

    if (instant) {
      pill.getBoundingClientRect();
      pill.style.transition = '';
    }
  }

  window.syncNavGlidePill = function (instant = false) {
    document.querySelectorAll(BARS).forEach((bar) => {
      positionPill(bar, instant);
      if (!bar._glideRo && typeof ResizeObserver !== 'undefined') {
        bar._glideRo = new ResizeObserver(() => positionPill(bar, true));
        bar._glideRo.observe(bar);
      }
    });
  };

  function bindTabs() {
    document.querySelectorAll(`${BARS} .tab-item`).forEach((tab) => {
      if (tab._glideBound) return;
      tab._glideBound = true;
      tab.addEventListener('click', () => {
        const bar = tab.closest(BARS);
        bar.querySelectorAll('.tab-item').forEach((t) => t.classList.toggle('active', t === tab));
        requestAnimationFrame(() => window.syncNavGlidePill(false));
      });
    });
  }

  const observer = new MutationObserver(() => {
    bindTabs();
    requestAnimationFrame(() => window.syncNavGlidePill(false));
  });

  const start = () => {
    bindTabs();
    requestAnimationFrame(() => window.syncNavGlidePill(true));
    document.querySelectorAll(BARS).forEach((bar) => {
      observer.observe(bar, { attributes: true, subtree: true, attributeFilter: ['class', 'hidden', 'style'] });
    });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }

  window.addEventListener('resize', () => window.syncNavGlidePill(true));
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => window.syncNavGlidePill(true));
  }
})();