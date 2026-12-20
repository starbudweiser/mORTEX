/**
 * Couleurs d'accent de la nouvelle interface. Par défaut, l'orange du « m » du logo. La teinte de remplissage sert à l'aperçu dans
 * Réglages ; les variantes sombre et sable (texte, liens) sont dans flatmat.css, sous
 * :root[data-accent]. Toutes passent 4,5:1 avec le texte des boutons et sur les fonds.
 */
export const ACCENTS = [
  { key: "logo", label: "Logo orange", fill: "#f59e0b" },
  { key: "blue", label: "Blue", fill: "#0369a1" },
  { key: "violet", label: "Violet", fill: "#6d28d9" },
  { key: "pink", label: "Pink", fill: "#be185d" },
  { key: "red", label: "Red", fill: "#b91c1c" },
  { key: "green", label: "Green", fill: "#127336" },
  { key: "graphite", label: "Graphite", fill: "#52525b" },
] as const;

export type AccentKey = (typeof ACCENTS)[number]["key"];
