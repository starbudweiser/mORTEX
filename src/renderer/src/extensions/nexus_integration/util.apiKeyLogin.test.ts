import { describe, expect, it, vi } from "vitest";

import { loginWithAPIKey, requestLogin, userInfoFromKeyValidation } from "./util";

const validation = {
  user_id: 7,
  key: "a-personal-api-key-0123456789",
  name: "Ada",
  is_premium: true,
  is_supporter: false,
  email: "ada@example.com",
  profile_url: "https://avatars.example/ada.png",
};

/** Just enough of the extension api for the sign-in helpers. */
const makeApi = (nexusAccount: Record<string, unknown> = {}) => {
  const listeners: Record<string, Array<(...args: unknown[]) => void>> = {};
  const dispatch = vi.fn();
  const emit = vi.fn((event: string, ...args: unknown[]) => {
    for (const listener of [...(listeners[event] ?? [])]) listener(...args);
  });
  const api = {
    getState: () => ({
      confidential: { account: { nexus: nexusAccount } },
      persistent: { nexus: { userInfo: undefined } },
    }),
    store: { dispatch },
    events: {
      emit,
      on: (event: string, listener: (...args: unknown[]) => void) => {
        (listeners[event] ??= []).push(listener);
      },
      removeListener: (event: string, listener: (...args: unknown[]) => void) => {
        listeners[event] = (listeners[event] ?? []).filter((l) => l !== listener);
      },
    },
  };
  return { api: api as never, dispatch, emit };
};

const dispatchedTypes = (dispatch: ReturnType<typeof vi.fn>) =>
  dispatch.mock.calls.map(([action]) => (action as { type: string }).type);

describe("userInfoFromKeyValidation", () => {
  it("maps the validate reply to the account the app shows", () => {
    expect(userInfoFromKeyValidation(validation)).toEqual({
      email: "ada@example.com",
      name: "Ada",
      profileUrl: "https://avatars.example/ada.png",
      userId: 7,
      isPremium: true,
      isSupporter: false,
      isLifetime: false,
    });
  });
});

describe("loginWithAPIKey", () => {
  it("stores the key and the account once the site accepts the key", async () => {
    const { api, dispatch, emit } = makeApi();
    const nexus = { setKey: vi.fn().mockResolvedValue(validation) };

    const info = await loginWithAPIKey(api, nexus as never, `  ${validation.key} `);

    expect(nexus.setKey).toHaveBeenCalledWith(validation.key);
    expect(info.isPremium).toBe(true);
    expect(dispatch).toHaveBeenCalledWith(
      expect.objectContaining({ type: "SET_USER_API_KEY", payload: validation.key }),
    );
    expect(dispatchedTypes(dispatch)).toContain("SET_USER_INFO");
    expect(emit).toHaveBeenCalledWith("did-login", null);
  });

  it("rejects a refused key and stores nothing", async () => {
    const { api, dispatch, emit } = makeApi();
    const refused = Object.assign(new Error("Unauthorized"), { statusCode: 401 });
    const nexus = { setKey: vi.fn().mockRejectedValueOnce(refused).mockResolvedValue(null) };

    await expect(loginWithAPIKey(api, nexus as never, "a-bad-key-0123456789")).rejects.toBe(
      refused,
    );
    // the refused key is taken off the client again
    expect(nexus.setKey).toHaveBeenLastCalledWith(undefined);
    expect(dispatch).not.toHaveBeenCalled();
    expect(emit).not.toHaveBeenCalled();
  });
});

describe("requestLogin", () => {
  it("opens the API key dialog and answers once the user has signed in", () => {
    const { api, dispatch, emit } = makeApi();
    const callback = vi.fn();

    void requestLogin({} as never, api, callback);

    expect(dispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "SET_DIALOG_VISIBLE",
        payload: { dialogId: "login-dialog" },
      }),
    );
    expect(callback).not.toHaveBeenCalled();

    emit("did-login", null);
    expect(callback).toHaveBeenCalledWith(null);

    // answered once only
    emit("did-login", null);
    expect(callback).toHaveBeenCalledTimes(1);
  });
});
