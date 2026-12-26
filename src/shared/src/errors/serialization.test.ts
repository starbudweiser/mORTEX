import { assert, describe, expect, it } from "vitest";

import {
  CycleError,
  HTTPError,
  NotFound,
  ProcessCanceled,
  SetupError,
  UserCanceled,
} from "../types/errors";
import { MortexError } from "./base";
import {
  ORIGIN_REF_KEY,
  type ErrorOriginTracker,
  deserializeMortexError,
  serializeMortexError,
  toWireError,
} from "./serialization";

// All kinds used by the tests are declared locally so the suite isn't tied to
// the shape of the shared kind catalog (which can grow or shift).
declare module "./base" {
  interface MortexErrorKindMap {
    "test:simple": { flag: boolean };
    "test:list": { items: string[] };
    "test:nested": { inner: { code: number } };
    "test:deep": { tag: string };
    "test:middle": { value: number };
    "test:outer": { reason: string };
    "test:tag": { name: string };
  }
}

const makeTracker = (
  namespace: string,
): ErrorOriginTracker & { stash: Map<string, MortexError> } => {
  const stash = new Map<string, MortexError>();
  let seq = 0;
  return {
    namespace,
    stash,
    capture: (err) => {
      const id = `${seq++}`;
      stash.set(id, err);
      return id;
    },
    resolve: (id) => stash.get(id),
  };
};

describe("serializeVortexError / deserializeVortexError", () => {
  it("round-trips message, kind, and data payload", () => {
    const original = new MortexError("hi", { kind: "test:simple", flag: true });
    const out = deserializeMortexError(serializeMortexError(original));

    expect(out.message).toBe("hi");
    assert(out.data.kind === "test:simple");
    expect(out.data.flag).toBe(true);
  });

  it("preserves the transient flag when the classifier set it true", () => {
    const original = new MortexError(
      "retry",
      { kind: "test:simple", flag: false },
      { isTransient: true },
    );
    const wire = serializeMortexError(original);
    expect(wire.isTransient).toBe(true);
    expect(deserializeMortexError(wire).isTransient).toBe(true);
  });

  it("carries a nested cause chain of VortexErrors", () => {
    const root = new MortexError("root", { kind: "test:deep", tag: "r" });
    const middle = new MortexError("mid", { kind: "test:middle", value: 1 }, { cause: root });
    const outer = new MortexError("top", { kind: "test:outer", reason: "x" }, { cause: middle });

    const out = deserializeMortexError(serializeMortexError(outer));
    expect(out.data.kind).toBe("test:outer");

    const cause1 = out.cause;
    assert(cause1 instanceof MortexError);
    expect(cause1.data.kind).toBe("test:middle");

    const cause2 = cause1.cause;
    assert(cause2 instanceof MortexError);
    expect(cause2.data.kind).toBe("test:deep");
    expect(cause2.cause).toBeUndefined();
  });

  it("truncates the cause chain beyond MAX_CAUSE_DEPTH", () => {
    // Build a chain that exceeds the limit so truncation is observable.
    let current: MortexError = new MortexError("innermost", { kind: "test:deep", tag: "r" });
    for (let i = 0; i < 8; i++) {
      current = new MortexError(`level ${i}`, { kind: "test:deep", tag: "r" }, { cause: current });
    }
    const out = deserializeMortexError(serializeMortexError(current));

    let level = 0;
    let err: MortexError | undefined = out;
    while (err?.cause instanceof MortexError) {
      err = err.cause;
      level++;
    }
    expect(level).toBe(5);
  });

  it("coerces a non-VortexError Error cause into a VortexError cause", () => {
    const plain = new Error("root");
    const outer = new MortexError("top", { kind: "test:outer", reason: "x" }, { cause: plain });

    const wire = serializeMortexError(outer);
    expect(wire.cause).toBeDefined();

    const out = deserializeMortexError(wire);
    const cause = out.cause;
    assert(cause instanceof MortexError);
    expect(cause.message).toContain("root");
  });

  it("drops non-Error causes", () => {
    const outer = new MortexError(
      "top",
      { kind: "test:outer", reason: "x" },
      {
        cause: "just a string",
      },
    );

    expect(serializeMortexError(outer).cause).toBeUndefined();
  });

  it("clone-safely carries structured payload values", () => {
    const original = new MortexError("list", { kind: "test:list", items: ["a", "b", "c"] });
    const wire = serializeMortexError(original);
    expect(() => structuredClone(wire)).not.toThrow();

    const deserialized = deserializeMortexError(wire);
    assert(deserialized.data.kind === "test:list");
    expect(deserialized.data.items).toEqual(["a", "b", "c"]);
  });

  it("clone-safely carries nested payload values", () => {
    const original = new MortexError("nested", { kind: "test:nested", inner: { code: 42 } });
    const wire = serializeMortexError(original);
    expect(() => structuredClone(wire)).not.toThrow();

    const deserialized = deserializeMortexError(wire);
    assert(deserialized.data.kind === "test:nested");

    expect(deserialized.data.inner).toMatchObject({ code: 42 });
  });
});

