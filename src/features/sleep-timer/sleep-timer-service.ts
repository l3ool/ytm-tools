import {
  getMediaElement,
} from "../../core/media";

export interface SleepTimerState {
  active: boolean;
  endAt: number | null;
  durationMinutes: number | null;
}

const STORAGE_KEY =
  "ytmSleepTimer";

const events =
  new EventTarget();

let state: SleepTimerState = {
  active: false,
  endAt: null,
  durationMinutes: null,
};

let intervalId:
  number | null = null;

function emitUpdate(): void {
  events.dispatchEvent(
    new Event("update"),
  );
}

async function persist(): Promise<void> {
  await chrome.storage.local.set({
    [STORAGE_KEY]: state,
  });
}

function stopInterval(): void {
  if (intervalId === null) {
    return;
  }

  window.clearInterval(intervalId);
  intervalId = null;
}

async function finishTimer():
  Promise<void> {
  stopInterval();

  const media =
    getMediaElement();

  media?.pause();

  state = {
    active: false,
    endAt: null,
    durationMinutes: null,
  };

  await persist();
  emitUpdate();

  console.info(
    "[YTM Pulse] Sleep Timer finished.",
  );
}

function tick(): void {
  if (
    !state.active ||
    state.endAt === null
  ) {
    stopInterval();
    return;
  }

  if (Date.now() >= state.endAt) {
    void finishTimer();
    return;
  }

  emitUpdate();
}

function startInterval(): void {
  stopInterval();

  intervalId =
    window.setInterval(
      tick,
      1000,
    );

  tick();
}

export async function initializeSleepTimer():
  Promise<void> {
  const result =
    await chrome.storage.local.get(
      STORAGE_KEY,
    );

  const stored =
    result[STORAGE_KEY] as
      | Partial<SleepTimerState>
      | undefined;

  state = {
    active:
      stored?.active ?? false,

    endAt:
      stored?.endAt ?? null,

    durationMinutes:
      stored?.durationMinutes ?? null,
  };

  if (
    state.active &&
    state.endAt !== null &&
    state.endAt > Date.now()
  ) {
    startInterval();
    emitUpdate();
    return;
  }

  if (state.active) {
    await finishTimer();
  }
}

export async function startSleepTimer(
  minutes: number,
): Promise<void> {
  if (
    !Number.isFinite(minutes) ||
    minutes <= 0
  ) {
    throw new Error(
      "Sleep Timer duration must be greater than zero.",
    );
  }

  const normalizedMinutes =
    Math.min(
      Math.max(minutes, 1),
      1440,
    );

  state = {
    active: true,
    durationMinutes:
      normalizedMinutes,

    endAt:
      Date.now() +
      normalizedMinutes * 60_000,
  };

  await persist();
  startInterval();
  emitUpdate();
}

export async function cancelSleepTimer():
  Promise<void> {
  stopInterval();

  state = {
    active: false,
    endAt: null,
    durationMinutes: null,
  };

  await persist();
  emitUpdate();
}

export function getSleepTimerState():
  SleepTimerState {
  return {
    ...state,
  };
}

export function getRemainingMilliseconds():
  number {
  if (
    !state.active ||
    state.endAt === null
  ) {
    return 0;
  }

  return Math.max(
    0,
    state.endAt - Date.now(),
  );
}

export function subscribeToSleepTimer(
  listener: () => void,
): () => void {
  events.addEventListener(
    "update",
    listener,
  );

  return () => {
    events.removeEventListener(
      "update",
      listener,
    );
  };
}
