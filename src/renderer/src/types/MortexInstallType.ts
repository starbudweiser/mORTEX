// identifies how mORTEX was installed. This controls its behavior around auto updating for example.
// 'regular' means our own installer was used meaning mORTEX itself provides capabilities for updating,
// uninstalling and so on.
// 'managed' means mORTEX was installed through a store which is then responsible for updating or
// uninstalling.
type MortexInstallType = "regular" | "managed";

export type { MortexInstallType };
