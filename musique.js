/* ============================================================
   MUSIQUE DE NOËL
   Par défaut : chants traditionnels (domaine public) joués en
   « boîte à musique », générés directement par le navigateur.
   Pour utiliser ton propre fichier, renseigne MUSIQUE dans videos.js.
   ============================================================ */
(() => {
  const CLE = "calendrier-musique";
  const bouton = document.getElementById("bouton-musique");
  const invitation = document.getElementById("invitation-musique");
  const FICHIER = typeof MUSIQUE !== "undefined" && MUSIQUE ? MUSIQUE : "";

  let voulue = true;               // la personne veut-elle de la musique ?
  try { voulue = localStorage.getItem(CLE) !== "off"; } catch {}
  let geste = false;               // le navigateur exige un clic avant de jouer du son
  let pauseVideo = false;          // on se tait pendant les vidéos
  let joue = false;
  let aDejaJoue = false;

  /* ---------- Partitions [note MIDI, durée en temps] ---------- */
  const CHANSONS = [
    { // Jingle Bells
      tempo: 0.4, mesure: 4, transpose: 12, grelots: true,
      melodie: [
        [71,1],[71,1],[71,2], [71,1],[71,1],[71,2], [71,1],[74,1],[67,1.5],[69,.5], [71,4],
        [72,1],[72,1],[72,1.5],[72,.5], [72,1],[71,1],[71,1],[71,.5],[71,.5], [71,1],[69,1],[69,1],[71,1], [69,2],[74,2],
        [71,1],[71,1],[71,2], [71,1],[71,1],[71,2], [71,1],[74,1],[67,1.5],[69,.5], [71,4],
        [72,1],[72,1],[72,1.5],[72,.5], [72,1],[71,1],[71,1],[71,.5],[71,.5], [74,1],[74,1],[72,1],[69,1], [67,4],
      ],
      basses: [43,43,43,43, 48,43,45,50, 43,43,43,43, 48,43,50,43],
    },
    { // We Wish You a Merry Christmas
      tempo: 0.42, mesure: 3, transpose: 12, decalage: 1,
      melodie: [
        [62,1],
        [67,1],[67,.5],[69,.5],[67,.5],[66,.5], [64,1],[64,1],[64,1],
        [69,1],[69,.5],[71,.5],[69,.5],[67,.5], [66,1],[62,1],[62,1],
        [71,1],[71,.5],[72,.5],[71,.5],[69,.5], [67,1],[64,1],[62,.5],[62,.5],
        [64,1],[69,1],[66,1], [67,3],
      ],
      basses: [43,48,45,50, 47,48,50,43],
    },
    { // Deck the Halls
      tempo: 0.36, mesure: 4, transpose: 0,
      melodie: [
        [74,1.5],[72,.5],[71,1],[69,1], [67,1],[69,1],[71,1],[67,1], [69,.5],[71,.5],[72,.5],[69,.5],[71,1.5],[69,.5], [67,1],[66,1],[67,2],
        [74,1.5],[72,.5],[71,1],[69,1], [67,1],[69,1],[71,1],[67,1], [69,.5],[71,.5],[72,.5],[69,.5],[71,1.5],[69,.5], [67,1],[66,1],[67,2],
        [69,1.5],[71,.5],[72,1],[69,1], [71,1.5],[72,.5],[74,1],[69,1], [71,.5],[73,.5],[74,1],[76,.5],[78,.5],[79,1], [78,1],[76,1],[74,2],
        [74,1.5],[72,.5],[71,1],[69,1], [67,1],[69,1],[71,1],[67,1], [76,.5],[76,.5],[76,.5],[76,.5],[74,1.5],[72,.5], [71,1],[69,1],[67,2],
      ],
      basses: [43,43,50,43, 43,43,50,43, 50,50,45,50, 43,43,48,43],
    },
  ];

  function preparer(ch) {
    const ev = [];
    let t = 0;
    for (const [m, d] of ch.melodie) { ev.push({ b: t, m: m + ch.transpose, d, type: "m" }); t += d; }
    ch.basses.forEach((r, i) => {
      const b0 = (ch.decalage || 0) + i * ch.mesure;
      if (ch.mesure === 4) {
        ev.push({ b: b0, m: r, d: 2, type: "b", v: 0.13 });
        ev.push({ b: b0 + 2, m: r + 7, d: 2, type: "b", v: 0.09 });
      } else {
        ev.push({ b: b0, m: r, d: 1, type: "b", v: 0.13 });
        ev.push({ b: b0 + 1, m: r + 16, d: 1, type: "b", v: 0.05 });
        ev.push({ b: b0 + 2, m: r + 19, d: 1, type: "b", v: 0.05 });
      }
    });
    if (ch.grelots) for (let b = 0; b < t; b += 1) ev.push({ b, type: "g" });
    ev.sort((a, b) => a.b - b.b);
    return { ev, total: t };
  }
  const PREPAREES = CHANSONS.map(preparer);

  /* ---------- Synthèse ---------- */
  let ctx, maitre, bus, effets, bruit, bruitLong;
  const freq = (m) => 440 * Math.pow(2, (m - 69) / 12);

  function reverb(gainMouille, sortie) {
    const rev = ctx.createConvolver();
    const len = ctx.sampleRate * 2.2;
    const imp = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = imp.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    }
    rev.buffer = imp;
    const mouille = ctx.createGain();
    mouille.gain.value = gainMouille;
    rev.connect(mouille).connect(sortie);
    return rev;
  }

  function creerBruit(duree) {
    const buf = ctx.createBuffer(1, ctx.sampleRate * duree, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  function initAudio() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    // musique (avec fondu) et effets sonores (indépendants) ont chacun leur sortie
    maitre = ctx.createGain();
    maitre.gain.value = 0;
    maitre.connect(ctx.destination);
    bus = ctx.createGain();
    bus.connect(maitre);
    bus.connect(reverb(0.3, maitre));

    effets = ctx.createGain();
    effets.gain.value = 0.9;
    effets.connect(ctx.destination);
    effets.connect(reverb(0.45, ctx.destination));

    bruit = creerBruit(0.2);
    bruitLong = creerBruit(1.6);
  }

  function audioPret() {
    if (!ctx) initAudio();
    if (ctx.state !== "running") ctx.resume();
    return ctx.currentTime + 0.03;
  }

  /* ---------- Effets sonores ---------- */
  function cloche(f, t, vol, duree = 1.4) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0008, t + duree);
    g.connect(effets);
    for (const [h, a] of [[1, 1], [2.76, 0.32], [5.4, 0.1]]) {
      const o = ctx.createOscillator();
      o.frequency.value = f * h;
      const ga = ctx.createGain();
      ga.gain.value = a;
      o.connect(ga).connect(g);
      o.start(t);
      o.stop(t + duree + 0.05);
    }
  }

  function grelotEffet(t, vol = 0.12) {
    const s = ctx.createBufferSource();
    s.buffer = bruit;
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = 7000 + Math.random() * 3000;
    f.Q.value = 3;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    s.connect(f).connect(g).connect(effets);
    s.start(t);
    s.stop(t + 0.18);
  }

  // Ouverture d'une case : souffle magique + arpège de clochettes + pluie de paillettes
  function sonOuverture() {
    const t = audioPret();

    const souffle = ctx.createBufferSource();
    souffle.buffer = bruitLong;
    const filtre = ctx.createBiquadFilter();
    filtre.type = "bandpass";
    filtre.Q.value = 1.4;
    filtre.frequency.setValueAtTime(700, t);
    filtre.frequency.exponentialRampToValueAtTime(7000, t + 0.7);
    const gs = ctx.createGain();
    gs.gain.setValueAtTime(0, t);
    gs.gain.linearRampToValueAtTime(0.16, t + 0.3);
    gs.gain.exponentialRampToValueAtTime(0.001, t + 1.5);
    souffle.connect(filtre).connect(gs).connect(effets);
    souffle.start(t);
    souffle.stop(t + 1.6);

    [79, 83, 86, 91, 95, 98, 103].forEach((m, i) => cloche(freq(m), t + 0.05 + i * 0.06, 0.11));
    [91, 95, 98].forEach((m) => cloche(freq(m), t + 0.52, 0.08, 2.4));
    for (let i = 0; i < 14; i++) cloche(freq(96 + Math.round(Math.random() * 14)), t + 0.35 + Math.random() * 1.1, 0.03, 0.6);
    for (let i = 0; i < 6; i++) grelotEffet(t + 0.5 + i * 0.09, 0.06);
  }

  // Case encore fermée : petit « toc toc » qui descend
  function sonRefus() {
    const t = audioPret();
    [[392, 0], [294, 0.13]].forEach(([f, d]) => {
      const o = ctx.createOscillator();
      o.type = "triangle";
      o.frequency.value = f;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t + d);
      g.gain.linearRampToValueAtTime(0.22, t + d + 0.005);
      g.gain.exponentialRampToValueAtTime(0.001, t + d + 0.22);
      o.connect(g).connect(effets);
      o.start(t + d);
      o.stop(t + d + 0.25);
    });
  }

  // Clic sur le traîneau : grelots
  function sonGrelots() {
    const t = audioPret();
    for (let i = 0; i < 16; i++) grelotEffet(t + i * 0.07 + Math.random() * 0.03, 0.1);
    cloche(freq(91), t + 0.1, 0.05, 1);
    cloche(freq(95), t + 0.3, 0.05, 1);
  }

  function boiteAMusique(f, t, d) {
    const g = ctx.createGain();
    const fin = t + Math.max(1.2, d * 1.6);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.2, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.001, fin);
    g.connect(bus);
    for (const [h, a] of [[1, 1], [2, 0.28], [3.01, 0.08], [4.2, 0.03]]) {
      const o = ctx.createOscillator();
      o.type = "sine";
      o.frequency.value = f * h;
      const ga = ctx.createGain();
      ga.gain.value = a;
      o.connect(ga).connect(g);
      o.start(t);
      o.stop(fin + 0.05);
    }
  }

  function basse(f, t, d, v) {
    const o = ctx.createOscillator();
    o.type = "triangle";
    o.frequency.value = f;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t + d * 0.95);
    o.connect(g).connect(bus);
    o.start(t);
    o.stop(t + d);
  }

  function grelot(t) {
    const s = ctx.createBufferSource();
    s.buffer = bruit;
    const filtre = ctx.createBiquadFilter();
    filtre.type = "highpass";
    filtre.frequency.value = 7000;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.07, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    s.connect(filtre).connect(g).connect(bus);
    s.start(t);
    s.stop(t + 0.15);
  }

  /* ---------- Séquenceur ---------- */
  let chanson = 0, indice = 0, debut = 0, minuteur = null;

  function planifier() {
    if (!joue || !ctx || ctx.state !== "running") return;
    const horizon = ctx.currentTime + 0.3;
    for (;;) {
      const ch = CHANSONS[chanson];
      const p = PREPAREES[chanson];
      if (indice >= p.ev.length) {
        debut += p.total * ch.tempo + 1.8; // petite pause entre deux chants
        chanson = (chanson + 1) % CHANSONS.length;
        indice = 0;
        continue;
      }
      const e = p.ev[indice];
      const t = debut + e.b * ch.tempo;
      if (t > horizon) break;
      if (t >= ctx.currentTime - 0.02) {
        if (e.type === "m") boiteAMusique(freq(e.m), t, e.d * ch.tempo);
        else if (e.type === "b") basse(freq(e.m), t, e.d * ch.tempo, e.v);
        else grelot(t);
      }
      indice++;
    }
  }

  /* ---------- Lecture / arrêt ---------- */
  let audio = null;

  async function demarrer() {
    joue = true;
    aDejaJoue = true;
    if (FICHIER) {
      if (!audio) { audio = new Audio(FICHIER); audio.loop = true; audio.volume = 0.5; }
      audio.play().catch(() => {});
      return;
    }
    if (!ctx) initAudio();
    await ctx.resume();
    // reprend le chant là où il s'était arrêté
    const p = PREPAREES[chanson];
    const beat = indice < p.ev.length ? p.ev[indice].b : p.total;
    debut = ctx.currentTime + 0.15 - beat * CHANSONS[chanson].tempo;
    maitre.gain.cancelScheduledValues(ctx.currentTime);
    maitre.gain.setTargetAtTime(0.5, ctx.currentTime, 0.3);
    if (!minuteur) minuteur = setInterval(planifier, 50);
    planifier();
  }

  function arreter() {
    joue = false;
    if (FICHIER) { audio?.pause(); return; }
    if (!ctx) return;
    maitre.gain.cancelScheduledValues(ctx.currentTime);
    maitre.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
  }

  function maj() {
    const doitJouer = voulue && geste && !pauseVideo && document.visibilityState === "visible";
    if (doitJouer && !joue) demarrer();
    else if (!doitJouer && joue) arreter();
    bouton.setAttribute("aria-pressed", String(voulue));
    bouton.classList.toggle("coupe", !voulue);
    invitation.classList.toggle("visible", !aDejaJoue && voulue);
  }

  // Premier clic n'importe où sur la page : la musique démarre
  function premierGeste(e) {
    if (geste) return;
    if (bouton.contains(e.target)) return; // le bouton gère son propre clic
    geste = true;
    maj();
  }
  addEventListener("pointerdown", premierGeste, true);
  addEventListener("keydown", premierGeste, true);

  bouton.addEventListener("click", () => {
    if (!geste) { geste = true; voulue = true; }
    else voulue = !voulue;
    try { localStorage.setItem(CLE, voulue ? "on" : "off"); } catch {}
    maj();
  });

  document.addEventListener("visibilitychange", maj);

  // Les effets sonores suivent le bouton : coupé = silence total
  const siSon = (fn) => () => { if (voulue) { geste = true; fn(); } };

  window.Musique = {
    pauseVideo() { pauseVideo = true; maj(); },
    finVideo() { pauseVideo = false; maj(); },
    ouverture: siSon(sonOuverture),
    refus: siSon(sonRefus),
    grelots: siSon(sonGrelots),
  };

  maj();
})();
