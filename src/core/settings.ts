import { isLocalePreference, type LocalePreference } from "./i18n";

export type ModuleId =
  | "dashboard"
  | "statistics"
  | "history"
  | "smart-skip"
  | "sleep-timer";

export interface ExtensionSettings {
  panelOpen: boolean;
  activeModule: ModuleId;
  language: LocalePreference;
}

const STORAGE_KEY = "ytmToolsSettings";

export const DEFAULT_SETTINGS: ExtensionSettings = {
  panelOpen: false,
  activeModule: "dashboard",
  language: "auto",
};

export async function loadSettings(): Promise<ExtensionSettings> {
  const result = await chrome.storage.local.get(STORAGE_KEY);
  const stored = result[STORAGE_KEY] as Partial<ExtensionSettings> | undefined;

  const merged = {
    ...DEFAULT_SETTINGS,
    ...stored,
  };

  const validModules: ModuleId[] = ["dashboard", "statistics", "history", "smart-skip", "sleep-timer"];
  return {
    panelOpen: typeof merged.panelOpen === "boolean" ? merged.panelOpen : false,
    activeModule: validModules.includes(merged.activeModule as ModuleId)
      ? merged.activeModule as ModuleId
      : DEFAULT_SETTINGS.activeModule,
    language: isLocalePreference(merged.language) ? merged.language : DEFAULT_SETTINGS.language,
  };
}

export async function saveSettings(
  settings: ExtensionSettings,
): Promise<void> {
  await chrome.storage.local.set({
    [STORAGE_KEY]: settings,
  });
}
