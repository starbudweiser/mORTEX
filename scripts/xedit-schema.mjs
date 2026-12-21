#!/usr/bin/env node
/**
 * Génère le schéma de comparaison des enregistrements de Skyrim SE à partir des définitions
 * de xEdit (TES5Edit, licence MPL 2.0) : pour chaque type d'enregistrement, ses
 * sous-enregistrements et la structure de leurs données (entiers, nombres à virgule avec leur
 * précision, FormID, textes, octets ignorés, tableaux triés), avec la priorité de conflit de
 * xEdit (ignoré, bénin si ajouté…). Le nettoyeur de mORTEX s'en sert pour dire, comme xEdit,
 * si un enregistrement est identique à son maître.
 *
 * Usage : node scripts/xedit-schema.mjs <dossier Core de xEdit>
 *           src/renderer/src/mortex/engine/cleaner/tes5Schema.generated.ts
 * (Core/wbDefinitionsTES5.pas et Core/wbDefinitionsCommon.pas de
 * https://github.com/TES5Edit/TES5Edit)
 *
 * Ce qui n'est pas compris (union à décideur, fonction inconnue…) devient « raw » : comparé
 * octet pour octet. On ne déclare donc jamais identique ce qu'on ne sait pas lire.
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

// ---------------------------------------------------------------- lecture du Pascal

function tokenize(src) {
  const out = [];
  let i = 0;
  const n = src.length;
  while (i < n) {
    const c = src[i];
    if (c === " " || c === "\t" || c === "\r" || c === "\n") {
      i++;
      continue;
    }
    if (c === "/" && src[i + 1] === "/") {
      while (i < n && src[i] !== "\n") i++;
      continue;
    }
    if (c === "{") {
      const end = src.indexOf("}", i);
      i = end < 0 ? n : end + 1;
      continue;
    }
    if (c === "(" && src[i + 1] === "*") {
      const end = src.indexOf("*)", i);
      i = end < 0 ? n : end + 2;
      continue;
    }
    if (c === "'") {
      let s = "";
      i++;
      while (i < n) {
        if (src[i] === "'") {
          if (src[i + 1] === "'") {
            s += "'";
            i += 2;
            continue;
          }
          i++;
          break;
        }
        s += src[i++];
      }
      // 'a'#13'b' : des morceaux collés
      while (src[i] === "#") {
        let j = i + 1;
        while (/[0-9]/.test(src[j])) j++;
        s += String.fromCharCode(Number(src.slice(i + 1, j)));
        i = j;
      }
      out.push({ k: "str", v: s });
      continue;
    }
    if (c === "$") {
      let j = i + 1;
      while (/[0-9a-fA-F]/.test(src[j])) j++;
      out.push({ k: "num", v: parseInt(src.slice(i + 1, j), 16) });
      i = j;
      continue;
    }
    if (/[0-9]/.test(c)) {
      let j = i;
      while (/[0-9]/.test(src[j])) j++;
      if (src[j] === "." && /[0-9]/.test(src[j + 1])) {
        j++;
        while (/[0-9]/.test(src[j])) j++;
      }
      if ((src[j] === "e" || src[j] === "E") && /[-+0-9]/.test(src[j + 1])) {
        j += 2;
        while (/[0-9]/.test(src[j])) j++;
      }
      out.push({ k: "num", v: Number(src.slice(i, j)) });
      i = j;
      continue;
    }
    if (/[A-Za-z_]/.test(c)) {
      let j = i;
      while (j < n && /[A-Za-z0-9_]/.test(src[j])) j++;
      out.push({ k: "id", v: src.slice(i, j) });
      i = j;
      continue;
    }
    const two = src.slice(i, i + 2);
    if ([":=", "<=", ">=", "<>", ".."].includes(two)) {
      out.push({ k: "op", v: two });
      i += 2;
      continue;
    }
    out.push({ k: "op", v: c });
    i++;
  }
  return out;
}

/** Analyseur d'expressions Pascal (appels, tableaux, chaînes de méthodes, opérateurs). */
class Parser {
  constructor(toks, pos = 0) {
    this.t = toks;
    this.p = pos;
  }
  peek(o = 0) {
    return this.t[this.p + o];
  }
  is(v, o = 0) {
    const t = this.peek(o);
    return t !== undefined && t.k !== "str" && t.v === v;
  }
  isId(v, o = 0) {
    const t = this.peek(o);
    return t !== undefined && t.k === "id" && t.v.toLowerCase() === v.toLowerCase();
  }
  eat(v) {
    if (!this.is(v))
      throw new Error(`attendu ${v} à ${this.p}, trouvé ${JSON.stringify(this.peek())}`);
    this.p++;
  }
  expr() {
    let left = this.unary();
    for (;;) {
      const t = this.peek();
      if (t === undefined) return left;
      const op =
        t.k === "op" && ["+", "-", "*", "/", "=", "<", ">", "<=", ">=", "<>"].includes(t.v)
          ? t.v
          : t.k === "id" &&
              ["or", "and", "div", "mod", "in", "xor", "shl", "shr"].includes(t.v.toLowerCase())
            ? t.v.toLowerCase()
            : undefined;
      if (op === undefined) return left;
      this.p++;
      const right = this.unary();
      left = { k: "bin", op, a: left, b: right };
    }
  }
  unary() {
    if (this.is("-")) {
      this.p++;
      const v = this.unary();
      return v.k === "num" ? { k: "num", v: -v.v } : { k: "neg", a: v };
    }
    if (this.isId("not")) {
      this.p++;
      return { k: "not", a: this.unary() };
    }
    if (this.is("@")) {
      this.p++;
      return this.unary();
    }
    return this.postfix(this.primary());
  }
  primary() {
    const t = this.peek();
    if (t === undefined) throw new Error("fin inattendue");
    if (t.k === "num" || t.k === "str") {
      this.p++;
      return t;
    }
    if (t.k === "op" && t.v === "(") {
      this.p++;
      const e = this.expr();
      this.eat(")");
      return e;
    }
    if (t.k === "op" && t.v === "[") {
      this.p++;
      const items = [];
      while (!this.is("]")) {
        let e = this.expr();
        if (this.is("..")) {
          this.p++;
          e = { k: "range", a: e, b: this.expr() };
        }
        items.push(e);
        if (this.is(",")) this.p++;
        else break;
      }
      this.eat("]");
      return { k: "arr", items };
    }
    if (t.k === "op" && t.v === "#") {
      this.p++;
      const n = this.peek();
      this.p++;
      return { k: "str", v: String.fromCharCode(n.v) };
    }
    if (t.k === "id" && ["function", "procedure"].includes(t.v.toLowerCase())) {
      // fonction anonyme passée en argument : sautée jusqu'à son « end »
      let depth = 0;
      for (; this.p < this.t.length; this.p++) {
        const x = this.t[this.p];
        const v = x.k === "id" ? x.v.toLowerCase() : "";
        if (v === "begin" || v === "case" || v === "try") depth++;
        if (v === "end") {
          depth--;
          if (depth === 0) {
            this.p++;
            break;
          }
        }
      }
      return { k: "id", v: "<lambda>" };
    }
    if (t.k === "id") {
      this.p++;
      return { k: "id", v: t.v };
    }
    throw new Error(`jeton inattendu ${JSON.stringify(t)} à ${this.p}`);
  }
  args() {
    this.eat("(");
    const list = [];
    while (!this.is(")")) {
      list.push(this.expr());
      // paramètre formaté « x: 4 » (Format), ignoré
      if (this.is(":")) {
        this.p++;
        this.expr();
      }
      if (this.is(",")) this.p++;
      else break;
    }
    this.eat(")");
    return list;
  }
  postfix(e) {
    for (;;) {
      if (this.is("(")) {
        e = { k: "call", f: e, args: this.args() };
        continue;
      }
      if (this.is(".") && this.peek(1)?.k === "id") {
        this.p++;
        const name = this.peek().v;
        this.p++;
        e = { k: "meth", obj: e, name, args: this.is("(") ? this.args() : [] };
        continue;
      }
      if (this.is("^")) {
        this.p++;
        continue;
      }
      return e;
    }
  }
}

