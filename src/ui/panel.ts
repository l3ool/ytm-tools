import {
  loadSettings,
  saveSettings,
  type ExtensionSettings,
  type ModuleId,
} from "../core/settings";

import { createDashboardView } from "./dashboard";
import { createStatisticsView } from "../features/statistics/statistics-view";
import { createSmartSkipView } from "../features/smart-skip/smart-skip-view";
import { createSleepTimerView } from "../features/sleep-timer/sleep-timer-view";

const ROOT_ID = "ytm-tools-root";

const MODULES: Array<{ id: ModuleId; label: string; icon: string }> = [
  { id: "dashboard", label: "Dashboard", icon: "⌂" },
  { id: "statistics", label: "Statistics", icon: "▥" },
  { id: "smart-skip", label: "Smart Skip", icon: "↠" },
  { id: "sleep-timer", label: "Sleep Timer", icon: "◷" },
];

function createModuleView(
  moduleId: ModuleId,
  settings: ExtensionSettings,
  onSettingsChange: () => void,
): HTMLElement {
  switch (moduleId) {
    case "statistics":
      return createStatisticsView();
    case "smart-skip":
      return createSmartSkipView(settings, onSettingsChange);
    case "sleep-timer":
      return createSleepTimerView();
    default:
      return createDashboardView();
  }
}

export async function mountToolsPanel(): Promise<() => void> {
  if (document.getElementById(ROOT_ID)) {
    return () => undefined;
  }

  const settings = await loadSettings();

  const root = document.createElement("div");
  root.id = ROOT_ID;

  const launcher = document.createElement("button");
  launcher.type = "button";
  launcher.className = "ytm-tools-launcher";
  launcher.setAttribute("aria-label", "Open YTM Tools");
  launcher.innerHTML = `
    <span class="ytm-tools-launcher__icon">YT</span>
    <span class="ytm-tools-launcher__label">Tools</span>
  `;

  const overlay = document.createElement("div");
  overlay.className = "ytm-tools-overlay";

  const panel = document.createElement("aside");
  panel.className = "ytm-tools-panel";
  panel.setAttribute("aria-label", "YTM Tools");

  const header = document.createElement("header");
  header.className = "ytm-tools-panel__header";
  header.innerHTML = `
    <div>
      <span class="ytm-tools-panel__eyebrow">Personal extension</span>
      <strong>YTM Tools</strong>
    </div>
  `;

  const closeButton = document.createElement("button");
  closeButton.type = "button";
  closeButton.className = "ytm-tools-panel__close";
  closeButton.textContent = "×";
  closeButton.setAttribute("aria-label", "Close YTM Tools");
  header.append(closeButton);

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

  const persist = (): void => {
    void saveSettings(settings);
  };

  const render = (): void => {
    root.classList.toggle("is-open", settings.panelOpen);
    navigation.replaceChildren();

    for (const module of MODULES) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "ytm-tools-panel__nav-button";
      button.classList.toggle(
        "is-active",
        module.id === settings.activeModule,
      );

      button.innerHTML = `
        <span>${module.icon}</span>
        <strong>${module.label}</strong>
      `;

      button.addEventListener("click", () => {
        settings.activeModule = module.id;
        persist();
        render();
      });

      navigation.append(button);
    }

    content.replaceChildren(
      createModuleView(
        settings.activeModule,
        settings,
        persist,
      ),
    );
  };

  const setPanelOpen = (open: boolean): void => {
    settings.panelOpen = open;
    persist();
    render();
  };

  launcher.addEventListener("click", () => {
    setPanelOpen(!settings.panelOpen);
  });

  closeButton.addEventListener("click", () => {
    setPanelOpen(false);
  });

  overlay.addEventListener("click", () => {
    setPanelOpen(false);
  });

  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && settings.panelOpen) {
      setPanelOpen(false);
    }
  });

  render();

  return () => root.remove();
}
