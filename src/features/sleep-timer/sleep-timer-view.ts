import { t } from "../../core/i18n";
import {
  cancelSleepTimer,
  getRemainingMilliseconds,
  getSleepTimerState,
  startSleepTimer,
  subscribeToSleepTimer,
} from "./sleep-timer-service";

function formatCountdown(milliseconds: number): string {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainder = seconds % 60;
  return [hours, minutes, remainder].map((value) => String(value).padStart(2, "0")).join(":");
}

export function createSleepTimerView(): HTMLElement {
  const root = document.createElement("section");
  root.className = "ytm-tools-view";
  const header = document.createElement("div");
  header.className = "ytm-tools-view__header";
  const headerText = document.createElement("div");
  const eyebrow = document.createElement("span");
  eyebrow.className = "ytm-tools-view__eyebrow";
  eyebrow.textContent = t("sleepTimer");
  const title = document.createElement("h2");
  title.textContent = t("sleepTimerTitle");
  const description = document.createElement("p");
  description.textContent = t("sleepTimerDescription");
  headerText.append(eyebrow, title, description);
  header.append(headerText);

  const status = document.createElement("section");
  status.className = "ytm-tools-timer-status";
  const statusLabel = document.createElement("span");
  statusLabel.className = "ytm-tools-timer-status__label";
  const countdown = document.createElement("strong");
  countdown.className = "ytm-tools-timer-status__countdown";
  const statusDescription = document.createElement("small");
  statusDescription.className = "ytm-tools-timer-status__description";
  const cancelButton = document.createElement("button");
  cancelButton.type = "button";
  cancelButton.className = "ytm-tools-button ytm-tools-button--danger";
  cancelButton.textContent = t("cancelTimer");
  status.append(statusLabel, countdown, statusDescription, cancelButton);

  const presetsTitle = document.createElement("h3");
  presetsTitle.className = "ytm-tools-section-title";
  presetsTitle.textContent = t("presets");
  const presets = document.createElement("div");
  presets.className = "ytm-tools-timer-options";
  for (const minutes of [15, 30, 45, 60, 90, 120]) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "ytm-tools-timer-option";
    button.textContent = minutes < 60 ? `${minutes} ${t("minutesShort")}` : `${minutes / 60} ${t("hoursShort")}`;
    button.addEventListener("click", () => { void startSleepTimer(minutes); });
    presets.append(button);
  }

  const customTitle = document.createElement("h3");
  customTitle.className = "ytm-tools-section-title";
  customTitle.textContent = t("customDuration");
  const customForm = document.createElement("form");
  customForm.className = "ytm-tools-custom-timer";
  const inputGroup = document.createElement("label");
  inputGroup.className = "ytm-tools-input-group";
  const inputLabel = document.createElement("span");
  inputLabel.textContent = t("minutes");
  const input = document.createElement("input");
  input.type = "number";
  input.min = "1";
  input.max = "1440";
  input.step = "1";
  input.value = "30";
  inputGroup.append(inputLabel, input);
  const startButton = document.createElement("button");
  startButton.type = "submit";
  startButton.className = "ytm-tools-button ytm-tools-button--primary";
  startButton.textContent = t("startTimer");
  const validation = document.createElement("span");
  validation.className = "ytm-tools-validation-message";
  customForm.append(inputGroup, startButton, validation);

  customForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const minutes = Number(input.value);
    if (!Number.isFinite(minutes) || minutes < 1 || minutes > 1440) {
      validation.textContent = t("invalidMinutes");
      return;
    }
    validation.textContent = "";
    void startSleepTimer(minutes);
  });
  cancelButton.addEventListener("click", () => { void cancelSleepTimer(); });

  function render(): void {
    const state = getSleepTimerState();
    status.classList.toggle("is-active", state.active);
    statusLabel.textContent = state.active ? t("timerActive") : t("timerInactive");
    countdown.textContent = state.active ? formatCountdown(getRemainingMilliseconds()) : "00:00:00";
    statusDescription.textContent = state.active ? t("timerActiveHelp") : t("timerInactiveHelp");
    cancelButton.hidden = !state.active;
  }

  const unsubscribe = subscribeToSleepTimer(render);
  root.addEventListener("ytm-tools:dispose", () => {
    unsubscribe();
  }, { once: true });
  root.append(header, status, presetsTitle, presets, customTitle, customForm);
  render();
  return root;
}
