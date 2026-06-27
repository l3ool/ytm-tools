import {
  waitForBody,
} from "./core/dom";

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

  await initializeSleepTimer();

  /*
   * Statistics must start before Smart Skip,
   * so automatic skips can be recorded.
   */
  await initializeStatistics();

  await initializeSmartSkip();

  await mountToolsPanel();

  console.info(
    "[YTM Tools] Started.",
  );
}

void boot();