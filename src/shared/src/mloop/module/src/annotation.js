// Éditeur d'annotation de la capture (canevas) : flèche, cadre, texte, masque pixelisé, gomme, recadrage, 4 couleurs, annuler.
// Porté de l'éditeur de mLOOP (Vector Brodery Pro). Les formes vivent dans `etat.formes` (le brouillon) et l'image finale
// est produite par `aplatir()` à la pleine résolution de la capture : ce qui part est l'image annotée, jamais l'originale
// avec des formes à côté.
import { el, icone, piegerTab } from "./dom.js";

export const COULEURS = [
  { c: "#ff453a", ink: "#ffffff", nom: "ann_rouge" },
  { c: "#ffcf84", ink: "#734804", nom: "ann_jaune" },
  { c: "#84c2ff", ink: "#043b73", nom: "ann_bleu" },
  { c: "#98e8ac", ink: "#165e28", nom: "ann_vert" },
];
const OUTILS = ["arrow", "rect", "text", "blur", "eraser", "crop"];
const CLE_OUTIL = {
  arrow: "outil_fleche",
  rect: "outil_cadre",
  text: "outil_texte",
  blur: "outil_masque",
  eraser: "outil_gomme",
  crop: "outil_recadrage",
};

const rectArrondi = (g, x, y, w, h, r) => {
  if (g.roundRect) g.roundRect(x, y, w, h, r);
  else g.rect(x, y, w, h);
};

function dessinerForme(g, s) {
  const col = COULEURS[s.color] || COULEURS[0];
  const lw = s.lw;
  g.save();
  g.strokeStyle = col.c;
  g.fillStyle = col.c;
  g.lineWidth = lw;
  g.lineCap = "round";
  g.lineJoin = "round";
  if (s.kind === "rect") {
    g.beginPath();
    rectArrondi(
      g,
      Math.min(s.x1, s.x2),
      Math.min(s.y1, s.y2),
      Math.abs(s.x2 - s.x1),
      Math.abs(s.y2 - s.y1),
      lw,
    );
    g.stroke();
  }
  if (s.kind === "arrow") {
    const a = Math.atan2(s.y2 - s.y1, s.x2 - s.x1),
      hl = lw * 4.5;
    g.beginPath();
    g.moveTo(s.x1, s.y1);
    g.lineTo(s.x2, s.y2);
    g.stroke();
    g.beginPath();
    g.moveTo(s.x2, s.y2);
    g.lineTo(s.x2 - hl * Math.cos(a - 0.45), s.y2 - hl * Math.sin(a - 0.45));
    g.lineTo(s.x2 - hl * Math.cos(a + 0.45), s.y2 - hl * Math.sin(a + 0.45));
    g.closePath();
    g.fill();
  }
  if (s.kind === "text") {
    g.font = `600 ${s.size}px -apple-system, "Segoe UI", sans-serif`;
    const w = g.measureText(s.text).width,
      pad = s.size * 0.4;
    g.beginPath();
    rectArrondi(g, s.x1, s.y1, w + pad * 2, s.size * 1.6, s.size * 0.3);
    g.fill();
    g.fillStyle = col.ink;
    g.textBaseline = "middle";
    g.fillText(s.text, s.x1 + pad, s.y1 + s.size * 0.8);
  }
  g.restore();
}

function boite(s, g) {
  if (s.kind === "text") {
    g.font = `600 ${s.size}px sans-serif`;
    return { x: s.x1, y: s.y1, w: g.measureText(s.text).width + s.size * 0.8, h: s.size * 1.6 };
  }
  return {
    x: Math.min(s.x1, s.x2) - s.lw * 2,
    y: Math.min(s.y1, s.y2) - s.lw * 2,
    w: Math.abs(s.x2 - s.x1) + s.lw * 4,
    h: Math.abs(s.y2 - s.y1) + s.lw * 4,
  };
}

