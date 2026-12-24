/* ==========================================================================
   Baran Kaplan: portföy ve CV davranışı
   ========================================================================== */

(function () {
  const D = window.PORTFOLIO_DATA;
  let lang = document.documentElement.getAttribute('lang') === 'en' ? 'en' : 'tr';
  let activeFilter = 'all';
  let videoObserver = null;
  let toastTimer = null;

  const isGitHubPages = location.hostname === 'barankaplan35.github.io';

  // Alt sayfalarda kök klasöre çıkan yol: '' ya da '../'
  const KOK = document.documentElement.getAttribute('data-kok') || '';
  const SAYFA = document.documentElement.getAttribute('data-sayfa') || 'ana';

  function resolveAsset(path) {
    if (!path) return '';
    if (/^https?:\/\//i.test(path) || path.startsWith('#')) return path;
    return isGitHubPages ? KOK + path : D.remoteOrigin + path;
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
    document.title = t.pageTitles[SAYFA] || t.pageTitles.ana;

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (t[key] === undefined) return;
      el.textContent = t[key];
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const key = el.getAttribute('data-i18n-placeholder');
      if (t[key] !== undefined) el.setAttribute('placeholder', t[key]);
    });

    document.querySelectorAll('[data-i18n-alt]').forEach((el) => {
      el.setAttribute('alt', t[el.getAttribute('data-i18n-alt')] || '');
    });

    document.querySelectorAll('.lang-btn').forEach((btn) => {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-lang') === lang ? 'true' : 'false');
    });

    const ariaMap = [
      ['#siteNav', t.ariaMainNav],
      ['.lang-switch', t.ariaLang],
      ['#themeToggle', t.ariaTheme],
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

    if (p.mediaType === 'video' && !reduced) {
      return `
        <div class="project-media">
          <video class="auto-video" src="${resolveAsset(p.videoSrc)}" poster="${resolveAsset(p.posterSrc)}" muted loop playsinline preload="none" aria-label="${escapeHtml(loc.title)}"></video>
        </div>`;
    }

    const imgSrc = p.mediaType === 'video' ? p.posterSrc : p.mediaSrc;
    return `
      <div class="project-media">
        <img src="${resolveAsset(imgSrc)}" alt="${escapeHtml(loc.mediaAlt || loc.title)}" loading="lazy"${/\.png$/.test(imgSrc) ? ' class="piksel"' : ''}>
      </div>`;
  }

  // Ana sayfa: en çok emek verilen üç proje, tek cümle ve tek rakamla
  function renderHome() {
    const grid = document.getElementById('homeProjects');
    if (!grid) return;
    grid.innerHTML = D.featured
      .filter((p) => p.wide)
      .map((p) => {
        const loc = p[lang];
        const s = loc.stats[0];
        return `
          <button type="button" class="kisa-kart" data-open-project="${p.id}">
            ${buildProjectMedia(p)}
            <strong>${escapeHtml(loc.title)}</strong>
            <span class="kisa-lead">${escapeHtml(loc.kisa)}</span>
            <span class="kisa-rakam"><b>${escapeHtml(s.v)}</b> ${escapeHtml(s.l)}</span>
          </button>`;
      })
      .join('');
    bindProjectButtons(grid);
  }

  function buildStats(stats) {
    if (!stats) return '';
    return `<dl class="rakamlar">${stats
      .map((x) => `<div><dt>${escapeHtml(x.l)}</dt><dd>${escapeHtml(x.v)}</dd></div>`)
      .join('')}</dl>`;
  }

  // Küçük Okur'un ayrıntı penceresi: eğitim rakamları ve Gemini ile yapılan sınavın tablosu
  function buildExam(p) {
    const loc = p[lang];
    const e = loc.exam;
    const bar = (n, cls) =>
      `<td><b>${n}</b><i class="cubuk ${cls}" style="--oran:${((n / e.total) * 100).toFixed(1)}%"></i></td>`;
    return `
      <div class="sinav">
        <div>
          <h4>${escapeHtml(loc.trainingTitle)}</h4>
          ${buildStats(loc.training)}
        </div>
        <div>
          <h4>${escapeHtml(e.title)}</h4>
          <table>
            <thead><tr><td></td><th scope="col"><i class="renk biz"></i>${escapeHtml(e.names[0])}</th><th scope="col"><i class="renk"></i>${escapeHtml(e.names[1])}</th></tr></thead>
            <tbody>
              <tr class="ana"><th scope="row">${escapeHtml(e.barLabel)}</th>${bar(e.bars[0], 'biz')}${bar(e.bars[1], '')}</tr>
              ${e.rows.map((r) => `<tr><th scope="row">${escapeHtml(r[0])}</th><td>${escapeHtml(r[1])}</td><td>${escapeHtml(r[2])}</td></tr>`).join('')}
            </tbody>
          </table>
          <p class="sinav-not">${escapeHtml(e.note)} <a href="${resolveAsset(p.livePath)}" target="_blank" rel="noopener noreferrer">${escapeHtml(e.link)}</a></p>
        </div>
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

    // En çok emek verilenler geniş. Kalanlar tek sayıda kalırsa ilki de genişler, yanında boşluk olmaz.
    const small = list.filter((p) => !p.wide);
    const isWide = (p) => p.wide || (small.length % 2 === 1 && p === small[0]);

    grid.innerHTML = list
      .map((p) => {
        const loc = p[lang];
        const wide = isWide(p);
        const liveBtn = !p.livePath
          ? ''
          : p.isInternalLink
            ? `<a href="${KOK + p.livePath}" class="btn btn-primary btn-sm">${escapeHtml(loc.liveLabel)}</a>`
            : `<a href="${resolveAsset(p.livePath)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">${escapeHtml(loc.liveLabel)}</a>`;
        const highlights = wide && loc.highlights.length
          ? `<ul class="project-highlights">${loc.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}</ul>`
          : '';

        return `
          <article class="project-card${wide ? ' genis' : ''}">
            ${buildProjectMedia(p)}
            <div class="project-content">
              <div class="project-head">
                <h3 class="project-title">${escapeHtml(loc.title)}</h3>
                <span class="badge-status ${statusClass(p.statusType)}">${escapeHtml(loc.status)}</span>
              </div>
              <p class="project-category">${escapeHtml(loc.category)}</p>
              <p class="project-lead">${escapeHtml(loc.lead)}</p>
              <p class="project-desc">${escapeHtml(loc.desc)}</p>
              ${highlights}${buildStats(loc.stats)}
              <p class="project-stack">${escapeHtml(getStack(p).join(', '))}</p>
              <div class="project-actions">
                ${liveBtn}
                <button type="button" class="btn btn-secondary btn-sm" data-open-project="${p.id}">${escapeHtml(t.caseStudyBtn)}</button>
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
            <span class="timeline-period">${escapeHtml(item.period)}</span>
            <div>
              <strong class="timeline-org">${escapeHtml(item.org)}</strong>
              <div class="timeline-role">${escapeHtml(item.role)}</div>
              <ul class="timeline-points">
                ${item.points.map((pt) => `<li>${escapeHtml(pt)}</li>`).join('')}
              </ul>
            </div>
          </article>`
        )
        .join('');
    }

    const certEl = document.getElementById('certList');
    if (certEl) {
      certEl.innerHTML = D.sertifikalar[lang]
        .map((c) => `<li><strong>${escapeHtml(c.ad)}</strong><span>${escapeHtml(c.bilgi)}</span><span class="cert-tarih">${escapeHtml(c.tarih)}</span></li>`)
        .join('');
    }

    if (skillsEl) {
      skillsEl.innerHTML = D.skills[lang]
        .map(
          (grp) => `
          <div class="skill-group">
            <h4 class="skill-group-title">${escapeHtml(grp.group)}</h4>
            <p class="skill-list">${escapeHtml(grp.items.join(', '))}</p>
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
            <span class="badge-status ${statusClass(item.statusType)}">${escapeHtml(loc.status)}</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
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
              <h3>${escapeHtml(loc.title)}</h3>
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
        ? `<ol class="pm-steps">
            ${loc.steps
              .map((st) => `<li><strong>${escapeHtml(st[0])}</strong><p>${escapeHtml(st[1])}</p></li>`)
              .join('')}
          </ol>`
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
      ${loc.exam ? buildExam(p) : buildStats(loc.stats)}
      ${caseHtml}
      ${stepsHtml}
      ${nextHtml}`;

    const actions = [];
    if (p.livePath && !p.isInternalLink) {
      actions.push(`
        <a href="${resolveAsset(p.livePath)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">
          ${escapeHtml(loc.liveLabel || t.detailLabel)}
        </a>`);
    }
    if (p.repoUrl) {
      actions.push(`
        <a href="${p.repoUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">
          ${escapeHtml(t.modalOpenRepo)}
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
    // Virgülden sonra gelen metin küçük harfle başlasın; MEB, IT gibi kısaltmalar kalsın
    const kucuk = (x) => (/^[A-ZÇĞİÖŞÜ]{2}/.test(x) ? x : x.charAt(0).toLocaleLowerCase(lang) + x.slice(1));

    return `
      <div class="cv-sheet-head">
        <div>
          <h1>Baran Kaplan</h1>
          <div class="cv-sheet-role">${escapeHtml(meta.role)}</div>
        </div>
        <div class="cv-sheet-contacts">
          <span>${escapeHtml(meta.location)}</span>
          <a href="mailto:barankaplan1233@gmail.com">barankaplan1233@gmail.com</a>
          <a href="https://barankaplan35.github.io/">barankaplan35.github.io</a>
          <a href="https://github.com/BaranKaplan35">github.com/BaranKaplan35</a>
          <a href="https://www.linkedin.com/in/baran-kaplan-b8147544a/">linkedin.com/in/baran-kaplan-b8147544a</a>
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
                <div><strong>${escapeHtml(e.org)}</strong>, ${escapeHtml(kucuk(e.role))}</div>
                <span>${escapeHtml(e.period)}</span>
              </div>
              ${e.cvSade ? '' : `<ul>
                ${e.points.map((pt) => `<li>${escapeHtml(pt)}</li>`).join('')}
              </ul>`}
            </div>`
          )
          .join('')}
      </section>

      <section class="cv-sheet-sec">
        <h2>${escapeHtml(meta.certTitle)}</h2>
        <div class="cv-sheet-certs">
          ${D.sertifikalar[lang]
            .map((c) => `<div class="cv-sheet-row"><div><strong>${escapeHtml(c.ad)}</strong>, ${escapeHtml(kucuk(c.bilgi))}</div><span>${escapeHtml(c.tarih)}</span></div>`)
            .join('')}
        </div>
      </section>

      <section class="cv-sheet-sec">
        <h2>${escapeHtml(meta.projTitle)}</h2>
        <div class="cv-sheet-projects">
          ${keyProjects
            .map((p) => {
              const loc = p[lang];
              return `
                <div class="cv-sheet-proj">
                  <strong>${escapeHtml(loc.title)}, ${escapeHtml(/^(Android|AI|Windows)/.test(loc.category) ? loc.category : loc.category.charAt(0).toLocaleLowerCase(lang) + loc.category.slice(1))}</strong>
                  <p>${escapeHtml(loc.cvLead || loc.lead)} (${escapeHtml(getStack(p).slice(0, 4).join(', '))})</p>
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
          <div><strong>${escapeHtml(meta.dilAd)}:</strong> ${escapeHtml(meta.dil)}</div>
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
    if (metaTheme) metaTheme.setAttribute('content', next === 'dark' ? '#10171A' : '#FFFFFF');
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
    renderFilters();
    renderHome();
    renderFeatured();
    renderTimelineAndSkills();
    renderArchive();
    renderGames();
    renderPrinciples();
    renderCvSheet();
  }

  // Eski tek sayfalık sitenin bağlantıları (#deneyim gibi) yeni sayfalara gitsin
  function redirectOldAnchors() {
    if (SAYFA !== 'ana') return false;
    const yeni = {
      '#projeler': 'projeler/',
      '#diger': 'projeler/#diger',
      '#hakkimda': 'hakkimda/',
      '#deneyim': 'hakkimda/#deneyim',
      '#kaptoriX-panel': 'kaptorix/'
    }[location.hash];
    if (yeni) location.replace(yeni);
    return !!yeni;
  }

  function checkDeepLink() {
    const m = location.hash.match(/^#\/p\/([a-z0-9_-]+)$/i);
    if (m) openProject(m[1].toLowerCase());
  }

  function init() {
    if (redirectOldAnchors()) return;
    renderAll();
    if (window.KaptorixUI) window.KaptorixUI.init();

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
        // PDF'ler hazır durur (cv/). CV metni değişince yeniden üretilmeli.
        const a = document.createElement('a');
        a.href = `${KOK}cv/Baran-Kaplan-CV${lang === 'en' ? '-EN' : ''}.pdf?v=5`;
        a.download = lang === 'en' ? 'Baran-Kaplan-CV-EN.pdf' : 'Baran-Kaplan-CV.pdf';
        document.body.append(a);
        a.click();
        a.remove();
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
