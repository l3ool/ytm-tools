export type ModuleId =
  | "dashboard"
  | "statistics"
  | "smart-skip"
  | "lyrics"
  | "sleep-timer"
  | "volume";

export interface ExtensionSettings {
  panelOpen: boolean;
  activeModule: ModuleId;
  smartSkipEnabled: boolean;
  lyricsToolsEnabled: boolean;
  statisticsEnabled: boolean;
  volumeToolsEnabled: boolean;
}

const STORAGE_KEY = "ytmToolsSettings";

export const DEFAULT_SETTINGS: ExtensionSettings = {
  panelOpen: false,
  activeModule: "dashboard",
  smartSkipEnabled: false,
  lyricsToolsEnabled: false,
  statisticsEnabled: true,
  volumeToolsEnabled: false,
};

export async function loadSettings(): Promise<ExtensionSettings> {
  const result = await chrome.storage.local.get(STORAGE_KEY);
  const stored = result[STORAGE_KEY] as Partial<ExtensionSettings> | undefined;

  return {
    ...DEFAULT_SETTINGS,
    ...stored,
  };
}

export async function saveSettings(
  settings: ExtensionSettings,
): Promise<void> {
  await chrome.storage.local.set({
    [STORAGE_KEY]: settings,
  });
}

export function getMediaElement():
  HTMLMediaElement | null {
  return document.querySelector<HTMLMediaElement>(
    "video, audio",
  );
}