// ---------------------------------------------------------------- fonctions de la bibliothèque commune

/** Fonctions `function TwbGameDefCommon.wbX(params): T; begin … Result := expr; … end;`. */
function collectFunctions(toks, owner) {
  const fns = new Map();
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (!(t.k === "id" && t.v.toLowerCase() === "function")) continue;
    // « function TClasse.wbX(… » (versions récentes) ou « function wbX(… » (4.1.5)
    const owned = toks[i + 1]?.v === owner && toks[i + 2]?.v === ".";
    if (!owned && toks[i + 2]?.v === ".") continue;
    const name = owned ? toks[i + 3].v : toks[i + 1].v;
    let j = owned ? i + 4 : i + 2;
    const params = [];
    if (toks[j]?.v === "(") {
      // (const a: T = d; b, c: T)
      j++;
      let names = [];
      while (j < toks.length && toks[j].v !== ")") {
        const tk = toks[j];
        if (tk.k === "id" && ["const", "var", "out"].includes(tk.v.toLowerCase())) {
          j++;
          continue;
        }
        if (tk.k === "id") {
          names.push(tk.v);
          j++;
          if (toks[j].v === ",") {
            j++;
            continue;
          }
          if (toks[j].v === ":") {
            j++;
            const type = [];
            while (toks[j].v !== ";" && toks[j].v !== ")" && toks[j].v !== "=")
              type.push(toks[j++].v);
            let def;
            if (toks[j].v === "=") {
              j++;
              const pr = new Parser(toks, j);
              def = pr.expr();
              j = pr.p;
            }
            for (const n of names) params.push({ name: n, type: type.join(" "), def });
            names = [];
            if (toks[j].v === ";") j++;
            continue;
          }
        }
        j++;
      }
      j++;
    }
    // corps : de « begin » à son « end » assorti
    // une implémentation est suivie (après ses directives) de var/const/type/begin ;
    // sinon c'est une simple déclaration (interface, classe, forward) : ignorée
    let k2 = j;
    while (k2 < toks.length && toks[k2].v !== ";") k2++;
    const DIRECTIVES = [
      "overload",
      "inline",
      "virtual",
      "override",
      "reintroduce",
      "static",
      "stdcall",
      "register",
    ];
    while (toks[k2]?.v === ";" && DIRECTIVES.includes(String(toks[k2 + 1]?.v).toLowerCase()))
      k2 += 2;
    const after = String(toks[k2 + 1]?.v ?? "").toLowerCase();
    if (!["begin", "var", "const", "type", "label"].includes(after)) {
      i = k2;
      continue;
    }
    while (j < toks.length && !(toks[j].k === "id" && toks[j].v.toLowerCase() === "begin")) j++;
    let depth = 0;
    const start = j;
    for (; j < toks.length; j++) {
      const v = toks[j].k === "id" ? toks[j].v.toLowerCase() : "";
      if (v === "begin" || v === "case" || v === "try") depth++;
      if (v === "end") {
        depth--;
        if (depth === 0) break;
      }
    }
    const body = toks.slice(start, j + 1);
    const results = [];
    for (let k = 0; k < body.length; k++) {
      if (body[k].k === "id" && body[k].v === "Result" && body[k + 1]?.v === ":=") {
        const pr = new Parser(body, k + 2);
        try {
          results.push(pr.expr());
        } catch {
          results.push(null);
        }
      }
    }
    const list = fns.get(name.toLowerCase()) ?? [];
    list.push({ params, results });
    fns.set(name.toLowerCase(), list);
    i = j;
  }
  return fns;
}

