/**
 * mORTEX : configuration publique du module de retours (relais mLOOP-mORTEX). Le jeton et la clé
 * publique ne sont pas des secrets : la protection, c'est la signature par installation, la
 * preuve de travail et les limites du relais. `enabled` est à true depuis la 3.0.1 ; le relais coupe
 * le module à distance si besoin.
 */
import type { IRetoursConfig } from "@vortex/shared/mloop-renderer";

export const retoursConfig: IRetoursConfig = {
  v: 1,
  enabled: true,
  relay: "https://mloop-mortex-relais.mloop.workers.dev",
  clientId: "mortex-public",
  appId: "mortex",
  token: "IPMhrMJW6yJXclZ3EC8q1KR9NgGOB6Ex5OK4swqrGh4",
  devKey: "BAUf9Yymf888r9fO16_g7WyTfcSvct1moVvE7h212bg9WMEPyDtHPH-YNVaBmx0OKh4YB-WvYPC7cEz3rF4KUb8",
  devName: "Starbudweiser",
};
