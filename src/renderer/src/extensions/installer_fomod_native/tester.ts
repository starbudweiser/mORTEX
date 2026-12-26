import type {
  ISupportedResult,
  ITestSupportedDetails,
} from "../mod_management/types/TestSupported";
import { MortexModTester } from "./utils/MortexModTester";

let testerInstance: MortexModTester | null = null;

/**
 * Test if files are supported by the FOMOD installer
 */
export const testSupported = async (
  files: string[],
  details: ITestSupportedDetails | undefined,
  isBasic: boolean,
): Promise<ISupportedResult> => {
  if (!isBasic && details && details.hasXmlConfigXML === false) {
    return {
      supported: false,
      requiredFiles: [],
    };
  }

  if (testerInstance === null) {
    testerInstance = await MortexModTester.create();
    if (testerInstance === null) return Promise.resolve({ supported: false, requiredFiles: [] });
  }

  const result = testerInstance.testSupport(files, isBasic ? ["Basic"] : ["XmlScript"]);
  return Promise.resolve(result);
};