// ---------------------------------------------------------------- interprétation

const SIG = /^[A-Z0-9_]{4}$/;
const INT_SIZE = {
  itU8: 1,
  itS8: 1,
  itU16: 2,
  itS16: 2,
  itU32: 4,
  itS32: 4,
  itU64: 8,
  itS64: 8,
  itU6to30: -1,
};
const PRIORITIES = {
  cpIgnore: "ignore",
  cpNormal: undefined,
  cpCritical: undefined,
  cpFormID: undefined,
  cpNormalIgnoreEmpty: "ignoreEmpty",
  cpBenign: "benign",
  cpBenignIfAdded: "benignIfAdded",
  cpTranslate: undefined,
  cpOverride: "override",
};
const RAW = { t: "raw" };
const CANON = new Map(
  [
    "Cardinal",
    "IfThen",
    "Int64",
    "Integer",
    "IsCS",
    "IsFNV",
    "IsFO3",
    "IsFO4",
    "IsFO4Plus",
    "IsFO76",
    "IsSF1",
    "IsSSE",
    "IsTES4",
    "IsTES4FO3",
    "IsTES5",
    "IsTES5VR",
    "Sig2Int",
    "arr",
    "bin",
    "call",
    "div",
    "group",
    "id",
    "meth",
    "neg",
    "num",
    "rarray",
    "str",
    "sub",
    "val",
    "wbArray",
    "wbArrayS",
    "wbBelowVersion",
    "wbByteArray",
    "wbDiv",
    "wbDouble",
    "wbEmpty",
    "wbEnum",
    "wbFlags",
    "wbFlagsList",
    "wbFloat",
    "wbFloatAngle",
    "wbFormID",
    "wbFormIDCK",
    "wbFormIDCk",
    "wbFormIDCkNoReach",
    "wbFormaterUnion",
    "wbFromVersion",
    "wbInteger",
    "wbLString",
    "wbLStringKC",
    "wbLenString",
    "wbRArray",
    "wbRArrayS",
    "wbRStruct",
    "wbRStructExSK",
    "wbRStructSK",
    "wbRStructs",
    "wbRUnion",
    "wbSparseFlags",
    "wbString",
    "wbStringForward",
    "wbStruct",
    "wbStructC",
    "wbStructExSK",
    "wbStructSK",
    "wbSubRecord",
    "wbUnion",
    "wbUnknown",
    "wbUnused",
  ].map((n) => [n.toLowerCase(), n]),
);

