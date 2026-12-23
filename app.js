/* ==========================================================================
   Ruturaj Madewar — Portfolio Runtime (Zero-Build Vanilla JS)
   Light-theme isometric portfolio, project detail modal, GA4 hooks, and
   secure Owner-Only GitHub Admin Panel.
   ========================================================================== */

(function () {
  'use strict';

  const EMAIL = 'ruturajmadewar18@gmail.com';
  const GITHUB_URL = 'https://github.com/RuturajMadewarADeveloper';
  const STORAGE_GH_TOKEN = 'ruturaj_gh_pat';
  const STORAGE_LOCAL_PREVIEW = 'ruturaj_preview_projects';

  const GH_CONFIG = {
    owner: 'RuturajMadewarADeveloper',
    repo: 'RuturajMadewarADeveloper.github.io',
    branch: 'main',
    file: 'projects.json'
  };

  const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
  const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

  const state = {
    projects: [],
    filtered: [],
    platform: 'all',
    category: 'all',
    query: '',
    modalOpen: false,
    modalList: [],
    modalIndex: 0,
    modalTab: 'preview',
    lastFocusedEl: null,
    adminOpen: false,
    adminMode: 'locked', // 'locked' | 'github' | 'preview'
    ghToken: '',
    adminDraft: [],
    pendingImage: null
  };

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const dom = {
    navLinks: $$('.nav-link'),
    mobileLinks: $$('.mobile-link[data-section]'),
    mobileMenuBtn: $('#mobile-menu-btn'),
    mobileDrawer: $('#mobile-drawer'),
    heroIslandImg: $('#hero-island-img'),
    heroIslandFallback: $('#hero-island-fallback'),
    filterPills: $$('.filter-pill'),
    countAll: $('#count-all'),
    countWeb: $('#count-web'),
    countAndroid: $('#count-android'),
    searchInput: $('#app-search'),
    categoryRow: $('#category-pills'),
    appsGrid: $('#apps-grid'),
    copyEmailBtn: $('#copy-email-btn'),
    toggleMsgBtn: $('#toggle-message-btn'),
    msgWrap: $('#message-form-wrap'),
    msgForm: $('#message-form'),
    msgStatus: $('#msg-status'),
    msgSubmitBtn: $('#msg-submit-btn'),
    // Project Detail Modal
    inspectorBackdrop: $('#inspector-backdrop'),
    inspectorCounter: $('#inspector-counter'),
    inspectorStatus: $('#inspector-status'),
    inspectorKicker: $('#inspector-kicker'),
    inspectorTitle: $('#inspector-title'),
    inspectorSummary: $('#inspector-summary'),
    inspectorBody: $('#inspector-body'),
    inspectorTech: $('#inspector-tech'),
    inspectorActions: $('#inspector-actions'),
    inspectorPrev: $('#inspector-prev'),
    inspectorNext: $('#inspector-next'),
    inspectorClose: $('#inspector-close'),
    inspectorTabs: $$('.inspector-tab'),
    // Owner Admin Modal
    ownerOpenBtn: $('#owner-open-btn'),
    adminBackdrop: $('#admin-backdrop'),
    adminScroll: $('#admin-scroll'),
    adminModeDot: $('#admin-mode-dot'),
    adminModeLabel: $('#admin-mode-label'),
    adminLockBtn: $('#admin-lock-btn'),
    adminCloseBtn: $('#admin-close-btn'),
    adminLoginView: $('#admin-login-view'),
    adminLoginForm: $('#admin-login-form'),
    adminTokenInput: $('#admin-token-input'),
    adminRemember: $('#admin-remember-token'),
    adminConnectBtn: $('#admin-connect-btn'),
    adminPreviewBtn: $('#admin-preview-btn'),
    adminLoginStatus: $('#admin-login-status'),
    adminDashView: $('#admin-dash-view'),
    adminDashKicker: $('#admin-dash-kicker'),
    adminPublishBtn: $('#admin-publish-btn'),
    adminDashStatus: $('#admin-dash-status'),
    adminListCount: $('#admin-list-count'),
    adminProjectList: $('#admin-project-list'),
    adminNewBtn: $('#admin-new-btn'),
    adminAppForm: $('#admin-app-form'),
    adminFormHeading: $('#admin-form-heading'),
    adminCancelEdit: $('#admin-cancel-edit'),
    admEditIndex: $('#adm-edit-index'),
    admTitle: $('#adm-title'),
    admPlatform: $('#adm-platform'),
    admStatus: $('#adm-status'),
    admCategory: $('#adm-category'),
    admVersion: $('#adm-version'),
    admTagline: $('#adm-tagline'),
    admDescription: $('#adm-description'),
    admPrimaryUrlLabel: $('#adm-primary-url-label'),
    admPrimaryUrl: $('#adm-primary-url'),
    admRepoUrl: $('#adm-repo-url'),
    admScreenshotUrl: $('#adm-screenshot-url'),
    admScreenshotFile: $('#adm-screenshot-file'),
    admClearImage: $('#adm-clear-image'),
    admUploadHint: $('#adm-upload-hint'),
    admThumbWrap: $('#adm-thumb-wrap'),
    admThumbImg: $('#adm-thumb-img'),
    admTech: $('#adm-tech'),
    admChangelog: $('#adm-changelog'),
    admSaveItemBtn: $('#adm-save-item-btn'),
    toastRegion: $('#toast-region')
  };

  // ---------- Helpers ----------
  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeUrl(raw, allowRasterData = false) {
    const val = String(raw || '').trim();
    if (!val) return '';
    if (allowRasterData && /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(val)) {
      return val;
    }
    if (/^images\/[a-zA-Z0-9._-]+$/i.test(val) || /^\.\/images\/[a-zA-Z0-9._-]+$/i.test(val)) {
      return val;
    }
    try {
      const parsed = new URL(val, window.location.origin);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.href;
      }
    } catch (e) {}
    return '';
  }

  function slugify(str) {
    return (
      String(str || '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 48) || `app-${Date.now()}`
    );
  }

  function trackEvent(name, params = {}) {
    if (typeof window.gtag === 'function') {
      try {
        window.gtag('event', name, params);
      } catch (e) {}
    }
  }

  function showToast(message) {
    if (!dom.toastRegion) return;
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    dom.toastRegion.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(6px)';
      toast.style.transition = 'opacity 0.2s ease, transform 0.2s ease';
      setTimeout(() => toast.remove(), 220);
    }, 2600);
  }

  // ---------- Hero Island Fallback ----------
  function initHeroIsland() {
    if (!dom.heroIslandImg || !dom.heroIslandFallback) return;
    const showFallback = () => {
      dom.heroIslandImg.hidden = true;
      dom.heroIslandFallback.hidden = false;
    };
    dom.heroIslandImg.addEventListener('error', showFallback);
    if (dom.heroIslandImg.complete && dom.heroIslandImg.naturalWidth === 0) {
      showFallback();
    }
  }

  // ---------- Scroll-Spy Navigation ----------
  function initScrollSpy() {
    const sections = ['apps', 'about', 'contact']
      .map((id) => document.getElementById(id))
      .filter(Boolean);

    const setActive = (id) => {
      dom.navLinks.forEach((link) => {
        const active = link.dataset.section === id;
        link.classList.toggle('is-active', active);
        if (active) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
      });
      dom.mobileLinks.forEach((link) => {
        const active = link.dataset.section === id;
        link.classList.toggle('is-active', active);
        if (active) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
      });
    };

    const onScroll = () => {
      const y = window.scrollY + 140;
      let current = '';
      for (const sec of sections) {
        if (sec.offsetTop <= y) current = sec.id;
      }
      if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 40) {
        current = 'contact';
      }
      setActive(current);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // ---------- Device Mockups ----------
  function renderMockupContent(project) {
    const shot = safeUrl(project.screenshot, true);
    if (shot) {
      return `<img class="mock-img" src="${esc(shot)}" alt="${esc(project.title)} preview" loading="lazy" />`;
    }
    return `
      <div class="mock-fallback" aria-hidden="true">
        <div class="mock-fallback-title">${esc(project.title)}</div>
        <div class="mock-fallback-sub">${esc(project.tagline || project.category || '')}</div>
      </div>`;
  }

  function renderDeviceFrame(project) {
    const screenHtml = renderMockupContent(project);
    if (project.platform === 'android') {
      return `
        <div class="phone-frame">
          <div class="phone-screen">
            <div class="phone-statusbar">
              <span>9:41</span>
              <span class="phone-notch" aria-hidden="true"></span>
              <span>100%</span>
            </div>
            <div class="phone-content">${screenHtml}</div>
            <div class="phone-homebar" aria-hidden="true"></div>
          </div>
        </div>`;
    }

    const liveHost = project.liveUrl
      ? project.liveUrl.replace(/^https?:\/\//i, '').split('/')[0]
      : '';
    const barText = project.domain || liveHost || `WEB // ${String(project.version || 'v1.0')}`;

    return `
      <div class="browser-frame">
        <div class="browser-chrome">
          <div class="browser-dots" aria-hidden="true"><span></span><span></span><span></span></div>
          <div class="browser-url">${esc(barText)}</div>
        </div>
        <div class="browser-screen">${screenHtml}</div>
      </div>`;
  }

  // ---------- Empty State Icon ----------
  const EMPTY_CUBE_SVG = `
    <svg class="empty-cube" viewBox="0 0 48 48" width="44" height="44" fill="none" aria-hidden="true">
      <polygon points="24,5 42,14.5 24,24 6,14.5" fill="#93C5FD" />
      <polygon points="6,14.5 24,24 24,43 6,33.5" fill="#3B82F6" />
      <polygon points="42,14.5 42,33.5 24,43 24,24" fill="#34D399" />
    </svg>`;

  // ---------- Apps Catalog & Filters ----------
  function updateCounts() {
    const total = state.projects.length;
    const web = state.projects.filter((p) => p.platform === 'web').length;
    const android = state.projects.filter((p) => p.platform === 'android').length;
    dom.countAll.textContent = String(total);
    dom.countWeb.textContent = String(web);
    dom.countAndroid.textContent = String(android);
  }

  function renderCategoryPills() {
    const categories = [...new Set(state.projects.map((p) => p.category).filter(Boolean))];
    if (!categories.length) {
      dom.categoryRow.hidden = true;
      dom.categoryRow.innerHTML = '';
      return;
    }
    const items = ['all', ...categories];
    dom.categoryRow.hidden = false;
    dom.categoryRow.innerHTML = items
      .map((cat) => {
        const label = cat === 'all' ? 'All Categories' : cat;
        const active = state.category === cat ? 'is-active' : '';
        return `<button type="button" class="cat-pill ${active}" data-category="${esc(cat)}">${esc(label)}</button>`;
      })
      .join('');
  }

  function syncFilterPills() {
    dom.filterPills.forEach((btn) => {
      const active = btn.dataset.platform === state.platform;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
  }

  function applyFilters() {
    const q = state.query.trim().toLowerCase();
    state.filtered = state.projects.filter((p) => {
      if (state.platform !== 'all' && p.platform !== state.platform) return false;
      if (state.category !== 'all' && p.category !== state.category) return false;
      if (q) {
        const hay = [p.title, p.tagline, p.description, p.category, p.platform, ...(p.tech || [])]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    renderAppsGrid();
  }

  function renderAppsGrid() {
    if (state.projects.length === 0) {
      dom.appsGrid.innerHTML = `
        <div class="card empty-card" role="status">
          ${EMPTY_CUBE_SVG}
          <h3 class="empty-title">No apps uploaded yet.</h3>
          <p class="empty-sub">Dropping my first Web and Android SaaS apps soon.</p>
        </div>`;
      return;
    }

    if (state.filtered.length === 0) {
      dom.appsGrid.innerHTML = `
        <div class="card empty-card">
          <h3 class="empty-title">No matching apps found.</h3>
          <p class="empty-sub">Try clearing the search or switching filters.</p>
          <button type="button" class="btn btn-secondary btn-sm" id="reset-filters-btn" style="margin-top:6px">
            Reset Filters
          </button>
        </div>`;
      const resetBtn = $('#reset-filters-btn');
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          state.platform = 'all';
          state.category = 'all';
          state.query = '';
          dom.searchInput.value = '';
          syncFilterPills();
          renderCategoryPills();
          applyFilters();
        });
      }
      return;
    }

    dom.appsGrid.innerHTML = state.filtered
      .map((p) => {
        const isAndroid = p.platform === 'android';
        const platformLabel = isAndroid ? 'ANDROID' : 'WEB';
        const platformClass = isAndroid ? 'is-android' : 'is-web';
        const statusUpper = String(p.status || 'LIVE').toUpperCase();
        const dotClass = statusUpper === 'LIVE' ? 'dot-live' : 'dot-beta';
        const chips = (p.tech || [])
          .slice(0, 3)
          .map((t) => `<span class="tech-chip">${esc(t)}</span>`)
          .join('');

        return `
          <button type="button" class="app-card" data-project-id="${esc(p.id)}" aria-label="Open ${esc(p.title)}">
            <div class="app-card-head">
              <div class="card-badges">
                <span class="platform-pill ${platformClass}">${platformLabel}</span>
                <span class="version-badge">${esc(p.version || 'v1.0')}</span>
              </div>
              <span class="status-inline">
                <span class="status-dot ${dotClass}" aria-hidden="true"></span>
                ${esc(statusUpper)}
              </span>
            </div>

            <div class="device-stage">
              ${renderDeviceFrame(p)}
            </div>

            <div class="app-card-body">
              <h3 class="app-card-title">${esc(p.title)}</h3>
              <p class="app-card-summary">${esc(p.tagline || p.description || '')}</p>
              <div class="app-card-foot">
                <div class="tech-chips">${chips}</div>
                <span class="open-cta">Open →</span>
              </div>
            </div>
          </button>`;
      })
      .join('');
  }

  async function loadProjects() {
    let loaded = [];
    try {
      const localRaw = localStorage.getItem(STORAGE_LOCAL_PREVIEW);
      if (localRaw) {
        const localData = JSON.parse(localRaw);
        if (Array.isArray(localData) && localData.length > 0) {
          state.projects = localData;
          updateCounts();
          renderCategoryPills();
          applyFilters();
          return;
        }
      }
    } catch (e) {}

    try {
      const res = await fetch(`./${GH_CONFIG.file}?t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const text = await res.text();
      const data = JSON.parse(text);
      loaded = Array.isArray(data) ? data : [];
    } catch (e) {
      loaded = [];
    }

    state.projects = loaded;
    updateCounts();
    renderCategoryPills();
    applyFilters();
  }

  // ---------- Project Detail Modal ----------
  function syncInspectorTabs() {
    dom.inspectorTabs.forEach((tab) => {
      const active = tab.dataset.tab === state.modalTab;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
    });
  }

  function renderInspectorBody(project) {
    if (state.modalTab === 'preview') {
      dom.inspectorBody.innerHTML = `
        <div class="inspector-preview-stage">
          ${renderDeviceFrame(project)}
        </div>`;
      return;
    }

    if (state.modalTab === 'details') {
      const isAndroid = project.platform === 'android';
      const specs = [
        { label: 'Platform', value: isAndroid ? 'Android' : 'Web' },
        { label: 'Category', value: project.category || 'SaaS' },
        { label: 'Version', value: project.version || 'v1.0' },
        { label: 'Status', value: String(project.status || 'LIVE').toUpperCase() }
      ];
      if (project.year) specs.push({ label: 'Year', value: project.year });
      if (project.license) specs.push({ label: 'License', value: project.license });

      dom.inspectorBody.innerHTML = `
        <p class="inspector-detail-text">${esc(project.description || project.tagline || '')}</p>
        <div class="spec-grid">
          ${specs
            .map(
              (s) => `
            <div class="spec-item">
              <div class="spec-label">${esc(s.label)}</div>
              <div class="spec-val">${esc(s.value)}</div>
            </div>`
            )
            .join('')}
        </div>`;
      return;
    }

    const log = Array.isArray(project.changelog) && project.changelog.length
      ? project.changelog
      : [{ version: project.version || 'v1.0', date: project.year || '', notes: 'Initial release.' }];

    dom.inspectorBody.innerHTML = `
      <div class="changelog-list">
        ${log
          .map(
            (entry) => `
          <div class="changelog-item">
            <div class="changelog-top">
              <span class="version-badge">${esc(entry.version || project.version || 'v1.0')}</span>
              <span class="changelog-date">${esc(entry.date || '')}</span>
            </div>
            <p class="changelog-note">${esc(entry.notes || '')}</p>
          </div>`
          )
          .join('')}
      </div>`;
  }

  function renderInspector(project) {
    const isAndroid = project.platform === 'android';
    const statusUpper = String(project.status || 'LIVE').toUpperCase();
    const dotClass = statusUpper === 'LIVE' ? 'dot-live' : 'dot-beta';

    dom.inspectorCounter.textContent = `${state.modalIndex + 1} / ${state.modalList.length}`;
    dom.inspectorStatus.innerHTML = `<span class="status-dot ${dotClass}" aria-hidden="true"></span>${esc(statusUpper)}`;

    dom.inspectorKicker.innerHTML = `
      <span class="platform-pill ${isAndroid ? 'is-android' : 'is-web'}">${isAndroid ? 'ANDROID' : 'WEB'}</span>
      <span class="version-badge">${esc(project.version || 'v1.0')}</span>
      ${project.category ? `<span class="tech-chip">${esc(project.category)}</span>` : ''}`;

    dom.inspectorTitle.textContent = project.title || '';
    dom.inspectorSummary.textContent = project.tagline || '';

    dom.inspectorTech.innerHTML = (project.tech || [])
      .map((t) => `<span class="tech-chip">${esc(t)}</span>`)
      .join('');

    const actions = [];
    const liveHref = safeUrl(project.liveUrl);
    const apkHref = safeUrl(project.apkUrl);
    const repoHref = safeUrl(project.repoUrl);

    if (liveHref) {
      actions.push(
        `<a href="${esc(liveHref)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm" data-track="open_live">Try Live ↗</a>`
      );
    }
    if (apkHref) {
      actions.push(
        `<a href="${esc(apkHref)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm" data-track="download_apk">Download APK ⬇</a>`
      );
    }
    if (repoHref) {
      actions.push(
        `<a href="${esc(repoHref)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm" data-track="open_repo">GitHub</a>`
      );
    }
    dom.inspectorActions.innerHTML = actions.join('');

    const single = state.modalList.length <= 1;
    dom.inspectorPrev.disabled = single;
    dom.inspectorNext.disabled = single;

    syncInspectorTabs();
    renderInspectorBody(project);
  }

  function openInspector(projectId) {
    const list = state.filtered.length ? state.filtered : state.projects;
    const idx = list.findIndex((p) => p.id === projectId);
    if (idx === -1) return;

    state.lastFocusedEl = document.activeElement;
    state.modalList = list;
    state.modalIndex = idx;
    state.modalTab = 'preview';
    state.modalOpen = true;

    renderInspector(list[idx]);
    dom.inspectorBackdrop.hidden = false;
    document.body.style.overflow = 'hidden';
    dom.inspectorClose.focus();
    trackEvent('project_view', { project_id: projectId });
  }

  function closeInspector() {
    if (!state.modalOpen) return;
    state.modalOpen = false;
    dom.inspectorBackdrop.hidden = true;
    document.body.style.overflow = '';
    if (state.lastFocusedEl && typeof state.lastFocusedEl.focus === 'function') {
      state.lastFocusedEl.focus();
    }
  }

  function stepInspector(delta) {
    if (!state.modalList.length) return;
    const total = state.modalList.length;
    state.modalIndex = (state.modalIndex + delta + total) % total;
    renderInspector(state.modalList[state.modalIndex]);
  }

  // ---------- Contact: Copy Email & Message Form ----------
  async function copyEmail() {
    let copied = false;
    try {
      await navigator.clipboard.writeText(EMAIL);
      copied = true;
    } catch (e) {
      try {
        const ta = document.createElement('textarea');
        ta.value = EMAIL;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        copied = document.execCommand('copy');
        ta.remove();
      } catch (err) {}
    }
    showToast(copied ? 'Email copied!' : EMAIL);
    trackEvent('copy_email', { method: 'contact_card' });
  }

  function initMessageForm() {
    if (dom.toggleMsgBtn && dom.msgWrap) {
      dom.toggleMsgBtn.addEventListener('click', () => {
        const opening = dom.msgWrap.hidden;
        dom.msgWrap.hidden = !opening;
        dom.toggleMsgBtn.setAttribute('aria-expanded', String(opening));
      });
    }

    if (!dom.msgForm || !dom.msgStatus || !dom.msgSubmitBtn) return;

    dom.msgForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      dom.msgStatus.className = 'form-status';
      const key = dom.msgForm.querySelector('input[name="access_key"]')?.value || '';
      if (!key || key === 'YOUR_WEB3FORMS_ACCESS_KEY') {
        dom.msgStatus.classList.add('is-err');
        dom.msgStatus.textContent = 'Add your Web3Forms key in index.html to enable submissions.';
        return;
      }

      dom.msgSubmitBtn.disabled = true;
      dom.msgStatus.textContent = 'Sending...';
      try {
        const res = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          body: new FormData(dom.msgForm)
        });
        const data = await res.json();
        if (res.ok && data.success) {
          dom.msgStatus.classList.add('is-ok');
          dom.msgStatus.textContent = 'Message sent! Thanks for reaching out.';
          dom.msgForm.reset();
          showToast('Message sent');
          trackEvent('contact_submit');
        } else {
          throw new Error(data.message || 'Submission failed');
        }
      } catch (err) {
        dom.msgStatus.classList.add('is-err');
        dom.msgStatus.textContent = `Could not send: ${err.message}`;
      } finally {
        dom.msgSubmitBtn.disabled = false;
      }
    });
  }

  // ---------- Owner-Only GitHub Admin Panel ----------
  function toBase64Utf8(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 1) {
      bin += String.fromCharCode(bytes[i]);
    }
    return btoa(bin);
  }

  async function ghRequest(path, options = {}) {
    const res = await fetch(`https://api.github.com${path}`, {
      ...options,
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${state.ghToken}`,
        'X-GitHub-Api-Version': '2022-11-28',
        ...(options.headers || {})
      }
    });
    if (!res.ok) {
      let detail = `GitHub HTTP ${res.status}`;
      try {
        const err = await res.json();
        if (err && err.message) detail = err.message;
      } catch (e) {}
      throw new Error(detail);
    }
    return res.json();
  }

  function setAdminModeUI(mode) {
    state.adminMode = mode;
    dom.adminModeDot.className = 'status-dot';
    if (mode === 'locked') {
      dom.adminModeDot.classList.add('dot-beta');
      dom.adminModeLabel.textContent = 'Locked';
      dom.adminLockBtn.hidden = true;
      dom.adminLoginView.hidden = false;
      dom.adminDashView.hidden = true;
    } else if (mode === 'github') {
      dom.adminModeDot.classList.add('dot-live');
      dom.adminModeLabel.textContent = 'GitHub Connected';
      dom.adminDashKicker.textContent = 'GitHub Mode · Ready';
      dom.adminPublishBtn.textContent = 'Publish / Save';
      dom.adminLockBtn.hidden = false;
      dom.adminLoginView.hidden = true;
      dom.adminDashView.hidden = false;
    } else {
      dom.adminModeDot.classList.add('dot-beta');
      dom.adminModeLabel.textContent = 'Local Preview';
      dom.adminDashKicker.textContent = 'Local Preview Mode · Browser Only';
      dom.adminPublishBtn.textContent = 'Save Local Preview';
      dom.adminLockBtn.hidden = false;
      dom.adminLoginView.hidden = true;
      dom.adminDashView.hidden = false;
    }
  }

  function setPrimaryUrlLabel() {
    dom.admPrimaryUrlLabel.textContent =
      dom.admPlatform.value === 'android' ? 'APK or Play Store URL (Android)' : 'Live URL (Web)';
  }

  function setThumbPreview(src) {
    const clean = safeUrl(src, true);
    if (clean) {
      dom.admThumbImg.src = clean;
      dom.admThumbWrap.hidden = false;
      dom.admClearImage.hidden = false;
    } else {
      dom.admThumbImg.removeAttribute('src');
      dom.admThumbWrap.hidden = true;
      dom.admClearImage.hidden = true;
    }
  }

  function resetAdminForm() {
    dom.adminAppForm.reset();
    dom.admEditIndex.value = '-1';
    dom.admVersion.value = 'v1.0';
    dom.adminFormHeading.textContent = 'Add New App';
    dom.admSaveItemBtn.textContent = 'Save App to Draft';
    dom.adminCancelEdit.hidden = true;
    state.pendingImage = null;
    dom.admUploadHint.textContent = 'PNG, JPG, WebP, or GIF (max 5 MB). Uploads to images/ on GitHub when saving.';
    setThumbPreview('');
    setPrimaryUrlLabel();
  }

  function renderAdminList() {
    dom.adminListCount.textContent = String(state.adminDraft.length);
    if (state.adminDraft.length === 0) {
      dom.adminProjectList.innerHTML = `<p class="admin-empty-list">No apps in draft yet. Add your first one below.</p>`;
      return;
    }
    dom.adminProjectList.innerHTML = state.adminDraft
      .map(
        (p, idx) => `
        <div class="admin-item">
          <div class="admin-item-info">
            <div class="admin-item-title">${esc(p.title)}</div>
            <div class="admin-item-meta">${esc(String(p.platform).toUpperCase())} · ${esc(p.version || 'v1.0')} · ${esc(p.status || 'LIVE')}</div>
          </div>
          <div class="admin-item-btns">
            <button type="button" class="btn btn-secondary btn-xs" data-adm-edit="${idx}">Edit</button>
            <button type="button" class="btn btn-danger btn-xs" data-adm-del="${idx}">Delete</button>
          </div>
        </div>`
      )
      .join('');
  }

  function loadProjectIntoForm(idx) {
    const p = state.adminDraft[idx];
    if (!p) return;
    dom.admEditIndex.value = String(idx);
    dom.admTitle.value = p.title || '';
    dom.admPlatform.value = p.platform === 'android' ? 'android' : 'web';
    dom.admStatus.value = String(p.status).toUpperCase() === 'BETA' ? 'BETA' : 'LIVE';
    dom.admCategory.value = p.category || '';
    dom.admVersion.value = p.version || 'v1.0';
    dom.admTagline.value = p.tagline || '';
    dom.admDescription.value = p.description || '';
    dom.admPrimaryUrl.value = p.platform === 'android' ? (p.apkUrl || '') : (p.liveUrl || '');
    dom.admRepoUrl.value = p.repoUrl || '';
    dom.admScreenshotUrl.value = p.screenshot || '';
    dom.admTech.value = Array.isArray(p.tech) ? p.tech.join(', ') : '';
    dom.admChangelog.value = p.changelog?.[0]?.notes || '';
    state.pendingImage = null;
    setThumbPreview(p.screenshot || '');
    setPrimaryUrlLabel();
    dom.adminFormHeading.textContent = `Editing: ${p.title}`;
    dom.admSaveItemBtn.textContent = 'Update App in Draft';
    dom.adminCancelEdit.hidden = false;
    dom.adminAppForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function uploadImageToGitHub(pending) {
    const filePath = `images/${pending.filename}`;
    let existingSha = null;
    try {
      const existing = await ghRequest(
        `/repos/${GH_CONFIG.owner}/${GH_CONFIG.repo}/contents/${filePath}?ref=${encodeURIComponent(GH_CONFIG.branch)}`
      );
      if (existing && existing.sha) existingSha = existing.sha;
    } catch (e) {}
    await ghRequest(`/repos/${GH_CONFIG.owner}/${GH_CONFIG.repo}/contents/${filePath}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: `Upload ${pending.filename} via Portfolio Admin`,
        content: pending.base64,
        branch: GH_CONFIG.branch,
        ...(existingSha ? { sha: existingSha } : {})
      })
    });
    return filePath;
  }

  async function publishCatalog() {
    dom.adminDashStatus.className = 'form-status';

    if (state.adminMode === 'preview') {
      try {
        localStorage.setItem(STORAGE_LOCAL_PREVIEW, JSON.stringify(state.adminDraft));
        state.projects = JSON.parse(JSON.stringify(state.adminDraft));
        updateCounts();
        renderCategoryPills();
        applyFilters();
        dom.adminDashStatus.classList.add('is-ok');
        dom.adminDashStatus.textContent = 'Saved in Local Preview Mode.';
        showToast('Local preview saved');
      } catch (err) {
        dom.adminDashStatus.classList.add('is-err');
        dom.adminDashStatus.textContent = 'Storage full. Use a smaller image or external URL.';
      }
      return;
    }

    if (!state.ghToken) {
      dom.adminDashStatus.classList.add('is-err');
      dom.adminDashStatus.textContent = 'Missing GitHub token. Please reconnect.';
      return;
    }

    dom.adminPublishBtn.disabled = true;
    dom.adminDashStatus.textContent = 'Publishing to GitHub...';

    try {
      const apiPath = `/repos/${GH_CONFIG.owner}/${GH_CONFIG.repo}/contents/${GH_CONFIG.file}`;
      let sha = null;
      try {
        const current = await ghRequest(`${apiPath}?ref=${encodeURIComponent(GH_CONFIG.branch)}`);
        if (current && current.sha) sha = current.sha;
      } catch (e) {}

      const content = toBase64Utf8(JSON.stringify(state.adminDraft, null, 2) + '\n');
      await ghRequest(apiPath, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Update projects.json (${state.adminDraft.length} apps) via Portfolio Admin`,
          content,
          branch: GH_CONFIG.branch,
          ...(sha ? { sha } : {})
        })
      });

      try {
        localStorage.removeItem(STORAGE_LOCAL_PREVIEW);
      } catch (e) {}

      state.projects = JSON.parse(JSON.stringify(state.adminDraft));
      updateCounts();
      renderCategoryPills();
      applyFilters();
      dom.adminDashStatus.classList.add('is-ok');
      dom.adminDashStatus.textContent = 'Published projects.json to GitHub!';
      showToast('Published to GitHub');
    } catch (err) {
      dom.adminDashStatus.classList.add('is-err');
      dom.adminDashStatus.textContent = `Publish failed: ${err.message}`;
    } finally {
      dom.adminPublishBtn.disabled = false;
    }
  }

  function openAdminModal() {
    state.lastFocusedEl = document.activeElement;
    state.adminOpen = true;
    dom.adminBackdrop.hidden = false;
    document.body.style.overflow = 'hidden';

    let savedToken = '';
    try {
      savedToken = localStorage.getItem(STORAGE_GH_TOKEN) || '';
    } catch (e) {}
    if (savedToken && !state.ghToken) {
      dom.adminTokenInput.value = savedToken;
      dom.adminRemember.checked = true;
    }

    if (state.adminMode === 'locked') {
      dom.adminLoginStatus.textContent = '';
      dom.adminTokenInput.focus();
    } else {
      dom.adminCloseBtn.focus();
    }
  }

  function closeAdminModal() {
    if (!state.adminOpen) return;
    state.adminOpen = false;
    dom.adminBackdrop.hidden = true;
    document.body.style.overflow = '';
    if (state.lastFocusedEl && typeof state.lastFocusedEl.focus === 'function') {
      state.lastFocusedEl.focus();
    }
  }

  function initAdminPanel() {
    dom.ownerOpenBtn?.addEventListener('click', openAdminModal);
    dom.adminCloseBtn?.addEventListener('click', closeAdminModal);
    dom.adminBackdrop?.addEventListener('click', (e) => {
      if (e.target === dom.adminBackdrop) closeAdminModal();
    });

    dom.adminLockBtn?.addEventListener('click', () => {
      state.ghToken = '';
      state.pendingImage = null;
      if (dom.adminTokenInput) dom.adminTokenInput.value = '';
      try {
        localStorage.removeItem(STORAGE_GH_TOKEN);
      } catch (e) {}
      if (dom.adminDashStatus) dom.adminDashStatus.textContent = '';
      if (dom.adminLoginStatus) dom.adminLoginStatus.textContent = 'Signed out and cleared saved token.';
      setAdminModeUI('locked');
      showToast('Admin locked');
    });

    dom.adminLoginForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!dom.adminLoginStatus || !dom.adminTokenInput) return;
      dom.adminLoginStatus.className = 'form-status';
      const token = dom.adminTokenInput.value.trim();
      if (!token) {
        dom.adminLoginStatus.classList.add('is-err');
        dom.adminLoginStatus.textContent = 'Please enter your GitHub Personal Access Token.';
        return;
      }

      if (dom.adminConnectBtn) dom.adminConnectBtn.disabled = true;
      dom.adminLoginStatus.textContent = 'Verifying repository access...';
      state.ghToken = token;

      try {
        await ghRequest(`/repos/${GH_CONFIG.owner}/${GH_CONFIG.repo}`);
        try {
          if (dom.adminRemember?.checked) localStorage.setItem(STORAGE_GH_TOKEN, token);
          else localStorage.removeItem(STORAGE_GH_TOKEN);
        } catch (err) {}

        state.adminDraft = JSON.parse(JSON.stringify(state.projects));
        renderAdminList();
        resetAdminForm();
        setAdminModeUI('github');
        if (dom.adminDashStatus) {
          dom.adminDashStatus.textContent = 'Connected to GitHub. Ready to publish.';
          dom.adminDashStatus.className = 'form-status is-ok';
        }
      } catch (err) {
        state.ghToken = '';
        dom.adminLoginStatus.classList.add('is-err');
        dom.adminLoginStatus.textContent = `Access failed: ${err.message}`;
      } finally {
        if (dom.adminConnectBtn) dom.adminConnectBtn.disabled = false;
      }
    });

    dom.adminPreviewBtn?.addEventListener('click', () => {
      state.adminDraft = JSON.parse(JSON.stringify(state.projects));
      renderAdminList();
      resetAdminForm();
      setAdminModeUI('preview');
      if (dom.adminDashStatus) {
        dom.adminDashStatus.textContent = 'Local Preview Mode active (browser only).';
        dom.adminDashStatus.className = 'form-status';
      }
    });

    dom.admPlatform?.addEventListener('change', setPrimaryUrlLabel);
    dom.adminNewBtn?.addEventListener('click', () => {
      resetAdminForm();
      dom.admTitle?.focus();
    });
    dom.adminCancelEdit?.addEventListener('click', resetAdminForm);

    dom.admScreenshotUrl?.addEventListener('input', () => {
      state.pendingImage = null;
      setThumbPreview(dom.admScreenshotUrl.value);
    });

    dom.admScreenshotFile?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        showToast('Use PNG, JPG, WebP, or GIF only');
        e.target.value = '';
        return;
      }
      if (file.size > MAX_UPLOAD_BYTES) {
        showToast('Image too large (max 5 MB)');
        e.target.value = '';
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = String(reader.result || '');
        const base64 = dataUrl.split(',')[1] || '';
        const ext = (file.name.split('.').pop() || 'png').toLowerCase().replace(/[^a-z0-9]/g, '');
        const filename = `${slugify(dom.admTitle?.value || 'app')}-${Date.now()}.${ext || 'png'}`;
        state.pendingImage = { filename, mime: file.type, base64, dataUrl };
        if (dom.admScreenshotUrl) dom.admScreenshotUrl.value = dataUrl;
        if (dom.admUploadHint) dom.admUploadHint.textContent = `Ready to upload: images/${filename}`;
        setThumbPreview(dataUrl);
      };
      reader.readAsDataURL(file);
    });

    dom.admClearImage?.addEventListener('click', () => {
      state.pendingImage = null;
      if (dom.admScreenshotUrl) dom.admScreenshotUrl.value = '';
      if (dom.admScreenshotFile) dom.admScreenshotFile.value = '';
      if (dom.admUploadHint) {
        dom.admUploadHint.textContent = 'PNG, JPG, WebP, or GIF (max 5 MB). Uploads to images/ on GitHub when saving.';
      }
      setThumbPreview('');
    });

    dom.adminAppForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!dom.adminDashStatus || !dom.admTitle) return;
      dom.adminDashStatus.className = 'form-status';

      const title = dom.admTitle.value.trim();
      if (!title) return;

      const platform = dom.admPlatform.value === 'android' ? 'android' : 'web';
      const status = dom.admStatus.value === 'BETA' ? 'BETA' : 'LIVE';
      const category = dom.admCategory.value.trim() || 'SaaS';
      const version = dom.admVersion.value.trim() || 'v1.0';
      const tagline = dom.admTagline.value.trim();
      const description = dom.admDescription.value.trim();
      const primaryUrlRaw = dom.admPrimaryUrl.value.trim();
      const repoUrlRaw = dom.admRepoUrl.value.trim();
      const primaryUrl = primaryUrlRaw ? safeUrl(primaryUrlRaw) : '';
      const repoUrl = repoUrlRaw ? safeUrl(repoUrlRaw) : '';

      if (primaryUrlRaw && !primaryUrl) {
        dom.adminDashStatus.classList.add('is-err');
        dom.adminDashStatus.textContent = 'Please enter a valid http(s) Live / APK URL.';
        return;
      }
      if (repoUrlRaw && !repoUrl) {
        dom.adminDashStatus.classList.add('is-err');
        dom.adminDashStatus.textContent = 'Please enter a valid http(s) GitHub Repo URL.';
        return;
      }

      let screenshot = dom.admScreenshotUrl.value.trim();
      if (state.pendingImage && state.adminMode === 'github') {
        dom.admSaveItemBtn.disabled = true;
        dom.adminDashStatus.textContent = `Uploading ${state.pendingImage.filename}...`;
        try {
          screenshot = await uploadImageToGitHub(state.pendingImage);
          state.pendingImage = null;
        } catch (err) {
          dom.adminDashStatus.classList.add('is-err');
          dom.adminDashStatus.textContent = `Image upload failed: ${err.message}`;
          return;
        } finally {
          dom.admSaveItemBtn.disabled = false;
        }
      } else if (screenshot && !safeUrl(screenshot, true)) {
        dom.adminDashStatus.classList.add('is-err');
        dom.adminDashStatus.textContent = 'Screenshot must be a valid image URL or uploaded file.';
        return;
      }

      const tech = dom.admTech.value.split(',').map((s) => s.trim()).filter(Boolean);
      const changelogNote = dom.admChangelog.value.trim() || 'Initial release.';
      const nowYm = new Date().toISOString().slice(0, 7);
      const editIdx = Number(dom.admEditIndex.value);
      const existing = editIdx >= 0 ? state.adminDraft[editIdx] : null;

      const entry = {
        id: existing?.id || slugify(title),
        title,
        tagline,
        description,
        platform,
        category,
        version,
        status,
        year: String(new Date().getFullYear()),
        domain: platform === 'android'
          ? ''
          : (primaryUrl ? primaryUrl.replace(/^https?:\/\//i, '').split('/')[0] : ''),
        tech,
        license: existing?.license || 'MIT',
        screenshot,
        liveUrl: platform === 'web' ? primaryUrl : '',
        apkUrl: platform === 'android' ? primaryUrl : '',
        repoUrl,
        changelog: existing?.changelog?.length
          ? [
              { version, date: nowYm, notes: changelogNote },
              ...existing.changelog.filter((c) => c.notes !== changelogNote || c.version !== version)
            ]
          : [{ version, date: nowYm, notes: changelogNote }]
      };

      if (editIdx >= 0 && editIdx < state.adminDraft.length) {
        state.adminDraft[editIdx] = entry;
        dom.adminDashStatus.textContent = `Updated "${title}" in draft. Tap ${dom.adminPublishBtn.textContent} to commit.`;
        showToast(`Updated "${title}" in draft`);
      } else {
        state.adminDraft.push(entry);
        dom.adminDashStatus.textContent = `Added "${title}" to draft. Tap ${dom.adminPublishBtn.textContent} to commit.`;
        showToast(`Added "${title}" to draft`);
      }

      dom.adminDashStatus.classList.add('is-ok');
      renderAdminList();
      resetAdminForm();
      if (dom.adminScroll) {
        dom.adminScroll.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });

    dom.adminProjectList?.addEventListener('click', (e) => {
      const editBtn = e.target.closest('[data-adm-edit]');
      if (editBtn) {
        loadProjectIntoForm(Number(editBtn.dataset.admEdit));
        return;
      }
      const delBtn = e.target.closest('[data-adm-del]');
      if (delBtn) {
        const idx = Number(delBtn.dataset.admDel);
        const target = state.adminDraft[idx];
        if (!target) return;
        state.adminDraft.splice(idx, 1);
        renderAdminList();
        if (dom.admEditIndex && Number(dom.admEditIndex.value) === idx) resetAdminForm();
        if (dom.adminDashStatus) {
          dom.adminDashStatus.className = 'form-status is-ok';
          dom.adminDashStatus.textContent = `Removed "${target.title}". Tap ${dom.adminPublishBtn?.textContent || 'Save'} to save.`;
        }
      }
    });

    dom.adminPublishBtn?.addEventListener('click', publishCatalog);
  }

  // ---------- Event Wiring ----------
  function bindEvents() {
    // Mobile menu
    if (dom.mobileMenuBtn && dom.mobileDrawer) {
      dom.mobileMenuBtn.addEventListener('click', () => {
        const opening = dom.mobileDrawer.hidden;
        dom.mobileDrawer.hidden = !opening;
        dom.mobileMenuBtn.setAttribute('aria-expanded', String(opening));
      });

      $$('.mobile-link', dom.mobileDrawer).forEach((link) => {
        link.addEventListener('click', () => {
          dom.mobileDrawer.hidden = true;
          dom.mobileMenuBtn.setAttribute('aria-expanded', 'false');
        });
      });
    }

    // Platform filter pills
    dom.filterPills.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.platform = btn.dataset.platform || 'all';
        syncFilterPills();
        applyFilters();
      });
    });

    // Search
    dom.searchInput?.addEventListener('input', (e) => {
      state.query = e.target.value;
      applyFilters();
    });

    // Category pills
    dom.categoryRow?.addEventListener('click', (e) => {
      const pill = e.target.closest('.cat-pill');
      if (!pill) return;
      state.category = pill.dataset.category || 'all';
      renderCategoryPills();
      applyFilters();
    });

    // App card clicks
    dom.appsGrid?.addEventListener('click', (e) => {
      const card = e.target.closest('.app-card');
      if (card) openInspector(card.dataset.projectId);
    });

    // Modal controls
    dom.inspectorClose?.addEventListener('click', closeInspector);
    dom.inspectorBackdrop?.addEventListener('click', (e) => {
      if (e.target === dom.inspectorBackdrop) closeInspector();
    });
    dom.inspectorPrev?.addEventListener('click', () => stepInspector(-1));
    dom.inspectorNext?.addEventListener('click', () => stepInspector(1));

    dom.inspectorTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        state.modalTab = tab.dataset.tab || 'preview';
        syncInspectorTabs();
        if (state.modalList[state.modalIndex]) {
          renderInspectorBody(state.modalList[state.modalIndex]);
        }
      });
    });

    // Copy email
    dom.copyEmailBtn?.addEventListener('click', copyEmail);

    // Track external CTA clicks
    document.addEventListener('click', (e) => {
      const el = e.target.closest('[data-track]');
      if (el) trackEvent(el.dataset.track, { href: el.getAttribute('href') || '' });
    });

    // Keyboard navigation
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (state.adminOpen) closeAdminModal();
        else if (state.modalOpen) closeInspector();
        else if (dom.mobileDrawer && !dom.mobileDrawer.hidden) {
          dom.mobileDrawer.hidden = true;
          dom.mobileMenuBtn?.setAttribute('aria-expanded', 'false');
        }
      } else if (state.modalOpen && e.key === 'ArrowLeft') {
        stepInspector(-1);
      } else if (state.modalOpen && e.key === 'ArrowRight') {
        stepInspector(1);
      }
    });
  }

  // ---------- Boot ----------
  function init() {
    initHeroIsland();
    initScrollSpy();
    initMessageForm();
    initAdminPanel();
    bindEvents();
    loadProjects();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