describe("toWireError (boundary entry point)", () => {
  it("passes a VortexError through and tags the ref token", () => {
    const tracker = makeTracker("test");
    const original = new MortexError("boom", { kind: "test:tag", name: "x" });
    const wire = toWireError(original, tracker);

    expect(wire.data.kind).toBe("test:tag");
    expect(wire.data[ORIGIN_REF_KEY]).toBe("test:0");
    expect(tracker.stash.size).toBe(1);
  });

  it("coerces a plain Error into a VortexError", () => {
    const wire = toWireError(new Error("boom"));
    expect(wire.message).toContain("boom");
    expect(wire.data.kind).toBeDefined();
    expect(wire.data[ORIGIN_REF_KEY]).toBeUndefined();
  });

  it("classifies a raw socket hang up rather than sending it as unknown", () => {
    const wire = toWireError(Object.assign(new Error("socket hang up"), { code: "ECONNRESET" }));
    expect(wire.data).toMatchObject({ kind: "os:generic", originalCode: "ECONNRESET" });
    expect(wire.message).toBe("socket hang up");
  });

  it("does not tag a ref token when no tracker is passed", () => {
    const wire = toWireError(new MortexError("hi", { kind: "test:tag", name: "x" }));
    expect(wire.data[ORIGIN_REF_KEY]).toBeUndefined();
  });

  it("preserves the live error object through a tracker round-trip", () => {
    const tracker = makeTracker("renderer");
    const original = new MortexError("hi", { kind: "test:tag", name: "x" });

    const out = deserializeMortexError(toWireError(original, tracker), tracker);
    expect(out).toBe(original);
  });

  it("preserves the live error across a relay (re-serialization in transit)", () => {
    const tracker = makeTracker("renderer");
    const original = new MortexError("hi", { kind: "test:tag", name: "x" });

    const onWire = toWireError(original, tracker);
    expect(onWire.data[ORIGIN_REF_KEY]).toBe("renderer:0");

    // Transit (no tracker): rehydrate, then re-serialize.
    const rehydrated = deserializeMortexError(onWire);
    assert(ORIGIN_REF_KEY in rehydrated.data && rehydrated.data[ORIGIN_REF_KEY] === "renderer:0");

    const relayed = serializeMortexError(rehydrated);
    expect(relayed.data[ORIGIN_REF_KEY]).toBe("renderer:0");

    expect(deserializeMortexError(relayed, tracker)).toBe(original);
  });

  it("carries the throw-site stack across the wire", () => {
    const original = new MortexError("from main", { kind: "test:tag", name: "x" });
    const onWire = serializeMortexError(original);

    expect(onWire.stack).toBe(original.stack);
    expect(deserializeMortexError(onWire).stack).toBe(original.stack);
  });

  it("gives rehydrated errors distinct stacks", () => {
    // Without a stack on the wire every rehydrated error reports the stack of
    // deserializeVortexError itself, which collapses them onto one fingerprint.
    const first = deserializeMortexError(
      serializeMortexError(new MortexError("one", { kind: "test:tag", name: "a" })),
    );
    const second = deserializeMortexError(
      serializeMortexError(new MortexError("two", { kind: "test:tag", name: "b" })),
    );

    expect(first.stack).not.toBe(second.stack);
  });

  it("carries stacks for the whole cause chain", () => {
    const root = new MortexError("root", { kind: "test:tag", name: "root" });
    const wrapper = new MortexError(
      "wrapper",
      { kind: "test:tag", name: "outer" },
      { cause: root },
    );

    const rehydrated = deserializeMortexError(serializeMortexError(wrapper));

    expect(rehydrated.stack).toBe(wrapper.stack);
    assert(rehydrated.cause instanceof MortexError);
    expect(rehydrated.cause.stack).toBe(root.stack);
  });

  it("keeps the boundary stack when the wire form carries none", () => {
    const onWire = serializeMortexError(new MortexError("x", { kind: "test:tag", name: "x" }));
    delete onWire.stack;

    expect(deserializeMortexError(onWire).stack).toBeDefined();
  });

  it("ignores a ref minted under a different namespace", () => {
    const trackerA = makeTracker("main");
    const original = new MortexError("from main", { kind: "test:tag", name: "x" });
    const onWire = toWireError(original, trackerA);
    expect(onWire.data[ORIGIN_REF_KEY]).toBe("main:0");

    const stashB = new Map<string, MortexError>([
      ["0", new MortexError("unrelated", { kind: "test:tag", name: "y" })],
    ]);
    const trackerB: ErrorOriginTracker = {
      namespace: "renderer",
      capture: () => undefined,
      resolve: (id) => stashB.get(id),
    };

    const out = deserializeMortexError(onWire, trackerB);
    expect(out).not.toBe(original);
    expect(out).not.toBe(stashB.get("0"));
    expect(out.data.kind).toBe("test:tag");
  });
});