class Interp {
  constructor(fns, globals) {
    this.fns = fns;
    this.vars = globals;
    this.unknown = new Map();
  }
  note(name) {
    this.unknown.set(name, (this.unknown.get(name) ?? 0) + 1);
  }
  /** Valeur Pascal d'une expression : nombre, texte, booléen, liste, schéma ou identifiant. */
  value(e, env) {
    switch (e.k) {
      case "num":
      case "str":
        return e.v;
      case "arr":
        return { list: e.items.map((x) => this.value(x, env)) };
      case "neg": {
        const v = this.value(e.a, env);
        return typeof v === "number" ? -v : undefined;
      }
      case "bin": {
        const a = this.value(e.a, env);
        const b = this.value(e.b, env);
        if (typeof a === "number" && typeof b === "number") {
          switch (e.op) {
            case "+":
              return a + b;
            case "-":
              return a - b;
            case "*":
              return a * b;
            case "/":
              return a / b;
            case "div":
              return Math.trunc(a / b);
          }
        }
        if (typeof a === "string" && typeof b === "string" && e.op === "+") return a + b;
        return undefined;
      }
      case "id": {
        const name = e.v;
        if (env.has(name.toLowerCase())) return env.get(name.toLowerCase());
        if (name === "True") return true;
        if (name === "False") return false;
        if (name === "nil") return null;
        if (name in PRIORITIES) return { cp: name };
        if (name in INT_SIZE) return { it: name };
        if (SIG.test(name)) return { sig: name };
        if (this.vars.has(name.toLowerCase())) return this.vars.get(name.toLowerCase());
        if (name === "Pi") return Math.PI;
        if (this.fns.has(name.toLowerCase())) return this.call(name, [], env);
        return { ident: name };
      }
      case "meth":
        return this.method(this.value(e.obj, env), e.name, e.args, env);
      case "call": {
        if (e.f.k === "id") return this.call(e.f.v, e.args, env);
        return undefined;
      }
      default:
        return undefined;
    }
  }
  method(obj, name, args, env) {
    if (obj === undefined || obj === null || typeof obj !== "object" || !obj.schema) return obj;
    const lower = name.toLowerCase();
    if (lower === "setrequired" || lower.startsWith("include") || lower.startsWith("exclude"))
      return obj;
    if (lower === "setgetcp") {
      // priorité calculée par une fonction : on garde la normale (comparaison stricte)
      return obj;
    }
    if (lower === "setcountpath" || lower.startsWith("setsummary") || lower.startsWith("setdont"))
      return obj;
    return obj;
  }
  priority(args) {
    for (const a of args) if (a && typeof a === "object" && "cp" in a) return PRIORITIES[a.cp];
    return undefined;
  }
  /** Les arguments évalués, plus la signature en tête si elle y est. */
  split(args, env) {
    const vals = args.map((a) => this.value(a, env));
    if (vals[0] && typeof vals[0] === "object" && "sig" in vals[0])
      return { sig: vals[0].sig, vals: vals.slice(1) };
    return { sig: undefined, vals };
  }
  member(sig, def, p) {
    return { schema: true, kind: "sub", sig, v: def, p };
  }
  val(node, p) {
    return { schema: true, kind: "val", ...node, ...(p ? { p } : {}) };
  }
  asVal(x) {
    if (x && x.schema && x.kind === "val") return x;
    return this.val(RAW);
  }
  wrap(sig, node, p) {
    const v = this.val(node, p);
    return sig !== undefined ? this.member(sig, v, p) : v;
  }
  call(rawName, args, env) {
    // Pascal ignore la casse (xEdit écrit parfois « wbIntegeR »)
    const name = CANON.get(rawName.toLowerCase()) ?? rawName;
    const { sig, vals } = this.split(args, env);
    const p = this.priority(vals);
    const nums = vals.filter((v) => typeof v === "number");
    switch (name) {
      case "wbInteger": {
        const it = vals.find((v) => v && typeof v === "object" && "it" in v);
        const size = it ? INT_SIZE[it.it] : undefined;
        if (size === undefined || size < 0) return this.wrap(sig, RAW, p);
        return this.wrap(sig, { t: "int", n: size }, p);
      }
      case "wbFloat":
      case "wbDouble": {
        // (nom, priorité, requis, échelle, décimales) : positions fixes après le nom
        const rest = vals.slice(1);
        const scale = typeof rest[2] === "number" ? rest[2] : 1;
        const digits =
          typeof rest[3] === "number" && rest[3] >= 0 ? rest[3] : name === "wbDouble" ? 12 : 6;
        return this.wrap(sig, { t: name === "wbDouble" ? "double" : "float", d: digits, scale }, p);
      }
      case "wbFloatAngle":
        return this.wrap(sig, { t: "float", d: 4, scale: 180 / Math.PI, angle: true }, p);
      case "wbFormID":
      case "wbFormIDCk":
      case "wbFormIDCK":
      case "wbFormIDCkNoReach":
        return this.wrap(sig, { t: "fid" }, p);
      case "wbString":
      case "wbStringForward": {
        const size = typeof vals[1] === "number" ? vals[1] : 0;
        return this.wrap(sig, size > 0 ? { t: "bytes", n: size } : { t: "str" }, p);
      }
      case "wbLString":
      case "wbLStringKC":
        return this.wrap(sig, { t: "lstr" }, p);
      case "wbLenString":
        return this.wrap(sig, { t: "bytes", n: 0 }, p);
      case "wbByteArray": {
        const size = typeof vals[1] === "number" ? vals[1] : 0;
        return this.wrap(sig, { t: "bytes", n: size }, p);
      }
      case "wbUnknown":
        return this.wrap(sig, { t: "bytes", n: 0 }, p);
      case "wbUnused": {
        const size = typeof vals[0] === "number" ? vals[0] : 0;
        return this.wrap(sig, { t: "bytes", n: size > 0 ? size : 0 }, "ignore");
      }
      case "wbEmpty":
        return this.wrap(sig, { t: "empty" }, p);
      case "wbStruct":
      case "wbStructSK":
      case "wbStructExSK":
      case "wbStructC": {
        const list = vals.find(
          (v) => v && typeof v === "object" && "list" in v && v.list.some((x) => x && x.schema),
        );
        if (list === undefined) return this.wrap(sig, RAW, p);
        const m = list.list.map((x) => this.asVal(x));
        return this.wrap(sig, { t: "struct", m }, p);
      }
      case "wbArray":
      case "wbArrayS": {
        // (nom, élément, nombre…)
        const elem = vals.find((v) => v && v.schema);
        if (elem === undefined) return this.wrap(sig, RAW, p);
        const after = vals.slice(vals.indexOf(elem) + 1);
        let count = typeof after[0] === "number" ? after[0] : 0;
        if (after[0] && typeof after[0] === "object" && "list" in after[0])
          count = after[0].list.length;
        if (![0, -1, -2, -4].includes(count) && count < 0) return this.wrap(sig, RAW, p);
        return this.wrap(
          sig,
          { t: "array", e: this.asVal(elem), c: count, sorted: name === "wbArrayS" },
          p,
        );
      }
      case "wbUnion":
      case "wbFormaterUnion":
        return this.wrap(sig, RAW, p);
      case "wbRStruct":
      case "wbRStructSK":
      case "wbRStructExSK":
      case "wbRStructs": {
        const list = vals.find(
          (v) => v && typeof v === "object" && "list" in v && v.list.some((x) => x && x.schema),
        );
        if (list === undefined) return { schema: true, kind: "group", m: [] };
        return { schema: true, kind: "group", m: list.list.filter((x) => x && x.schema) };
      }
      case "wbRArray":
      case "wbRArrayS": {
        const elem = vals.find((v) => v && v.schema);
        return { schema: true, kind: "rarray", e: elem ?? null, sorted: name === "wbRArrayS" };
      }
      case "wbRUnion": {
        const list = vals.find((v) => v && typeof v === "object" && "list" in v);
        return {
          schema: true,
          kind: "group",
          m: (list?.list ?? []).filter((x) => x && x.schema),
          union: true,
        };
      }
      // jeu visé : Skyrim Special Edition
      case "IsTES5":
      case "IsSSE":
        // IsSSE(a, b) : a pour Skyrim SE, b sinon (4.1.5)
        if (args.length >= 2) return this.value(args[0], env);
        return true;
      case "IsTES4":
      case "IsFO3":
      case "IsTES4FO3":
      case "IsFO4Plus":
      case "IsFO4":
      case "IsSF1":
      case "IsFO76":
      case "IsCS":
      case "IsTES5VR":
      case "IsFNV":
        return false;
      case "IfThen": {
        const c = this.value(args[0], env);
        return c === true
          ? this.value(args[1], env)
          : c === false
            ? this.value(args[2], env)
            : undefined;
      }
      case "Sig2Int":
      case "Int64":
      case "Cardinal":
      case "Integer":
        return this.value(args[0], env);
      // champs apparus avec une version du format : présents dans Skyrim SE (format 44)
      case "wbFromVersion": {
        const v = vals.find((x) => x && x.schema);
        return v ?? this.wrap(sig, RAW, p);
      }
      case "wbBelowVersion":
        return this.wrap(sig, RAW, p);
      case "wbSubRecord": {
        const v = vals.find((x) => x && x.schema && x.kind === "val");
        return sig !== undefined
          ? this.member(sig, v ?? this.val(RAW), p ?? v?.p)
          : (v ?? this.val(RAW));
      }
      case "wbFlags":
      case "wbEnum":
      case "wbFlagsList":
      case "wbSparseFlags":
      case "wbDiv":
        return { ident: name };
    }
    // fonction de la bibliothèque commune ou de ce fichier
    const overloads = this.fns.get(name.toLowerCase());
    if (overloads !== undefined) {
      const withSig = sig !== undefined;
      const fn =
        overloads.find(
          (o) =>
            (o.params[0]?.type === "TwbSignature") === withSig && o.params.length >= args.length,
        ) ??
        overloads.find((o) => o.params.length >= args.length) ??
        overloads[0];
      if (fn.results.length !== 1 || fn.results[0] === null) {
        this.note(name);
        return this.wrap(sig, RAW, p);
      }
      const local = new Map();
      fn.params.forEach((prm, i) => {
        const v =
          i < args.length
            ? this.value(args[i], env)
            : prm.def
              ? this.value(prm.def, new Map())
              : undefined;
        local.set(prm.name.toLowerCase(), v);
      });
      if (this.depth > 30) return this.wrap(sig, RAW, p);
      this.depth = (this.depth ?? 0) + 1;
      try {
        return this.value(fn.results[0], local);
      } finally {
        this.depth--;
      }
    }
    this.note(name);
    return this.wrap(sig, RAW, p);
  }
}

