/**
 * Point d'entrée de la nouvelle interface dans le moteur : une page de Vortex enregistrée avec
 * ce garde affiche la page mORTEX. La page d'origine n'est plus montée (l'ancienne interface est
 * retirée) ; elle reste en argument pour que l'enregistrement ne change que d'une ligne dans le
 * code de Vortex, ce qui garde les fusions avec Vortex simples. La page mORTEX reçoit les mêmes
 * propriétés que la page d'origine (rappels fournis par l'extension).
 */
import React, { type ComponentType, createContext, type FC, useContext } from "react";

/**
 * Le moteur garde montées les pages déjà ouvertes. Une page mORTEX sait par ce contexte si
 * elle est la page affichée : sinon elle se masque, et ce qu'elle pose hors d'elle (panneau
 * de détail) n'apparaît pas.
 */
const PageActiveContext = createContext(true);

export const usePageActive = (): boolean => useContext(PageActiveContext);

export function withMortexPage<P extends object>(
  original: ComponentType<P>,
  mortex: ComponentType<P>,
): FC<P> {
  const Mortex = mortex;
  const Switch: FC<P> = (props) => {
    const active = (props as { active?: boolean }).active !== false;
    // même arbre que la page soit affichée ou non, pour qu'elle garde son état
    return (
      <PageActiveContext.Provider value={active}>
        <div className={active ? "mx-pagebox" : "mx-pagebox mx-off"}>
          <Mortex {...props} />
        </div>
      </PageActiveContext.Provider>
    );
  };
  Switch.displayName = `withMortexPage(${original.displayName ?? original.name ?? "Page"})`;
  return Switch;
}
