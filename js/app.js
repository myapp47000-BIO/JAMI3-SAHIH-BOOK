/* ==========================================================================
   منهج أحكام الأحاديث — منطق التطبيق
   ========================================================================== */
'use strict';

/* ---------- أدوات عامة ---------- */
const $ = (sel, root) => (root || document).querySelector(sel);
const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
const AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

function arNum(n) {
  return String(n).replace(/[0-9]/g, d => AR_DIGITS[Number(d)]);
}
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, m => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[m]));
}
function normAr(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim();
}
function stripQuotes(s) {
  return String(s || '').replace(/^[«\s]+|[»\s]+$/g, '');
}
function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}
function pickRandom(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function uniquePush(set, value) { if (value && !set.has(value)) { set.add(value); return true; } return false; }
function hadithCount(n) {
  return n === 1 ? 'حديث واحد' : n === 2 ? 'حديثان'
    : n >= 3 && n <= 10 ? arNum(n) + ' أحاديث' : arNum(n) + ' حديثاً';
}
function appCount(n) {
  return n === 1 ? 'تطبيق واحد' : n === 2 ? 'تطبيقان'
    : n >= 3 && n <= 10 ? arNum(n) + ' تطبيقات' : arNum(n) + ' تطبيقاً';
}
function quizCount(n) {
  return n === 1 ? 'اختبار واحد' : n === 2 ? 'اختبارين'
    : n >= 3 && n <= 10 ? arNum(n) + ' اختبارات' : arNum(n) + ' اختباراً';
}
function chapterCount(n) {
  return n === 1 ? 'باب واحد' : n === 2 ? 'بابين'
    : n >= 3 && n <= 10 ? arNum(n) + ' أبواب' : arNum(n) + ' باباً';
}

/* ---------- الحالة ---------- */
const STORE_KEY = 'jami-sahih-progress-v1';
const PAGE_TITLES = {
  home: 'منهج أحكام الأحاديث',
  map: 'خريطة الكتاب',
  hadiths: 'الأحاديث المنتقاة',
  reader: 'قراءة حديث',
  rulings: 'الأحكام المستنبطة',
  applications: 'التطبيقات الحياتية',
  mindmap: 'الخرائط الذهنية',
  quiz: 'اختبار الفهم',
  favorites: 'المفضلة',
  about: 'المنهجية والمصادر'
};
const TABS = [
  ['text', 'النص'],
  ['explain', 'الشرح'],
  ['ruling', 'الحكم'],
  ['apply', 'التطبيق'],
  ['map', 'الخريطة'],
  ['card', 'البطاقة']
];

const FONT_CHOICES = [
  { id: 'default', name: 'الأساسي', hint: 'أميري + تجوال' },
  { id: 'amiri', name: 'أميري', hint: 'خط نسخي' },
  { id: 'tajawal', name: 'تجوال', hint: 'خط حديث' },
  { id: 'system', name: 'خط الجهاز', hint: 'افتراضي' }
];
const FONT_SIZES = [
  { id: 'sm', name: 'صغير', preview: 13 },
  { id: 'md', name: 'عادي', preview: 15 },
  { id: 'lg', name: 'كبير', preview: 18 },
  { id: 'xl', name: 'كبير جداً', preview: 22 }
];

function defaultStore() {
  return {
    read: [], favorites: [], notes: {}, quizBest: 0, quizScores: {}, theme: null,
    font: 'default', fontSize: 'md', sound: null
  };
}
function loadStore() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return defaultStore();
    const parsed = JSON.parse(raw);
    const quizScores = {};
    if (parsed.quizScores && typeof parsed.quizScores === 'object') {
      Object.keys(parsed.quizScores).forEach(id => {
        if (!HADITH_BY_ID[id]) return;
        const n = Number(parsed.quizScores[id]);
        if (Number.isFinite(n)) quizScores[id] = Math.max(0, Math.min(QUIZ_PER_HADITH, Math.round(n)));
      });
    }
    return {
      read: Array.isArray(parsed.read) ? parsed.read.filter(id => HADITH_BY_ID[id]) : [],
      favorites: Array.isArray(parsed.favorites) ? parsed.favorites.filter(id => HADITH_BY_ID[id]) : [],
      notes: parsed.notes && typeof parsed.notes === 'object' ? parsed.notes : {},
      quizBest: Number(parsed.quizBest) || 0,
      quizScores: quizScores,
      theme: parsed.theme === 'dark' || parsed.theme === 'light' ? parsed.theme : null,
      font: FONT_CHOICES.some(c => c.id === parsed.font) ? parsed.font : 'default',
      fontSize: FONT_SIZES.some(s => s.id === parsed.fontSize) ? parsed.fontSize : 'md',
      sound: parsed.sound === true ? true : parsed.sound === false ? false : null
    };
  } catch (err) {
    return defaultStore();
  }
}
function saveStore() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state.store)); } catch (err) { /* ignore */ }
}

const state = {
  page: 'home',
  store: defaultStore(),
  reader: { id: 'h01', tab: 'text' },
  mapId: 'h01',
  filters: { q: '', chapter: 'all', type: 'all' },
  rulingFilters: { q: '', chapter: 'all' },
  appType: 'all',
  quiz: null,
  quizFilters: { q: '', chapter: 'all', status: 'all' },
  openQuiz: null,
  inlineQuizzes: {},
  featuredId: 'h01'
};

/* ---------- أدوات البيانات ---------- */
function chapterOf(h) { return CHAPTER_BY_ID[h.chapterId] || { name: 'باب', page: h.page }; }
function typeOf(h) { return TYPE_BY_ID[h.type] || { name: 'عام', color: '#0c6b58' }; }
function typeBadge(h) {
  const t = typeOf(h);
  return `<span class="badge type" style="--type-color:${t.color}">${esc(t.name)}</span>`;
}
function chapterBadge(h) {
  return `<span class="badge chapter">${esc(chapterOf(h).name)}</span>`;
}
function hadithIndex(id) { return HADITHS.findIndex(h => h.id === id); }
function isRead(id) { return state.store.read.indexOf(id) !== -1; }
function isFav(id) { return state.store.favorites.indexOf(id) !== -1; }

/* ---------- الثيم ---------- */
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const btn = $('#themeBtn');
  if (btn) {
    btn.textContent = theme === 'dark' ? '☀' : '☾';
    btn.setAttribute('aria-label', theme === 'dark' ? 'التبديل إلى الوضع النهاري' : 'التبديل إلى الوضع الليلي');
  }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme === 'dark' ? '#081310' : '#0c4f43');
}
function initTheme() {
  const saved = state.store.theme;
  const initial = saved || (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  applyTheme(initial);
}
function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  const next = current === 'dark' ? 'light' : 'dark';
  state.store.theme = next;
  saveStore();
  applyTheme(next);
}