// ---------------------------------------------------------------- forme de sortie

/** Un membre d'enregistrement (sous-enregistrement, groupe, liste) et pas une simple valeur. */
const isMember = (x) => !!x && x.schema === true && x.kind !== "val";

function plain(x) {
  if (!x || !x.schema) return null;
  switch (x.kind) {
    case "val": {
      const { schema, kind, ...rest } = x;
      if (rest.m) rest.m = rest.m.map(plain);
      if (rest.e) rest.e = plain(rest.e);
      return rest;
    }
    case "sub":
      return { sig: x.sig, v: plain(x.v), ...(x.p ? { p: x.p } : {}) };
    case "group":
      return {
        g: x.m.filter(isMember).map(plain).filter(Boolean),
        ...(x.union ? { union: true } : {}),
      };
    case "rarray":
      return { r: isMember(x.e) ? plain(x.e) : null, ...(x.sorted ? { sorted: true } : {}) };
  }
  return null;
}

// ---------------------------------------------------------------- programme

const [coreDir, outFile] = process.argv.slice(2);
if (!coreDir || !outFile) {
  console.error("usage : node scripts/xedit-schema.mjs <xEdit/Core> <sortie.json>");
  process.exit(1);
}
const common = tokenize(readFileSync(path.join(coreDir, "wbDefinitionsCommon.pas"), "latin1"));
const tes5 = tokenize(readFileSync(path.join(coreDir, "wbDefinitionsTES5.pas"), "latin1"));
const fns = new Map([
  ...collectFunctions(common, "TwbGameDefCommon"),
  ...collectFunctions(tes5, "TwbGameDefTES5"),
]);

