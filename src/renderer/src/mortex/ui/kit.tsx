/**
 * Briques de page de la maquette Flat Mat, communes à toutes les pages mORTEX :
 * en-tête (« ph »), commande segmentée (« segc »), interrupteur (« sw »), pastille (« pill »),
 * champ de recherche (« field ») et liste à lignes fixes rendue par fenêtre (« rows »).
 * Le balisage et les classes sont ceux de la maquette, préfixés mx-.
 */
import React, {
  type FC,
  type ReactNode,
  type UIEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useSelector } from "react-redux";

import type { IState } from "@/types/IState";

import { I, type IconName } from "./icons";

/**
 * Coefficient des hauteurs de la nouvelle interface : la moitié de l'agrandissement choisi
 * dans Réglages › Taille du texte (1 à 100 %, 1,25 à 150 %), comme --mx-k dans flatmat.css.
 * Les listes virtuelles en ont besoin pour connaître la hauteur exacte de leurs lignes.
 */
export function useSizeScale(): number {
  const textScale = useSelector((state: IState) => state.settings.window.matTextScale ?? 1);
  return 0.5 + textScale * 0.5;
}

export const PageHeader: FC<{ title: ReactNode; sub?: ReactNode; children?: ReactNode }> = ({
  title,
  sub,
  children,
}) => (
  <div className="mx-ph">
    <div className="mx-tt">
      <h2>{title}</h2>
      {sub !== undefined && <p>{sub}</p>}
    </div>
    {children}
  </div>
);

export const Button: FC<{
  icon?: IconName;
  primary?: boolean;
  danger?: boolean;
  disabled?: boolean;
  title?: string;
  className?: string;
  onClick?: (evt: React.MouseEvent<HTMLButtonElement>) => void;
  children?: ReactNode;
}> = ({ icon, primary, danger, disabled, title, className, onClick, children }) => (
  <button
    className={["mx-btn", primary ? "mx-pri" : "", danger ? "mx-danger" : "", className ?? ""]
      .filter(Boolean)
      .join(" ")}
    disabled={disabled}
    title={title}
    type="button"
    onClick={onClick}
  >
    {icon !== undefined && <I name={icon} />}
    {children}
  </button>
);

export interface ISegment<K extends string> {
  key: K;
  label: ReactNode;
  count?: number;
}

export function Segmented<K extends string>({
  items,
  value,
  onChange,
}: {
  items: Array<ISegment<K>>;
  value: K;
  onChange: (key: K) => void;
}): React.JSX.Element {
  return (
    <div className="mx-segc" role="tablist">
      {items.map((item) => (
        <button
          key={item.key}
          aria-selected={item.key === value}
          className={item.key === value ? "mx-on" : undefined}
          role="tab"
          type="button"
          onClick={() => onChange(item.key)}
        >
          {item.label}
          {item.count !== undefined && <em className="mx-tnum">{item.count.toLocaleString()}</em>}
        </button>
      ))}
    </div>
  );
}

export const Switch: FC<{
  on: boolean;
  disabled?: boolean;
  label: string;
  onChange?: (on: boolean) => void;
}> = ({ on, disabled, label, onChange }) => (
  <button
    aria-checked={on}
    aria-label={label}
    className={`mx-sw${on ? " mx-on" : ""}`}
    disabled={disabled}
    role="switch"
    type="button"
    onClick={(evt) => {
      evt.stopPropagation();
      onChange?.(!on);
    }}
  />
);

export type PillKind = "ok" | "upd" | "conf" | "warn" | "off";

export const Pill: FC<{ kind: PillKind; icon?: IconName; title?: string; children: ReactNode }> = ({
  kind,
  icon,
  title,
  children,
}) => (
  <span className={`mx-pill mx-${kind}`} title={title}>
    {icon !== undefined && <I name={icon} />}
    {children}
  </span>
);

export const SearchField: FC<{
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
}> = ({ value, placeholder, onChange }) => (
  <label className="mx-field">
    <I name="search" />
    <input
      placeholder={placeholder}
      spellCheck={false}
      type="search"
      value={value}
      onChange={(evt) => onChange(evt.target.value)}
      onKeyDown={(evt) => {
        if (evt.key === "Escape") onChange("");
      }}
    />
  </label>
);

export interface IMenuItem {
  label: string;
  icon?: IconName;
  danger?: boolean;
  disabled?: boolean;
  title?: string;
  onSelect: () => void;
}

/**
 * Menu flottant posé dans la fenêtre à une position donnée (bouton ⋯ ou clic droit), hors
 * des listes qui défilent pour ne jamais être rogné. Se ferme au clic dehors ou sur Échap.
 */