/* ---------- الخط وحجمه ---------- */
function fontSizeName(id) {
  const found = FONT_SIZES.find(s => s.id === id) || FONT_SIZES[0];
  return found.name;
}
function fontName(id) {
  const found = FONT_CHOICES.find(c => c.id === id) || FONT_CHOICES[0];
  return found.name;
}
function fontPanelHTML() {
  const families = FONT_CHOICES.map(c => `
    <button type="button" class="font-choice" data-font-choice="${c.id}" aria-pressed="false">
      <span class="font-choice-a" aria-hidden="true">أ</span>
      <span class="font-choice-text"><strong>${esc(c.name)}</strong><small>${esc(c.hint)}</small></span>
    </button>`).join('');
  const sizes = FONT_SIZES.map(s => `
    <button type="button" class="size-choice" data-size-choice="${s.id}" aria-pressed="false">
      <span class="size-choice-a" style="font-size:${s.preview}px" aria-hidden="true">أ</span>
      <small>${esc(s.name)}</small>
    </button>`).join('');
  return `
    <div class="font-panel-head">
      <div>
        <strong>الخط وحجمه</strong>
        <small>POLICE ET TAILLE DE POLICE</small>
      </div>
      <button type="button" class="font-close" data-font-close aria-label="إغلاق لوحة الخط">✕</button>
    </div>
    <div class="font-group">
      <span class="font-group-label">نوع الخط</span>
      <div class="font-choices" role="group" aria-label="نوع الخط">${families}</div>
    </div>
    <div class="font-group">
      <span class="font-group-label">حجم الخط</span>
      <div class="size-choices" role="group" aria-label="حجم الخط">${sizes}</div>
    </div>
    <div class="font-sample" id="fontSample">
      <span>بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</span>
      <small>الحديثُ نورٌ وهداية، وفهمُه طريقُ العمل.</small>
    </div>
    <div class="font-panel-foot">
      <button type="button" class="font-reset" data-font-reset>إعادة الضبط</button>
      <span>يُحفظ اختيارك في جهازك</span>
    </div>`;
}
function initFontPanel() {
  const panel = $('#fontPanel');
  if (!panel || panel.dataset.ready) return;
  panel.innerHTML = fontPanelHTML();
  panel.dataset.ready = '1';
}
function syncFontPanel() {
  const panel = $('#fontPanel');
  if (!panel) return;
  const font = state.store.font || 'default';
  const size = state.store.fontSize || 'md';
  $$('[data-font-choice]', panel).forEach(btn => {
    const on = btn.dataset.fontChoice === font;
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  $$('[data-size-choice]', panel).forEach(btn => {
    const on = btn.dataset.sizeChoice === size;
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}
function applyFont() {
  const font = FONT_CHOICES.some(c => c.id === state.store.font) ? state.store.font : 'default';
  const size = FONT_SIZES.some(s => s.id === state.store.fontSize) ? state.store.fontSize : 'md';
  const root = document.documentElement;
  root.setAttribute('data-font', font);
  root.setAttribute('data-size', size);
  const btn = $('#fontBtn');
  if (btn) {
    btn.setAttribute('title', 'الخط وحجمه — ' + fontName(font) + ' · ' + fontSizeName(size));
    btn.setAttribute('aria-label', 'الخط وحجمه: ' + fontName(font) + '، ' + fontSizeName(size));
  }
  initFontPanel();
  syncFontPanel();
}
function initFont() {
  applyFont();
}
function setFontPanel(open) {
  const panel = $('#fontPanel');
  const btn = $('#fontBtn');
  if (!panel || !btn) return;
  if (open) initFontPanel();
  panel.hidden = !open;
  btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  if (open) {
    closeDrawer();
    syncFontPanel();
  }
}
function closeFontPanel() {
  const panel = $('#fontPanel');
  if (panel && !panel.hidden) setFontPanel(false);
}
function toggleFontPanel() {
  const panel = $('#fontPanel');
  setFontPanel(panel ? panel.hidden : true);
}
function selectFont(id) {
  if (!FONT_CHOICES.some(c => c.id === id)) return;
  state.store.font = id;
  saveStore();
  applyFont();
}
function selectFontSize(id) {
  if (!FONT_SIZES.some(s => s.id === id)) return;
  state.store.fontSize = id;
  saveStore();
  applyFont();
}
function resetFont() {
  state.store.font = 'default';
  state.store.fontSize = 'md';
  saveStore();
  applyFont();
}

/* ---------- الصوت ---------- */
const SOUND = {
  videoId: 'dz_bZGugI7A',
  volume: 45,
  inviteDelay: 1600
};
let soundPlayer = null;
let soundCreating = false;
let soundApiLoading = false;
let soundApiQueue = [];
let soundInviteTimer = null;

function setSoundPref(value) {
  state.store.sound = value;
  saveStore();
}
function updateSoundAvailability() {
  const note = $('#soundNote');
  if (!note) return;
  const later = soundPlayer ? '' : ' تعمل عبر الإنترنت فقط في النسخة التجريبية.';
  note.textContent = navigator.onLine
    ? 'موسيقى هادئة للتأمل أثناء القراءة.' + later
    : 'لا يوجد اتصال بالإنترنت. يتطلب تشغيل المقطع اتصالاً حتى تُضمَّن النسخة الصوتية داخل التطبيق.';
}
function initSound() {
  updateSoundAvailability();
  window.addEventListener('online', updateSoundAvailability);
  window.addEventListener('offline', updateSoundAvailability);
  if (state.store.sound !== null) return;
  if (soundInviteTimer) clearTimeout(soundInviteTimer);
  soundInviteTimer = window.setTimeout(() => {
    soundInviteTimer = null;
    if (state.store.sound === false) return;
    const dock = $('#soundDock');
    if (dock && dock.hidden) openSoundDock();
  }, SOUND.inviteDelay);
}
function openSoundDock() {
  const dock = $('#soundDock');
  const fab = $('#soundFab');
  if (!dock) return;
  dock.hidden = false;
  if (fab) {
    fab.hidden = true;
    fab.setAttribute('aria-expanded', 'true');
  }
  if (soundInviteTimer) {
    clearTimeout(soundInviteTimer);
    soundInviteTimer = null;
  }
  updateSoundAvailability();
}
function closeSoundDock() {
  const dock = $('#soundDock');
  const fab = $('#soundFab');
  if (!dock || dock.hidden) return;
  dock.hidden = true;
  if (fab) {
    fab.hidden = false;
    fab.setAttribute('aria-expanded', 'false');
  }
}
function showSoundLoading(on) {
  const el = $('#soundLoading');
  if (el) el.hidden = !on;
}
function showSoundWelcome() {
  const welcome = $('#soundWelcome');
  const wActions = $('#soundWelcomeActions');
  const pActions = $('#soundPlayerActions');
  const player = $('#soundPlayer');
  if (welcome) welcome.hidden = false;
  if (wActions) wActions.hidden = false;
  if (pActions) pActions.hidden = true;
  if (player) player.hidden = true;
  const toggle = $('[data-sound-toggle]');
  if (toggle) toggle.textContent = 'تشغيل';
  const stateLabel = $('#soundState');
  if (stateLabel) {
    stateLabel.textContent = 'متوقف';
    stateLabel.classList.remove('live');
  }
  const fab = $('#soundFab');
  if (fab) fab.classList.remove('is-playing');
}
function hideSoundWelcome() {
  const welcome = $('#soundWelcome');
  const wActions = $('#soundWelcomeActions');
  const pActions = $('#soundPlayerActions');
  const player = $('#soundPlayer');
  if (welcome) welcome.hidden = true;
  if (wActions) wActions.hidden = true;
  if (pActions) pActions.hidden = false;
  if (player) player.hidden = false;
}
function whenYouTubeReady(cb) {
  if (window.YT && typeof window.YT.Player === 'function') { cb(); return; }
  soundApiQueue.push(cb);
  if (soundApiLoading) return;
  soundApiLoading = true;
  const prev = window.onYouTubeIframeAPIReady;
  window.onYouTubeIframeAPIReady = function () {
    if (typeof prev === 'function') {
      try { prev(); } catch (err) { /* ignore */ }
    }
    const queue = soundApiQueue.slice();
    soundApiQueue = [];
    queue.forEach(fn => {
      try { fn(); } catch (err) { /* ignore */ }
    });
  };
  const tag = document.createElement('script');
  tag.src = 'https://www.youtube.com/iframe_api';
  tag.async = true;
  tag.onerror = () => {
    soundApiLoading = false;
    soundCreating = false;
    soundApiQueue = [];
    showSoundLoading(false);
    showSoundWelcome();
    updateSoundAvailability();
    toast('تعذّر تحميل مشغل الصوت، تحقق من الاتصال');
  };
  document.head.appendChild(tag);
  window.setTimeout(() => {
    if (window.YT || !soundApiLoading) return;
    soundApiLoading = false;
    soundCreating = false;
    soundApiQueue = [];
    showSoundLoading(false);
    showSoundWelcome();
    updateSoundAvailability();
    toast('تعذّر تحميل مشغل الصوت، تحقق من الاتصال');
  }, 12000);
}
function playSound() {
  openSoundDock();
  if (!navigator.onLine) {
    showSoundLoading(false);
    updateSoundAvailability();
    toast('يتطلب تشغيل المقطع اتصالاً بالإنترنت');
    return;
  }
  setSoundPref(true);
  if (soundPlayer && typeof soundPlayer.playVideo === 'function') {
    const holder = $('#soundPlayer');
    if (holder) holder.hidden = false;
    hideSoundWelcome();
    soundPlayer.playVideo();
    return;
  }
  if (soundCreating) return;
  soundCreating = true;
  showSoundLoading(true);
  whenYouTubeReady(() => {
    if (soundPlayer && typeof soundPlayer.playVideo === 'function') {
      soundCreating = false;
      soundPlayer.playVideo();
      return;
    }
    const holder = $('#soundPlayer');
    if (!holder) { soundCreating = false; showSoundLoading(false); return; }
    holder.hidden = false;
    holder.innerHTML = '<div id="soundYT"></div>';
    soundPlayer = new window.YT.Player('soundYT', {
      videoId: SOUND.videoId,
      playerVars: {
        autoplay: 1,
        controls: 1,
        rel: 0,
        playsinline: 1,
        loop: 1,
        playlist: SOUND.videoId,
        modestbranding: 1
      },
      events: {
        onReady: event => {
          soundCreating = false;
          showSoundLoading(false);
          hideSoundWelcome();
          try { event.target.setVolume(SOUND.volume); } catch (err) { /* ignore */ }
          event.target.playVideo();
        },
        onStateChange: event => syncSoundState(event.data),
        onError: () => {
          soundCreating = false;
          showSoundLoading(false);
          showSoundWelcome();
          updateSoundAvailability();
          toast('تعذّر تشغيل المقطع الآن');
        }
      }
    });
  });
}
function syncSoundState(code) {
  const states = (window.YT && window.YT.PlayerState) || { ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3, CUED: 5 };
  const playing = code === states.PLAYING;
  const buffering = code === states.BUFFERING;
  const stateLabel = $('#soundState');
  if (stateLabel) {
    stateLabel.textContent = playing ? 'يعمل الآن' : buffering ? 'جارٍ التحميل…' : 'متوقف';
    stateLabel.classList.toggle('live', playing);
  }
  const toggle = $('[data-sound-toggle]');
  if (toggle) toggle.textContent = playing ? 'إيقاف مؤقت' : 'تشغيل';
  const fab = $('#soundFab');
  if (fab) {
    fab.classList.toggle('is-playing', playing);
    fab.setAttribute('aria-label', playing ? 'الصوت يعمل — فتح المشغل' : 'فتح مشغل الصوت');
  }
  if (playing) {
    showSoundLoading(false);
    hideSoundWelcome();
  }
}
function toggleSoundPlayback() {
  if (!soundPlayer || typeof soundPlayer.getPlayerState !== 'function') {
    playSound();
    return;
  }
  const states = (window.YT && window.YT.PlayerState) || { PLAYING: 1 };
  if (soundPlayer.getPlayerState() === states.PLAYING) soundPlayer.pauseVideo();
  else soundPlayer.playVideo();
}
function dismissSound() {
  setSoundPref(false);
  closeSoundDock();
  toast('يمكنك تشغيل الصوت لاحقاً من زر ♪');
}

/* ---------- التقدم ---------- */
function updateProgressUI() {
  const total = HADITHS.length;
  const readCount = state.store.read.filter(id => HADITH_BY_ID[id]).length;
  const pct = Math.round((readCount / total) * 100);
  const sidePct = $('#sidePct'), sideBar = $('#sideBar'), sideHint = $('#sideHint');
  if (sidePct) sidePct.textContent = arNum(pct) + '٪';
  if (sideBar) sideBar.style.width = pct + '%';
  if (sideHint) {
    const remaining = total - readCount;
    sideHint.textContent = pct >= 100
      ? 'أتممت الرحلة، جعلها الله علماً نافعاً'
      : 'بقي ' + hadithCount(remaining) + ' لتُتمّ الرحلة';
  }
  const favCount = state.store.favorites.length;
  const favNav = $('#favNavCount');
  if (favNav) favNav.textContent = arNum(favCount);
  const nah = $('#hadithNavCount');
  if (nah) nah.textContent = arNum(total);
}
function markRead(id) {
  if (!HADITH_BY_ID[id] || isRead(id)) return;
  state.store.read.push(id);
  saveStore();
  updateProgressUI();
}

/* ---------- التنقل ---------- */
function navigate(page, arg) {
  let hash;
  if (page === 'reader') hash = '#/hadith/' + (arg || state.reader.id || 'h01');
  else if (page === 'mindmap') hash = '#/mindmap' + (arg ? '/' + arg : '');
  else hash = '#/' + page;
  if (location.hash === hash) route();
  else location.hash = hash;
}
function currentRoute() {
  const raw = location.hash.replace(/^#\/?/, '') || 'home';
  const parts = raw.split('/').filter(Boolean);
  const page = parts[0] || 'home';
  const arg = parts[1] || '';
  if (page === 'hadith') return { page: 'reader', arg };
  if (page === 'mindmap') return { page: 'mindmap', arg };
  if (!PAGE_TITLES[page]) return { page: 'home', arg: '' };
  return { page, arg };
}
function route() {
  closeFontPanel();
  const r = currentRoute();
  if (r.page === 'reader') {
    const id = HADITH_BY_ID[r.arg] ? r.arg : 'h01';
    if (state.reader.id !== id) state.reader.tab = 'text';
    state.reader.id = id;
  }
  if (r.page === 'mindmap' && HADITH_BY_ID[r.arg]) state.mapId = r.arg;
  state.page = r.page;
  renderPage(r.page);
}
function renderPage(page) {
  $$('.page').forEach(el => el.classList.toggle('active', el.id === page));
  $$('.nav-item').forEach(el => el.classList.toggle('active', el.dataset.page === page));
  $$('.bottom-nav button').forEach(el => el.classList.toggle('active', el.dataset.page === page));
  document.title = (PAGE_TITLES[page] || 'منهج أحكام الأحاديث') + ' | الجامع الصحيح — رسوخ';

  if (page === 'home') renderHome();
  else if (page === 'map') renderBookMapPage();
  else if (page === 'hadiths') renderHadithsPage();
  else if (page === 'reader') renderReader();
  else if (page === 'rulings') renderRulingsPage();
  else if (page === 'applications') renderApplicationsPage();
  else if (page === 'mindmap') renderMindmapPage();
  else if (page === 'quiz') renderQuizPage();
  else if (page === 'favorites') renderFavoritesPage();

  closeDrawer();
  window.scrollTo({ top: 0, behavior: 'auto' });
  updateProgressUI();
}

/* ---------- الرئيسية ---------- */
function renderHome() {
  const grid = $('#homeChapters');
  if (grid) {
    grid.innerHTML = CHAPTERS.map(ch => {
      const items = HADITHS_BY_CHAPTER[ch.id] || [];
      const dots = Array.from({ length: Math.min(items.length, 3) }, (_, i) =>
        `<i class="${i < items.length ? 'on' : ''}"></i>`).join('');
      return `
        <button class="chapter-card" data-chapter="${ch.id}" aria-label="فتح باب ${esc(ch.name)}">
          <div class="chapter-card-top">
            <span class="chapter-icon" aria-hidden="true">${esc(ch.icon)}</span>
            <span class="chapter-page">ص ${arNum(ch.page)}</span>
          </div>
          <h3>${esc(ch.name)}</h3>
          <p>${esc(ch.intro)}</p>
          <div class="chapter-foot">
            <span>${hadithCount(items.length)} · ${esc(ch.section)}</span>
            <span class="dotline" aria-hidden="true">${dots}</span>
          </div>
        </button>`;
    }).join('');
  }
  renderFeatured();
}
function renderFeatured() {
  const h = HADITH_BY_ID[state.featuredId] || HADITHS[0];
  const wrap = $('#featuredHadith');
  if (!wrap) return;
  wrap.innerHTML = `
    <article class="featured">
      <div>
        <div class="featured-badges">
          ${chapterBadge(h)} ${typeBadge(h)}
          <span class="badge page">ص ${arNum(h.page)}</span>
          <span class="badge gold">حديث ${arNum(h.no)}</span>
        </div>
        <h3>${esc(h.title)}</h3>
        <p class="featured-text">${esc(h.text)}</p>
        <div class="featured-foot">
          <button class="btn btn-primary btn-small" data-hadith="${h.id}">اقرأ الحديث كاملاً ←</button>
          <button class="btn btn-ghost btn-small" data-hadith-map="${h.id}">الخريطة الذهنية</button>
          <button class="fav-btn ${isFav(h.id) ? 'on' : ''}" data-fav="${h.id}" aria-label="${isFav(h.id) ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}" aria-pressed="${isFav(h.id)}">${isFav(h.id) ? '♥' : '♡'}</button>
        </div>
      </div>
      <div class="featured-side" aria-hidden="true">${esc(chapterOf(h).icon || '۩')}</div>
    </article>`;
}
function shuffleFeatured() {
  let id = state.featuredId;
  let guard = 0;
  while (id === state.featuredId && guard < 20) {
    id = pickRandom(HADITHS).id;
    guard++;
  }
  state.featuredId = id;
  renderFeatured();
}

/* ---------- خريطة الكتاب ---------- */
function renderBookMapPage() {
  const overview = $('#mapOverview');
  if (overview) {
    overview.innerHTML = `
      <article><span class="mo-num">${arNum(CHAPTERS.length)}</span><div><strong>باباً رئيسياً</strong><span>من النية إلى البيان</span></div></article>
      <article><span class="mo-num">${arNum(HADITHS.length)}</span><div><strong>حديثاً منتقى</strong><span>نصوص وأحكام وتطبيقات</span></div></article>
      <article><span class="mo-num">${arNum(TYPES.length)}</span><div><strong>تصنيفات موضوعية</strong><span>لتنظيم القراءة والبحث</span></div></article>
      <article><span class="mo-num">${arNum(HADITHS.length)}</span><div><strong>خريطة ذهنية</strong><span>لكل حديث خريطته</span></div></article>`;
  }
  const map = $('#bookMap');
  if (map) {
    map.innerHTML = CHAPTERS.map((ch, i) => {
      const items = HADITHS_BY_CHAPTER[ch.id] || [];
      const dots = Array.from({ length: Math.min(items.length, 3) }, (_, k) => `<i class="on"></i>`).join('');
      return `
        <div class="map-row">
          <span class="map-row-num">${arNum(i + 1)}</span>
          <div class="map-row-main">
            <h3>${esc(ch.name)} <span class="badge page">ص ${arNum(ch.page)}</span></h3>
            <p>${esc(ch.intro)}</p>
          </div>
          <div class="map-row-actions">
            <span class="badge chapter">${hadithCount(items.length)}</span>
            <span class="map-mini-dots" aria-hidden="true">${dots}</span>
            <button class="go" data-chapter="${ch.id}" aria-label="فتح ${esc(ch.name)}">←</button>
          </div>
        </div>`;
    }).join('');
  }
  const counter = $('#mapCounter');
  if (counter) counter.textContent = arNum(CHAPTERS.length) + ' باباً · ' + hadithCount(HADITHS.length);
}

/* ---------- صفحة الأحاديث ---------- */
function fillFilterOptions() {
  const chapterFilter = $('#chapterFilter');
  if (chapterFilter && chapterFilter.options.length <= 1) {
    chapterFilter.insertAdjacentHTML('beforeend', CHAPTERS.map(ch =>
      `<option value="${ch.id}">${esc(ch.name)} — ص ${arNum(ch.page)}</option>`).join(''));
  }
  const typeFilter = $('#typeFilter');
  if (typeFilter && typeFilter.options.length <= 1) {
    typeFilter.insertAdjacentHTML('beforeend', TYPES.map(t =>
      `<option value="${t.id}">${esc(t.name)}</option>`).join(''));
  }
  const rulingChapter = $('#rulingChapterFilter');
  if (rulingChapter && rulingChapter.options.length <= 1) {
    rulingChapter.insertAdjacentHTML('beforeend', CHAPTERS.map(ch =>
      `<option value="${ch.id}">${esc(ch.name)}</option>`).join(''));
  }
}
function renderTypeChips() {
  const wrap = $('#typeChips');
  if (!wrap) return;
  const counts = {};
  HADITHS.forEach(h => { counts[h.type] = (counts[h.type] || 0) + 1; });
  const chips = [{ id: 'all', name: 'الكل', color: '#8a7a58', count: HADITHS.length }].concat(
    TYPES.map(t => ({ ...t, count: counts[t.id] || 0 }))
  );
  wrap.innerHTML = chips.map(t => `
    <button class="type-chip ${state.filters.type === t.id ? 'active' : ''}"
      style="--type-color:${t.color}" data-type-chip="${t.id}">${esc(t.name)} <em>${arNum(t.count)}</em></button>`).join('');
}
function syncFilterUI() {
  const q = $('#hadithSearch');
  if (q) q.value = state.filters.q;
  const cf = $('#chapterFilter');
  if (cf) cf.value = state.filters.chapter;
  const tf = $('#typeFilter');
  if (tf) tf.value = state.filters.type;
  renderTypeChips();
}
function matchingHadiths() {
  const q = normAr(state.filters.q);
  return HADITHS.filter(h => {
    if (state.filters.chapter !== 'all' && h.chapterId !== state.filters.chapter) return false;
    if (state.filters.type !== 'all' && h.type !== state.filters.type) return false;
    if (!q) return true;
    const hay = normAr([
      h.title, h.text, h.ruling, h.summary, h.context, h.insight,
      chapterOf(h).name, typeOf(h).name, (h.applications || []).join(' '),
      (h.keywords || []).join(' ')
    ].join(' '));
    return hay.indexOf(q) !== -1;
  });
}
function hadithCardHTML(h) {
  const read = isRead(h.id);
  const fav = isFav(h.id);
  return `
    <article class="hadith-card" data-hadith="${h.id}" tabindex="0" role="button"
      aria-label="قراءة حديث ${esc(h.title)}">
      <div class="hadith-card-top">
        <span class="badge gold">${arNum(h.no)}</span>
        ${chapterBadge(h)} ${typeBadge(h)}
        ${read ? '<span class="badge read">مقروء</span>' : ''}
        <button class="fav-btn ${fav ? 'on' : ''}" data-fav="${h.id}"
          aria-label="${fav ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}" aria-pressed="${fav}"
          style="margin-inline-start:auto">${fav ? '♥' : '♡'}</button>
      </div>
      <h3>${esc(h.title)}</h3>
      <p class="hadith-snippet">${esc(h.text)}</p>
      <div class="hadith-card-foot">
        <span>ص ${arNum(h.page)} · ${esc(typeOf(h).name)}</span>
        <span class="card-arrow" aria-hidden="true">←</span>
      </div>
    </article>`;
}
function renderHadithsPage() {
  fillFilterOptions();
  syncFilterUI();
  const list = matchingHadiths();
  const wrap = $('#hadithList');
  const count = $('#hadithCount');
  const note = $('#hadithFilterNote');
  if (count) count.textContent = hadithCount(list.length) + ' من ' + arNum(HADITHS.length);
  if (note) {
    const bits = [];
    if (state.filters.q) bits.push('بحث: «' + state.filters.q + '»');
    if (state.filters.chapter !== 'all') bits.push('الباب: ' + chapterOf({ chapterId: state.filters.chapter, page: 0 }).name);
    if (state.filters.type !== 'all') bits.push('التصنيف: ' + (TYPE_BY_ID[state.filters.type] ? TYPE_BY_ID[state.filters.type].name : ''));
    note.textContent = bits.join(' · ');
  }
  if (!wrap) return;
  wrap.innerHTML = list.length
    ? list.map(hadithCardHTML).join('')
    : '<div class="no-results">لا توجد أحاديث تطابق هذا البحث. جرّب كلمة أخرى أو أعد ضبط المرشّحات.</div>';
}
function openChapter(id) {
  state.filters = { q: '', chapter: id, type: 'all' };
  navigate('hadiths');
}

/* ---------- القارئ ---------- */
function openHadith(id) {
  if (!HADITH_BY_ID[id]) return;
  if (state.reader.id !== id) state.reader.tab = 'text';
  state.reader.id = id;
  markRead(id);
  navigate('reader', id);
  if (state.page === 'reader') renderReader();
}
function readerTabContent(h) {
  const tab = state.reader.tab;
  const ch = chapterOf(h);
  const t = typeOf(h);
  if (tab === 'text') {
    return `
      <div class="reader-panel" role="tabpanel" id="tab-text">
        <div class="fulltext-note">
          <span class="notice-ico">◈</span>
          <div><strong>نص المصدر الكامل</strong> — سند الحديث ومتنه وتعليقات الإمام الربيع كما وردت في نسخة المصدر، مع ضبط يسير في الرسم والإملاء.</div>
        </div>
        <p class="hadith-text hadith-full">${esc(h.fullText || h.text)}</p>
        <div class="hadith-source">
          <b>الباب في التطبيق:</b> ${esc(ch.name)}.<br>
          <b>الصفحة في المصدر:</b> ص ${arNum(h.page)}.<br>
          <b>سلسلة الرواية:</b> ${esc(h.narrator)}<br>
          <b>التصنيف الموضوعي:</b> ${esc(t.name)} · <b>رقم الحديث في التطبيق:</b> ${arNum(h.no)}
        </div>
        <div class="reader-tools">
          <button class="tool-btn" data-copy="${h.id}">⧉ نسخ النص</button>
          <button class="tool-btn ${isFav(h.id) ? 'on' : ''}" data-fav="${h.id}">${isFav(h.id) ? '♥ في المفضلة' : '♡ أضف للمفضلة'}</button>
          <button class="tool-btn" data-print="1">🖨 طباعة</button>
          <a class="tool-btn" href="${BOOK.sourceUrl}#page=${h.page}" target="_blank" rel="noopener">↗ صفحة المصدر</a>
        </div>
      </div>`;
  }
  if (tab === 'explain') {
    return `
      <div class="reader-panel" role="tabpanel" id="tab-explain">
        <div class="panel-title"><span class="ico">◈</span><h3>السياق والشرح الموجز</h3></div>
        <div class="prose"><p>${esc(h.context)}</p></div>
        <div class="summary-box">${esc(h.summary)}</div>
        <div class="insight-box">${esc(h.insight)}</div>
        <div class="hadith-source"><b>المصدر:</b> ${BOOK.title} — ${BOOK.subtitle}، ص ${arNum(h.page)}. النصّ منقول من نسخة المصدر مع ضبط يسير.</div>
      </div>`;
  }
  if (tab === 'ruling') {
    return `
      <div class="reader-panel" role="tabpanel" id="tab-ruling">
        <div class="panel-title"><span class="ico">⚖</span><h3>الحكم المستنبط</h3></div>
        <div class="ruling-box">${esc(h.ruling)}</div>
        <div class="summary-box">${esc(h.summary)}</div>
        <div class="notice soft" style="margin-top:16px">
          <span class="notice-ico">◈</span>
          <div><strong>تنبيه منهجي</strong><p>هذا الحكم صياغة تعليمية مستخلصة من الحديث في سياق هذا التطبيق، وليس حكماً مستقلاً على الحديث ولا فتوى في النوازل. راجع أهل العلم في التطبيقات الخاصة.</p></div>
        </div>
      </div>`;
  }
  if (tab === 'apply') {
    return `
      <div class="reader-panel" role="tabpanel" id="tab-apply">
        <div class="panel-title"><span class="ico">✦</span><h3>تطبيقات حياتية</h3></div>
        <ul class="app-list">
          ${(h.applications || []).map(a => `<li><span class="tick">✓</span><span>${esc(a)}</span></li>`).join('')}
        </ul>
        <div class="insight-box">${esc(h.insight)}</div>
      </div>`;
  }
  if (tab === 'map') {
    return `
      <div class="reader-panel" role="tabpanel" id="tab-map">
        <div class="panel-title"><span class="ico">✺</span><h3>خريطة الحديث الذهنية</h3></div>
        ${buildMindmap(h, { compact: true })}
      </div>`;
  }
  return `
    <div class="reader-panel" role="tabpanel" id="tab-card">
      <div class="panel-title"><span class="ico">◍</span><h3>بطاقة الحديث</h3></div>
      <div class="card-meta-grid">
        <div><span>الباب</span><strong>${esc(ch.name)}</strong></div>
        <div><span>الصفحة</span><strong>ص ${arNum(h.page)}</strong></div>
        <div><span>التصنيف</span><strong>${esc(t.name)}</strong></div>
        <div><span>الرقم</span><strong>${arNum(h.no)}</strong></div>
      </div>
      <div class="ruling-box" style="margin-top:16px">${esc(h.ruling)}</div>
      <div class="keyword-row">${(h.keywords || []).map(k => `<span class="badge">${esc(k)}</span>`).join('')}</div>
      <label class="note-field">
        <span>ملاحظتي على هذا الحديث</span>
        <textarea data-note="${h.id}" rows="4" placeholder="اكتب فائدة، أو سؤالاً، أو تطبيقاً تريد أن تتذكره…">${esc(state.store.notes[h.id] || '')}</textarea>
        <small id="noteStatus">تُحفظ الملاحظات في جهازك تلقائياً.</small>
      </label>
      <div class="reader-tools">
        <button class="tool-btn" data-copy="${h.id}">⧉ نسخ النص</button>
        <button class="tool-btn" data-share="${h.id}">↗ مشاركة</button>
        <button class="tool-btn ${isFav(h.id) ? 'on' : ''}" data-fav="${h.id}">${isFav(h.id) ? '♥ في المفضلة' : '♡ أضف للمفضلة'}</button>
      </div>
    </div>`;
}
function renderReader() {
  const h = HADITH_BY_ID[state.reader.id] || HADITHS[0];
  state.reader.id = h.id;
  markRead(h.id);
  const i = hadithIndex(h.id);
  const prev = i > 0 ? HADITHS[i - 1] : null;
  const next = i < HADITHS.length - 1 ? HADITHS[i + 1] : null;
  const wrap = $('#readerContent');
  if (!wrap) return;
  wrap.innerHTML = `
    <div class="reader-shell">
      <div class="reader-topbar">
        <button class="back-btn" data-go="hadiths">→ العودة إلى الأحاديث</button>
        <div class="reader-actions">
          <span class="badge page">${arNum(i + 1)} / ${arNum(HADITHS.length)}</span>
          <button class="icon-btn" data-hadith-map="${h.id}" title="الخريطة الذهنية" aria-label="الخريطة الذهنية">✺</button>
          <button class="icon-btn" data-fav="${h.id}" title="${isFav(h.id) ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}" aria-label="المفضلة">${isFav(h.id) ? '♥' : '♡'}</button>
        </div>
      </div>

      <header class="reader-hero">
        <span class="kicker">حديث ${arNum(h.no)} · ${esc(chapterOf(h).name)}</span>
        <h2>${esc(h.title)}</h2>
        <div class="reader-meta">
          ${typeBadge(h)}
          <span class="badge page">ص ${arNum(h.page)}</span>
          ${isRead(h.id) ? '<span class="badge read">تمت القراءة</span>' : ''}
        </div>
      </header>

      <div class="reader-tabs" role="tablist" aria-label="أقسام الحديث">
        ${TABS.map(t => `<button class="reader-tab ${state.reader.tab === t[0] ? 'active' : ''}" data-reader-tab="${t[0]}" role="tab" aria-selected="${state.reader.tab === t[0]}">${t[1]}</button>`).join('')}
      </div>

      <div id="readerPanel">${readerTabContent(h)}</div>

      <div class="reader-pager">
        <button class="pager-btn" data-reader-nav="-1" ${prev ? '' : 'disabled'}>
          <small>السابق</small>
          <strong>${prev ? esc(prev.title) : 'بداية المجموعة'}</strong>
        </button>
        <button class="pager-btn next" data-reader-nav="1" ${next ? '' : 'disabled'}>
          <small>التالي</small>
          <strong>${next ? esc(next.title) : 'نهاية المجموعة'}</strong>
        </button>
      </div>
    </div>`;
  setupMindmaps(wrap);
  updateProgressUI();
}

/* ---------- الخريطة الذهنية ---------- */
function mindmapPositions(n) {
  if (n <= 1) return [{ x: 500, y: 100 }];
  const start = -140;
  const end = 140;
  const step = (end - start) / (n - 1);
  const out = [];
  for (let i = 0; i < n; i++) {
    const angle = (start + step * i) * Math.PI / 180;
    out.push({ x: 500 + Math.cos(angle) * 372, y: 360 + Math.sin(angle) * 258 });
  }
  return out;
}
function buildMindmap(h, opts) {
  const compact = !!(opts && opts.compact);
  const branches = h.map.branches || [];
  const pos = mindmapPositions(branches.length);
  let links = '';
  branches.forEach((b, i) => {
    const p = pos[i];
    const dx = p.x - 500, dy = p.y - 360;
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    const sx = 500 + (dx / len) * 104;
    const sy = 360 + (dy / len) * 66;
    const ex = p.x - (dx / len) * 100;
    const ey = p.y - (dy / len) * 40;
    const c1x = sx + dx * 0.34, c1y = sy + dy * 0.12;
    const c2x = p.x - dx * 0.3, c2y = p.y - dy * 0.2;
    links += `<path d="M${sx.toFixed(1)} ${sy.toFixed(1)} C${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${ex.toFixed(1)} ${ey.toFixed(1)}"/>`;
    links += `<circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="3.2"/>`;
  });
  const nodes = branches.map((b, i) => {
    const p = pos[i];
    return `
      <div class="mm-branch" style="left:${p.x.toFixed(1)}px;top:${p.y.toFixed(1)}px">
        <h4>${esc(b.label)}</h4>
        <ul>${(b.children || []).map(c => `<li>${esc(c)}</li>`).join('')}</ul>
      </div>`;
  }).join('');
  return `
    <div class="mm-shell" data-mm="${h.id}">
      <div class="mm-head">
        <div>
          <h3>${esc(h.title)}</h3>
          <small>${esc(chapterOf(h).name)} · ص ${arNum(h.page)} · خريطة ${arNum(h.no)}</small>
        </div>
        <div class="mm-tools" aria-label="أدوات الخريطة">
          <button class="zoom-btn" data-mm-zoom="-1" title="تصغير" aria-label="تصغير الخريطة">−</button>
          <span class="zoom-label" data-mm-label>١٠٠٪</span>
          <button class="zoom-btn" data-mm-zoom="1" title="تكبير" aria-label="تكبير الخريطة">+</button>
          <button data-mm-fullscreen="${h.id}" title="عرض الحديث" aria-label="قراءة الحديث">↗</button>
        </div>
      </div>
      <div class="mm-viewport">
        <div class="mm-sizer">
          <div class="mm-canvas">
            <svg class="mm-links" viewBox="0 0 1000 720" preserveAspectRatio="none" aria-hidden="true">${links}</svg>
            <div class="mm-center">
              <span class="mm-kicker">محور الحديث</span>
              <strong>${esc(h.map.center || h.title)}</strong>
              <small>${esc(typeOf(h).name)} · ص ${arNum(h.page)}</small>
            </div>
            ${nodes}
          </div>
        </div>
      </div>
      <div class="mm-note">${compact ? 'استخدم أزرار التكبير لقراءة الفروع، أو افتح الخريطة في صفحتها الكاملة.' : 'الخريطة تنظيم بصري لفهم الحديث؛ وليست بديلاً عن النص والشرح.'}</div>
    </div>`;
}
let mindmapInstances = [];
function setupMindmaps(root) {
  const shells = $$('.mm-shell', root || document);
  if (!shells.length) return;
  mindmapInstances = [];
  shells.forEach(shell => {
    const vp = $('.mm-viewport', shell);
    const sizer = $('.mm-sizer', shell);
    const canvas = $('.mm-canvas', shell);
    const label = $('[data-mm-label]', shell);
    if (!vp || !sizer || !canvas) return;
    let userZoom = 1;
    const apply = () => {
      if (window.innerWidth <= 760) {
        canvas.style.transform = '';
        canvas.style.width = '';
        canvas.style.height = '';
        sizer.style.width = '';
        sizer.style.height = '';
        if (label) label.textContent = '';
        return;
      }
      const fit = Math.min(1, Math.max(0.35, (vp.clientWidth - 26) / 1000));
      const scale = fit * userZoom;
      canvas.style.transform = 'scale(' + scale + ')';
      canvas.style.transformOrigin = 'top left';
      sizer.style.width = (1000 * scale) + 'px';
      sizer.style.height = (720 * scale) + 'px';
      if (label) label.textContent = arNum(Math.round(scale * 100)) + '٪';
    };
    shell.querySelectorAll('[data-mm-zoom]').forEach(btn => {
      btn.addEventListener('click', () => {
        userZoom = Math.min(2, Math.max(0.6, userZoom + Number(btn.dataset.mmZoom) * 0.18));
        apply();
      });
    });
    const inst = {
      refresh: () => { apply(); }
    };
    mindmapInstances.push(inst);
    apply();
  });
}
window.addEventListener('resize', () => {
  mindmapInstances.forEach(i => i.refresh());
});

function renderMindmapPage() {
  fillMapSelect();
  const select = $('#mapHadithSelect');
  if (select) select.value = state.mapId;
  const h = HADITH_BY_ID[state.mapId] || HADITHS[0];
  state.mapId = h.id;
  const idx = hadithIndex(h.id);
  const quick = $('#mapQuickNav');
  if (quick) {
    quick.innerHTML = `
      <button data-mm-nav="-1" title="الحديث السابق" aria-label="الحديث السابق" ${idx === 0 ? 'disabled' : ''}>›</button>
      <button data-mm-random="1" title="حديث عشوائي" aria-label="حديث عشوائي">✦</button>
      <button data-mm-nav="1" title="الحديث التالي" aria-label="الحديث التالي" ${idx === HADITHS.length - 1 ? 'disabled' : ''}>‹</button>`;
  }
  const wrap = $('#mindmapContent');
  if (!wrap) return;
  wrap.innerHTML = buildMindmap(h) + `
    <div class="reader-tools" style="justify-content:center;margin-top:14px">
      <button class="btn btn-small btn-primary" data-hadith="${h.id}">اقرأ الحديث كاملاً ←</button>
      <button class="btn btn-small btn-ghost" data-hadith-map="${h.id}">صفحة الخريطة</button>
    </div>`;
  setupMindmaps(wrap);
}
function fillMapSelect() {
  const select = $('#mapHadithSelect');
  if (!select || select.options.length) return;
  select.innerHTML = HADITHS.map(h =>
    `<option value="${h.id}">${arNum(h.no)} — ${esc(h.title)} (${esc(chapterOf(h).name)})</option>`).join('');
}

/* ---------- الأحكام ---------- */
function renderRulingsPage() {
  fillFilterOptions();
  const q = normAr(state.rulingFilters.q);
  const chapter = state.rulingFilters.chapter;
  const list = HADITHS.filter(h => {
    if (chapter !== 'all' && h.chapterId !== chapter) return false;
    if (!q) return true;
    return normAr([h.ruling, h.summary, h.title, chapterOf(h).name].join(' ')).indexOf(q) !== -1;
  });
  const wrap = $('#rulingList');
  if (!wrap) return;
  wrap.innerHTML = list.length ? list.map(h => `
    <article class="ruling-item" data-hadith="${h.id}" tabindex="0" role="button" aria-label="فتح ${esc(h.title)}">
      <span class="ruling-num">${arNum(h.no)}</span>
      <div class="ruling-main">
        <h3>${esc(h.title)} <span>· ${esc(chapterOf(h).name)} · ص ${arNum(h.page)}</span></h3>
        <p>${esc(h.ruling)}</p>
      </div>
      <span class="ruling-go" aria-hidden="true">←</span>
    </article>`).join('')
    : '<div class="no-results">لا توجد أحكام تطابق البحث.</div>';
}
function initRulingControls() {
  const input = $('#rulingSearch');
  const select = $('#rulingChapterFilter');
  if (input) input.addEventListener('input', () => {
    state.rulingFilters.q = input.value;
    renderRulingsPage();
  });
  if (select) select.addEventListener('change', () => {
    state.rulingFilters.chapter = select.value;
    renderRulingsPage();
  });
}

/* ---------- التطبيقات ---------- */
function renderAppTypeChips() {
  const wrap = $('#appTypeChips');
  if (!wrap) return;
  const chips = [{ id: 'all', name: 'الكل', color: '#8a7a58', count: HADITHS.length }].concat(
    TYPES.map(t => ({ ...t, count: HADITHS.filter(h => h.type === t.id).length }))
  );
  wrap.innerHTML = chips.map(t => `
    <button class="type-chip ${state.appType === t.id ? 'active' : ''}"
      style="--type-color:${t.color}" data-app-type="${t.id}">${esc(t.name)} <em>${arNum(t.count)}</em></button>`).join('');
}
function renderApplicationsPage() {
  renderAppTypeChips();
  const list = HADITHS.filter(h => state.appType === 'all' || h.type === state.appType);
  const wrap = $('#applicationList');
  const counter = $('#appCounter');
  if (counter) counter.textContent = hadithCount(list.length) + ' · ' + appCount(list.reduce((n, h) => n + (h.applications || []).length, 0));
  if (!wrap) return;
  wrap.innerHTML = list.length ? list.map(h => `
    <article class="application-card">
      <div class="application-card-head">
        <span class="badge gold">${arNum(h.no)}</span>
        ${chapterBadge(h)} ${typeBadge(h)}
      </div>
      <h3>${esc(h.title)}</h3>
      <ul>${(h.applications || []).map(a => `<li>${esc(a)}</li>`).join('')}</ul>
      <button class="tool-btn" style="margin-top:12px" data-hadith="${h.id}">${'اقرأ الحديث والتطبيق كاملاً ←'}</button>
    </article>`).join('')
    : '<div class="no-results">لا توجد تطبيقات في هذا التصنيف.</div>';
}

/* ---------- الاختبار ---------- */
const QUIZ_KINDS = ['summary', 'ruling', 'apply', 'chapter'];
const QUIZ_PER_HADITH = QUIZ_KINDS.length;

/* مولّد عشوائي ثابت البذرة: يعطي الاختبار نفسه في كل مرة */
function seededRandom(seed) {
  let s = (seed >>> 0) || 1;
  return function () {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}
function shuffleWith(arr, rnd) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}
function quizOptions(correct, pool, seed) {
  const rnd = seededRandom(seed);
  const opts = [correct];
  const seen = new Set([normAr(correct)]);
  let guard = 0;
  while (opts.length < 4 && guard < 400) {
    guard++;
    const v = pool[Math.floor(rnd() * pool.length)];
    if (v && uniquePush(seen, normAr(v))) opts.push(v);
  }
  return shuffleWith(opts, rnd);
}
/* أحاديث قريبة موضوعياً لصناعة بدائل معقولة، مع استبعاد أحاديث الباب نفسه
   حتى لا تكون البدائل صحيحة أو شديدة الشبه بالجواب */
function quizDistractors(h) {
  const sameType = HADITHS.filter(x => x.id !== h.id && x.type === h.type && x.chapterId !== h.chapterId);
  if (sameType.length >= 4) return sameType;
  const otherChapters = HADITHS.filter(x => x.id !== h.id && x.chapterId !== h.chapterId);
  return otherChapters.length >= 4 ? otherChapters : HADITHS.filter(x => x.id !== h.id);
}
function makeQuizQuestion(h, kind, seedBase) {
  const seed = (((seedBase || h.no) * 97 + QUIZ_KINDS.indexOf(kind) * 31 + 7) >>> 0);
  const distract = quizDistractors(h);
  if (kind === 'chapter') {
    const correct = chapterOf(h).name;
    const pool = CHAPTERS.map(c => c.name).filter(n => normAr(n) !== normAr(correct));
    return {
      kind: 'chapter',
      hadithId: h.id,
      prompt: 'إلى أي باب من أبواب الكتاب ينتسب هذا الحديث؟',
      context: h.text,
      options: quizOptions(correct, pool, seed),
      answer: correct,
      explanation: 'ورد الحديث في «' + correct + '» ضمن هذا التطبيق، ص ' + arNum(h.page) + '.',
      selected: null
    };
  }
  if (kind === 'summary') {
    const correct = h.summary;
    return {
      kind: 'summary',
      hadithId: h.id,
      prompt: 'أي العبارات الآتية تُلخّص معنى هذا الحديث؟',
      context: h.text,
      options: quizOptions(correct, distract.map(x => x.summary), seed),
      answer: correct,
      explanation: 'الملخص: ' + correct,
      selected: null
    };
  }
  if (kind === 'ruling') {
    const correct = h.ruling;
    return {
      kind: 'ruling',
      hadithId: h.id,
      prompt: 'أي العبارات الآتية تمثل الحكم المستنبط من هذا الحديث؟',
      context: h.text,
      options: quizOptions(correct, distract.map(x => x.ruling), seed),
      answer: correct,
      explanation: 'الحكم المستنبط: ' + correct,
      selected: null
    };
  }
  const apps = (h.applications && h.applications.length) ? h.applications : ['تدبر الحديث والعمل به'];
  const correct = apps[(seedBase || h.no) % apps.length];
  const pool = [];
  distract.forEach(x => (x.applications || []).forEach(a => pool.push(a)));
  return {
    kind: 'apply',
    hadithId: h.id,
    prompt: 'أي هذه التطبيقات أنسب للعمل بهذا الحديث؟',
    context: h.text,
    options: quizOptions(correct, pool, seed),
    answer: correct,
    explanation: 'من تطبيقات الحديث: ' + apps.join('؛ ') + '.',
    selected: null
  };
}
function buildHadithQuiz(h) {
  return QUIZ_KINDS.map(kind => makeQuizQuestion(h, kind, h.no));
}
function startHadithQuiz(id) {
  const h = HADITH_BY_ID[id];
  if (!h) return;
  state.quiz = {
    hadithId: id,
    random: false,
    questions: buildHadithQuiz(h),
    index: 0,
    score: 0,
    answered: false,
    selected: null,
    finished: false
  };
  renderQuizPage();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function startRandomQuiz() {
  const picks = shuffle(HADITHS).slice(0, 10);
  state.quiz = {
    hadithId: null,
    random: true,
    questions: picks.map((h, i) => makeQuizQuestion(h, QUIZ_KINDS[i % QUIZ_KINDS.length], h.no)),
    index: 0,
    score: 0,
    answered: false,
    selected: null,
    finished: false
  };
  renderQuizPage();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function restartQuiz() {
  if (state.quiz && state.quiz.hadithId) startHadithQuiz(state.quiz.hadithId);
  else startRandomQuiz();
}
function closeQuiz() {
  state.quiz = null;
  renderQuizPage();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function renderQuizPage() {
  const wrap = $('#quizContent');
  if (!wrap) return;
  if (!state.quiz) { renderQuizLanding(wrap); return; }

  const quiz = state.quiz;
  const h = quiz.hadithId ? HADITH_BY_ID[quiz.hadithId] : null;
  const total = quiz.questions.length;
  const runHead = `
    <div class="quiz-run-head">
      <button class="back-btn" data-quiz-home="1">→ كل الاختبارات</button>
      <span class="quiz-run-title">${h ? 'اختبار حديث: ' + esc(h.title) : 'الاختبار الشامل'} · ${arNum(total)} أسئلة</span>
    </div>`;

  if (quiz.finished) {
    const score = quiz.score;
    const pct = Math.round((score / total) * 100);
    const msg = pct >= 90 ? 'ممتاز! فهمٌ راسخ لمنهج الأحكام.'
      : pct >= 70 ? 'جيد جداً، بقيت لمسات لتمام الفهم.'
      : pct >= 50 ? 'نتيجة متوسطة، راجع النص والحكم والتطبيق ثم أعد المحاولة.'
      : 'لا بأس، اقرأ الحديث كاملاً ثم عد للاختبار.';
    const best = h ? (Number(state.store.quizScores[h.id]) || 0) : state.store.quizBest;
    const idx = h ? hadithIndex(h.id) : -1;
    const prevH = idx > 0 ? HADITHS[idx - 1] : null;
    const nextH = idx >= 0 && idx < HADITHS.length - 1 ? HADITHS[idx + 1] : null;
    const review = quiz.questions.map(q => {
      const ok = q.selected === q.answer;
      return `
        <div class="quiz-review-item ${ok ? 'ok' : 'no'}">
          <div class="quiz-review-head">
            <span class="quiz-review-mark" aria-hidden="true">${ok ? '✓' : '✗'}</span>
            <span>${esc(q.prompt)}</span>
          </div>
          ${ok ? '' : `<div class="quiz-review-line"><b>إجابتك:</b> ${esc(q.selected || '—')}</div>`}
          <div class="quiz-review-line"><b>الصواب:</b> ${esc(q.answer)}</div>
          <div class="quiz-review-exp">${esc(q.explanation)}</div>
        </div>`;
    }).join('');
    wrap.innerHTML = runHead + `
      <div class="quiz-box">
        <div class="quiz-result">
          <div class="score-ring" style="--score:${pct}"><strong>${arNum(score)}/${arNum(total)}</strong></div>
          <h3>${pct >= 75 ? 'أحسنت!' : 'أكمل الرحلة'}</h3>
          <p>${esc(msg)}</p>
          ${h ? `<div class="quiz-result-best">أفضل نتيجة لهذا الحديث: ${arNum(best)}/${arNum(total)}</div>` : `<div class="quiz-result-best">أفضل نتيجة في الاختبار الشامل: ${arNum(best)}/${arNum(10)}</div>`}
          <div class="hero-actions quiz-result-actions">
            <button class="btn btn-primary btn-small" data-quiz-start="1">إعادة الاختبار ↻</button>
            ${h ? `<button class="btn btn-ghost btn-small" data-hadith="${h.id}">اقرأ الحديث</button>` : ''}
            <button class="btn btn-ghost btn-small" data-quiz-home="1">كل الاختبارات</button>
          </div>
          ${h ? `<div class="hero-actions quiz-result-actions">
            ${prevH ? `<button class="btn btn-ghost btn-small" data-quiz-hadith="${prevH.id}">→ ${esc(prevH.title)}</button>` : ''}
            ${nextH ? `<button class="btn btn-ghost btn-small" data-quiz-hadith="${nextH.id}">${esc(nextH.title)} ←</button>` : ''}
          </div>` : ''}
        </div>
        <div class="quiz-review">
          <h4 class="quiz-review-title">مراجعة الإجابات</h4>
          ${review}
        </div>
      </div>`;
    return;
  }

  const q = quiz.questions[quiz.index];
  const isAnswered = quiz.answered;
  const selected = quiz.selected;
  const isCorrect = isAnswered && selected === q.answer;
  wrap.innerHTML = runHead + `
    <div class="quiz-box">
      <div class="quiz-top">
        <div class="quiz-progress"><div style="width:${Math.round((quiz.index / total) * 100)}%"></div></div>
        <span class="quiz-count">${arNum(quiz.index + 1)} / ${arNum(total)}</span>
      </div>
      <h3 class="quiz-question">${esc(q.prompt)}</h3>
      <div class="quiz-context">${esc(q.context)}</div>
      <div class="quiz-options">
        ${q.options.map((opt, i) => {
          let cls = '';
          if (isAnswered) {
            if (opt === q.answer) cls = 'correct';
            else if (opt === selected) cls = 'wrong';
          }
          return `<button class="quiz-option ${cls}" data-quiz-option="${i}" ${isAnswered ? 'disabled' : ''}>
            <span class="key">${['أ', 'ب', 'ج', 'د'][i]}</span>
            <span>${esc(opt)}</span>
          </button>`;
        }).join('')}
      </div>
      <div class="quiz-feedback ${isAnswered ? 'show ' + (isCorrect ? 'ok' : 'no') : ''}">
        ${isAnswered ? (isCorrect ? '✓ إجابة صحيحة. ' : '✗ الإجابة الصحيحة هي: ' + esc(q.answer) + '. ') + esc(q.explanation) : ''}
      </div>
      <div class="quiz-footer">
        <span class="quiz-count">${isAnswered ? 'اقرأ التفسير ثم انتقل' : 'اختر إجابة واحدة'}</span>
        <button class="btn btn-primary btn-small" data-quiz-next="1" ${isAnswered ? '' : 'disabled'}>
          ${quiz.index === total - 1 ? 'عرض النتيجة' : 'السؤال التالي ←'}
        </button>
      </div>
    </div>`;
}
function renderQuizLanding(wrap) {
  const done = HADITHS.filter(h => typeof state.store.quizScores[h.id] === 'number').length;
  const pct = Math.round((done / HADITHS.length) * 100);
  const chapterOpts = '<option value="all">كل الأبواب</option>' + CHAPTERS.map(c =>
    `<option value="${c.id}" ${state.quizFilters.chapter === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('');
  const statusOpts = [
    ['all', 'الكل'], ['new', 'لم يُختبر'], ['done', 'مُختبر'], ['perfect', 'كامل ٤/٤']
  ].map(([v, label]) => `<option value="${v}" ${state.quizFilters.status === v ? 'selected' : ''}>${label}</option>`).join('');
  wrap.innerHTML = `
    <div class="quiz-start quiz-landing">
      <span class="big-mark" aria-hidden="true">✺</span>
      <h3>اختبار الفهم لكل حديث</h3>
      <p>مئة اختبار فهم مدمجة داخل بطاقة كل حديث في قسمه: اختر باباً من الفهرس، ثم اضغط «اختبر فهمك» فتظهر أربعة أسئلة في المعنى والحكم والتطبيق والباب، مع تفسير فوري بعد كل إجابة. أو جرّب الاختبار الشامل العشوائي.</p>
      <div class="quiz-stats">
        <div><strong>${arNum(HADITHS.length)}</strong><span>اختبار فهم</span></div>
        <div><strong>${arNum(QUIZ_PER_HADITH)}</strong><span>أسئلة لكل اختبار</span></div>
        <div><strong>${arNum(CHAPTERS.length)}</strong><span>باباً</span></div>
        <div><strong>${arNum(state.store.quizBest)}/${arNum(10)}</strong><span>أفضل شامل</span></div>
      </div>
      <div class="quiz-progress quiz-overall" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="تقدمك في اختبارات الأحاديث">
        <div style="width:${pct}%"></div>
      </div>
      <div class="quiz-overall-label">أكملت ${arNum(done)} من ${arNum(HADITHS.length)} اختباراً (${arNum(pct)}٪)</div>
      <div class="hero-actions quiz-landing-actions">
        <button class="btn btn-primary btn-small" data-quiz-random="1">الاختبار الشامل (${arNum(10)} أسئلة) ←</button>
        <button class="btn btn-ghost btn-small" data-go="hadiths">تصفّح الأحاديث</button>
      </div>
    </div>
    <div class="quiz-index-head">
      <h3>فهرس الأبواب التسعة عشر</h3>
      <span>اختر باباً لعرض اختبارات أحاديثه</span>
    </div>
    <div class="quiz-index" id="quizChapterIndex"></div>
    <div class="filter-bar slim quiz-filter">
      <label class="field search-field">
        <span class="field-label">بحث في الاختبارات</span>
        <input id="quizSearch" type="search" placeholder="عنوان الحديث أو كلمة في متنه…" autocomplete="off" value="${esc(state.quizFilters.q)}">
      </label>
      <label class="field">
        <span class="field-label">الباب</span>
        <select id="quizChapterFilter">${chapterOpts}</select>
      </label>
      <label class="field">
        <span class="field-label">الحالة</span>
        <select id="quizStatusFilter">${statusOpts}</select>
      </label>
      <button class="btn btn-small btn-ghost" id="quizClearFilters">إعادة الضبط</button>
    </div>
    <div class="list-meta"><span id="quizCount"></span><span id="quizFilterNote"></span></div>
    <div class="quiz-groups" id="quizList"></div>`;
  renderQuizIndex();
  renderQuizList();
}
function quizIndexHTML() {
  const active = state.quizFilters.chapter;
  const total = HADITHS.length;
  const doneAll = HADITHS.filter(h => typeof state.store.quizScores[h.id] === 'number').length;
  const allPct = total ? Math.round((doneAll / total) * 100) : 0;
  const allTile = `
    <button type="button" class="quiz-index-tile all ${active === 'all' ? 'active' : ''}" data-quiz-index="all" aria-pressed="${active === 'all'}">
      <span class="quiz-index-ico" aria-hidden="true">۞</span>
      <span class="quiz-index-body">
        <strong>كل الأبواب</strong>
        <small>${quizCount(total)} · ${arNum(doneAll)}/${arNum(total)}</small>
      </span>
      <span class="quiz-index-bar" aria-hidden="true"><i style="width:${allPct}%"></i></span>
    </button>`;
  const tiles = CHAPTERS.map(ch => {
    const items = HADITHS_BY_CHAPTER[ch.id] || [];
    const done = items.filter(h => typeof state.store.quizScores[h.id] === 'number').length;
    const pct = items.length ? Math.round((done / items.length) * 100) : 0;
    const isActive = active === ch.id;
    return `
      <button type="button" class="quiz-index-tile ${isActive ? 'active' : ''}" data-quiz-index="${ch.id}" aria-pressed="${isActive}"
        aria-label="باب ${esc(ch.name)}: ${arNum(done)} من ${arNum(items.length)}">
        <span class="quiz-index-ico" aria-hidden="true">${esc(ch.icon || '۩')}</span>
        <span class="quiz-index-body">
          <strong>${esc(ch.name)}</strong>
          <small>ص ${arNum(ch.page)} · ${quizCount(items.length)} · ${arNum(done)}/${arNum(items.length)}</small>
        </span>
        <span class="quiz-index-bar" aria-hidden="true"><i style="width:${pct}%"></i></span>
      </button>`;
  }).join('');
  return allTile + tiles;
}
function renderQuizIndex() {
  const wrap = $('#quizChapterIndex');
  if (wrap) wrap.innerHTML = quizIndexHTML();
}
function updateQuizIndexTile(id) {
  const tile = document.querySelector('[data-quiz-index="' + id + '"]');
  if (!tile) return;
  const isAll = id === 'all';
  const items = isAll ? HADITHS : (HADITHS_BY_CHAPTER[id] || []);
  const done = items.filter(h => typeof state.store.quizScores[h.id] === 'number').length;
  const pct = items.length ? Math.round((done / items.length) * 100) : 0;
  const small = tile.querySelector('small');
  if (small) {
    small.textContent = isAll
      ? quizCount(items.length) + ' · ' + arNum(done) + '/' + arNum(items.length)
      : 'ص ' + arNum(chapterOf({ chapterId: id, page: 0 }).page) + ' · ' + quizCount(items.length) + ' · ' + arNum(done) + '/' + arNum(items.length);
  }
  const bar = tile.querySelector('.quiz-index-bar i');
  if (bar) bar.style.width = pct + '%';
}
function selectQuizChapter(id) {
  if (id !== 'all' && !CHAPTER_BY_ID[id]) return;
  state.quizFilters.chapter = id;
  state.openQuiz = null;
  const sel = $('#quizChapterFilter');
  if (sel) sel.value = id;
  renderQuizList();
  renderQuizIndex();
  const target = id === 'all' ? $('#quizList') : document.querySelector('[data-quiz-group="' + id + '"]');
  if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function renderQuizList() {
  const wrap = $('#quizList');
  if (!wrap) return;
  const q = normAr(state.quizFilters.q);
  const st = state.quizFilters.status;
  const list = HADITHS.filter(h => {
    const score = state.store.quizScores[h.id];
    const has = typeof score === 'number';
    if (state.quizFilters.chapter !== 'all' && h.chapterId !== state.quizFilters.chapter) return false;
    if (st === 'new' && has) return false;
    if (st === 'done' && !has) return false;
    if (st === 'perfect' && score !== QUIZ_PER_HADITH) return false;
    if (!q) return true;
    const hay = normAr([h.title, h.text, h.summary, h.ruling, chapterOf(h).name, typeOf(h).name].join(' '));
    return hay.indexOf(q) !== -1;
  });
  const groups = CHAPTERS
    .map(ch => ({ ch, items: list.filter(h => h.chapterId === ch.id) }))
    .filter(g => g.items.length);
  const count = $('#quizCount');
  const note = $('#quizFilterNote');
  if (count) {
    count.textContent = 'عرض ' + quizCount(list.length) + ' في ' + chapterCount(groups.length);
  }
  if (note) {
    const bits = [];
    if (state.quizFilters.q) bits.push('بحث: «' + state.quizFilters.q + '»');
    if (state.quizFilters.chapter !== 'all') bits.push('الباب: ' + chapterOf({ chapterId: state.quizFilters.chapter, page: 0 }).name);
    if (st !== 'all') bits.push('الحالة: ' + ({ new: 'لم يُختبر', done: 'مُختبر', perfect: 'كامل ٤/٤' }[st] || ''));
    note.textContent = bits.join(' · ');
  }
  wrap.innerHTML = groups.length
    ? groups.map(quizGroupHTML).join('')
    : '<div class="no-results">لا توجد اختبارات تطابق هذا البحث. جرّب كلمة أخرى أو أعد ضبط المرشّحات.</div>';
}
function quizGroupHTML(g) {
  const ch = g.ch;
  const items = g.items;
  const done = items.filter(h => typeof state.store.quizScores[h.id] === 'number').length;
  const pct = items.length ? Math.round((done / items.length) * 100) : 0;
  return `
    <section class="quiz-group" data-quiz-group="${ch.id}" aria-labelledby="qg-${ch.id}">
      <header class="quiz-group-head">
        <span class="quiz-group-icon" aria-hidden="true">${esc(ch.icon || '۩')}</span>
        <div class="quiz-group-title">
          <h3 id="qg-${ch.id}">${esc(ch.name)}</h3>
          <span>ص ${arNum(ch.page)} · ${hadithCount(items.length)}</span>
        </div>
        <div class="quiz-group-progress" data-quiz-group-progress role="progressbar" aria-valuemin="0" aria-valuemax="${items.length}" aria-valuenow="${done}" aria-label="تقدم اختبارات ${esc(ch.name)}">
          <span>${arNum(done)}/${arNum(items.length)}</span>
          <div class="quiz-progress"><div style="width:${pct}%"></div></div>
        </div>
      </header>
      <div class="hadith-grid">${items.map(quizCardHTML).join('')}</div>
    </section>`;
}
function quizCardHTML(h) {
  const score = state.store.quizScores[h.id];
  const has = typeof score === 'number';
  const scoreCls = !has ? 'new' : score >= QUIZ_PER_HADITH ? 'full' : 'done';
  const open = state.openQuiz === h.id;
  return `
    <article class="hadith-card quiz-card ${open ? 'quiz-open' : ''}" data-quiz-card="${h.id}">
      <div class="hadith-card-top">
        <span class="badge gold">${arNum(h.no)}</span>
        ${typeBadge(h)}
        <span class="badge quiz-score ${scoreCls}" data-quiz-chip>${has ? arNum(score) + '/' + arNum(QUIZ_PER_HADITH) : 'جديد'}</span>
      </div>
      <h3>${esc(h.title)}</h3>
      <p class="hadith-snippet">${esc(h.text)}</p>
      <div class="quiz-inline" id="qinline-${h.id}" ${open ? '' : 'hidden'}>${open ? inlineQuizHTML(h) : ''}</div>
      <div class="hadith-card-foot quiz-card-foot">
        <button class="btn btn-primary btn-small" data-quiz-toggle="${h.id}" aria-expanded="${open}" aria-controls="qinline-${h.id}">${open ? 'إغلاق الاختبار ↑' : (has ? 'راجع الاختبار ↻' : 'اختبر فهمك ←')}</button>
        <button class="tool-btn" data-hadith="${h.id}">اقرأ الحديث</button>
      </div>
    </article>`;
}
/* ---------- اختبار مدمج داخل بطاقة كل حديث ---------- */
function ensureInlineQuiz(h) {
  let iq = state.inlineQuizzes[h.id];
  if (!iq) {
    iq = { questions: buildHadithQuiz(h), score: 0 };
    state.inlineQuizzes[h.id] = iq;
  }
  return iq;
}
function inlineQuizHTML(h) {
  const iq = ensureInlineQuiz(h);
  const total = iq.questions.length;
  const answered = iq.questions.filter(q => q.selected !== null).length;
  const complete = answered === total;
  const storedBest = state.store.quizScores[h.id];
  const best = typeof storedBest === 'number' ? storedBest : 0;
  const questions = iq.questions.map((q, qi) => {
    const isAnswered = q.selected !== null;
    const ok = isAnswered && q.selected === q.answer;
    return `
      <div class="inline-q ${isAnswered ? 'answered' : ''}">
        <div class="inline-q-head">
          <span class="inline-q-num" aria-hidden="true">${arNum(qi + 1)}</span>
          <span>${esc(q.prompt)}</span>
        </div>
        <div class="quiz-options inline-options">
          ${q.options.map((opt, oi) => {
            let cls = '';
            if (isAnswered) {
              if (opt === q.answer) cls = 'correct';
              else if (opt === q.selected) cls = 'wrong';
            }
            return `<button type="button" class="quiz-option ${cls}" data-iq-option="${h.id}:${qi}:${oi}" ${isAnswered ? 'disabled' : ''}>
              <span class="key">${['أ', 'ب', 'ج', 'د'][oi]}</span>
              <span>${esc(opt)}</span>
            </button>`;
          }).join('')}
        </div>
        <div class="quiz-feedback inline-feedback ${isAnswered ? 'show ' + (ok ? 'ok' : 'no') : ''}">
          ${isAnswered ? (ok ? '✓ إجابة صحيحة. ' : '✗ الإجابة الصحيحة هي: ' + esc(q.answer) + '. ') + esc(q.explanation) : ''}
        </div>
      </div>`;
  }).join('');
  return `
    <div class="inline-quiz-head">
      <strong>اختبار فهم هذا الحديث</strong>
      <span class="inline-quiz-count">${arNum(answered)}/${arNum(total)} أُجيب</span>
    </div>
    ${questions}
    ${complete ? `
      <div class="inline-result ${iq.score === total ? 'full' : ''}">
        <div class="inline-result-score">
          <strong>${arNum(iq.score)}/${arNum(total)}</strong>
          <span>${iq.score === total ? 'أتقنت فهم هذا الحديث' : 'راجع النص والحكم ثم أعد المحاولة'}</span>
        </div>
        <div class="inline-result-meta">أفضل نتيجة: ${arNum(Math.max(best, iq.score))}/${arNum(total)}</div>
        <div class="inline-result-actions">
          <button type="button" class="btn btn-ghost btn-small" data-iq-reset="${h.id}">إعادة المحاولة ↻</button>
          <button type="button" class="btn btn-ghost btn-small" data-hadith="${h.id}">اقرأ الحديث</button>
        </div>
      </div>` : ''}`;
}
function updateInlineCardUI(h) {
  const card = document.querySelector('[data-quiz-card="' + h.id + '"]');
  if (!card) return;
  const score = state.store.quizScores[h.id];
  const has = typeof score === 'number';
  const chip = card.querySelector('[data-quiz-chip]');
  if (chip) {
    chip.className = 'badge quiz-score ' + (!has ? 'new' : score >= QUIZ_PER_HADITH ? 'full' : 'done');
    chip.textContent = has ? arNum(score) + '/' + arNum(QUIZ_PER_HADITH) : 'جديد';
  }
  const btn = card.querySelector('[data-quiz-toggle]');
  if (btn) {
    btn.textContent = state.openQuiz === h.id ? 'إغلاق الاختبار ↑' : (has ? 'راجع الاختبار ↻' : 'اختبر فهمك ←');
    btn.setAttribute('aria-expanded', state.openQuiz === h.id ? 'true' : 'false');
  }
}
function updateQuizLandingProgress() {
  const total = HADITHS.length;
  const done = HADITHS.filter(h => typeof state.store.quizScores[h.id] === 'number').length;
  const pct = total ? Math.round((done / total) * 100) : 0;
  const overall = $('.quiz-overall');
  if (overall) {
    overall.setAttribute('aria-valuenow', pct);
    const bar = overall.querySelector('div');
    if (bar) bar.style.width = pct + '%';
  }
  const label = $('.quiz-overall-label');
  if (label) label.textContent = 'أكملت ' + arNum(done) + ' من ' + arNum(total) + ' اختباراً (' + arNum(pct) + '٪)';
}
function updateQuizGroupProgress(chapterId) {
  const items = HADITHS.filter(h => h.chapterId === chapterId);
  const done = items.filter(h => typeof state.store.quizScores[h.id] === 'number').length;
  const pct = items.length ? Math.round((done / items.length) * 100) : 0;
  const group = document.querySelector('[data-quiz-group="' + chapterId + '"]');
  const prog = group ? group.querySelector('[data-quiz-group-progress]') : null;
  if (prog) {
    prog.setAttribute('aria-valuenow', done);
    const label = prog.querySelector('span');
    if (label) label.textContent = arNum(done) + '/' + arNum(items.length);
    const bar = prog.querySelector('.quiz-progress div');
    if (bar) bar.style.width = pct + '%';
  }
  updateQuizIndexTile(chapterId);
  updateQuizIndexTile('all');
}
function toggleInlineQuiz(id) {
  if (!HADITH_BY_ID[id]) return;
  state.openQuiz = state.openQuiz === id ? null : id;
  if (state.openQuiz) ensureInlineQuiz(HADITH_BY_ID[id]);
  renderQuizList();
  if (state.openQuiz) {
    const card = document.querySelector('[data-quiz-card="' + id + '"]');
    if (card) card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}
function answerInline(hid, qi, oi) {
  const h = HADITH_BY_ID[hid];
  if (!h) return;
  const iq = ensureInlineQuiz(h);
  const q = iq.questions[qi];
  if (!q || q.selected !== null) return;
  const opt = q.options[oi];
  if (typeof opt !== 'string') return;
  q.selected = opt;
  if (opt === q.answer) iq.score++;
  const complete = iq.questions.every(x => x.selected !== null);
  if (complete) {
    const prev = typeof state.store.quizScores[hid] === 'number' ? state.store.quizScores[hid] : 0;
    state.store.quizScores[hid] = Math.max(prev, iq.score);
    saveStore();
    updateProgressUI();
  }
  const container = $('#qinline-' + hid);
  if (container) container.innerHTML = inlineQuizHTML(h);
  updateInlineCardUI(h);
  if (complete) {
    updateQuizGroupProgress(h.chapterId);
    updateQuizLandingProgress();
  }
}
function resetInline(hid) {
  const h = HADITH_BY_ID[hid];
  if (!h) return;
  state.inlineQuizzes[hid] = { questions: buildHadithQuiz(h), score: 0 };
  const container = $('#qinline-' + hid);
  if (container) container.innerHTML = inlineQuizHTML(h);
  updateInlineCardUI(h);
}
function openInlineQuiz(id) {
  const h = HADITH_BY_ID[id];
  if (!h) return;
  state.quiz = null;
  state.quizFilters = { q: '', chapter: 'all', status: 'all' };
  state.openQuiz = id;
  ensureInlineQuiz(h);
  if (state.page === 'quiz') renderQuizPage();
  else navigate('quiz');
  const reveal = () => {
    const card = document.querySelector('[data-quiz-card="' + id + '"]');
    if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };
  if (state.page === 'quiz') requestAnimationFrame(reveal);
  else setTimeout(reveal, 140);
}
function answerQuiz(index) {
  if (!state.quiz || state.quiz.answered) return;
  const q = state.quiz.questions[state.quiz.index];
  const selected = q.options[index];
  if (typeof selected !== 'string') return;
  q.selected = selected;
  state.quiz.answered = true;
  state.quiz.selected = selected;
  if (selected === q.answer) state.quiz.score++;
  renderQuizPage();
}
function nextQuiz() {
  if (!state.quiz || !state.quiz.answered) return;
  if (state.quiz.index >= state.quiz.questions.length - 1) {
    state.quiz.finished = true;
    if (state.quiz.random) {
      if (state.quiz.score > state.store.quizBest) state.store.quizBest = state.quiz.score;
    } else if (state.quiz.hadithId) {
      const prevBest = Number(state.store.quizScores[state.quiz.hadithId]) || 0;
      state.store.quizScores[state.quiz.hadithId] = Math.max(prevBest, state.quiz.score);
    }
    saveStore();
  } else {
    state.quiz.index++;
    state.quiz.answered = false;
    state.quiz.selected = null;
  }
  renderQuizPage();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ---------- المفضلة ---------- */
function renderFavoritesPage() {
  const wrap = $('#favoritesContent');
  if (!wrap) return;
  const list = state.store.favorites.map(id => HADITH_BY_ID[id]).filter(Boolean);
  if (!list.length) {
    wrap.innerHTML = `
      <div class="empty-state">
        <span class="empty-ico">♡</span>
        <h3>لم تحفظ أحاديث بعد</h3>
        <p>اضغط رمز القلب بجانب أي حديث ليُحفظ هنا. تبقى المفضلة في جهازك حتى بدون إنترنت.</p>
        <button class="btn btn-primary btn-small" data-go="hadiths">تصفّح الأحاديث ←</button>
      </div>`;
    return;
  }
  wrap.innerHTML = `
    <div class="list-meta"><span>${hadithCount(list.length)} في المفضلة</span><button class="tool-btn" data-clear-fav="1">مسح المفضلة</button></div>
    <div class="hadith-grid">${list.map(hadithCardHTML).join('')}</div>`;
}

/* ---------- المفضلة: التحديث ---------- */
function toggleFav(id) {
  if (!HADITH_BY_ID[id]) return;
  const idx = state.store.favorites.indexOf(id);
  if (idx === -1) state.store.favorites.push(id);
  else state.store.favorites.splice(idx, 1);
  saveStore();
  updateProgressUI();
  const on = isFav(id);
  $$('[data-fav="' + id + '"]').forEach(btn => {
    btn.classList.toggle('on', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.setAttribute('aria-label', on ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة');
    btn.textContent = btn.classList.contains('tool-btn') ? (on ? '♥ في المفضلة' : '♡ أضف للمفضلة') : (on ? '♥' : '♡');
  });
  if (state.page === 'favorites') renderFavoritesPage();
  if (state.page === 'reader') {
    const favTop = $('.reader-actions [data-fav]');
    if (favTop) favTop.textContent = on ? '♥' : '♡';
  }
  toast(on ? 'أُضيف إلى المفضلة' : 'أُزيل من المفضلة');
}

/* ---------- البحث العام ---------- */
function globalSearch(query) {
  const q = normAr(query);
  if (!q || q.length < 2) return [];
  return HADITHS.filter(h => {
    const hay = normAr([h.title, h.text, h.ruling, h.summary, h.context, chapterOf(h).name, (h.applications || []).join(' ')].join(' '));
    return hay.indexOf(q) !== -1;
  }).slice(0, 8);
}
function renderGlobalSearch() {
  const input = $('#siteSearch');
  const box = $('#searchResults');
  if (!input || !box) return;
  const q = input.value.trim();
  if (q.length < 2) { box.hidden = true; box.innerHTML = ''; return; }
  const results = globalSearch(q);
  box.hidden = false;
  if (!results.length) {
    box.innerHTML = '<div class="sr-empty">لا نتائج مطابقة. جرّب كلمة أقصر.</div>';
    return;
  }
  box.innerHTML = results.map(h => `
    <button class="sr-item" data-search-id="${h.id}">
      <b>${esc(h.title)}</b>
      <small>${esc(chapterOf(h).name)} · ص ${arNum(h.page)} · ${esc(typeOf(h).name)}</small>
    </button>`).join('') +
    `<button class="sr-item" data-search-all="1"><b>عرض كل النتائج في صفحة الأحاديث ←</b><small>بحث: «${esc(q)}»</small></button>`;
}

/* ---------- التوست ---------- */
let toastTimer = null;
function toast(msg) {
  let el = $('#toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast';
    el.className = 'toast';
    el.setAttribute('role', 'status');
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

/* ---------- القائمة الجانبية ---------- */
function openDrawer() {
  const sb = $('#sidebar'), ov = $('#drawerOverlay'), btn = $('#menuBtn');
  if (sb) sb.classList.add('open');
  if (ov) { ov.classList.add('show'); ov.setAttribute('aria-hidden', 'false'); }
  if (btn) btn.setAttribute('aria-expanded', 'true');
  document.body.classList.add('locked');
}
function closeDrawer() {
  const sb = $('#sidebar'), ov = $('#drawerOverlay'), btn = $('#menuBtn');
  if (sb) sb.classList.remove('open');
  if (ov) { ov.classList.remove('show'); ov.setAttribute('aria-hidden', 'true'); }
  if (btn) btn.setAttribute('aria-expanded', 'false');
  document.body.classList.remove('locked');
}

/* ---------- الشبكة والاتصال ---------- */
function initNetwork() {
  const pill = $('#netPill');
  const update = () => {
    if (!pill) return;
    pill.classList.toggle('off', !navigator.onLine);
    const span = pill.querySelector('span');
    if (span) span.textContent = navigator.onLine ? 'متصل' : 'دون اتصال';
  };
  window.addEventListener('online', update);
  window.addEventListener('offline', update);
  update();
}

/* ---------- التثبيت والمشاركة ---------- */
let deferredPrompt = null;
function initInstall() {
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredPrompt = e;
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    toast('تم تثبيت التطبيق بنجاح');
  });
  const help = $('#installHelp');
  if (help) {
    help.addEventListener('click', e => { if (e.target === help) closeInstallHelp(); });
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeInstallHelp(); });
}

async function triggerInstall() {
  if (window.matchMedia('(display-mode: standalone)').matches || navigator.standalone) {
    toast('التطبيق مثبّت بالفعل على جهازك');
    return;
  }
  if (deferredPrompt) {
    deferredPrompt.prompt();
    try { await deferredPrompt.userChoice; } catch (err) { /* ignore */ }
    deferredPrompt = null;
    return;
  }
  openInstallHelp();
}

function openInstallHelp() {
  const help = $('#installHelp');
  if (!help) return;
  const ua = navigator.userAgent || '';
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const intro = $('#installHelpIntro');
  const steps = $('#installHelpSteps');
  if (isIOS) {
    if (intro) intro.textContent = 'لتثبيت التطبيق على آيفون أو آيباد، استخدم متصفح Safari ثم أضفه إلى الشاشة الرئيسية:';
    if (steps) steps.innerHTML = '<li>افتح التطبيق في متصفح Safari.</li><li>اضغط زر المشاركة (⬆) في شريط المتصفح.</li><li>اختر «إضافة إلى الشاشة الرئيسية» ثم «إضافة».</li>';
  } else {
    if (intro) intro.textContent = 'ثبّت التطبيق على شاشتك الرئيسية ليعمل دون إنترنت ويُفتح كتطبيق مستقل:';
    if (steps) steps.innerHTML = '<li>افتح قائمة المتصفح (⋮ أو ⋯).</li><li>اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».</li><li>أكّد التثبيت، ثم افتح التطبيق من أيقونته.</li>';
  }
  help.hidden = false;
  document.body.classList.add('modal-open');
  const close = help.querySelector('.modal-x');
  if (close) close.focus();
}

function closeInstallHelp() {
  const help = $('#installHelp');
  if (!help || help.hidden) return;
  help.hidden = true;
  document.body.classList.remove('modal-open');
}

function appUrl() {
  return location.origin + location.pathname;
}

function copyText(text, msg) {
  const done = () => toast(msg || 'تم النسخ');
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done, () => fallbackCopy(text, done));
  } else {
    fallbackCopy(text, done);
  }
}

function fallbackCopy(text, done) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand('copy'); done(); } catch (err) { toast('تعذّر النسخ'); }
  ta.remove();
}

function shareApp() {
  const data = {
    title: 'منهج أحكام الأحاديث — الجامع الصحيح',
    text: 'تطبيق عربي تفاعلي في «الجامع الصحيح» للإمام الربيع بن حبيب: أحاديث، أحكام، تطبيقات حياتية، وخرائط ذهنية.',
    url: appUrl()
  };
  if (navigator.share) {
    navigator.share(data).catch(() => { /* cancelled */ });
  } else {
    copyText(data.url, 'نُسخ رابط التطبيق للمشاركة');
  }
}

/* ---------- التبويبات والأدوات ---------- */
function copyHadith(id) {
  const h = HADITH_BY_ID[id];
  if (!h) return;
  const txt = (h.fullText || h.text) + '\n\n' + h.title + ' — ' + chapterOf(h).name + '، ص ' + h.page + '\n' + BOOK.title;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(txt).then(() => toast('نُسخ نص الحديث'), () => toast('تعذّر النسخ'));
  } else {
    const ta = document.createElement('textarea');
    ta.value = txt;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); toast('نُسخ نص الحديث'); } catch (err) { toast('تعذّر النسخ'); }
    ta.remove();
  }
}
function shareHadith(id) {
  const h = HADITH_BY_ID[id];
  if (!h) return;
  const url = location.origin + location.pathname + '#/hadith/' + id;
  const data = { title: h.title, text: h.text + '\n' + BOOK.title, url };
  if (navigator.share) {
    navigator.share(data).catch(() => { /* cancelled */ });
  } else {
    copyHadith(id);
    toast('نُسخ النص للمشاركة');
  }
}

/* ---------- الأحداث ---------- */
function bindEvents() {
  const menuBtn = $('#menuBtn');
  const overlay = $('#drawerOverlay');
  if (menuBtn) menuBtn.addEventListener('click', () => {
    const sb = $('#sidebar');
    if (sb && sb.classList.contains('open')) closeDrawer(); else openDrawer();
  });
  if (overlay) overlay.addEventListener('click', closeDrawer);

  const themeBtn = $('#themeBtn');
  if (themeBtn) themeBtn.addEventListener('click', toggleTheme);

  const siteSearch = $('#siteSearch');
  if (siteSearch) {
    siteSearch.addEventListener('input', renderGlobalSearch);
    siteSearch.addEventListener('focus', renderGlobalSearch);
    siteSearch.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        const q = siteSearch.value.trim();
        if (q) {
          state.filters = { q, chapter: 'all', type: 'all' };
          $('#searchResults').hidden = true;
          navigate('hadiths');
        }
      }
      if (e.key === 'Escape') { $('#searchResults').hidden = true; siteSearch.blur(); }
    });
  }

  const hadithSearch = $('#hadithSearch');
  if (hadithSearch) hadithSearch.addEventListener('input', () => {
    state.filters.q = hadithSearch.value;
    renderHadithsPage();
  });
  const chapterFilter = $('#chapterFilter');
  if (chapterFilter) chapterFilter.addEventListener('change', () => {
    state.filters.chapter = chapterFilter.value;
    renderHadithsPage();
  });
  const typeFilter = $('#typeFilter');
  if (typeFilter) typeFilter.addEventListener('change', () => {
    state.filters.type = typeFilter.value;
    renderHadithsPage();
  });
  const clearBtn = $('#clearFilters');
  if (clearBtn) clearBtn.addEventListener('click', () => {
    state.filters = { q: '', chapter: 'all', type: 'all' };
    renderHadithsPage();
  });
  const typeChips = $('#typeChips');
  if (typeChips) typeChips.addEventListener('click', e => {
    const chip = e.target.closest('[data-type-chip]');
    if (!chip) return;
    state.filters.type = chip.dataset.typeChip;
    renderHadithsPage();
  });

  const shuffleBtn = $('#shuffleFeatured');
  if (shuffleBtn) shuffleBtn.addEventListener('click', shuffleFeatured);

  const mapSelect = $('#mapHadithSelect');
  if (mapSelect) mapSelect.addEventListener('change', () => {
    state.mapId = mapSelect.value;
    navigate('mindmap', state.mapId);
  });

  const appChips = $('#appTypeChips');
  if (appChips) appChips.addEventListener('click', e => {
    const chip = e.target.closest('[data-app-type]');
    if (!chip) return;
    state.appType = chip.dataset.appType;
    renderApplicationsPage();
  });

  initRulingControls();

  // الأحداث العامة
  document.addEventListener('click', e => {
    const soundOpen = e.target.closest('[data-sound-open]');
    if (soundOpen) { openSoundDock(); return; }
    const soundClose = e.target.closest('[data-sound-close]');
    if (soundClose) { closeSoundDock(); return; }
    const soundPlay = e.target.closest('[data-sound-play]');
    if (soundPlay) { playSound(); return; }
    const soundToggle = e.target.closest('[data-sound-toggle]');
    if (soundToggle) { toggleSoundPlayback(); return; }
    const soundLater = e.target.closest('[data-sound-later]');
    if (soundLater) { dismissSound(); return; }
    const fontToggle = e.target.closest('#fontBtn');
    if (fontToggle) { toggleFontPanel(); return; }
    const fontOpen = e.target.closest('[data-font-open]');
    if (fontOpen) { setFontPanel(true); return; }
    const fontClose = e.target.closest('[data-font-close]');
    if (fontClose) { closeFontPanel(); return; }
    const fontChoice = e.target.closest('[data-font-choice]');
    if (fontChoice) { selectFont(fontChoice.dataset.fontChoice); return; }
    const sizeChoice = e.target.closest('[data-size-choice]');
    if (sizeChoice) { selectFontSize(sizeChoice.dataset.sizeChoice); return; }
    const fontReset = e.target.closest('[data-font-reset]');
    if (fontReset) { resetFont(); return; }
    const fav = e.target.closest('[data-fav]');
    if (fav) {
      e.preventDefault();
      e.stopPropagation();
      toggleFav(fav.dataset.fav);
      return;
    }
    const searchId = e.target.closest('[data-search-id]');
    if (searchId) {
      $('#searchResults').hidden = true;
      if ($('#siteSearch')) $('#siteSearch').value = '';
      openHadith(searchId.dataset.searchId);
      return;
    }
    const searchAll = e.target.closest('[data-search-all]');
    if (searchAll) {
      const q = $('#siteSearch') ? $('#siteSearch').value.trim() : '';
      if (q) {
        state.filters = { q, chapter: 'all', type: 'all' };
        $('#searchResults').hidden = true;
        navigate('hadiths');
      }
      return;
    }
    const installAction = e.target.closest('[data-install]');
    if (installAction) { triggerInstall(); return; }
    const shareAppAction = e.target.closest('[data-share-app]');
    if (shareAppAction) { shareApp(); return; }
    const closeInstallAction = e.target.closest('[data-close-install]');
    if (closeInstallAction) { closeInstallHelp(); return; }
    const go = e.target.closest('[data-go]');
    if (go) { e.preventDefault(); navigate(go.dataset.go); return; }
    const pageBtn = e.target.closest('[data-page]');
    if (pageBtn) { navigate(pageBtn.dataset.page); return; }
    const chapter = e.target.closest('[data-chapter]');
    if (chapter) { openChapter(chapter.dataset.chapter); return; }
    const mapOpen = e.target.closest('[data-hadith-map]');
    if (mapOpen) { openMapPage(mapOpen.dataset.hadithMap); return; }
    const mapFs = e.target.closest('[data-mm-fullscreen]');
    if (mapFs) { openMapPage(mapFs.dataset.mmFullscreen); return; }
    const mmNav = e.target.closest('[data-mm-nav]');
    if (mmNav) {
      const idx = Math.max(0, hadithIndex(state.mapId));
      const nextIdx = Math.min(HADITHS.length - 1, Math.max(0, idx + Number(mmNav.dataset.mmNav)));
      state.mapId = HADITHS[nextIdx].id;
      navigate('mindmap', state.mapId);
      return;
    }
    const mmRandom = e.target.closest('[data-mm-random]');
    if (mmRandom) {
      let id = state.mapId;
      let guard = 0;
      while (id === state.mapId && guard < 20) { id = pickRandom(HADITHS).id; guard++; }
      state.mapId = id;
      navigate('mindmap', id);
      return;
    }
    const readerTab = e.target.closest('[data-reader-tab]');
    if (readerTab) {
      state.reader.tab = readerTab.dataset.readerTab;
      renderReader();
      const panel = $('#readerPanel');
      if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    const readerNav = e.target.closest('[data-reader-nav]');
    if (readerNav) {
      const idx = hadithIndex(state.reader.id);
      const nextIdx = Math.min(HADITHS.length - 1, Math.max(0, idx + Number(readerNav.dataset.readerNav)));
      if (nextIdx !== idx) openHadith(HADITHS[nextIdx].id);
      return;
    }
    const copy = e.target.closest('[data-copy]');
    if (copy) { copyHadith(copy.dataset.copy); return; }
    const share = e.target.closest('[data-share]');
    if (share) { shareHadith(share.dataset.share); return; }
    const printBtn = e.target.closest('[data-print]');
    if (printBtn) { window.print(); return; }
    const hadith = e.target.closest('[data-hadith]');
    if (hadith) { openHadith(hadith.dataset.hadith); return; }
    const quizStart = e.target.closest('[data-quiz-start]');
    if (quizStart) { restartQuiz(); return; }
    const quizIndexBtn = e.target.closest('[data-quiz-index]');
    if (quizIndexBtn) { selectQuizChapter(quizIndexBtn.dataset.quizIndex); return; }
    const quizToggle = e.target.closest('[data-quiz-toggle]');
    if (quizToggle) { toggleInlineQuiz(quizToggle.dataset.quizToggle); return; }
    const iqOption = e.target.closest('[data-iq-option]');
    if (iqOption) {
      const parts = iqOption.dataset.iqOption.split(':');
      answerInline(parts[0], Number(parts[1]), Number(parts[2]));
      return;
    }
    const iqReset = e.target.closest('[data-iq-reset]');
    if (iqReset) { resetInline(iqReset.dataset.iqReset); return; }
    const quizHadith = e.target.closest('[data-quiz-hadith]');
    if (quizHadith) { openInlineQuiz(quizHadith.dataset.quizHadith); return; }
    const quizRandom = e.target.closest('[data-quiz-random]');
    if (quizRandom) { startRandomQuiz(); return; }
    const quizHome = e.target.closest('[data-quiz-home]');
    if (quizHome) { closeQuiz(); return; }
    const quizClear = e.target.closest('#quizClearFilters');
    if (quizClear) {
      state.quizFilters = { q: '', chapter: 'all', status: 'all' };
      state.openQuiz = null;
      renderQuizPage();
      return;
    }
    const quizOption = e.target.closest('[data-quiz-option]');
    if (quizOption) { answerQuiz(Number(quizOption.dataset.quizOption)); return; }
    const quizNext = e.target.closest('[data-quiz-next]');
    if (quizNext) { nextQuiz(); return; }
    const clearFav = e.target.closest('[data-clear-fav]');
    if (clearFav) {
      if (window.confirm('هل تريد مسح كل الأحاديث من المفضلة؟')) {
        state.store.favorites = [];
        saveStore();
        updateProgressUI();
        renderFavoritesPage();
        toast('تم مسح المفضلة');
      }
      return;
    }
    // إغلاق البحث عند النقر خارجًا
    if (!e.target.closest('.search-wrap')) {
      const sr = $('#searchResults');
      if (sr) sr.hidden = true;
    }
  });

  document.addEventListener('click', e => {
    if (e.target.closest('#soundDock') || e.target.closest('[data-sound-open]')) return;
    closeSoundDock();
  });

  document.addEventListener('click', e => {
    if (e.target.closest('.font-wrap') || e.target.closest('[data-font-open]') || e.target.closest('#fontBtn')) return;
    closeFontPanel();
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeDrawer(); closeFontPanel(); closeSoundDock(); const sr = $('#searchResults'); if (sr) sr.hidden = true; }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-hadith], .ruling-item')) {
      if (e.target.matches('[data-hadith]')) {
        e.preventDefault();
        openHadith(e.target.dataset.hadith);
      }
    }
  });

  document.addEventListener('input', e => {
    const quizSearch = e.target.closest('#quizSearch');
    if (quizSearch) {
      state.quizFilters.q = quizSearch.value;
      renderQuizList();
      return;
    }
    const note = e.target.closest('[data-note]');
    if (note) {
      state.store.notes[note.dataset.note] = note.value;
      saveStore();
      const status = $('#noteStatus');
      if (status) status.textContent = 'تم حفظ الملاحظة في جهازك.';
    }
  });

  document.addEventListener('change', e => {
    const chapterFilter = e.target.closest('#quizChapterFilter');
    if (chapterFilter) {
      state.quizFilters.chapter = chapterFilter.value;
      state.openQuiz = null;
      renderQuizList();
      renderQuizIndex();
      return;
    }
    const statusFilter = e.target.closest('#quizStatusFilter');
    if (statusFilter) {
      state.quizFilters.status = statusFilter.value;
      renderQuizList();
    }
  });

  window.addEventListener('hashchange', route);
}

function openMapPage(id) {
  if (!HADITH_BY_ID[id]) return;
  state.mapId = id;
  navigate('mindmap', id);
}

/* ---------- التهيئة ---------- */
function init() {
  state.store = loadStore();
  initTheme();
  initFont();
  initSound();
  initNetwork();
  initInstall();
  bindEvents();
  fillFilterOptions();
  fillMapSelect();
  updateProgressUI();
  route();
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => { /* ignore */ });
    });
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