const vars = new Map();
const interp = new Interp(fns, vars);
const records = {};

// corps de TwbGameDefTES5.Define : affectations et enregistrements, dans l'ordre
let i = tes5.findIndex(
  (t, k) =>
    t.v === "procedure" && tes5[k + 1]?.v === "TwbGameDefTES5" && tes5[k + 3]?.v === "Define",
);
// 4.1.5 : procédures DefineTES5, DefineTES5a… à la suite
if (i < 0) i = tes5.findIndex((t, k) => t.v === "procedure" && tes5[k + 1]?.v === "DefineTES5");
const refBody = (() => {
  let k = tes5.findIndex(
    (t, q) =>
      t.v === "procedure" &&
      tes5[q + 1]?.v === "TwbGameDefTES5" &&
      tes5[q + 3]?.v === "ReferenceRecord",
  );
  // 4.1.5 : procédure libre « procedure ReferenceRecord(… » ; on saute sa déclaration
  if (k < 0) {
    const all = tes5
      .map((t, q) => q)
      .filter((q) => tes5[q].v === "procedure" && tes5[q + 1]?.v === "ReferenceRecord");
    k = all[all.length - 1] ?? -1;
  }
  return tes5.findIndex(
    (t, q) => q > k && (t.v === "RegisterRefRecordDef" || t.v === "wbRefRecord"),
  );
})();

