import { describe, expect, it } from "vitest";

import { OAUTH_CLIENT_ID } from "../constants";
import OAuth, { OAuthUnavailable, requestTokenRefresh } from "./oauth";

/**
 * mORTEX must never use another application's OAuth client (it once borrowed Vortex's). Until
 * Nexus Mods issues mORTEX its own client id, nothing may reach the OAuth server.
 */
describe("OAuth without a client id of our own", () => {
  it("has no client id", () => {
    expect(OAUTH_CLIENT_ID).toBeUndefined();
  });

  it("refuses to refresh a token", async () => {
    await expect(requestTokenRefresh("refresh-token")).rejects.toBeInstanceOf(OAuthUnavailable);
  });

  it("refuses to start a login", async () => {
    const oauth = new OAuth({
      baseUrl: "https://users.example.invalid/oauth",
      clientId: OAUTH_CLIENT_ID as unknown as string,
      redirectUrl: "http://127.0.0.1:PORT",
    });
    let opened = false;
    await expect(
      oauth.sendRequest(
        () => undefined,
        () => {
          opened = true;
        },
      ),
    ).rejects.toBeInstanceOf(OAuthUnavailable);
    expect(opened).toBe(false);
  });
});
