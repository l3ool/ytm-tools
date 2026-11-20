import { getLocalePreference, getResolvedLocale, setLocalePreference, t, type LocalePreference } from "../core/i18n";
import { loadSettings, saveSettings, type ModuleId } from "../core/settings";
import { createSleepTimerView } from "../features/sleep-timer/sleep-timer-view";
import { createHistoryView } from "../features/history/history-view";
import { createSmartSkipView } from "../features/smart-skip/smart-skip-view";
import { createStatisticsView } from "../features/statistics/statistics-view";
import { createDashboardView } from "./dashboard";

const ROOT_ID = "ytm-tools-root";
const MODULES: Array<{ id: ModuleId; label: () => string; icon: string }> = [
  { id: "dashboard", label: () => t("dashboard"), icon: "⌂" },
  { id: "statistics", label: () => t("statistics"), icon: "▥" },
  { id: "history", label: () => t("history"), icon: "↶" },
  { id: "smart-skip", label: () => t("smartSkip"), icon: "↠" },
  { id: "sleep-timer", label: () => t("sleepTimer"), icon: "◷" },
];

function createView(moduleId: ModuleId): HTMLElement {
  switch (moduleId) {
    case "statistics": return createStatisticsView();
    case "history": return createHistoryView();
    case "smart-skip": return createSmartSkipView();
    case "sleep-timer": return createSleepTimerView();
    default: return createDashboardView();
  }
}