function register(argsStart, env) {
  const pr = new Parser(tes5, argsStart);
  const args = pr.args();
  const vals = args.map((a) => interp.value(a, env));
  const sig = vals[0]?.sig;
  if (!sig) return pr.p;
  const list = vals
    .slice(1)
    .find((v) => v && typeof v === "object" && "list" in v && v.list.some((x) => x && x.schema));
  records[sig] = (list?.list ?? []).filter(isMember).map(plain).filter(Boolean);
  return pr.p;
}

let failures = 0;
// variables globales du fichier commun (4.1.5 : wbPosRot := wbVec3PosRot; …)
for (let k = 0; k < common.length; k++) {
  const at = common[k].k === "id" && common[k].v.toLowerCase() === "var" ? k + 1 : k;
  const name = common[at];
  if (
    name?.k === "id" &&
    /^wb/.test(name.v) &&
    common[at + 1]?.v === ":=" &&
    common[at - 1]?.v !== "."
  ) {
    try {
      const pr = new Parser(common, at + 2);
      const e = pr.expr();
      const v = interp.value(e, new Map());
      if (v !== undefined && !(v && typeof v === "object" && "ident" in v))
        vars.set(name.v.toLowerCase(), v);
      k = pr.p - 1;
    } catch {
      // expression hors de portée de ce lecteur : variable laissée de côté
    }
  }
}
for (; i < tes5.length; i++) {
  const t = tes5[i];
  if (t.k !== "id") continue;
  try {
    if (
      ["RegisterRecordDef", "RegisterRefRecordDef", "wbRecord", "wbRefRecord"].includes(t.v) &&
      tes5[i + 1]?.v === "(" &&
      tes5[i + 2]?.k === "id" &&
      SIG.test(tes5[i + 2].v)
    ) {
      i = register(i + 1, new Map()) - 1;
      continue;
    }
    if (t.v === "ReferenceRecord" && tes5[i + 1]?.v === "(" && tes5[i - 1]?.v !== "procedure") {
      const pr = new Parser(tes5, i + 1);
      const args = pr.args();
      const env = new Map([
        ["asignature", interp.value(args[0], new Map())],
        ["aname", interp.value(args[1], new Map())],
      ]);
      register(refBody + 1, env);
      i = pr.p - 1;
      continue;
    }
    // wbX := expr;   var wbX := expr;
    const at = t.v.toLowerCase() === "var" ? i + 1 : i;
    const name = tes5[at];
    if (name?.k === "id" && /^wb/.test(name.v) && tes5[at + 1]?.v === ":=") {
      const pr = new Parser(tes5, at + 2);
      const e = pr.expr();
      vars.set(name.v.toLowerCase(), interp.value(e, new Map()));
      i = pr.p - 1;
    }
  } catch (err) {
    failures++;
    if (process.env.DEBUG)
      console.error(
        "échec",
        tes5[i]?.v,
        tes5[i + 2]?.v,
        err.message,
        JSON.stringify(
          tes5
            .slice(
              Number(err.message.match(/à (\d+)/)?.[1] ?? 0) - 6,
              Number(err.message.match(/à (\d+)/)?.[1] ?? 0) + 3,
            )
            .map((x) => x.v),
        ),
      );
  }
}

