import { MortexError } from "@mortex/shared/errors";

export function classifyErrorCode(err: unknown): string {
  if (err instanceof MortexError) {
    return err.data.kind;
  }

  if (err instanceof Error) {
    return err.name;
  }

  return "unknown";
}