export const FloatingMenu: FC<{
  at: { x: number; y: number; alignRight?: boolean };
  items: Array<IMenuItem | "sep">;
  onClose: () => void;
}> = ({ at, items, onClose }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number }>({ left: at.x, top: at.y });

  useLayoutEffect(() => {
    const el = ref.current;
    if (el === null) return;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    let left = at.alignRight === true ? at.x - w : at.x;
    let top = at.y;
    left = Math.max(8, Math.min(left, window.innerWidth - w - 8));
    if (top + h > window.innerHeight - 8) top = Math.max(8, top - h - 36);
    setPos({ left, top });
  }, [at]);

  useEffect(() => {
    const onDown = (evt: MouseEvent) => {
      if (!ref.current?.contains(evt.target as Node)) onClose();
    };
    const onKey = (evt: KeyboardEvent) => {
      if (evt.key === "Escape") onClose();
    };
    window.addEventListener("mousedown", onDown, true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("blur", onClose);
    return () => {
      window.removeEventListener("mousedown", onDown, true);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("blur", onClose);
    };
  }, [onClose]);

  return (
    <div
      ref={ref}
      className="mx-pop mx-flo mx-fixed"
      role="menu"
      style={{ left: pos.left, top: pos.top }}
    >
      {items.map((item, idx) =>
        item === "sep" ? (
          <div key={`sep${idx}`} className="mx-popsep" />
        ) : (
          <button
            key={item.label}
            className={`mx-popit${item.danger ? " mx-popdanger" : ""}`}
            disabled={item.disabled}
            role="menuitem"
            title={item.title}
            type="button"
            onClick={() => {
              onClose();
              item.onSelect();
            }}
          >
            <span className="mx-popck">{item.icon !== undefined && <I name={item.icon} />}</span>
            {item.label}
          </button>
        ),
      )}
    </div>
  );
};

/**
 * Liste à lignes de hauteur fixe : seules les lignes visibles sont rendues, ce qui garde
 * fluide un ordre de chargement de plusieurs milliers de plugins.
 */
export function VirtualRows<T>({
  items,
  rowHeight,
  renderRow,
  scrollToIndex,
  overscan = 8,
  head,
}: {
  items: T[];
  rowHeight: number;
  renderRow: (item: T, index: number) => ReactNode;
  scrollToIndex?: number;
  overscan?: number;
  /** contenu de hauteur libre posé avant les lignes, qui défile avec elles */
  head?: ReactNode;
}): React.JSX.Element {
  const ref = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [height, setHeight] = useState(600);
  const [headHeight, setHeadHeight] = useState(0);
  const hasHead = head !== undefined;

  useLayoutEffect(() => {
    const el = headRef.current;
    if (el === null) return undefined;
    const observer = new ResizeObserver(() => setHeadHeight(el.offsetHeight));
    observer.observe(el);
    setHeadHeight(el.offsetHeight);
    return () => observer.disconnect();
  }, [hasHead]);

  useLayoutEffect(() => {
    const el = ref.current;
    if (el === null) return undefined;
    const observer = new ResizeObserver(() => setHeight(el.clientHeight));
    observer.observe(el);
    setHeight(el.clientHeight);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (el === null || scrollToIndex === undefined || scrollToIndex < 0) return;
    const top = headHeight + scrollToIndex * rowHeight;
    if (top < el.scrollTop) el.scrollTop = top;
    else if (top + rowHeight > el.scrollTop + el.clientHeight) {
      el.scrollTop = top + rowHeight - el.clientHeight;
    }
  }, [scrollToIndex, rowHeight, headHeight]);

  const onScroll = useCallback((evt: UIEvent<HTMLDivElement>) => {
    setScrollTop(evt.currentTarget.scrollTop);
  }, []);

  const rowsTop = Math.max(0, scrollTop - headHeight);
  const first = Math.max(0, Math.floor(rowsTop / rowHeight) - overscan);
  const last = Math.min(items.length, Math.ceil((rowsTop + height) / rowHeight) + overscan);

  return (
    <div ref={ref} className="mx-rows mx-scroll" onScroll={onScroll}>
      {head !== undefined && <div ref={headRef}>{head}</div>}
      <div style={{ height: items.length * rowHeight, position: "relative" }}>
        <div style={{ transform: `translateY(${first * rowHeight}px)` }}>
          {items.slice(first, last).map((item, i) => renderRow(item, first + i))}
        </div>
      </div>
    </div>
  );
}