// Table des fonctions de condition (wbCTDAFunctions) : types de leurs paramètres, qui disent
// comment xEdit lit et compare les paramètres d'une condition (CTDA).
const ctda = {};
for (const m of readFileSync(path.join(coreDir, "wbDefinitionsTES5.pas"), "latin1").matchAll(
  /\(Index:\s*(\d+);\s*Name:\s*'[^']*'([^)]*)\)/g,
)) {
  const types = [...m[2].replace(/\{[^}]*\}/g, "").matchAll(/ParamType(\d):\s*(\w+)/g)];
  const row = [];
  for (const [, n, t] of types) row[Number(n) - 1] = t;
  ctda[m[1]] = [row[0] ?? "ptNone", row[1] ?? "ptNone", row[2] ?? "ptNone"];
}
const data = JSON.stringify({
  source: "TES5Edit 4.1.5f wbDefinitionsTES5.pas (MPL 2.0)",
  records,
  ctda,
});
writeFileSync(
  outFile,
  outFile.endsWith(".ts")
    ? `/* eslint-disable */\n// Généré par scripts/xedit-schema.mjs depuis les définitions de xEdit\n// (https://github.com/TES5Edit/TES5Edit, licence MPL 2.0). Ne pas modifier à la main.\nimport type { ISchema } from "./schema";\n\nexport const TES5_SCHEMA: ISchema = ${data};\n`
    : `${data}\n`,
);
const unknown = [...interp.unknown].sort((a, b) => b[1] - a[1]);
console.log(
  `${Object.keys(records).length} types d'enregistrement, ${Object.keys(ctda).length} fonctions de condition, ${failures} instructions non lues, fonctions inconnues :`,
  unknown
    .slice(0, 25)
    .map(([k, v]) => `${k}×${v}`)
    .join(" "),
);
