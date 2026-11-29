(() => {
  const CLE_STOCKAGE = `calendrier-avent-${ANNEE}`;

  // Ordre des cases mélangé (toujours le même, pour que la grille ne bouge pas)
  const ORDRE = [7, 15, 1, 22, 11, 4, 19, 9, 24, 13, 2, 17, 6, 21, 10, 3, 23, 14, 8, 18, 5, 12, 20, 16];

  const calendrier = document.getElementById("calendrier");
  const statut = document.getElementById("statut");
  const toast = document.getElementById("toast");
  const lecteur = document.getElementById("lecteur");
  const lecteurTitre = document.getElementById("lecteur-titre");
  const lecteurVideo = document.getElementById("lecteur-video");

  document.getElementById("annee").textContent = ANNEE;

  /* ================= Date ================= */
  function aujourdhui() {
    const d = DATE_TEST ? new Date(DATE_TEST + "T12:00:00") : new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }
  const dateDuJour = (jour) => new Date(ANNEE, 11, jour);
  const estDisponible = (jour) => aujourdhui() >= dateDuJour(jour);
  const estAujourdhui = (jour) => aujourdhui().getTime() === dateDuJour(jour).getTime();

  /* ================= Cases ouvertes (mémorisées dans le navigateur) ================= */
  function lireOuvertes() {
    try { return new Set(JSON.parse(localStorage.getItem(CLE_STOCKAGE)) || []); }
    catch { return new Set(); }
  }
  const ouvertes = lireOuvertes();
  function sauver() {
    try { localStorage.setItem(CLE_STOCKAGE, JSON.stringify([...ouvertes])); } catch {}
  }

  /* ================= Vidéos ================= */
  function idYoutube(url) {
    const m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/);
    return m ? m[1] : null;
  }
  function miniature(url) {
    const id = url && idYoutube(url);
    return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : "";
  }

  /* ================= Construction de la grille ================= */
  const HOUX = `<svg class="houx" viewBox="0 0 60 30" aria-hidden="true">
      <path d="M30,18 C22,6 10,4 2,10 C8,12 8,16 4,20 C10,18 14,22 14,26 C18,20 24,20 30,18 Z" fill="#1f6b3a"/>
      <path d="M30,18 C38,6 50,4 58,10 C52,12 52,16 56,20 C50,18 46,22 46,26 C42,20 36,20 30,18 Z" fill="#2a8a4c"/>
      <circle cx="26" cy="20" r="4.5" fill="#c8102e"/><circle cx="34" cy="20" r="4.5" fill="#c8102e"/><circle cx="30" cy="14" r="4.5" fill="#e0263a"/>
      <circle cx="28.5" cy="12.5" r="1.3" fill="#fff" opacity=".7"/>
    </svg>`;
  const CADENAS = `<svg viewBox="0 0 20 24" aria-hidden="true"><path d="M5,10 V7 a5,5 0 0 1 10,0 V10" fill="none" stroke="currentColor" stroke-width="2.4"/><rect x="2" y="10" width="16" height="13" rx="3" fill="currentColor"/><circle cx="10" cy="16" r="2" fill="#0b1733"/></svg>`;

  function creerCase(jour, index) {
    const video = VIDEOS[jour] || { url: "" };
    const url = (video.url || "").trim();
    const palette = (index + Math.floor(index / 6)) % 3;
    const btn = document.createElement("button");
    btn.className = `case p${palette}`;
    btn.dataset.jour = jour;
    btn.innerHTML = `
      <div class="interieur">
        <div class="interieur-contenu" ${miniature(url) ? `style="background-image:url('${miniature(url)}')"` : ""}>
          ${url && !idYoutube(url) && estDisponible(jour) ? `<video class="apercu" src="${url}" preload="metadata" muted playsinline></video>` : ""}
          <span class="lecture" aria-hidden="true">▶</span>
          <span class="jour-ouvert">${jour}</span>
        </div>
      </div>
      <div class="portes">
        <div class="porte gauche"><div class="face avant"></div><div class="face arriere"></div></div>
        <div class="porte droite"><div class="face avant"></div><div class="face arriere"></div></div>
      </div>
      <span class="badge">${HOUX}<span class="numero">${jour}</span></span>
      <span class="etiquette"></span>
      <span class="cadenas">${CADENAS}</span>`;
    btn.addEventListener("click", () => clicCase(btn, jour));
    return btn;
  }

  function majCase(btn) {
    const jour = Number(btn.dataset.jour);
    const ouverte = ouvertes.has(jour);
    const dispo = estDisponible(jour);
    btn.classList.toggle("ouverte", ouverte);
    btn.classList.toggle("disponible", dispo && !ouverte);
    btn.classList.toggle("verrouillee", !dispo);
    btn.querySelector(".etiquette").textContent = estAujourdhui(jour) ? "Aujourd'hui" : "À ouvrir";
    btn.querySelector(".cadenas").hidden = dispo;
    btn.setAttribute("aria-label",
      ouverte ? `Jour ${jour} : revoir la vidéo`
      : dispo ? `Jour ${jour} : ouvrir la case`
      : `Jour ${jour} : verrouillé jusqu'au ${jour} décembre`);
  }

  ORDRE.forEach((jour, i) => calendrier.appendChild(creerCase(jour, i)));
  const cases = [...calendrier.children];

  // Miniature des vidéos locales : on prend une image vers 15 % de l'épisode
  calendrier.querySelectorAll(".apercu").forEach((v) => {
    v.addEventListener("loadedmetadata", () => { v.currentTime = v.duration * 0.15; }, { once: true });
  });

  function rafraichir() {
    cases.forEach(majCase);
    majStatut();
  }

  /* ================= Effet magique ================= */
  const COULEURS_MAGIE = ["#fff6d0", "#ffd45e", "#e8b84a", "#ffffff", "#ff6b7f", "#7ee0a0"];

  function poudreMagique(btn) {
    const r = btn.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;

    // halo de lumière
    const halo = document.createElement("span");
    halo.className = "halo-magie";
    const t = r.width * 1.6;
    Object.assign(halo.style, { width: t + "px", height: t + "px", left: cx - t / 2 + "px", top: cy - t / 2 + "px" });
    document.body.appendChild(halo);
    halo.animate(
      [{ transform: "scale(.2)", opacity: 0 }, { transform: "scale(1)", opacity: 1, offset: .3 }, { transform: "scale(1.5)", opacity: 0 }],
      { duration: 1400, easing: "ease-out" }
    ).onfinish = () => halo.remove();

    // étincelles et petites étoiles
    const nb = 46;
    for (let i = 0; i < nb; i++) {
      const p = document.createElement("span");
      const etoile = Math.random() < 0.45;
      p.className = "particule" + (etoile ? " etoile5" : "");
      if (etoile) p.style.backgroundImage = "linear-gradient(135deg, #fffbe2, #ffd96a 40%, #c48a24 75%, #7a4d0c)";
      const taille = etoile ? 8 + Math.random() * 10 : 3 + Math.random() * 5;
      const couleur = COULEURS_MAGIE[Math.floor(Math.random() * COULEURS_MAGIE.length)];
      Object.assign(p.style, {
        width: taille + "px",
        height: taille + "px",
        left: cx - taille / 2 + "px",
        top: cy - taille / 2 + "px",
        background: couleur,
        boxShadow: etoile ? "none" : `0 0 ${taille * 2}px ${couleur}`,
      });
      document.body.appendChild(p);

      const angle = (Math.PI * 2 * i) / nb + Math.random() * 0.4;
      const dist = r.width * (0.6 + Math.random() * 1.1);
      const dx = Math.cos(angle) * dist;
      const dy = Math.sin(angle) * dist - r.height * 0.3;
      const rot = (Math.random() - 0.5) * 540;
      p.animate(
        [
          { transform: "translate(0,0) scale(0) rotate(0deg)", opacity: 1 },
          { transform: `translate(${dx * 0.7}px, ${dy * 0.7}px) scale(1.2) rotate(${rot / 2}deg)`, opacity: 1, offset: 0.45 },
          { transform: `translate(${dx}px, ${dy + 40}px) scale(.3) rotate(${rot}deg)`, opacity: 0 },
        ],
        { duration: 1000 + Math.random() * 900, delay: Math.random() * 250, easing: "cubic-bezier(.15,.7,.3,1)", fill: "backwards" }
      ).onfinish = () => p.remove();
    }
  }

  /* ================= Interactions ================= */
  function clicCase(btn, jour) {
    if (!estDisponible(jour)) {
      btn.classList.remove("secoue");
      void btn.offsetWidth;
      btn.classList.add("secoue");
      window.Musique?.refus();
      afficherToast(`Patience ! Cette case s'ouvre le ${jour} décembre.`);
      return;
    }
    if (ouvertes.has(jour)) {
      ouvrirLecteur(jour);
      return;
    }
    if (btn.classList.contains("magie")) return;

    // 1. les portes frissonnent et une fente de lumière apparaît
    btn.classList.add("magie");
    poudreMagique(btn);
    window.Musique?.ouverture();
    // 2. les portes s'ouvrent, la lumière jaillit de l'intérieur
    setTimeout(() => {
      ouvertes.add(jour);
      sauver();
      btn.classList.add("eclat");
      majCase(btn);
      majStatut();
    }, 480);
    // 3. la vidéo se lance
    setTimeout(() => {
      btn.classList.remove("magie", "eclat");
      ouvrirLecteur(jour);
    }, 1700);
  }

  function ouvrirLecteur(jour) {
    const video = VIDEOS[jour] || { url: "" };
    lecteurTitre.textContent = video.titre || `Jour ${jour}`;
    const url = (video.url || "").trim();
    const id = url && idYoutube(url);

    if (id) {
      lecteurVideo.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0"
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen title="${lecteurTitre.textContent}"></iframe>`;
    } else if (url) {
      lecteurVideo.innerHTML = `<video src="${url}" controls autoplay playsinline></video>`;
    } else {
      lecteurVideo.innerHTML = `<div class="vide">La vidéo de ce jour arrive bientôt…</div>`;
    }
    window.Musique?.pauseVideo(); // la musique se tait pendant la vidéo
    lecteur.showModal();
  }

  lecteur.addEventListener("close", () => {
    lecteurVideo.innerHTML = ""; // coupe le son de la vidéo
    window.Musique?.finVideo();
  });
  document.getElementById("fermer").addEventListener("click", () => lecteur.close());
  lecteur.addEventListener("click", (e) => { if (e.target === lecteur) lecteur.close(); });

  let minuteurToast;
  function afficherToast(msg) {
    toast.textContent = msg;
    toast.classList.add("visible");
    clearTimeout(minuteurToast);
    minuteurToast = setTimeout(() => toast.classList.remove("visible"), 2600);
  }

  /* ================= Texte d'état ================= */
  function majStatut() {
    const auj = aujourdhui();
    const debut = dateDuJour(1);
    if (auj < debut) {
      const j = Math.round((debut - auj) / 86400000);
      statut.textContent = j === 1 ? "La première case s'ouvre demain !" : `Plus que ${j} dodos avant la première case !`;
    } else if (auj > dateDuJour(24)) {
      statut.textContent = "Toutes les cases sont ouvertes — Joyeux Noël !";
    } else {
      statut.textContent = `${ouvertes.size} / 24 cases ouvertes`;
    }
  }

  rafraichir();
  // Si la page reste ouverte à minuit, la nouvelle case se débloque toute seule
  setInterval(rafraichir, 60 * 1000);
  // Réactive les animations des portes une fois la page affichée
  requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.remove("chargement")));

  /* ================= Étoiles en or à facettes ================= */
  // Chaque branche est coupée en deux triangles : un côté clair, un côté foncé,
  // ce qui donne l'effet d'une étoile en métal doré taillée.
  function etoileOr(branches) {
    const R = 10, r = branches === 4 ? 2.6 : 4.1;
    const pt = (a, d) => `${(Math.cos(a) * d).toFixed(2)},${(Math.sin(a) * d).toFixed(2)}`;
    let s = "";
    for (let k = 0; k < branches; k++) {
      const a = -Math.PI / 2 + (k * 2 * Math.PI) / branches;
      const pas = Math.PI / branches;
      s += `<path d="M0,0 L${pt(a - pas, r)} L${pt(a, R)} Z" fill="url(#or-clair)"/>`;
      s += `<path d="M0,0 L${pt(a, R)} L${pt(a + pas, r)} Z" fill="url(#or-fonce)"/>`;
    }
    // reflet blanc qui scintille
    s += `<path class="flare" d="M0,-7 Q.5,-.5 7,0 Q.5,.5 0,7 Q-.5,.5 -7,0 Q-.5,-.5 0,-7Z" fill="#fff" style="animation-delay:${(-Math.random() * 4).toFixed(2)}s"/>`;
    return s;
  }
  document.querySelectorAll(".etoile-or").forEach((g) => { g.innerHTML = etoileOr(Number(g.dataset.branches)); });

  /* ================= Paillettes sur le titre ================= */
  const titre = document.querySelector("h1");
  setInterval(() => {
    if (document.hidden) return;
    const p = document.createElement("span");
    p.className = "paillette-titre";
    const t = 12 + Math.random() * 16;
    p.innerHTML = `<svg viewBox="-10 -10 20 20" width="${t}" height="${t}"><path d="M0,-10 Q.8,-.8 10,0 Q.8,.8 0,10 Q-.8,.8 -10,0 Q-.8,-.8 0,-10Z" fill="#fff"/></svg>`;
    Object.assign(p.style, { left: 4 + Math.random() * 92 + "%", top: 15 + Math.random() * 65 + "%" });
    titre.appendChild(p);
    p.animate(
      [{ transform: "translate(-50%,-50%) scale(0) rotate(0)", opacity: 0 },
       { transform: "translate(-50%,-50%) scale(1) rotate(45deg)", opacity: 1, offset: 0.4 },
       { transform: "translate(-50%,-50%) scale(0) rotate(90deg)", opacity: 0 }],
      { duration: 900, easing: "ease-in-out" }
    ).onfinish = () => p.remove();
    setTimeout(() => p.remove(), 1500);
  }, 450);

  /* ================= Décor : étoiles ================= */
  const ciel = document.getElementById("etoiles");
  for (let i = 0; i < 80; i++) {
    const s = document.createElement("span");
    s.className = "point";
    const t = 1 + Math.random() * 2;
    Object.assign(s.style, {
      left: Math.random() * 100 + "%",
      top: Math.random() * 75 + "%",
      width: t + "px",
      height: t + "px",
    });
    s.style.setProperty("--d", 2 + Math.random() * 4 + "s");
    s.style.setProperty("--delai", -Math.random() * 5 + "s");
    ciel.appendChild(s);
  }
  for (let i = 0; i < 22; i++) {
    const s = document.createElement("span");
    s.className = "etincelle-ciel";
    const t = 9 + Math.random() * 18;
    s.innerHTML = `<svg viewBox="-11 -11 22 22" width="${t}" height="${t}">${etoileOr(Math.random() < 0.5 ? 4 : 5)}</svg>`;
    Object.assign(s.style, { left: Math.random() * 96 + "%", top: Math.random() * 60 + "%" });
    s.style.setProperty("--d", 3 + Math.random() * 3 + "s");
    s.style.setProperty("--delai", -Math.random() * 6 + "s");
    ciel.appendChild(s);
  }

  /* ================= Décor : guirlande lumineuse ================= */
  const guirlande = document.getElementById("guirlande");
  const COULEURS_AMPOULES = ["#ff4d5e", "#ffd45e", "#5ee08a", "#ffd45e", "#6fb0ff", "#ffd45e"];
  function construireGuirlande() {
    const W = guirlande.clientWidth;
    const n = Math.max(4, Math.round(W / 110));
    const seg = W / n;
    let d = "M0,4";
    let ampoules = "";
    let k = 0;
    for (let i = 0; i < n; i++) {
      const x0 = i * seg, x1 = x0 + seg, cx = x0 + seg / 2;
      d += ` Q${cx},40 ${x1},4`;
      for (const t of [0.2, 0.5, 0.8]) {
        // point sur la courbe de Bézier quadratique
        const x = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t ** 2 * x1;
        const y = (1 - t) ** 2 * 4 + 2 * (1 - t) * t * 40 + t ** 2 * 4;
        const c = COULEURS_AMPOULES[k % COULEURS_AMPOULES.length];
        ampoules += `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)})">
          <rect x="-3" y="-1" width="6" height="5" rx="1" fill="#e8b84a"/>
          <ellipse class="ampoule" cx="0" cy="10" rx="5" ry="8" fill="${c}" style="color:${c};animation-delay:${(k % 6) * 0.27}s"/>
        </g>`;
        k++;
      }
    }
    guirlande.innerHTML = `<svg width="${W}" height="54"><path d="${d}" stroke="#c9a043" stroke-width="2" fill="none"/>${ampoules}</svg>`;
  }
  construireGuirlande();
  let minuteurGuirlande;
  addEventListener("resize", () => { clearTimeout(minuteurGuirlande); minuteurGuirlande = setTimeout(construireGuirlande, 150); });

  /* ================= Décor : neige qui tombe ================= */
  const canvas = document.getElementById("neige");
  const ctx = canvas.getContext("2d");
  let flocons = [];
  function initNeige() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = innerWidth * dpr;
    canvas.height = innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const nb = Math.min(230, Math.round(innerWidth / 6));
    flocons = Array.from({ length: nb }, () => {
      const dore = Math.random() < 0.12; // quelques paillettes dorées
      return {
        x: Math.random() * innerWidth,
        y: Math.random() * innerHeight,
        r: dore ? 1 + Math.random() * 1.6 : 0.8 + Math.random() * 2.8,
        v: 0.35 + Math.random() * 1.1,
        phase: Math.random() * Math.PI * 2,
        dore,
      };
    });
  }
  let derniere = performance.now();
  function dessinerNeige(maintenant) {
    // vitesse indépendante de l'écran (60 ou 120 Hz)
    const k = Math.min(3, (maintenant - derniere) / 16.7 || 1);
    derniere = maintenant;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (const f of flocons) {
      f.y += f.v * k;
      f.phase += 0.012 * k;
      f.x += (Math.sin(f.phase) * 0.45 + 0.12) * k;
      if (f.y > innerHeight + 5) { f.y = -5; f.x = Math.random() * innerWidth; }
      if (f.x > innerWidth + 5) f.x = -5;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      if (f.dore) {
        const eclat = 0.55 + 0.45 * Math.sin(f.phase * 6);
        ctx.fillStyle = `rgba(255, 214, 110, ${eclat})`;
      } else {
        ctx.fillStyle = "rgba(255,255,255,.88)";
      }
      ctx.fill();
    }
    requestAnimationFrame(dessinerNeige);
  }
  initNeige();
  requestAnimationFrame(dessinerNeige);
  addEventListener("resize", initNeige);

  /* ================= Décor : le Père Noël passe en traîneau ================= */
  const traineau = document.querySelector(".traineau");
  document.body.appendChild(traineau); // au premier plan : il survole toute la page
  const bulle = traineau.querySelector(".bulle");
  const PAROLES = ["Ho ho ho !", "Joyeux Noël !", "Ho ho ho !", "Allez mes rennes !", "Ho ho ho !"];

  function parler(texte) {
    bulle.textContent = texte || PAROLES[Math.floor(Math.random() * PAROLES.length)];
    traineau.classList.remove("parle");
    void traineau.offsetWidth;
    traineau.classList.add("parle");
  }

  function trace() {
    const r = traineau.getBoundingClientRect();
    if (document.hidden || r.right < 0 || r.left > innerWidth) return;
    for (let i = 0; i < 2; i++) {
      const p = document.createElement("span");
      p.className = "trace";
      const t = 2 + Math.random() * 3.5;
      Object.assign(p.style, {
        width: t + "px", height: t + "px",
        left: r.right - r.width * 0.05 + Math.random() * 12 + "px",
        top: r.top + r.height * (0.78 + Math.random() * 0.15) + "px",
      });
      document.body.appendChild(p);
      p.animate(
        [{ transform: "translate(0,0) scale(1)", opacity: 1 }, { transform: `translate(${10 + Math.random() * 20}px, ${25 + Math.random() * 35}px) scale(.2)`, opacity: 0 }],
        { duration: 1100 + Math.random() * 700, easing: "ease-out" }
      ).onfinish = () => p.remove();
      setTimeout(() => p.remove(), 2500); // sécurité si l'onglet est en arrière-plan
    }
  }

  function passage() {
    const w = traineau.offsetWidth;
    const y0 = innerHeight * (0.05 + Math.random() * 0.22);
    const duree = 11000 + Math.random() * 5000;
    traineau.style.opacity = 1;
    const anim = traineau.animate(
      [
        { transform: `translate(${innerWidth + 30}px, ${y0}px)` },
        { transform: `translate(${-w - 30}px, ${y0 - 40 - Math.random() * 70}px)` },
      ],
      { duration: duree, easing: "linear", fill: "forwards" }
    );
    const parole = setTimeout(() => parler(), duree * 0.3);
    const minuteurTrace = setInterval(trace, 80);
    anim.onfinish = () => {
      clearTimeout(parole);
      clearInterval(minuteurTrace);
      traineau.style.opacity = 0;
      // prochain passage dans 20 à 45 secondes
      setTimeout(passage, 20000 + Math.random() * 25000);
    };
  }
  traineau.addEventListener("click", () => {
    parler("Ho ho ho !");
    poudreMagique(traineau);
    window.Musique?.grelots();
  });
  setTimeout(passage, 2500);
})();
