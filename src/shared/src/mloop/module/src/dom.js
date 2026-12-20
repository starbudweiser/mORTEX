// Petits outils DOM partagés par ui.js et annotation.js. Aucun innerHTML avec autre chose que les icônes ci-dessous (constantes).
// Tout texte venant du réseau ou de la personne passe par textContent / createTextNode.

/** Crée un élément. `attrs` : class, on<Événement>, value/checked (propriétés), le reste en attributs ; false/null/undefined = ignoré. */
export function el(tag, attrs = {}, ...enfants) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs ?? {})) {
    if (v == null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k === "value" || k === "checked") e[k] = v;
    else e.setAttribute(k, v === true ? "" : String(v));
  }
  for (const c of enfants.flat(Infinity))
    if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(String(c)));
  return e;
}

const ICONES = {
  chat: '<path d="M2.5 3.5h11v7h-6l-3 2.5v-2.5h-2z"/>',
  close: '<path d="M4 4l8 8M12 4l-8 8"/>',
  x: '<path d="M4.5 4.5l7 7M11.5 4.5l-7 7"/>',
  lock: '<rect x="3.5" y="7" width="9" height="6.5" rx="1.5"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"/>',
  file: '<path d="M4 1.5h5l3 3v10H4z"/><path d="M9 1.5v3h3"/>',
  zip: '<path d="M4 1.5h5l3 3v10H4z"/><path d="M9 1.5v3h3M7 6.5h1.5M7 8.5h1.5M7 10.5h1.5"/>',
  image:
    '<rect x="2" y="2.5" width="12" height="11" rx="1.5"/><circle cx="6" cy="6.5" r="1.2"/><path d="M2.5 12l3.5-3.5 2.5 2.5 2-2 3 3"/>',
  plus: '<path d="M8 3v10M3 8h10"/>',
  pencil: '<path d="M10.5 2.5l3 3-8 8H2.5v-3z"/>',
  refresh: '<path d="M13 8a5 5 0 1 1-1.5-3.6"/><path d="M13 2.5v3h-3"/>',
  bug: '<rect x="5" y="5" width="6" height="8" rx="3"/><path d="M8 5V3.5M6 3.5l-1-1M10 3.5l1-1M5 8H2.5M11 8h2.5M5 11l-2 1.5M11 11l2 1.5"/>',
  idea: '<path d="M8 1.8a4.2 4.2 0 0 0-2.4 7.7V11h4.8V9.5A4.2 4.2 0 0 0 8 1.8z"/><path d="M6 13.2h4"/>',
  arrow: '<path d="M3 13L13 3M13 3H7.5M13 3v5.5"/>',
  rect: '<rect x="2.5" y="3.5" width="11" height="9" rx="1"/>',
  text: '<path d="M3.5 3.5h9M8 3.5v9"/>',
  blur: '<rect x="2.5" y="2.5" width="11" height="11" rx="1"/><path d="M2.5 6.2h11M2.5 9.8h11M6.2 2.5v11M9.8 2.5v11"/>',
  eraser: '<path d="M6 13.5h7.5M2.8 9.7l6-6 4.5 4.5-5.3 5.3H6.5z"/>',
  crop: '<path d="M4 1.5V12h10.5M1.5 4H12v10.5"/>',
  undo: '<path d="M4 6.5h6a3.5 3.5 0 0 1 0 7H7"/><path d="M6.5 4L4 6.5 6.5 9"/>',
  check: '<path d="M3.2 8.4l3 3 6.6-6.8"/>',
  chevron: '<path d="M5.5 3.5L10 8l-4.5 4.5"/>',
};

/** Icône SVG de 16 px, décorative (aria-hidden), à la couleur du texte. */
export function icone(nom) {
  const s = el("span", { class: "mlf-i", "aria-hidden": "true" });
  s.innerHTML = `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" focusable="false">${ICONES[nom] ?? ""}</svg>`;
  return s;
}

/** Éléments du conteneur que le clavier peut atteindre (pour piéger le focus). */
export function focalisables(conteneur) {
  const sel =
    'a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),textarea:not([disabled]),select:not([disabled]),summary,[tabindex]:not([tabindex="-1"])';
  return [...conteneur.querySelectorAll(sel)].filter(
    (n) =>
      !n.closest("[hidden],[inert]") &&
      n.tabIndex >= 0 &&
      (n.offsetParent !== null || n.getClientRects().length > 0),
  );
}

/** Fait tourner Tab / Maj+Tab à l'intérieur de `conteneur`. À appeler depuis un keydown. Retourne vrai si l'événement a été traité. */
export function piegerTab(e, conteneur) {
  if (e.key !== "Tab") return false;
  const liste = focalisables(conteneur);
  if (!liste.length) {
    e.preventDefault();
    conteneur.focus?.();
    return true;
  }
  const premier = liste[0],
    dernier = liste[liste.length - 1],
    actif = document.activeElement;
  if (!conteneur.contains(actif)) {
    e.preventDefault();
    (e.shiftKey ? dernier : premier).focus();
    return true;
  }
  if (e.shiftKey && (actif === premier || actif === conteneur)) {
    e.preventDefault();
    dernier.focus();
    return true;
  }
  if (!e.shiftKey && actif === dernier) {
    e.preventDefault();
    premier.focus();
    return true;
  }
  return false;
}

/** « 2,3 Mo » / « 840 Ko » en français, « 2.3 MB » / « 840 KB » ailleurs (multiples de 1024). */
export function formaterTaille(octets, langue = "fr") {
  const n = Number(octets) || 0;
  const [ko, mo] = String(langue).startsWith("fr") ? ["Ko", "Mo"] : ["KB", "MB"];
  const nf = (v, d) => new Intl.NumberFormat(langue, { maximumFractionDigits: d }).format(v);
  if (n >= 1048576) return `${nf(n / 1048576, 1)} ${mo}`;
  return `${nf(Math.max(1, Math.round(n / 1024)), 0)} ${ko}`;
}
