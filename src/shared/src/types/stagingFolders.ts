import { type Brand, type Brander, make, validateNonEmptyString } from "./brand";

/**
 * The folder a game's mods are staged in, resolved from `settings.mods.installPath`.
 *
 * @public */
export type MortexStagingFolder = Brand<string, "MortexStagingFolder">;

/**
 * Brands a string as a {@link VortexStagingFolder}.
 *
 * @throws {@link VortexError} with kind `argument-invalid` for an empty string.
 *
 * @public */
export const MortexStagingFolder: Brander<MortexStagingFolder> =
  make<MortexStagingFolder>(validateNonEmptyString);

/**
 * A mod's folder inside the {@link VortexStagingFolder}: its `installationPath`, and the `source` of its deployed
 * files. Not its {@link VortexModId}.
 *
 * @public */
export type MortexModStagingFolder = Brand<string, "MortexModStagingFolder">;

/**
 * Brands a string as a {@link VortexModStagingFolder}.
 *
 * @throws {@link VortexError} with kind `argument-invalid` for an empty string.
 *
 * @public */
export const MortexModStagingFolder: Brander<MortexModStagingFolder> =
  make<MortexModStagingFolder>(validateNonEmptyString);
