import {
  waitForBody,
} from "./core/dom";

import { setLocalePreference } from "./core/i18n";
import { loadSettings } from "./core/settings";

import {
  initializeSleepTimer,
} from "./features/sleep-timer/sleep-timer-service";

import {
  initializeSmartSkip,
} from "./features/smart-skip/smart-skip-service";

import {
  initializeStatistics,
} from "./features/statistics/statistics-service";

import {
  mountToolsPanel,
} from "./ui/panel";

async function boot(): Promise<void> {
  await waitForBody();

  const settings = await loadSettings();
  setLocalePreference(settings.language);

  await initializeSleepTimer();

  /*
   * Statistics must start before Smart Skip,
   * so automatic skips can be recorded.
   */
  await initializeStatistics();

  await initializeSmartSkip();

  await mountToolsPanel();

  console.info(
    "[YTM Pulse] Started.",
  );
}

void boot();
