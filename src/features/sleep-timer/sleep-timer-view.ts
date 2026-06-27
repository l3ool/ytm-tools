import {
  cancelSleepTimer,
  getRemainingMilliseconds,
  getSleepTimerState,
  startSleepTimer,
  subscribeToSleepTimer,
} from "./sleep-timer-service";

const PRESET_MINUTES = [
  15,
  30,
  45,
  60,
  90,
  120,
];

function formatRemaining(
  milliseconds: number,
): string {
  const totalSeconds =
    Math.max(
      0,
      Math.ceil(
        milliseconds / 1000,
      ),
    );

  const hours =
    Math.floor(
      totalSeconds / 3600,
    );

  const minutes =
    Math.floor(
      (totalSeconds % 3600) /
        60,
    );

  const seconds =
    totalSeconds % 60;

  if (hours > 0) {
    return [
      String(hours),
      String(minutes).padStart(
        2,
        "0",
      ),
      String(seconds).padStart(
        2,
        "0",
      ),
    ].join(":");
  }

  return [
    String(minutes).padStart(
      2,
      "0",
    ),
    String(seconds).padStart(
      2,
      "0",
    ),
  ].join(":");
}

export function createSleepTimerView():
  HTMLElement {
  const section =
    document.createElement(
      "section",
    );

  section.className =
    "ytm-tools-view";

  const header =
    document.createElement("div");

  header.className =
    "ytm-tools-view__header";

  header.innerHTML = `
    <span class="ytm-tools-view__eyebrow">
      Playback timer
    </span>

    <h2>Sleep Timer</h2>

    <p>
      Choose a preset or enter a custom duration.
      Playback pauses when the countdown reaches zero.
    </p>
  `;

  const statusCard =
    document.createElement(
      "article",
    );

  statusCard.className =
    "ytm-tools-timer-status";

  const statusLabel =
    document.createElement("span");

  statusLabel.className =
    "ytm-tools-timer-status__label";

  const countdown =
    document.createElement("strong");

  countdown.className =
    "ytm-tools-timer-status__countdown";

  const statusDescription =
    document.createElement("p");

  statusDescription.className =
    "ytm-tools-timer-status__description";

  const cancelButton =
    document.createElement("button");

  cancelButton.type = "button";

  cancelButton.className =
    "ytm-tools-button ytm-tools-button--danger";

  cancelButton.textContent =
    "Cancel timer";

  statusCard.append(
    statusLabel,
    countdown,
    statusDescription,
    cancelButton,
  );

  const presetsTitle =
    document.createElement("h3");

  presetsTitle.className =
    "ytm-tools-section-title";

  presetsTitle.textContent =
    "Quick timer";

  const presetGrid =
    document.createElement("div");

  presetGrid.className =
    "ytm-tools-timer-options";

  for (
    const minutes of PRESET_MINUTES
  ) {
    const button =
      document.createElement(
        "button",
      );

    button.type = "button";

    button.className =
      "ytm-tools-timer-option";

    button.innerHTML = `
      <strong>${minutes}</strong>
      <span>minutes</span>
    `;

    button.addEventListener(
      "click",
      () => {
        void startSleepTimer(
          minutes,
        );
      },
    );

    presetGrid.append(button);
  }

  const customTitle =
    document.createElement("h3");

  customTitle.className =
    "ytm-tools-section-title";

  customTitle.textContent =
    "Custom duration";

  const customForm =
    document.createElement("form");

  customForm.className =
    "ytm-tools-custom-timer";

  const inputWrapper =
    document.createElement("label");

  inputWrapper.className =
    "ytm-tools-input-group";

  const inputLabel =
    document.createElement("span");

  inputLabel.textContent =
    "Minutes";

  const input =
    document.createElement("input");

  input.type = "number";
  input.min = "1";
  input.max = "1440";
  input.step = "1";
  input.value = "45";
  input.required = true;

  inputWrapper.append(
    inputLabel,
    input,
  );

  const startButton =
    document.createElement("button");

  startButton.type = "submit";

  startButton.className =
    "ytm-tools-button ytm-tools-button--primary";

  startButton.textContent =
    "Start custom timer";

  const validationMessage =
    document.createElement("p");

  validationMessage.className =
    "ytm-tools-validation-message";

  customForm.append(
    inputWrapper,
    startButton,
    validationMessage,
  );

  customForm.addEventListener(
    "submit",
    (event) => {
      event.preventDefault();

      const minutes =
        Number(input.value);

      if (
        !Number.isInteger(minutes) ||
        minutes < 1 ||
        minutes > 1440
      ) {
        validationMessage.textContent =
          "Enter a whole number between 1 and 1440 minutes.";

        return;
      }

      validationMessage.textContent =
        "";

      void startSleepTimer(
        minutes,
      );
    },
  );

  cancelButton.addEventListener(
    "click",
    () => {
      void cancelSleepTimer();
    },
  );

  const renderStatus = (): void => {
    const timerState =
      getSleepTimerState();

    statusCard.classList.toggle(
      "is-active",
      timerState.active,
    );

    cancelButton.hidden =
      !timerState.active;

    if (!timerState.active) {
      statusLabel.textContent =
        "Timer inactive";

      countdown.textContent =
        "--:--";

      statusDescription.textContent =
        "Choose a duration below to start the timer.";

      return;
    }

    statusLabel.textContent =
      "Playback will stop in";

    countdown.textContent =
      formatRemaining(
        getRemainingMilliseconds(),
      );

    statusDescription.textContent =
      timerState.endAt === null
        ? ""
        : `Scheduled for ${new Date(
            timerState.endAt,
          ).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })}.`;
  };

  const unsubscribe =
    subscribeToSleepTimer(
      renderStatus,
    );

  const removalObserver =
    new MutationObserver(() => {
      if (!section.isConnected) {
        unsubscribe();
        removalObserver.disconnect();
      }
    });

  removalObserver.observe(
    document.body,
    {
      childList: true,
      subtree: true,
    },
  );

  renderStatus();

  section.append(
    header,
    statusCard,
    presetsTitle,
    presetGrid,
    customTitle,
    customForm,
  );

  return section;
}