export async function mountToolsPanel(): Promise<() => void> {
  if (document.getElementById(ROOT_ID)) return () => undefined;
  const settings = await loadSettings();
  setLocalePreference(settings.language);

  const root = document.createElement("div");
  root.id = ROOT_ID;
  const launcher = document.createElement("button");
  launcher.type = "button";
  launcher.className = "ytm-tools-launcher";
  const launcherIcon = document.createElement("span");
  launcherIcon.className = "ytm-tools-launcher__icon";
  launcherIcon.textContent = "YT";
  const launcherLabel = document.createElement("span");
  launcherLabel.className = "ytm-tools-launcher__label";
  launcherLabel.textContent = t("appName");
  launcher.append(launcherIcon, launcherLabel);

  const overlay = document.createElement("div");
  overlay.className = "ytm-tools-overlay";
  const panel = document.createElement("aside");
  panel.className = "ytm-tools-panel";
  panel.setAttribute("aria-label", t("appName"));
  const header = document.createElement("header");
  header.className = "ytm-tools-panel__header";
  const brand = document.createElement("div");
  const brandEyebrow = document.createElement("span");
  brandEyebrow.className = "ytm-tools-panel__eyebrow";
  const brandName = document.createElement("strong");
  brandName.textContent = t("appName");
  brand.append(brandEyebrow, brandName);

  const languagePicker = document.createElement("div");
  languagePicker.className = "ytm-tools-language";
  const languageText = document.createElement("span");
  const pickerControl = document.createElement("div");
  pickerControl.className = "ytm-tools-language-picker";
  const pickerButton = document.createElement("button");
  pickerButton.type = "button";
  pickerButton.className = "ytm-tools-language-picker__button";
  pickerButton.setAttribute("aria-haspopup", "listbox");
  const pickerValue = document.createElement("span");
  const pickerChevron = document.createElement("span");
  pickerChevron.className = "ytm-tools-language-picker__chevron";
  pickerChevron.textContent = "⌄";
  pickerButton.append(pickerValue, pickerChevron);
  const pickerMenu = document.createElement("div");
  pickerMenu.className = "ytm-tools-language-picker__menu";
  pickerMenu.setAttribute("role", "listbox");
  pickerMenu.hidden = true;
  pickerControl.append(pickerButton, pickerMenu);
  languagePicker.append(languageText, pickerControl);

  const closeButton = document.createElement("button");
  closeButton.type = "button";
  closeButton.className = "ytm-tools-panel__close";
  closeButton.textContent = "×";
  header.append(brand, languagePicker, closeButton);

  const body = document.createElement("div");
  body.className = "ytm-tools-panel__body";
  const navigation = document.createElement("nav");
  navigation.className = "ytm-tools-panel__navigation";
  const content = document.createElement("main");
  content.className = "ytm-tools-panel__content";
  body.append(navigation, content);
  panel.append(header, body);
  root.append(launcher, overlay, panel);
  document.body.append(root);

  const persist = (): void => { void saveSettings(settings); };
  const closeLanguageMenu = (): void => {
    pickerMenu.hidden = true;
    pickerButton.setAttribute("aria-expanded", "false");
    pickerControl.classList.remove("is-open");
  };
  const setPanelOpen = (open: boolean): void => {
    settings.panelOpen = open;
    root.classList.toggle("is-open", open);
    launcher.setAttribute("aria-expanded", String(open));
    persist();
  };

  function renderChrome(recreateView = false): void {
    root.lang = getResolvedLocale();
    root.classList.toggle("is-open", settings.panelOpen);
    launcher.setAttribute("aria-label", t("openTools"));
    launcher.setAttribute("aria-expanded", String(settings.panelOpen));
    closeButton.setAttribute("aria-label", t("closeTools"));
    brandEyebrow.textContent = t("personalExtension");
    launcherLabel.textContent = t("appName");
    brandName.textContent = t("appName");
    languageText.textContent = t("language");
    const languageOptions: Array<[LocalePreference, string]> = [
      ["auto", t("languageAuto")], ["en", t("languageEnglish")],
      ["cs", t("languageCzech")], ["ru", t("languageRussian")],
    ];
    pickerValue.textContent = languageOptions.find(([value]) => value === getLocalePreference())?.[1] ?? t("languageAuto");
    pickerMenu.replaceChildren();
    for (const [value, label] of languageOptions) {
      const option = document.createElement("button");
      option.type = "button";
      option.className = "ytm-tools-language-picker__option";
      option.setAttribute("role", "option");
      const selected = value === getLocalePreference();
      option.classList.toggle("is-selected", selected);
      option.setAttribute("aria-selected", String(selected));
      const check = document.createElement("span");
      check.className = "ytm-tools-language-picker__check";
      check.textContent = selected ? "✓" : "";
      const optionText = document.createElement("span");
      optionText.textContent = label;
      option.append(check, optionText);
      option.addEventListener("click", (event) => {
        event.stopPropagation();
        settings.language = value;
        setLocalePreference(value);
        persist();
        closeLanguageMenu();
        renderChrome(true);
      });
      pickerMenu.append(option);
    }
    navigation.replaceChildren();
    for (const module of MODULES) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "ytm-tools-panel__nav-button";
      button.classList.toggle("is-active", module.id === settings.activeModule);
      const icon = document.createElement("span");
      icon.textContent = module.icon;
      const label = document.createElement("strong");
      label.textContent = module.label();
      button.append(icon, label);
      button.addEventListener("click", () => {
        if (settings.activeModule === module.id) return;
        settings.activeModule = module.id;
        persist();
        renderChrome(true);
      });
      navigation.append(button);
    }
    if (recreateView || content.childElementCount === 0) {
      content.firstElementChild?.dispatchEvent(new Event("ytm-tools:dispose"));
      content.replaceChildren(createView(settings.activeModule));
    }
  }

  launcher.addEventListener("click", () => setPanelOpen(!settings.panelOpen));
  closeButton.addEventListener("click", () => setPanelOpen(false));
  overlay.addEventListener("click", () => setPanelOpen(false));
  pickerButton.addEventListener("click", (event) => {
    event.stopPropagation();
    const open = pickerMenu.hidden;
    pickerMenu.hidden = !open;
    pickerButton.setAttribute("aria-expanded", String(open));
    pickerControl.classList.toggle("is-open", open);
  });
  const documentClick = (): void => closeLanguageMenu();
  document.addEventListener("click", documentClick);
  const keydown = (event: KeyboardEvent): void => {
    if (event.key === "Escape" && !pickerMenu.hidden) {
      closeLanguageMenu();
      pickerButton.focus();
      return;
    }
    if (event.key === "Escape" && settings.panelOpen) setPanelOpen(false);
  };
  window.addEventListener("keydown", keydown);
  renderChrome(true);
  return () => {
    window.removeEventListener("keydown", keydown);
    document.removeEventListener("click", documentClick);
    content.firstElementChild?.dispatchEvent(new Event("ytm-tools:dispose"));
    root.remove();
  };
}
