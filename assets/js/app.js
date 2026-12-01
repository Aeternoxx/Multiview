/* ═══════════════════════════════════════════════════════════════════
   MultiView — interactions de la page de présentation
   Aucune dépendance : Vanilla JS, dégradation douce si une API manque.
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── Thème clair / sombre, mémorisé ───────────────────────────── */
  const btnTheme = $('#btn-theme');
  if (btnTheme) {
    const sync = () => btnTheme.setAttribute('aria-pressed', String(document.documentElement.dataset.theme === 'light'));
    sync();
    btnTheme.addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem('multiview:theme', next); } catch (e) { /* stockage indisponible */ }
      sync();
    });
  }

  /* ── Menu mobile ──────────────────────────────────────────────── */
  const burger = $('#btn-burger');
  const nav = $('#site-nav');
  if (burger && nav) {
    const close = () => { nav.classList.remove('is-open'); burger.setAttribute('aria-expanded', 'false'); };
    burger.addEventListener('click', () => {
      const open = nav.classList.toggle('is-open');
      burger.setAttribute('aria-expanded', String(open));
    });
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) close(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  }

  /* ── En-tête collant + barre de progression ───────────────────── */
  const header = $('#header');
  const bar = $('#scroll-bar');
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (header) header.classList.toggle('is-stuck', y > 8);
      if (bar) bar.style.width = (max > 0 ? (y / max) * 100 : 0) + '%';
      ticking = false;
    });
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ── Révélations à l'entrée dans le viewport ──────────────────── */
  const reveals = $$('.reveal');
  if ('IntersectionObserver' in window && !reduced) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) { entry.target.classList.add('is-in'); io.unobserve(entry.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-in'));
  }

  /* ── Lien de navigation correspondant à la section visible ─────── */
  const links = $$('.site-nav a[href^="#"]');
  const sections = links.map((a) => $(a.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window && sections.length) {
    const spy = new IntersectionObserver((entries) => {
      const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!visible) return;
      links.forEach((a) => a.classList.toggle('is-current', a.getAttribute('href') === '#' + visible.target.id));
    }, { rootMargin: '-45% 0px -45% 0px', threshold: [0, 0.25, 0.6] });
    sections.forEach((s) => spy.observe(s));
  }

  /* ── Toast + bouton copier ────────────────────────────────────── */
  const toast = $('#toast');
  let toastTimer = null;
  const say = (msg) => {
    if (!toast) return;
    toast.textContent = msg;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, 1800);
  };

  $$('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const src = $(btn.dataset.copy);
      if (!src) return;
      const text = src.textContent.trim();
      try {
        await navigator.clipboard.writeText(text);
      } catch (e) {
        const ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); } catch (err) { /* copie refusée */ }
        ta.remove();
      }
      btn.classList.add('is-done');
      setTimeout(() => btn.classList.remove('is-done'), 1400);
      say('Copié dans le presse-papiers');
    });
  });

  /* ── Onglets des préréglages d'encodeur ───────────────────────── */
  const tabs = $$('.tabs [role="tab"]');
  if (tabs.length) {
    const select = (tab) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        const panel = $('#' + t.getAttribute('aria-controls'));
        if (panel) panel.hidden = !on;
      });
    };
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => select(tab));
      tab.addEventListener('keydown', (e) => {
        const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!dir) return;
        e.preventDefault();
        const next = tabs[(i + dir + tabs.length) % tabs.length];
        select(next); next.focus();
      });
    });
  }

  /* ── Accordéon FAQ : un seul volet ouvert ─────────────────────── */
  const accItems = $$('#acc details');
  accItems.forEach((d) => {
    d.addEventListener('toggle', () => {
      if (!d.open) return;
      accItems.filter((o) => o !== d && o.open).forEach((o) => { o.open = false; });
    });
  });

  /* ── Carrousel de captures + visionneuse ───────────────────────────
     Deux captures (grille Live, puis bibliothèque). Sans JavaScript, la piste
     n'est pas armée : les images restent empilées et la barre de contrôle
     cachée. */
  const shots = $('#shots');
  const lightbox = $('#lightbox');
  if (shots && lightbox) {
    const fig = shots.closest('.shot') || shots;
    const track = $('#shots-track');
    const items = $$('.shots-item', shots);
    const dots = $$('.shot-dot', fig);
    const count = $('#shots-count');
    const lbImg = $('#lightbox-img');
    const lbCount = $('#lightbox-count');
    const total = items.length;
    let index = 0;
    let timer = null;
    let userTakesOver = false;
    let lastFocus = null;

    const paint = () => {
      track.style.translate = (-index * 100) + '%';
      dots.forEach((d, i) => {
        d.classList.toggle('is-on', i === index);
        d.setAttribute('aria-pressed', String(i === index));
      });
      items.forEach((it, i) => {
        if ('inert' in it) it.inert = i !== index;
        $$('button', it).forEach((b) => { b.tabIndex = i === index ? 0 : -1; });
      });
      const label = (index + 1) + ' sur ' + total;
      if (count) count.textContent = label;
      if (lbCount) lbCount.textContent = label;
    };

    const stop = () => { if (timer !== null) { clearInterval(timer); timer = null; } };
    const start = () => {
      if (total < 2 || reduced || userTakesOver || timer !== null || !lightbox.hidden) return;
      timer = setInterval(() => { index = (index + 1) % total; paint(); }, 7000);
    };
    const yield_ = () => { userTakesOver = true; stop(); };
    const go = (i) => { index = (i + total) % total; paint(); };

    const imgOf = (i) => $('img', items[(i + total) % total]);
    const showInLightbox = (i) => {
      go(i);
      const src = imgOf(index);
      lbImg.src = src.currentSrc || src.src;
      lbImg.alt = src.alt;
    };

    dots.forEach((d, i) => d.addEventListener('click', () => { yield_(); go(i); }));
    $('#shots-prev').addEventListener('click', () => { yield_(); go(index - 1); });
    $('#shots-next').addEventListener('click', () => { yield_(); go(index + 1); });

    // Les flèches agissent quand le focus est dans le carrousel.
    fig.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { yield_(); go(index - 1); }
      else if (e.key === 'ArrowRight') { yield_(); go(index + 1); }
    });

    // Glissement tactile.
    let touchX = null;
    fig.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') touchX = e.clientX; });
    fig.addEventListener('pointerup', (e) => {
      if (touchX === null) return;
      const dx = e.clientX - touchX;
      touchX = null;
      if (Math.abs(dx) > 45) { yield_(); go(index + (dx < 0 ? 1 : -1)); }
    });

    // Le carrousel ne tourne ni sous le curseur, ni sous le focus, ni en
    // arrière-plan, ni quand la visionneuse est ouverte.
    fig.addEventListener('pointerenter', stop);
    fig.addEventListener('pointerleave', start);
    fig.addEventListener('focusin', stop);
    fig.addEventListener('focusout', start);
    document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else start(); });

    /* Visionneuse : elle suit la capture affichée, et les flèches la font
       avancer sans sortir de l'agrandissement. */
    const open = (i) => {
      lastFocus = document.activeElement;
      showInLightbox(i);
      lightbox.hidden = false;
      document.body.classList.add('has-lightbox');
      stop();
      $('#lightbox-close').focus();
    };
    const close = () => {
      lightbox.hidden = true;
      document.body.classList.remove('has-lightbox');
      // Le relai du focus revient sur l'élément d'ouverture ; à défaut, sur la
      // capture alors affichée, pour ne jamais laisser le focus dans un bloc masqué.
      const back = (lastFocus && lastFocus.isConnected && lastFocus !== document.body)
        ? lastFocus
        : $('.shot-btn', items[index]);
      if (back) back.focus();
      start();
    };

    items.forEach((it, i) => $('.shot-btn', it).addEventListener('click', () => open(i)));
    $('#lightbox-close').addEventListener('click', close);
    $('#lightbox-prev').addEventListener('click', () => showInLightbox(index - 1));
    $('#lightbox-next').addEventListener('click', () => showInLightbox(index + 1));
    // Clic sur l'image ou sur le fond : on ferme dans les deux cas.
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox || e.target.tagName === 'IMG') close();
    });
    document.addEventListener('keydown', (e) => {
      if (lightbox.hidden) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') showInLightbox(index - 1);
      else if (e.key === 'ArrowRight') showInLightbox(index + 1);
    });

    // Armement : la piste coulisse, la barre de contrôle apparaît, et la
    // seconde capture se charge tout de suite plutôt qu'au premier glissement.
    fig.classList.add('is-armed');
    paint();
    items.forEach((it) => { const im = $('img', it); if (im && im.decode) im.decode().catch(() => {}); });
    start();
  }

  /* ── Synchronisation avec le dépôt : version, installeur, étoiles ─
     La page lit la release la plus récente de MultiView à chaque visite.
     Les valeurs écrites dans le HTML restent le repli si l'API est
     indisponible (hors ligne, bloqueur, limite 60 requêtes/h par IP). */
  const GH = 'https://api.github.com/repos/Aeternoxx/Multiview';
  const setText = (sel, text) => { const el = $(sel); if (el && text) el.textContent = text; };

  if ('fetch' in window) {
    fetch(GH + '/releases/latest', { headers: { Accept: 'application/vnd.github+json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('http ' + r.status))))
      .then((rel) => {
        const tag = rel.tag_name || '';
        setText('#chip-version', tag);
        setText('#hero-ver', tag);

        const date = rel.published_at
          ? new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(rel.published_at))
          : '';
        setText('#kv-release', [tag, date].filter(Boolean).join(' · '));

        // Le seul installeur publié : c'est lui que l updater remplacera.
        const setup = (rel.assets || []).find((a) => /-setup\.exe$/i.test(a.name || ''));
        if (setup) {
          const size = Math.round(setup.size / 1048576) + ' Mo';
          setText('#kv-size', size + ' · ' + setup.name);
          setText('#cta-size', size);
          setText('#fact-size', size);
          setText('#cta-file', setup.name);
          const btn = $('#btn-dl');
          if (btn && setup.browser_download_url) btn.href = setup.browser_download_url;
        }
      })
      .catch(() => { /* valeurs du HTML conservées */ });

    fetch(GH, { headers: { Accept: 'application/vnd.github+json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('http'))))
      .then((d) => setText('#star-count [data-stars]', String(d.stargazers_count)))
      .catch(() => { /* on garde la valeur du HTML */ });
  }

  /* ── Maquette d'overlay : fenêtres flottantes de démonstration ── */
  const stage = $('#stage');
  if (stage) {
    stage.addEventListener('click', (e) => {
      const tool = e.target.closest('.tool');
      if (!tool) return;
      const card = tool.closest('.stream-card');
      if (!card) return;
      const act = tool.dataset.act;

      if (act === 'pin') {
        const on = !tool.classList.contains('is-on');
        tool.classList.toggle('is-on', on);
        tool.setAttribute('aria-pressed', String(on));
        say(on ? 'Flux épinglé au premier plan' : 'Flux désépinglé');
      }

      if (act === 'mute' || act === 'solo') {
        const on = !tool.classList.contains('is-on');
        tool.classList.toggle('is-on', on);
        tool.setAttribute('aria-pressed', String(on));
        say(act === 'mute' ? (on ? 'Son coupé' : 'Son rétabli') : (on ? 'Solo audio' : 'Solo désactivé'));
      }

      if (act === 'fs') {
        const on = !card.classList.contains('is-fs');
        card.classList.toggle('is-fs', on);
        tool.classList.toggle('is-on', on);
        tool.setAttribute('aria-pressed', String(on));
        tool.title = on ? 'Quitter le plein écran' : 'Plein écran';
        say(on ? 'Plein écran — les contrôles s’estompent' : 'Retour à la taille habituelle');
      }

      if (act === 'back') {
        const docked = card.classList.toggle('is-docked');
        tool.classList.toggle('is-on', docked);
        tool.setAttribute('aria-pressed', String(docked));
        say(docked ? 'Flux remis dans la grille Live' : 'Flux détaché sur le bureau');
      }
    });

    const btnFocus = $('#btn-focus');
    if (btnFocus) {
      btnFocus.addEventListener('click', () => {
        const on = stage.classList.toggle('is-game-focus');
        btnFocus.setAttribute('aria-pressed', String(on));
        btnFocus.textContent = on ? 'Rendre le focus à MultiView' : 'Simuler le focus du jeu';
        say(on ? 'Le jeu a le focus : fenêtres transparentes aux clics' : 'MultiView a le focus : les fenêtres sont pilotables');
      });
    }

    /* Statistiques animées : débit, i/s, gigue, images perdues. */
    const stat = {
      br: $('#stat-br'), fps: $('#stat-fps'), jit: $('#stat-jit'), drop: $('#stat-drop'), hud: $('#hud-fps')
    };
    if (!reduced && Object.values(stat).every(Boolean)) {
      const fmt = (n, d) => n.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });
      let br = 6240, fps = 60, jit = 14, drop = 0.2;
      setInterval(() => {
        br = Math.max(2800, Math.min(9000, br + (Math.random() - 0.5) * 900));
        fps = Math.max(55, Math.min(60, fps + (Math.random() - 0.5) * 1.4));
        jit = Math.max(4, Math.min(48, jit + (Math.random() - 0.5) * 7));
        drop = Math.max(0, Math.min(4, drop + (Math.random() - 0.5) * 0.5));
        stat.br.textContent = fmt(br, 0).replace(/\u202f|\u00a0/g, ' ');
        stat.fps.textContent = fmt(fps, 1);
        stat.jit.textContent = fmt(jit, 0);
        stat.drop.textContent = fmt(drop, 1);
        stat.hud.textContent = Math.round(120 + Math.random() * 48) + ' i/s';
      }, 1500);
    }
  }

  /* ── Année du pied de page ─────────────────────────────────────── */
  const year = $('#year');
  if (year) year.textContent = String(new Date().getFullYear());
})();