/** Mosaïque : la zone de `src` est ramenée à quelques gros blocs (moyenne de qualité haute), puis agrandie sans lissage. */
function pixeliser(g, src, x, y, w, h) {
  if (w < 2 || h < 2) return;
  const cell = Math.max(8, Math.round(Math.max(w, h) / 14));
  const sw = Math.max(1, Math.round(w / cell)),
    sh = Math.max(1, Math.round(h / cell));
  const tmp = document.createElement("canvas");
  tmp.width = sw;
  tmp.height = sh;
  const tg = tmp.getContext("2d");
  tg.imageSmoothingEnabled = true;
  tg.imageSmoothingQuality = "high";
  tg.drawImage(src, x, y, w, h, 0, 0, sw, sh);
  g.save();
  g.imageSmoothingEnabled = false;
  g.drawImage(tmp, 0, 0, sw, sh, x, y, w, h);
  g.restore();
}

const normaliser = (s) => ({
  x: Math.min(s.x1, s.x2),
  y: Math.min(s.y1, s.y2),
  w: Math.abs(s.x2 - s.x1),
  h: Math.abs(s.y2 - s.y1),
});

/** Image finale : recadrée, masques appliqués puis formes dessinées, à la résolution de la capture. Retourne un <canvas>. */
export function aplatir(base, formes = [], recadrage = null) {
  const crop = recadrage || { x: 0, y: 0, w: base.width, h: base.height };
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(crop.w));
  c.height = Math.max(1, Math.round(crop.h));
  const g = c.getContext("2d");
  g.translate(-crop.x, -crop.y);
  g.drawImage(base, 0, 0);
  for (const s of formes)
    if (s.kind === "blur")
      pixeliser(
        g,
        base,
        Math.min(s.x1, s.x2),
        Math.min(s.y1, s.y2),
        Math.abs(s.x2 - s.x1),
        Math.abs(s.y2 - s.y1),
      );
  for (const s of formes) if (s.kind !== "blur") dessinerForme(g, s);
  return c;
}

/**
 * Canevas → PNG (Uint8Array). Si le PNG dépasse `plafond` octets (écran très grand, beaucoup de détails), l'image est
 * réduite par paliers : mieux vaut une capture un peu moins fine qu'un envoi refusé.
 */
export async function canvasVersPng(canvas, plafond = 6 * 1024 * 1024) {
  let c = canvas;
  for (let i = 0; i < 4; i++) {
    const blob = await new Promise((res) => c.toBlob(res, "image/png"));
    if (!blob) throw new Error("PNG impossible");
    if (blob.size <= plafond || i === 3) return new Uint8Array(await blob.arrayBuffer());
    const r = document.createElement("canvas");
    r.width = Math.max(1, Math.round(c.width * 0.75));
    r.height = Math.max(1, Math.round(c.height * 0.75));
    const g = r.getContext("2d");
    g.imageSmoothingQuality = "high";
    g.drawImage(c, 0, 0, r.width, r.height);
    c = r;
  }
  throw new Error("PNG impossible");
}

/**
 * Ouvre l'éditeur par-dessus `parent`. `etat` = { formes: [], recadrage: null } est modifié sur place.
 * `t(cle, vars)` traduit ; `mod` = « ⌘ » ou « Ctrl+ » ; `onFin()` est appelé quand la personne a terminé.
 * Retourne { fermer() }.
 */