const roundTrip = (err: MortexError): MortexError =>
  deserializeMortexError(serializeMortexError(err));

describe("class reconstruction", () => {
  it("brings back the concrete class for a kind that has one", () => {
    const wire = roundTrip(new UserCanceled(true));

    expect(wire).toBeInstanceOf(UserCanceled);
    expect(wire).not.toBeInstanceOf(ProcessCanceled);
    expect(wire.name).toBe("UserCanceled");
  });

  it("restores accessors backed by private fields", () => {
    // These read `#private` fields, so only the real constructor can make them
    // work — grafting a prototype onto a base instance would throw here.
    expect(roundTrip(new ProcessCanceled("nope", { detail: 1 }))).toHaveProperty("extraInfo", {
      detail: 1,
    });
    expect(roundTrip(new SetupError("bad", "downloader"))).toHaveProperty(
      "component",
      "downloader",
    );
    expect(roundTrip(new UserCanceled(true))).toHaveProperty("skipped", true);
    expect(roundTrip(new CycleError([["a", "b"]]))).toHaveProperty("cycles", [["a", "b"]]);
  });

  it("revives an HTTPError with its status code and url", () => {
    const wire = roundTrip(new HTTPError(520, "Request Failed", "https://api/download_link"));

    expect(wire).toBeInstanceOf(HTTPError);
    expect(wire).toHaveProperty("statusCode", 520);
    expect(wire).toHaveProperty("url", "https://api/download_link");
    expect(wire.data).toMatchObject({ kind: "http:bad-status", statusCode: 520 });
  });

  it("keeps the wire's message rather than the one the constructor synthesizes", () => {
    const original = new NotFound("thing");
    original.message = "a message the thrower customised";

    expect(roundTrip(original).message).toBe("a message the thrower customised");
  });

  it("preserves data, isTransient and the cause through reconstruction", () => {
    const cause = new MortexError("root", { kind: "test:tag", name: "root" });
    const original = new ProcessCanceled("outer", "info");
    const wire = deserializeMortexError(
      serializeMortexError(
        new MortexError(original.message, original.data, { isTransient: true, cause }),
      ),
    );

    assert(wire.data.kind === "process-canceled");
    expect(wire.data.extraInfo).toBe("info");
    expect(wire.isTransient).toBe(true);
    assert(wire.cause instanceof MortexError);
    expect(wire.cause.message).toBe("root");
  });

  it("falls back to a base VortexError for a kind with no class", () => {
    const wire = roundTrip(new MortexError("no class for this", { kind: "test:tag", name: "x" }));

    expect(wire.constructor).toBe(MortexError);
    expect(wire.data.kind).toBe("test:tag");
  });
});
