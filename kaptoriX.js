/* KAPTORIX: sitedeki sohbet. Canlı cevaplar Cloudflare Worker üzerinden gelir, bağlantı yoksa kısa yerel cevaplar kullanılır. */

(function () {
  const ENDPOINT = 'https://baran-ai.barankaplan1233.workers.dev';

  let state = 'idle'; // idle | thinking | speaking
  let history = [];
  const liveHost = location.hostname === 'barankaplan35.github.io';
  let offlineMode = !liveHost;
  let busy = false;
  let rafId = null;

  function currentLang() {
    return document.documentElement.getAttribute('lang') === 'en' ? 'en' : 'tr';
  }

  /* ------------------------------------------------------------------------
     Crisp High-DPI Orbital Canvas Animation
     ------------------------------------------------------------------------ */
  function initOrb() {
    const canvas = document.getElementById('kxOrb');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let t = 0;

    function draw() {
      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h / 2;
      ctx.clearRect(0, 0, w, h);

      const speed = state === 'thinking' ? 0.095 : state === 'speaking' ? 0.055 : 0.022;
      if (!reduced) t += speed;

      const coreColor =
        state === 'thinking' ? '#F0B45A' : state === 'speaking' ? '#3CD08C' : '#E66F35';

      // Subtle glow
      const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, 24);
      grad.addColorStop(0, coreColor + '55');
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, 24, 0, Math.PI * 2);
      ctx.fill();

      // Three crisp inclined orbits
      const tilts = [0.35, 1.4, 2.45];
      tilts.forEach((angle, idx) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(angle + t * (idx % 2 === 0 ? 0.35 : -0.25));
        ctx.strokeStyle = 'rgba(242, 244, 248, 0.28)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(0, 0, 21, 8.5, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Electron dot
        const ex = Math.cos(t * 1.4 + idx * 2.1) * 21;
        const ey = Math.sin(t * 1.4 + idx * 2.1) * 8.5;
        ctx.fillStyle = coreColor;
        ctx.beginPath();
        ctx.arc(ex, ey, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Core nucleus
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(cx, cy, 4.2, 0, Math.PI * 2);
      ctx.fill();

      if (!reduced) {
        rafId = requestAnimationFrame(draw);
      }
    }

    if (rafId) cancelAnimationFrame(rafId);
    draw();
  }

  /* ------------------------------------------------------------------------
     Prompt Construction for Live Cloudflare Worker
     ------------------------------------------------------------------------ */
  function buildPrompt(question, lang) {
    const D = window.PORTFOLIO_DATA;
    const en = lang === 'en';
    const allProjects = [...D.featured, ...D.archive]
      .map((p) => {
        const loc = p[lang];
        const stackList = en && p.stackEn ? p.stackEn : p.stack;
        return [
          `- ${p.id} | ${loc.title} | ${loc.category || loc.kind}`,
          `${en ? 'status' : 'durum'}: ${loc.status}`,
          loc.desc || loc.summary,
          loc.solution,
          `${en ? 'role' : 'rolü'}: ${loc.role}`,
          `${en ? 'stack' : 'teknoloji'}: ${stackList.join(', ')}`
        ]
          .filter(Boolean)
          .join(' | ');
      })
      .join('\n');

    const games = D.games.map((g) => `${g[lang].title}: ${g[lang].desc}`).join('\n');

    // The last entry is the question itself, it is added separately below.
    const recent = history
      .slice(0, -1)
      .slice(-6)
      .map((h) => `${h.role === 'user' ? (en ? 'Visitor' : 'Ziyaretçi') : 'KAPTORIX'}: ${h.text}`)
      .join('\n');

    if (en) {
      return [
        'You are KAPTORIX, the assistant Baran Kaplan built himself. You are chatting with a visitor on his website.',
        'What you know (use only this, never invent anything):\n' +
          '- Baran is a 12th-grade IT student at a technical high school in İzmir and an intern at Aliağa Robotik.\n' +
          '- At the internship he packed 77 lessons (40 GB) into an app that works without internet, in active use on 24 computers there. He is building Yarışma Merkezi, and started Devre Doktoru there.\n' +
          '- He founded the game studio Raintiger Studio in December 2026. His Android app Güzel İşim is out and he is making three games.\n' +
          '- Training: in July and August 2025 he completed a 288-hour web design course (HTML, CSS), certified by the Ministry of National Education. In December 2026 he completed online courses with certificates in AI Ethics (exam score 100) and Game Marketing Basics.\n' +
          '- He graduates in June 2027. After school he wants to work in a good software or AI team.\n' +
          '- English: he rates his reading and listening B1-B2, speaking intermediate.\n' +
          '- His standout, technically strongest work: Küçük Okur (an AI model he trained himself), Ders Kütüphanesi in use on 24 computers, Güzel İşim, Devre Doktoru in hardware, and KAPTORIX.\n' +
          '- Contact: raintigerstudio@gmail.com, GitHub: github.com/BaranKaplan35',
        'Games:\n' + games,
        'Projects:\n' + allProjects,
        'Rules:\n' +
          '- Answer what was actually written. If it is a greeting or small talk, reply briefly and warmly in one or two sentences and ask what they would like to know. Do not introduce Baran unless asked.\n' +
          '- Talk naturally and warmly, like a person. No advertising language, no big adjectives, no praise.\n' +
          '- The KAPTORIX project is you, say “I” when you talk about it (“I have 32 tools”).\n' +
          '- Refer to Baran in the third person. 1 to 3 sentences, 55 words at most.\n' +
          '- For questions about his projects, skills, internship or fit for a job (strongest, best, differences, which one), pick from the facts above and answer clearly.\n' +
          '- Never state or guess personal things that are not written above: Baran’s tastes, favourite team, family, age, feelings, what he struggled with, release dates, prices. If asked, plainly say you do not know and that Baran can be asked by email.\n' +
          '- If the topic is unrelated, answer kindly in one sentence and return to what you can help with.\n' +
          '- Do not repeat sentences you already used in the conversation. No markdown, no emojis.',
        recent ? 'Conversation so far:\n' + recent : '',
        'Visitor: ' + question,
        'After the answer, on separate lines, add these. Leave out KART when no project is relevant:\n' +
          '[[KART: up to 2 relevant project ids, comma separated]]\n' +
          '[[SOR: 2 short follow-up questions the visitor could ask, separated by |]]'
      ]
        .filter(Boolean)
        .join('\n\n');
    }

    return [
      'Sen KAPTORIX’sin, Baran Kaplan’ın kendi geliştirdiği asistan. Şu an onun web sitesinde bir ziyaretçiyle sohbet ediyorsun.',
      'Bildiklerin (yalnızca bunları kullan, uydurma):\n' +
        '- Baran, İzmir’de teknik lisede bilişim okuyor, 12. sınıf. Stajını Aliağa Robotik’te yapıyor.\n' +
        '- Stajda 77 dersi (40 GB) internetsiz çalışan bir uygulamada topladı, uygulama kurumda 24 bilgisayarda aktif kullanılıyor. Yarışma Merkezi’ni geliştiriyor, Devre Doktoru fikri de orada doğdu.\n' +
        '- Aralık 2026’da Raintiger Studio adında bir oyun stüdyosu kurdu. Android uygulaması Güzel İşim yayında, üç oyun geliştiriyor.\n' +
        '- Eğitimleri: Temmuz ve Ağustos 2025’te 288 saatlik, MEB belgeli web tasarımı kursunu (HTML, CSS) bitirdi. Aralık 2026’da çevrimiçi eğitimle Yapay Zekâ Etiği (sınav puanı 100) ve Oyun Pazarlama Temelleri sertifikalarını aldı.\n' +
        '- Haziran 2027’de mezun olacak. Okul bitince iyi bir yazılım ya da yapay zekâ ekibinde çalışmak istiyor.\n' +
        '- İngilizcesi: kendi değerlendirmesiyle okuma ve anlama B1-B2, konuşma orta seviye.\n' +
        '- Öne çıkan, teknik olarak en güçlü işleri: Küçük Okur (kendi eğittiği yapay zekâ modeli), 24 bilgisayarda kullanılan Ders Kütüphanesi, Güzel İşim, donanımda Devre Doktoru, bir de KAPTORIX.\n' +
        '- İletişim: raintigerstudio@gmail.com, GitHub: github.com/BaranKaplan35',
      'Oyunları:\n' + games,
      'Projeleri:\n' + allProjects,
      'Kurallar:\n' +
        '- Yazılana cevap ver. Selam ya da hâl hatır sorusuysa bir iki cümleyle kısa ve sıcak karşılık ver (selama “Selam” ya da “Merhaba” de), neyi merak ettiğini sor. Sorulmadıkça Baran’ı tanıtma.\n' +
        '- Doğal ve sıcak konuş, bir insan gibi. Reklam dili, büyük sıfatlar ve övgü kullanma.\n' +
        '- KAPTORIX projesi sensin, ondan bahsederken “ben” de (“32 aracım var” gibi).\n' +
        '- Baran’dan üçüncü şahıs olarak bahset. 1-3 cümle, en fazla 55 kelime.\n' +
        '- Projeleri, becerileri, stajı ve işe uygunluğu sorulursa (en güçlüsü, en iyisi, farkı, hangisi) yukarıdaki bilgilerden seçip net cevap ver.\n' +
        '- Yukarıda yazmayan kişisel bir şeyi söyleme ve tahmin yürütme: Baran’ın zevkleri, takımı, ailesi, yaşı, hisleri, nerede zorlandığı, çıkış tarihleri, fiyatlar. Bunlar sorulursa açıkça “bunu bilmiyorum” de, istersen Baran’a e-postayla sorulabileceğini ekle.\n' +
        '- Konu alakasızsa bir cümleyle nazikçe karşılık verip yardımcı olabileceğin konuya dön.\n' +
        '- Sohbette daha önce kurduğun cümleleri tekrarlama. Markdown ve emoji kullanma.',
      recent ? 'Şimdiye kadarki konuşma:\n' + recent : '',
      'Ziyaretçi: ' + question,
      'Cevabın bitince ayrı satırlarda şunları ekle. İlgili proje yoksa KART satırını yazma:\n' +
        '[[KART: ilgili proje kimlikleri, virgülle, en fazla 2]]\n' +
        '[[SOR: ziyaretçinin sorabileceği 2 kısa takip sorusu, | ile ayrılmış]]'
    ]
      .filter(Boolean)
      .join('\n\n');
  }

  /* ------------------------------------------------------------------------
     Streaming Worker Call
     ------------------------------------------------------------------------ */
  async function streamFromWorker(promptText, onChunk) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 22000);

    try {
      const res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input: promptText, stream: true }),
        signal: controller.signal
      });

      if (!res.ok || !res.body) {
        const err = new Error('upstream_' + res.status);
        err.status = res.status;
        throw err;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let full = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        full += decoder.decode(value, { stream: true });
        onChunk(full);
      }

      full += decoder.decode();
      if (!full.trim()) throw new Error('empty');
      return full;
    } finally {
      clearTimeout(timer);
    }
  }

  /* ------------------------------------------------------------------------
     Smart Bilingual Local Fallback
     ------------------------------------------------------------------------ */
  function localAnswer(q, lang) {
    const s = q.toLowerCase();
    const isEn = lang === 'en';

    if (/^\s*(selam|slm|merhaba|mrb|hey|hi\b|hello|günaydın|iyi (günler|akşamlar)|naber|nasılsın)/.test(s)) {
      return isEn
        ? 'Hello! I am KAPTORIX, the assistant Baran built. What would you like to know? [[SOR: What is his strongest project? | What did he do during his internship?]]'
        : 'Merhaba! Ben KAPTORIX, Baran’ın geliştirdiği asistan. Neyi merak ediyorsun? [[SOR: En güçlü projesi hangisi? | Stajda ne yaptı?]]';
    }

    if (s.includes('staj') || s.includes('aliağa') || s.includes('aliaga') || s.includes('intern') || s.includes('robotik')) {
      return isEn
        ? 'At Aliağa Robotik, Baran put 77 lessons (40 GB) into one app that works offline. It is in active use on 24 computers there. He is also building Yarışma Merkezi and designed Devre Doktoru. [[KART: ders, yarisma]] [[SOR: How does Devre Doktoru work? | What technologies does he use?]]'
        : 'Baran, Aliağa Robotik’te 77 dersi (40 GB) internetsiz çalışan tek uygulamada topladı. Uygulama orada 24 bilgisayarda aktif kullanılıyor. Yarışma Merkezi’ni geliştiriyor, Devre Doktoru’nu da orada tasarladı. [[KART: ders, yarisma]] [[SOR: Devre Doktoru nasıl çalışıyor? | Hangi teknolojileri kullanıyor?]]';
    }

    if (s.includes('okur') || s.includes('güzel') || s.includes('guzel') || s.includes('android') || s.includes('nlp') || s.includes('model')) {
      return isEn
        ? 'Küçük Okur is a 100 KB model Baran trained himself. It reads a job ad and pulls out the requirements, offline. The Android app Güzel İşim uses it to find the ads that fit you, on the phone itself. [[KART: okur, guzelisim]] [[SOR: How was Küçük Okur trained? | What did he do at his internship?]]'
        : 'Küçük Okur, Baran’ın kendi eğittiği 100 KB’lık bir model. İş ilanını okuyup şartlarını internetsiz çıkarıyor. Android uygulaması Güzel İşim de bununla sana uygun ilanları telefonun içinde buluyor. [[KART: okur, guzelisim]] [[SOR: Küçük Okur nasıl eğitildi? | Stajında neler yaptı?]]';
    }

    if (s.includes('teknoloji') || s.includes('dil') || s.includes('stack') || s.includes('skill') || s.includes('yetkin')) {
      return isEn
        ? 'Baran actively builds with Python, JavaScript, C++, Java (Android), HTML/CSS, and GDScript. On the AI and hardware side he works with scikit-learn, Gemini Live API, Playwright, GitHub Actions, Three.js, Arduino UNO, and ESP32. [[KART: okur, kaptorix]] [[SOR: What is his strongest project? | How can I contact Baran?]]'
        : 'Baran aktif olarak Python, JavaScript, C++, Java (Android), HTML/CSS ve GDScript ile geliştirme yapıyor. Yapay zekâ ve donanım tarafında scikit-learn, Gemini Live API, Playwright, GitHub Actions, Three.js, Arduino UNO ve ESP32 kullanıyor. [[KART: okur, kaptorix]] [[SOR: En güçlü projesi hangisi? | Baran’a nasıl ulaşabilirim?]]';
    }

    if (s.includes('donanım') || s.includes('arduino') || s.includes('esp') || s.includes('devre') || s.includes('hardware')) {
      return isEn
        ? 'On the hardware side, Baran designed Devre Doktoru, an Arduino UNO smart breadboard that diagnoses wiring faults without an external schematic, alongside Nabız (Web Serial controller & diagnostics) and the ESP32 + MPU6050 gesture system Ağ Atıcı. [[KART: devre, nabiz]] [[SOR: Tell me about Küçük Okur | What is Raintiger Studio?]]'
        : 'Donanım tarafında dışarıdan şema istemeden devre hatasını bulan Arduino UNO tabanlı Devre Doktoru’nu tasarladı. Ayrıca ESP32/UNO için telefon kumandası ve teşhis aracı Nabız ile hareket algılamalı Ağ Atıcı üzerinde çalışıyor. [[KART: devre, nabiz]] [[SOR: Küçük Okur nedir? | Raintiger Studio’da neler yapıyor?]]';
    }

    if (s.includes('kaptorix') || s.includes('asistan') || s.includes('ses') || s.includes('voice')) {
      return isEn
        ? 'KAPTORIX is Baran’s custom voice-controlled desktop assistant built with Python and Gemini Live API. It selects across 32 tools for calendar, screen analysis, reminders, and smart plugs, and stays reachable remotely via PWA, Telegram, and Tailscale. [[KART: kaptorix, arena]] [[SOR: What did he build at Aliağa Robotik? | What is his tech stack?]]'
        : 'KAPTORIX, Baran’ın Python ve Gemini Live API ile baştan kurduğu 32 araçlı sesli masaüstü asistanı. Takvim, ekran analizi, hatırlatıcı ve akıllı priz yönetebiliyor; PWA, Telegram ve Tailscale ile dışarıdan da erişilebiliyor. [[KART: kaptorix, arena]] [[SOR: Aliağa Robotik stajında ne yaptı? | Hangi teknolojileri kullanıyor?]]';
    }

    if (s.includes('iletişim') || s.includes('mail') || s.includes('contact') || s.includes('ulaş')) {
      return isEn
        ? 'You can reach Baran directly at raintigerstudio@gmail.com or connect via LinkedIn and GitHub in the contact section below. You can also save his one-page A4 CV directly as a PDF from the top bar. [[SOR: What is his strongest project? | What did he do at Aliağa Robotik?]]'
        : 'Baran’a doğrudan raintigerstudio@gmail.com adresinden, LinkedIn veya GitHub üzerinden ulaşabilirsiniz. Ayrıca üst menüdeki CV / PDF butonundan tek sayfalık A4 özgeçmişini hemen indirebilirsiniz. [[SOR: En güçlü teknik projesi hangisi? | Stajında neler yaptı?]]';
    }

    if (/en güçlü|en iyi|öne çıkan|projeleri|kimdir|kim bu|hakkında|strongest|best|projects|who is|about/.test(s)) {
      return isEn
        ? 'Baran is a 12th-grade IT student in İzmir and an intern at Aliağa Robotik. His standout projects are Küçük Okur, an AI model he trained himself, Ders Kütüphanesi, in use on 24 computers, and the Android app Güzel İşim. [[KART: okur, ders]] [[SOR: What did he do during his internship? | What technologies does he use?]]'
        : 'Baran, İzmir’de bilişim okuyan bir 12. sınıf öğrencisi, stajını Aliağa Robotik’te yapıyor. Öne çıkan işleri kendi eğittiği yapay zekâ modeli Küçük Okur, 24 bilgisayarda kullanılan Ders Kütüphanesi ve Android uygulaması Güzel İşim. [[KART: okur, ders]] [[SOR: Stajda ne yaptı? | Hangi teknolojileri kullanıyor?]]';
    }

    return isEn
      ? 'I could not reach the live assistant just now, so I cannot answer that one. Please try again in a moment, or ask about his projects, internship or tech stack. [[SOR: What is his strongest project? | What technologies does he use?]]'
      : 'Şu an canlı bağlantıyı kuramadım, bu soruya cevap veremiyorum. Birazdan tekrar deneyebilir ya da projelerini, stajını ve kullandığı teknolojileri sorabilirsin. [[SOR: Stajda ne yaptı? | Hangi teknolojileri kullanıyor?]]';
  }

  /* ------------------------------------------------------------------------
     Tag Parsing ([[KART: ...]] and [[SOR: ...]])
     ------------------------------------------------------------------------ */
  function parseTags(raw) {
    let cards = [];
    let followups = [];

    const kartMatch = raw.match(/\[\[KART:\s*([^\]]+)\]\]/i);
    if (kartMatch) {
      cards = kartMatch[1]
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean)
        .slice(0, 2);
    }

    const sorMatch = raw.match(/\[\[SOR:\s*([^\]]+)\]\]/i);
    if (sorMatch) {
      followups = sorMatch[1]
        .split('|')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 2);
    }

    const clean = raw
      .replace(/\[\[KART:[^\]]*\]\]/gi, '')
      .replace(/\[\[SOR:[^\]]*\]\]/gi, '')
      .replace(/\[\[(KART|SOR)?[^\]]*$/i, '')
      .trim();

    return { clean, cards, followups };
  }

  /* ------------------------------------------------------------------------
     DOM Rendering
     ------------------------------------------------------------------------ */
  function setStatus(key) {
    const el = document.getElementById('kxStatus');
    const lang = currentLang();
    if (!el) return;
    el.textContent = window.PORTFOLIO_DATA.ui[lang][key] || '';
  }

  function scrollMessages() {
    const list = document.getElementById('kxMessages');
    if (list) list.scrollTop = list.scrollHeight;
  }

  function appendUserMessage(text) {
    const list = document.getElementById('kxMessages');
    if (!list) return;
    const div = document.createElement('div');
    div.className = 'kx-msg kx-msg-user';
    div.textContent = text;
    list.appendChild(div);
    scrollMessages();
  }

  function createBotContainer() {
    const list = document.getElementById('kxMessages');
    const wrap = document.createElement('div');
    wrap.className = 'kx-msg kx-msg-bot';
    const bubble = document.createElement('div');
    bubble.className = 'kx-bubble';
    bubble.textContent = '…';
    wrap.appendChild(bubble);
    list.appendChild(wrap);
    scrollMessages();
    return { wrap, bubble };
  }

  function renderExtras(wrap, cards, followups) {
    const lang = currentLang();
    const D = window.PORTFOLIO_DATA;
    const all = [...D.featured, ...D.archive];

    if (cards.length) {
      const cardRow = document.createElement('div');
      cardRow.className = 'kx-cards';
      cards.forEach((id) => {
        const item = all.find((p) => p.id === id);
        if (!item) return;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'kx-card-link';
        btn.textContent = item[lang].title + ' →';
        btn.addEventListener('click', () => {
          if (window.BKApp && typeof window.BKApp.openProject === 'function') {
            window.BKApp.openProject(id);
          }
        });
        cardRow.appendChild(btn);
      });
      if (cardRow.children.length) wrap.appendChild(cardRow);
    }

    if (followups.length) {
      const fRow = document.createElement('div');
      fRow.className = 'kx-followups';
      followups.forEach((q) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'kx-followup-btn';
        btn.textContent = q;
        btn.addEventListener('click', () => ask(q));
        fRow.appendChild(btn);
      });
      wrap.appendChild(fRow);
    }

    scrollMessages();
  }

  async function simulateStream(fullText, onUpdate) {
    const words = fullText.split(' ');
    let acc = '';
    for (let i = 0; i < words.length; i++) {
      acc += (i ? ' ' : '') + words[i];
      onUpdate(acc);
      await new Promise((r) => setTimeout(r, 18));
    }
  }

  async function ask(question) {
    const q = (question || '').trim();
    if (!q || busy) return;

    busy = true;
    state = 'thinking';
    setStatus('kxStatusThinking');
    const lang = currentLang();

    appendUserMessage(q);
    history.push({ role: 'user', text: q });

    const { wrap, bubble } = createBotContainer();
    let rawReply = '';

    try {
      if (!liveHost) throw new Error('offline');
      const promptText = buildPrompt(q, lang);
      const onPartial = (partial) => {
        state = 'speaking';
        const parsed = parseTags(partial);
        if (parsed.clean) bubble.textContent = parsed.clean;
        scrollMessages();
      };
      // Cevap bazen yarıda kesiliyor: cümle bitmemişse bir kez daha iste
      const isCut = (raw) => !/[.!?…”"’')]$/.test(parseTags(raw).clean);
      try {
        rawReply = await streamFromWorker(promptText, onPartial);
        if (isCut(rawReply)) throw new Error('cut');
      } catch (firstErr) {
        // One short retry; the next question always tries the live assistant again.
        state = 'thinking';
        bubble.textContent = '…';
        await new Promise((r) => setTimeout(r, 1800));
        rawReply = await streamFromWorker(promptText, onPartial);
        if (isCut(rawReply)) {
          const full = parseTags(rawReply).clean.match(/^[\s\S]*[.!?…]/);
          if (!full) throw new Error('cut');
          rawReply = full[0];
        }
      }
      offlineMode = false;
    } catch (err) {
      offlineMode = true;
      state = 'speaking';
      rawReply = localAnswer(q, lang);
      const parsedLocal = parseTags(rawReply);
      await simulateStream(parsedLocal.clean, (txt) => {
        bubble.textContent = txt;
        scrollMessages();
      });
    }

    const finalParsed = parseTags(rawReply);
    bubble.textContent = finalParsed.clean;
    renderExtras(wrap, finalParsed.cards, finalParsed.followups);
    history.push({ role: 'assistant', text: finalParsed.clean });

    state = 'idle';
    setStatus(offlineMode ? 'kxStatusOffline' : 'kxStatusReady');
    busy = false;
  }

  function resetChat() {
    history = [];
    const list = document.getElementById('kxMessages');
    if (!list) return;
    list.innerHTML = '';
    const lang = currentLang();
    const { bubble } = createBotContainer();
    bubble.textContent = window.PORTFOLIO_DATA.ui[lang].kxGreeting;
    setStatus(offlineMode ? 'kxStatusOffline' : 'kxStatusReady');
  }

  function renderPresets() {
    const container = document.getElementById('kxPresets');
    if (!container) return;
    const lang = currentLang();
    const presets = window.PORTFOLIO_DATA.ui[lang].kxPresets;
    container.innerHTML = '';
    presets.forEach((q) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'kx-preset-btn';
      btn.innerHTML =
        '<span></span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>';
      btn.querySelector('span').textContent = q;
      btn.addEventListener('click', () => ask(q));
      container.appendChild(btn);
    });
  }

  function init() {
    initOrb();
    renderPresets();
    resetChat();

    const form = document.getElementById('kxForm');
    const input = document.getElementById('kxInput');
    const resetBtn = document.getElementById('kxReset');

    if (form && input) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const val = input.value.trim();
        if (!val) return;
        input.value = '';
        ask(val);
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', resetChat);
    }
  }

  window.KaptorixUI = {
    init,
    onLanguageChange() {
      renderPresets();
      if (history.length === 0) resetChat();
      else setStatus(offlineMode ? 'kxStatusOffline' : 'kxStatusReady');
    }
  };
})();