export function ouvrirAnnotateur({ parent, base, etat, t, mod, onFin }) {
  const src = base;
  const st = { outil: "arrow", couleur: 0, glisse: null };
  const pile = [];
  const lw = Math.max(3, Math.round(src.width / 320));
  const tsize = Math.max(14, Math.round(src.width / 60));

  const vue = el("canvas", { class: "mlf-acanvas", role: "img", "aria-label": t("ann_toile") });
  const scene = el("div", { class: "mlf-astage" }, vue);
  const boutonsOutils = OUTILS.map((k) =>
    el(
      "button",
      {
        type: "button",
        class: "mlf-tool",
        title: t(CLE_OUTIL[k]),
        "aria-label": t(CLE_OUTIL[k]),
        "aria-pressed": "false",
        onclick: () => {
          st.outil = k;
          synchro();
        },
      },
      icone(k),
    ),
  );
  const pastilles = COULEURS.map((c, i) =>
    el("button", {
      type: "button",
      class: "mlf-sw",
      style: `background:${c.c}`,
      title: t(c.nom),
      "aria-label": t(c.nom),
      "aria-pressed": "false",
      onclick: () => {
        st.couleur = i;
        synchro();
      },
    }),
  );
  const bUndo = el(
    "button",
    {
      type: "button",
      class: "mlf-round",
      title: t("ann_annuler", { mod }),
      "aria-label": t("ann_annuler", { mod }),
      onclick: annuler,
    },
    icone("undo"),
  );
  const bFin = el(
    "button",
    { type: "button", class: "mlf-btn mlf-primary", onclick: terminer },
    t("ann_termine"),
  );
  const feuille = el(
    "div",
    { class: "mlf-asheet" },
    el(
      "div",
      { class: "mlf-atools", role: "toolbar", "aria-label": t("ann_outils") },
      el("span", { class: "mlf-atitle", id: "mlf-atitle" }, t("ann_titre")),
      ...boutonsOutils,
      el("span", { class: "mlf-sep", "aria-hidden": "true" }),
      el(
        "span",
        { class: "mlf-couleurs", role: "group", "aria-label": t("ann_couleurs") },
        ...pastilles,
      ),
      el("span", { class: "mlf-grow" }),
      bUndo,
      bFin,
    ),
    scene,
    el("p", { class: "mlf-aide mlf-ahelp" }, t("ann_aide")),
  );
  const racine = el(
    "div",
    {
      class: "mlf-annot",
      role: "dialog",
      "aria-modal": "true",
      "aria-labelledby": "mlf-atitle",
      tabindex: "-1",
    },
    feuille,
  );
  parent.append(racine);

  function synchro() {
    boutonsOutils.forEach((b, i) => {
      const on = OUTILS[i] === st.outil;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", String(on));
    });
    pastilles.forEach((b, i) => {
      const on = i === st.couleur;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", String(on));
    });
    vue.style.cursor =
      st.outil === "eraser" ? "pointer" : st.outil === "text" ? "text" : "crosshair";
  }

  // Affichage : l'image entière (un recadrage se voit en voile), mise à l'échelle de la zone.
  let k = 1;
  function mettreEnPage() {
    const r = scene.getBoundingClientRect();
    if (!r.width || !r.height) return;
    k = Math.min(r.width / src.width, r.height / src.height);
    const dpr = window.devicePixelRatio || 1;
    vue.width = Math.max(1, Math.round(src.width * k * dpr));
    vue.height = Math.max(1, Math.round(src.height * k * dpr));
    vue.style.width = src.width * k + "px";
    vue.style.height = src.height * k + "px";
    dessiner();
  }
  function dessiner(apercu) {
    const g = vue.getContext("2d");
    const s = vue.width / src.width;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, vue.width, vue.height);
    g.setTransform(s, 0, 0, s, 0, 0);
    g.drawImage(src, 0, 0);
    const toutes = apercu ? [...etat.formes, apercu] : etat.formes;
    for (const f of toutes)
      if (f.kind === "blur")
        pixeliser(
          g,
          src,
          Math.min(f.x1, f.x2),
          Math.min(f.y1, f.y2),
          Math.abs(f.x2 - f.x1),
          Math.abs(f.y2 - f.y1),
        );
    for (const f of toutes) if (f.kind !== "blur" && f.kind !== "crop") dessinerForme(g, f);
    const crop = apercu?.kind === "crop" ? normaliser(apercu) : etat.recadrage;
    if (crop) {
      g.fillStyle = "rgba(0,0,0,.5)";
      g.beginPath();
      g.rect(0, 0, src.width, src.height);
      g.rect(crop.x, crop.y, crop.w, crop.h);
      g.fill("evenodd");
      g.strokeStyle = "#fff";
      g.lineWidth = 2 / s;
      g.strokeRect(crop.x, crop.y, crop.w, crop.h);
    }
  }
  const point = (e) => {
    const r = vue.getBoundingClientRect();
    return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k };
  };
  const pointBorne = (e) => {
    const p = point(e);
    return { x: Math.max(0, Math.min(src.width, p.x)), y: Math.max(0, Math.min(src.height, p.y)) };
  };

  vue.addEventListener("pointerdown", (e) => {
    if (e.button !== undefined && e.button > 0) return;
    const p = point(e);
    if (st.outil === "eraser") {
      const g = vue.getContext("2d");
      for (let i = etat.formes.length - 1; i >= 0; i--) {
        const b = boite(etat.formes[i], g);
        if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
          pile.push({ type: "del", forme: etat.formes[i], i });
          etat.formes.splice(i, 1);
          dessiner();
          return;
        }
      }
      return;
    }
    if (st.outil === "text") {
      e.preventDefault();
      saisirTexte(p);
      return;
    }
    try {
      vue.setPointerCapture(e.pointerId);
    } catch {
      /* le suivi par la fenêtre ci-dessous suffit */
    }
    st.glisse = { kind: st.outil, x1: p.x, y1: p.y, x2: p.x, y2: p.y, color: st.couleur, lw };
  });
  // Suivi sur toute la fenêtre : relâcher hors de l'image termine quand même la forme.
  const bouge = (e) => {
    if (!st.glisse) return;
    const p = pointBorne(e);
    st.glisse.x2 = p.x;
    st.glisse.y2 = p.y;
    dessiner(st.glisse);
  };
  const lache = (e) => {
    if (!st.glisse) return;
    if (e && e.clientX !== undefined) {
      const p = pointBorne(e);
      st.glisse.x2 = p.x;
      st.glisse.y2 = p.y;
    }
    const f = st.glisse;
    st.glisse = null;
    if (Math.hypot(f.x2 - f.x1, f.y2 - f.y1) < 6) {
      dessiner();
      return;
    }
    if (f.kind === "crop") {
      pile.push({ type: "crop", avant: etat.recadrage });
      etat.recadrage = normaliser(f);
    } else {
      etat.formes.push(f);
      pile.push({ type: "add" });
    }
    dessiner();
  };
  window.addEventListener("pointermove", bouge);
  window.addEventListener("pointerup", lache);
  window.addEventListener("resize", mettreEnPage);

  function saisirTexte(p) {
    const r = vue.getBoundingClientRect(),
      sr = scene.getBoundingClientRect();
    const champ = el("input", {
      class: "mlf-tin",
      type: "text",
      "aria-label": t("ann_texte_ph"),
      placeholder: t("ann_texte_ph"),
      style: `left:${r.left - sr.left + p.x * k}px;top:${r.top - sr.top + p.y * k}px`,
    });
    scene.append(champ);
    champ.focus();
    let fini = false;
    const valider = () => {
      if (fini) return;
      fini = true;
      const v = champ.value.trim();
      champ.remove();
      if (v) {
        etat.formes.push({
          kind: "text",
          x1: p.x,
          y1: p.y,
          x2: p.x,
          y2: p.y,
          text: v,
          size: tsize,
          color: st.couleur,
          lw,
        });
        pile.push({ type: "add" });
        dessiner();
      }
    };
    champ.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        valider();
      }
      if (e.key === "Escape") {
        e.stopPropagation();
        fini = true;
        champ.remove();
      }
    });
    champ.addEventListener("blur", () => setTimeout(valider, 0), { once: true });
  }

  function annuler() {
    const u = pile.pop();
    if (!u) return;
    if (u.type === "add") etat.formes.pop();
    if (u.type === "del") etat.formes.splice(u.i, 0, u.forme);
    if (u.type === "crop") etat.recadrage = u.avant;
    dessiner();
  }

  function touche(e) {
    if (e.target?.classList?.contains("mlf-tin")) return;
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      terminer();
      return;
    }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
      e.preventDefault();
      e.stopPropagation();
      annuler();
      return;
    }
    if (piegerTab(e, racine)) e.stopPropagation();
  }
  document.addEventListener("keydown", touche, true);

  let ferme = false;
  function nettoyer() {
    if (ferme) return false;
    ferme = true;
    document.removeEventListener("keydown", touche, true);
    window.removeEventListener("pointermove", bouge);
    window.removeEventListener("pointerup", lache);
    window.removeEventListener("resize", mettreEnPage);
    racine.remove();
    return true;
  }
  function terminer() {
    if (nettoyer()) onFin?.();
  }

  synchro();
  // Mise en page tout de suite (la zone existe déjà), puis une fois de plus à l'image suivante au cas où les polices ou la fenêtre bougent.
  mettreEnPage();
  boutonsOutils[0].focus();
  requestAnimationFrame(mettreEnPage);
  return { fermer: () => nettoyer() };
}
