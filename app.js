/* ==========================================================================
   Baran Kaplan — Portfolio & Interactive CV Controller
   ========================================================================== */

(function () {
  const D = window.PORTFOLIO_DATA;
  let lang = document.documentElement.getAttribute('lang') === 'en' ? 'en' : 'tr';
  let activeFilter = 'all';
  let videoObserver = null;
  let toastTimer = null;

  const isGitHubPages = location.hostname === 'barankaplan35.github.io';

  function resolveAsset(path) {
    if (!path) return '';
    if (/^https?:\/\//i.test(path) || path.startsWith('#')) return path;
    return isGitHubPages ? path : D.remoteOrigin + path;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function statusClass(type) {
    if (type === 'live') return 'badge-live';
    if (type === 'wip') return 'badge-wip';
    return 'badge-active';
  }

  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.hidden = true;
    }, 2600);
  }

  /* ------------------------------------------------------------------------
     Static I18N Bindings
     ------------------------------------------------------------------------ */
  function getStack(item) {
    return lang === 'en' && item.stackEn ? item.stackEn : item.stack;
  }

  function applyI18n() {
    const t = D.ui[lang];
    document.documentElement.setAttribute('lang', lang);
    document.title = t.pageTitle;

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (t[key] === undefined) return;
      if (key === 'originNote') {
        el.innerHTML = t[key];
      } else {
        el.textContent = t[key];
      }
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const key = el.getAttribute('data-i18n-placeholder');
      if (t[key] !== undefined) el.setAttribute('placeholder', t[key]);
    });

    document.querySelectorAll('.lang-btn').forEach((btn) => {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-lang') === lang ? 'true' : 'false');
    });

    const ariaMap = [
      ['#siteNav', t.ariaMainNav],
      ['.lang-switch', t.ariaLang],
      ['#themeToggle', t.ariaTheme],
      ['.dossier-card', t.ariaDossier],
      ['#projectFilters', t.ariaFilters],
      ['#kxPresets', t.ariaPresets],
      ['#kxInput', t.ariaKxInput],
      ['#pmClose', t.ariaCloseModal],
      ['#cvClose', t.ariaCloseModal]
    ];
    ariaMap.forEach(([sel, val]) => {
      const el = document.querySelector(sel);
      if (el && val) el.setAttribute('aria-label', val);
    });
    const themeToggle = document.getElementById('themeToggle');
    if (themeToggle) themeToggle.setAttribute('title', t.ariaTheme);
    const mobileBtn = document.getElementById('mobileMenuBtn');
    if (mobileBtn) {
      const isOpen = mobileBtn.getAttribute('aria-expanded') === 'true';
      mobileBtn.setAttribute('aria-label', isOpen ? t.ariaMenuClose : t.ariaMenuOpen);
    }
  }

  /* ------------------------------------------------------------------------
     Executive Dossier Card
     ------------------------------------------------------------------------ */
  function renderDossier() {
    const data = D.dossier[lang];
    const factsEl = document.getElementById('dossierFacts');
    const metricsEl = document.getElementById('dossierMetrics');

    if (factsEl) {
      factsEl.innerHTML = data.facts
        .map(
          (f) => `
          <div class="dossier-fact">
            <dt>${escapeHtml(f.k)}</dt>
            <dd>${escapeHtml(f.v)}</dd>
          </div>`
        )
        .join('');
    }

    if (metricsEl) {
      metricsEl.innerHTML = data.metrics
        .map(
          (m) => `
          <div class="metric-box">
            <div class="metric-val">${escapeHtml(m.v)}</div>
            <div class="metric-lbl">${escapeHtml(m.l)}</div>
          </div>`
        )
        .join('');
    }
  }

  /* ------------------------------------------------------------------------
     Project Filters & Featured Projects Grid
     ------------------------------------------------------------------------ */
  function renderFilters() {
    const bar = document.getElementById('projectFilters');
    if (!bar) return;
    const t = D.ui[lang];
    const items = [
      { id: 'all', label: `${t.filterAll} (${D.featured.length})` },
      { id: 'ai', label: t.filterAi },
      { id: 'product', label: t.filterProduct },
      { id: 'hw', label: t.filterHw }
    ];

    bar.innerHTML = items
      .map(
        (it) => `
        <button type="button" role="tab" class="filter-tab${activeFilter === it.id ? ' is-active' : ''}" aria-selected="${activeFilter === it.id}" data-filter="${it.id}">
          ${escapeHtml(it.label)}
        </button>`
      )
      .join('');

    bar.querySelectorAll('.filter-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeFilter = btn.getAttribute('data-filter');
        renderFilters();
        renderFeatured();
      });
    });
  }

  function buildProjectMedia(p) {
    const loc = p[lang];
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (p.mediaType === 'phones') {
      return `
        <div class="project-media project-media-phones">
          ${p.phoneImages
            .map(
              (src) => `
              <div class="phone-frame">
                <img src="${resolveAsset(src)}" alt="${escapeHtml(loc.title)}" loading="lazy">
              </div>`
            )
            .join('')}
        </div>`;
    }

    if (p.mediaType === 'kx-visual') {
      const quote =
        lang === 'en'
          ? '“Check my calendar and turn on the desk lamp.”'
          : '“Takvimime bak ve masa lambasını yak.”';
      const tools =
        lang === 'en'
          ? ['Gemini Live', 'Calendar', 'Screen Vision', 'Smart Plug', 'Telegram', 'Tailscale']
          : ['Gemini Live', 'Takvim', 'Ekran Analizi', 'Akıllı Priz', 'Telegram', 'Tailscale'];
      return `
        <div class="project-media project-media-kx">
          <div class="kx-card-top">
            <span class="kx-card-pill"><span class="status-dot"></span>KAPTORIX CORE</span>
            <span>32 TOOLS · ACTIVE</span>
          </div>
          <div class="kx-card-center">
            <svg class="kx-atom-svg" viewBox="0 0 100 100" fill="none" aria-hidden="true">
              <ellipse cx="50" cy="50" rx="40" ry="15" stroke="rgba(242,244,248,0.28)" stroke-width="1.6" transform="rotate(25 50 50)"/>
              <ellipse cx="50" cy="50" rx="40" ry="15" stroke="rgba(242,244,248,0.28)" stroke-width="1.6" transform="rotate(-35 50 50)"/>
              <ellipse cx="50" cy="50" rx="40" ry="15" stroke="rgba(230,111,53,0.55)" stroke-width="1.6" transform="rotate(85 50 50)"/>
              <circle cx="50" cy="50" r="8" fill="#E66F35"/>
              <circle cx="50" cy="50" r="4" fill="#FFFFFF"/>
              <circle cx="84" cy="66" r="3.5" fill="#3CD08C"/>
              <circle cx="24" cy="30" r="3.2" fill="#F0B45A"/>
            </svg>
            <div class="kx-card-wave">
              <div class="kx-card-quote">${quote}</div>
              <div class="kx-card-tools">
                ${tools.map((tool) => `<span>${tool}</span>`).join('')}
              </div>
            </div>
          </div>
        </div>`;
    }

    if (p.mediaType === 'video' && !reduced) {
      return `
        <div class="project-media">
          <video class="auto-video" src="${resolveAsset(p.videoSrc)}" poster="${resolveAsset(p.posterSrc)}" muted loop playsinline preload="none" aria-label="${escapeHtml(loc.title)}"></video>
        </div>`;
    }

    const imgSrc = p.mediaType === 'video' ? p.posterSrc : p.mediaSrc;
    return `
      <div class="project-media">
        <img src="${resolveAsset(imgSrc)}" alt="${escapeHtml(loc.title)}" loading="lazy">
      </div>`;
  }

  function renderFeatured() {
    const grid = document.getElementById('featuredGrid');
    if (!grid) return;
    const t = D.ui[lang];

    const list =
      activeFilter === 'all'
        ? D.featured
        : D.featured.filter((p) => p.cat === activeFilter);

    grid.innerHTML = list
      .map((p) => {
        const loc = p[lang];
        const liveBtn = p.livePath
          ? p.isInternalLink
            ? `<a href="${p.livePath}" class="btn btn-primary btn-sm">${escapeHtml(loc.liveLabel)}</a>`
            : `<a href="${resolveAsset(p.livePath)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">
                <span>${escapeHtml(loc.liveLabel)}</span>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7"/><path d="M7 7h10v10"/></svg>
              </a>`
          : '';

        return `
          <article class="project-card">
            ${buildProjectMedia(p)}
            <div class="project-content">
              <div class="project-meta-row">
                <span class="project-category">${escapeHtml(loc.category)}</span>
                <span class="badge-status ${statusClass(p.statusType)}">${escapeHtml(loc.status)}</span>
              </div>
              <h3 class="project-title">${escapeHtml(loc.title)}</h3>
              <p class="project-lead">${escapeHtml(loc.lead)}</p>
              <p class="project-desc">${escapeHtml(loc.desc)}</p>
              <div class="project-highlights">
                ${loc.highlights.map((h) => `<span class="highlight-chip">${escapeHtml(h)}</span>`).join('')}
              </div>
              <div class="project-stack">
                ${getStack(p).slice(0, 5).map((s) => `<span class="tech-tag">${escapeHtml(s)}</span>`).join('')}
              </div>
              <div class="project-actions">
                ${liveBtn}
                <button type="button" class="btn btn-secondary btn-sm" data-open-project="${p.id}">
                  ${escapeHtml(t.caseStudyBtn)}
                </button>
              </div>
            </div>
          </article>`;
      })
      .join('');

    bindProjectButtons(grid);
    observeAutoVideos();
  }

  /* ------------------------------------------------------------------------
     Timeline & Skills (CV Section)
     ------------------------------------------------------------------------ */
  function renderTimelineAndSkills() {
    const timelineEl = document.getElementById('timelineList');
    const skillsEl = document.getElementById('skillsGrid');

    if (timelineEl) {
      timelineEl.innerHTML = D.timeline[lang]
        .map(
          (item) => `
          <article class="timeline-item">
            <div class="timeline-top">
              <strong class="timeline-org">${escapeHtml(item.org)}</strong>
              <span class="timeline-period">${escapeHtml(item.period)}</span>
            </div>
            <div class="timeline-role">${escapeHtml(item.role)}</div>
            <ul class="timeline-points">
              ${item.points.map((pt) => `<li>${escapeHtml(pt)}</li>`).join('')}
            </ul>
          </article>`
        )
        .join('');
    }

    if (skillsEl) {
      skillsEl.innerHTML = D.skills[lang]
        .map(
          (grp) => `
          <div class="skill-group">
            <h4 class="skill-group-title">${escapeHtml(grp.group)}</h4>
            <div class="skill-chips">
              ${grp.items.map((it) => `<span class="skill-chip">${escapeHtml(it)}</span>`).join('')}
            </div>
          </div>`
        )
        .join('');
    }
  }

  /* ------------------------------------------------------------------------
     Archive List
     ------------------------------------------------------------------------ */
  function renderArchive() {
    const listEl = document.getElementById('archiveList');
    if (!listEl) return;
    const t = D.ui[lang];

    listEl.innerHTML = D.archive
      .map((item) => {
        const loc = item[lang];
        return `
          <button type="button" class="archive-row" data-open-project="${item.id}">
            <div class="archive-name">
              <strong>${escapeHtml(loc.title)}</strong>
              <span class="archive-kind">${escapeHtml(loc.kind)}</span>
            </div>
            <div class="archive-summary">${escapeHtml(loc.summary)}</div>
            <div class="archive-right">
              <span class="badge-status ${statusClass(item.statusType)}">${escapeHtml(loc.status)}</span>
              <span class="archive-detail-cta">
                ${escapeHtml(t.detailLabel)}
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
              </span>
            </div>
          </button>`;
      })
      .join('');

    bindProjectButtons(listEl);
  }

  /* ------------------------------------------------------------------------
     Raintiger Studio Games
     ------------------------------------------------------------------------ */
  function renderGames() {
    const grid = document.getElementById('gamesGrid');
    if (!grid) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    grid.innerHTML = D.games
      .map((g) => {
        const loc = g[lang];
        const media =
          g.mediaType === 'video' && !reduced
            ? `<video class="auto-video" src="${resolveAsset(g.src)}" poster="${resolveAsset(g.poster)}" muted loop playsinline preload="none" aria-label="${escapeHtml(loc.title)}"></video>`
            : `<img src="${resolveAsset(g.mediaType === 'video' ? g.poster : g.src)}" alt="${escapeHtml(loc.title)}" loading="lazy">`;

        return `
          <a href="${g.url}" target="_blank" rel="noopener noreferrer" class="game-card">
            <div class="game-media">${media}</div>
            <div class="game-body">
              <div class="game-head">
                <h3>${escapeHtml(loc.title)}</h3>
                <svg class="game-ext" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7"/><path d="M7 7h10v10"/></svg>
              </div>
              <p>${escapeHtml(loc.desc)}</p>
            </div>
          </a>`;
      })
      .join('');

    observeAutoVideos();
  }

  /* ------------------------------------------------------------------------
     About Principles
     ------------------------------------------------------------------------ */
  function renderPrinciples() {
    const grid = document.getElementById('principlesGrid');
    if (!grid) return;
    grid.innerHTML = D.principles[lang]
      .map(
        (p) => `
        <article class="principle-card">
          <div class="principle-num">${escapeHtml(p.num)}</div>
          <h3>${escapeHtml(p.title)}</h3>
          <p>${escapeHtml(p.body)}</p>
        </article>`
      )
      .join('');
  }

  /* ------------------------------------------------------------------------
     Case Study Modal
     ------------------------------------------------------------------------ */
  function openProject(id) {
    const all = [...D.featured, ...D.archive];
    const p = all.find((x) => x.id === id);
    if (!p) return;

    const modal = document.getElementById('projectModal');
    const badgesEl = document.getElementById('pmBadges');
    const titleEl = document.getElementById('pmTitle');
    const bodyEl = document.getElementById('pmBody');
    const footerEl = document.getElementById('pmFooter');
    const t = D.ui[lang];
    const loc = p[lang];
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    badgesEl.innerHTML = `
      <span class="project-category">${escapeHtml(loc.category || loc.kind)}</span>
      <span class="badge-status ${statusClass(p.statusType)}">${escapeHtml(loc.status)}</span>`;
    titleEl.textContent = loc.title;

    let mediaHtml = '';
    if (p.mediaType === 'video' && p.videoSrc && !reduced) {
      mediaHtml = `
        <div class="pm-media">
          <video src="${resolveAsset(p.videoSrc)}" poster="${resolveAsset(p.posterSrc)}" autoplay muted loop playsinline controls></video>
        </div>`;
    } else if (p.modalMediaSrc) {
      mediaHtml = `
        <div class="pm-media">
          <img src="${resolveAsset(p.modalMediaSrc)}" alt="${escapeHtml(loc.title)}">
        </div>`;
    } else if (p.posterSrc) {
      mediaHtml = `
        <div class="pm-media">
          <img src="${resolveAsset(p.posterSrc)}" alt="${escapeHtml(loc.title)}">
        </div>`;
    }

    const caseHtml =
      loc.problem || loc.solution
        ? `<div class="pm-case-grid">
            ${
              loc.problem
                ? `<div class="pm-case-box">
                    <h4>${escapeHtml(t.modalProblem)}</h4>
                    ${loc.problemTitle ? `<div class="pm-case-sub">${escapeHtml(loc.problemTitle)}</div>` : ''}
                    <p>${escapeHtml(loc.problem)}</p>
                  </div>`
                : ''
            }
            ${
              loc.solution
                ? `<div class="pm-case-box">
                    <h4>${escapeHtml(t.modalSolution)}</h4>
                    ${loc.solutionTitle ? `<div class="pm-case-sub">${escapeHtml(loc.solutionTitle)}</div>` : ''}
                    <p>${escapeHtml(loc.solution)}</p>
                  </div>`
                : ''
            }
          </div>`
        : '';

    const stepsHtml =
      loc.steps && loc.steps.length
        ? `<div class="pm-steps">
            ${loc.steps
              .map(
                (st, idx) => `
                <div class="pm-step">
                  <span class="pm-step-num">${escapeHtml(t.stepPrefix)} 0${idx + 1}</span>
                  <strong>${escapeHtml(st[0])}</strong>
                  <p>${escapeHtml(st[1])}</p>
                </div>`
              )
              .join('')}
          </div>`
        : '';

    const nextHtml = loc.next
      ? `<div class="pm-next"><strong>${escapeHtml(t.modalNext)}:</strong> ${escapeHtml(loc.next)}</div>`
      : '';

    bodyEl.innerHTML = `
      ${mediaHtml}
      <p class="pm-lead">${escapeHtml(loc.lead || loc.summary)}</p>
      <div class="pm-meta-grid">
        <div class="pm-meta-item">
          <span>${escapeHtml(t.modalRole)}</span>
          <strong>${escapeHtml(loc.role || 'Baran Kaplan')}</strong>
        </div>
        <div class="pm-meta-item">
          <span>${escapeHtml(t.modalStack)}</span>
          <strong>${escapeHtml(getStack(p).join(', '))}</strong>
        </div>
      </div>
      ${caseHtml}
      ${stepsHtml}
      ${nextHtml}`;

    const actions = [];
    if (p.livePath && !p.isInternalLink) {
      actions.push(`
        <a href="${resolveAsset(p.livePath)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">
          <span>${escapeHtml(loc.liveLabel || t.detailLabel)}</span>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7"/><path d="M7 7h10v10"/></svg>
        </a>`);
    }
    if (p.repoUrl) {
      actions.push(`
        <a href="${p.repoUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">
          <span>${escapeHtml(t.modalOpenRepo)}</span>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7"/><path d="M7 7h10v10"/></svg>
        </a>`);
    }

    footerEl.innerHTML = `
      <div class="modal-footer-actions">${actions.join('')}</div>
      <button type="button" class="btn btn-secondary btn-sm" id="pmCloseBottom">${escapeHtml(t.modalClose)}</button>`;

    const closeBottom = footerEl.querySelector('#pmCloseBottom');
    if (closeBottom) closeBottom.addEventListener('click', () => modal.close());

    if (!modal.open) modal.showModal();
    bodyEl.scrollTop = 0;
  }

  /* ------------------------------------------------------------------------
     Printable A4 Executive CV Sheet
     ------------------------------------------------------------------------ */
  function buildCvSheetHtml() {
    const meta = D.cvMeta[lang];
    const tl = D.timeline[lang];
    const skills = D.skills[lang];
    const keyProjects = D.featured.slice(0, 6);

    return `
      <div class="cv-sheet-head">
        <div>
          <h1>Baran Kaplan</h1>
          <div class="cv-sheet-role">${escapeHtml(meta.role)}</div>
        </div>
        <div class="cv-sheet-contacts">
          <span>${escapeHtml(meta.location)}</span>
          <span>raintigerstudio@gmail.com</span>
          <span>barankaplan35.github.io</span>
          <span>github.com/BaranKaplan35</span>
          <span>linkedin.com/in/baran-kaplan-b8147544a</span>
        </div>
      </div>

      <section class="cv-sheet-sec">
        <h2>${escapeHtml(meta.summaryTitle)}</h2>
        <p class="cv-sheet-summary">${escapeHtml(meta.summary)}</p>
      </section>

      <section class="cv-sheet-sec">
        <h2>${escapeHtml(meta.expTitle)}</h2>
        ${tl
          .map(
            (e) => `
            <div class="cv-sheet-entry">
              <div class="cv-sheet-row">
                <strong>${escapeHtml(e.org)}</strong>
                <span>${escapeHtml(e.period)}</span>
              </div>
              <div class="cv-sheet-sub">${escapeHtml(e.role)}</div>
              <ul>
                ${e.points.map((pt) => `<li>${escapeHtml(pt)}</li>`).join('')}
              </ul>
            </div>`
          )
          .join('')}
      </section>

      <section class="cv-sheet-sec">
        <h2>${escapeHtml(meta.projTitle)}</h2>
        <div class="cv-sheet-projects">
          ${keyProjects
            .map((p) => {
              const loc = p[lang];
              return `
                <div class="cv-sheet-proj">
                  <strong>${escapeHtml(loc.title)} · ${escapeHtml(loc.category)}</strong>
                  <p>${escapeHtml(loc.lead)} (${escapeHtml(getStack(p).slice(0, 4).join(', '))})</p>
                </div>`;
            })
            .join('')}
        </div>
      </section>

      <section class="cv-sheet-sec">
        <h2>${escapeHtml(meta.skillsTitle)}</h2>
        <div class="cv-sheet-skills">
          ${skills
            .map(
              (grp) =>
                `<div><strong>${escapeHtml(grp.group)}:</strong> ${escapeHtml(grp.items.join(', '))}</div>`
            )
            .join('')}
        </div>
      </section>`;
  }

  function renderCvSheet() {
    const html = buildCvSheetHtml();
    const sheet = document.getElementById('cvSheet');
    const printRoot = document.getElementById('printRoot');
    if (sheet) sheet.innerHTML = html;
    if (printRoot) printRoot.innerHTML = `<article class="cv-sheet">${html}</article>`;
  }

  function openCvModal() {
    renderCvSheet();
    const modal = document.getElementById('cvModal');
    if (modal && !modal.open) modal.showModal();
  }

  /* ------------------------------------------------------------------------
     Auto-play Video Observer & Accurate Scroll-Spy
     ------------------------------------------------------------------------ */
  function observeAutoVideos() {
    if (videoObserver) videoObserver.disconnect();
    const videos = document.querySelectorAll('video.auto-video');
    if (!videos.length || !('IntersectionObserver' in window)) return;

    videoObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const v = entry.target;
          if (entry.isIntersecting) {
            v.play().catch(() => {});
          } else {
            v.pause();
          }
        });
      },
      { threshold: 0.2 }
    );

    videos.forEach((v) => videoObserver.observe(v));
  }

  function initScrollSpy() {
    const navLinks = Array.from(document.querySelectorAll('.site-nav a[data-nav]'));
    const sections = navLinks
      .map((a) => ({ id: a.getAttribute('data-nav'), el: document.getElementById(a.getAttribute('data-nav')) }))
      .filter((s) => s.el);

    function update() {
      const y = window.scrollY + 130;
      let activeId = sections[0] ? sections[0].id : '';
      for (const sec of sections) {
        if (sec.el.offsetTop <= y) {
          activeId = sec.id;
        }
      }
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40) {
        activeId = 'iletisim';
      }
      navLinks.forEach((a) => {
        a.classList.toggle('is-active', a.getAttribute('data-nav') === activeId);
      });
    }

    window.addEventListener('scroll', update, { passive: true });
    update();
  }

  /* ------------------------------------------------------------------------
     Events & Bootstrap
     ------------------------------------------------------------------------ */
  function bindProjectButtons(root) {
    root.querySelectorAll('[data-open-project]').forEach((btn) => {
      btn.addEventListener('click', () => {
        openProject(btn.getAttribute('data-open-project'));
      });
    });
  }

  function copyEmail() {
    const email = D.email;
    const t = D.ui[lang];
    const done = () => {
      showToast(t.toastCopied);
      const btn = document.getElementById('copyEmailBtn');
      if (btn) {
        const span = btn.querySelector('span');
        if (span) {
          span.textContent = t.copiedEmail;
          setTimeout(() => {
            span.textContent = D.ui[lang].copyEmail;
          }, 2200);
        }
      }
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(email).then(done).catch(() => {
        fallbackCopy(email);
        done();
      });
    } else {
      fallbackCopy(email);
      done();
    }
  }

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
    } catch (e) {}
    document.body.removeChild(ta);
  }

  function setLanguage(nextLang) {
    if (nextLang !== 'tr' && nextLang !== 'en') return;
    lang = nextLang;
    try {
      localStorage.setItem('bk_lang', lang);
    } catch (e) {}
    renderAll();
    if (window.KaptorixUI) window.KaptorixUI.onLanguageChange();
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', next === 'dark' ? '#0E1014' : '#FAF9F6');
    try {
      localStorage.setItem('bk_theme', next);
    } catch (e) {}
  }

  function setupModalDismiss(dialogEl, closeBtnId) {
    if (!dialogEl) return;
    const closeBtn = document.getElementById(closeBtnId);
    if (closeBtn) closeBtn.addEventListener('click', () => dialogEl.close());
    dialogEl.addEventListener('click', (e) => {
      if (e.target === dialogEl) dialogEl.close();
    });
  }

  function renderAll() {
    applyI18n();
    renderDossier();
    renderFilters();
    renderFeatured();
    renderTimelineAndSkills();
    renderArchive();
    renderGames();
    renderPrinciples();
    renderCvSheet();
  }

  function checkDeepLink() {
    const m = location.hash.match(/^#\/p\/([a-z0-9_-]+)$/i);
    if (m) openProject(m[1].toLowerCase());
  }

  function init() {
    renderAll();
    if (window.KaptorixUI) window.KaptorixUI.init();
    initScrollSpy();

    // Language toggle
    document.querySelectorAll('.lang-btn').forEach((btn) => {
      btn.addEventListener('click', () => setLanguage(btn.getAttribute('data-lang')));
    });

    // Theme toggle
    const themeBtn = document.getElementById('themeToggle');
    if (themeBtn) themeBtn.addEventListener('click', toggleTheme);

    // CV modal triggers
    document.querySelectorAll('[data-open-cv]').forEach((btn) => {
      btn.addEventListener('click', openCvModal);
    });

    const printBtn = document.getElementById('printCvBtn');
    if (printBtn) {
      printBtn.addEventListener('click', () => {
        renderCvSheet();
        window.print();
      });
    }

    // Copy email triggers
    document.querySelectorAll('[data-copy-email]').forEach((btn) => {
      btn.addEventListener('click', copyEmail);
    });

    // Mobile drawer
    const mobileBtn = document.getElementById('mobileMenuBtn');
    const drawer = document.getElementById('mobileDrawer');
    if (mobileBtn && drawer) {
      mobileBtn.addEventListener('click', () => {
        const nextOpen = drawer.hidden;
        drawer.hidden = !nextOpen;
        mobileBtn.setAttribute('aria-expanded', String(nextOpen));
        mobileBtn.setAttribute('aria-label', nextOpen ? D.ui[lang].ariaMenuClose : D.ui[lang].ariaMenuOpen);
      });
      drawer.querySelectorAll('[data-mobile-link]').forEach((el) => {
        el.addEventListener('click', () => {
          drawer.hidden = true;
          mobileBtn.setAttribute('aria-expanded', 'false');
          mobileBtn.setAttribute('aria-label', D.ui[lang].ariaMenuOpen);
        });
      });
    }

    // Modal dismiss handlers
    setupModalDismiss(document.getElementById('projectModal'), 'pmClose');
    setupModalDismiss(document.getElementById('cvModal'), 'cvClose');

    window.addEventListener('hashchange', checkDeepLink);
    checkDeepLink();
  }

  window.BKApp = { openProject, openCvModal, setLanguage };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
