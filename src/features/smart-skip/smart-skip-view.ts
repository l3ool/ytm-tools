import { t } from "../../core/i18n";
import {
  getCurrentSmartSkipTrack,
  getSmartSkipRules,
  saveSmartSkipRules,
  type SmartSkipRules,
} from "./smart-skip-service";

interface ToggleControl { root: HTMLElement; input: HTMLInputElement }
interface ListControl { root: HTMLElement; textarea: HTMLTextAreaElement; count: HTMLElement }

function sectionHeader(eyebrow: string, title: string, description: string): HTMLElement {
  const header = document.createElement("div");
  header.className = "ytm-tools-rule-section__header";
  const text = document.createElement("div");
  text.className = "ytm-tools-rule-section__header-text";
  const eyebrowElement = document.createElement("span");
  eyebrowElement.className = "ytm-tools-rule-section__eyebrow";
  eyebrowElement.textContent = eyebrow;
  const titleElement = document.createElement("h3");
  titleElement.textContent = title;
  const descriptionElement = document.createElement("p");
  descriptionElement.textContent = description;
  text.append(eyebrowElement, titleElement, descriptionElement);
  header.append(text);
  return header;
}

function createToggle(label: string, description: string, modifier = ""): ToggleControl {
  const root = document.createElement("label");
  root.className = `ytm-tools-rule-toggle ${modifier}`.trim();
  const text = document.createElement("span");
  text.className = "ytm-tools-rule-toggle__text";
  const strong = document.createElement("strong");
  strong.textContent = label;
  const small = document.createElement("small");
  small.textContent = description;
  text.append(strong, small);
  const switchElement = document.createElement("span");
  switchElement.className = "ytm-tools-switch";
  const input = document.createElement("input");
  input.type = "checkbox";
  const slider = document.createElement("span");
  slider.className = "ytm-tools-switch__slider";
  switchElement.append(input, slider);
  root.append(text, switchElement);
  return { root, input };
}

function parseList(value: string): string[] {
  const unique = new Map<string, string>();
  for (const line of value.split(/\r?\n/u)) {
    const item = line.trim();
    const key = item.normalize("NFKC").toLocaleLowerCase();
    if (key && !unique.has(key)) unique.set(key, item);
  }
  return [...unique.values()];
}

function createList(label: string, description: string): ListControl {
  const root = document.createElement("label");
  root.className = "ytm-tools-rule-field";
  const top = document.createElement("span");
  top.className = "ytm-tools-rule-field__top";
  const text = document.createElement("span");
  text.className = "ytm-tools-rule-field__text";
  const strong = document.createElement("strong");
  strong.textContent = label;
  const small = document.createElement("small");
  small.textContent = description;
  text.append(strong, small);
  const count = document.createElement("span");
  count.className = "ytm-tools-rule-count";
  top.append(text, count);
  const textarea = document.createElement("textarea");
  textarea.rows = 5;
  const updateCount = (): void => { count.textContent = String(parseList(textarea.value).length); };
  textarea.addEventListener("input", updateCount);
  root.append(top, textarea);
  return { root, textarea, count };
}

function setList(control: ListControl, values: string[]): void {
  control.textarea.value = values.join("\n");
  control.count.textContent = String(values.length);
}

export function createSmartSkipView(): HTMLElement {
  let dirty = false;
  let rules = getSmartSkipRules();
  const root = document.createElement("section");
  root.className = "ytm-tools-view ytm-tools-smart-skip";

  const header = document.createElement("div");
  header.className = "ytm-tools-view__header";
  const headerText = document.createElement("div");
  const eyebrow = document.createElement("span");
  eyebrow.className = "ytm-tools-view__eyebrow";
  eyebrow.textContent = t("smartSkip");
  const title = document.createElement("h2");
  title.textContent = t("smartSkipTitle");
  const description = document.createElement("p");
  description.textContent = t("smartSkipDescription");
  headerText.append(eyebrow, title, description);
  header.append(headerText);

  const form = document.createElement("form");
  form.className = "ytm-tools-smart-skip-form";
  const mainToggle = createToggle(t("enableSmartSkip"), t("enableSmartSkipHelp"), "ytm-tools-rule-toggle--primary");
  const notificationToggle = createToggle(t("notifications"), t("notificationsHelp"));

  const artistsSection = document.createElement("section");
  artistsSection.className = "ytm-tools-rule-section";
  artistsSection.append(sectionHeader(t("smartSkip"), t("artistsRules"), t("artistsRulesHelp")));
  const artistsGrid = document.createElement("div");
  artistsGrid.className = "ytm-tools-rule-grid";
  const blockedArtists = createList(t("blockedArtists"), t("artistsRulesHelp"));
  const allowedArtists = createList(t("allowedArtists"), t("allowedArtistsHelp"));
  artistsGrid.append(blockedArtists.root, allowedArtists.root);
  artistsSection.append(artistsGrid);

  const keywordSection = document.createElement("section");
  keywordSection.className = "ytm-tools-rule-section";
  keywordSection.append(sectionHeader(t("smartSkip"), t("keywordRules"), t("keywordRulesHelp")));
  const keywords = createList(t("blockedKeywords"), t("keywordRulesHelp"));
  keywordSection.append(keywords.root);

  const aiSection = document.createElement("section");
  aiSection.className = "ytm-tools-rule-section ytm-tools-ai-section";
  aiSection.append(sectionHeader(t("smartSkip"), t("labeledAiTitle"), t("labeledAiDescription")));
  const aiToggle = createToggle(t("enableAiLabels"), t("enableAiLabelsHelp"), "ytm-tools-rule-toggle--ai");
  const aiKeywords = createList(t("aiLabelKeywords"), t("labeledAiDescription"));
  aiSection.append(aiToggle.root, aiKeywords.root);

  const currentSection = document.createElement("section");
  currentSection.className = "ytm-tools-current-actions";
  const currentHeader = sectionHeader(t("smartSkip"), t("currentTrackActions"), t("currentTrackActionsHelp"));
  const currentTrack = document.createElement("div");
  currentTrack.className = "ytm-tools-current-actions__track";
  const currentButtons = document.createElement("div");
  currentButtons.className = "ytm-tools-current-actions__buttons";
  const blockButton = document.createElement("button");
  blockButton.type = "button";
  blockButton.className = "ytm-tools-current-actions__button";
  blockButton.textContent = t("blockArtist");
  const allowButton = document.createElement("button");
  allowButton.type = "button";
  allowButton.className = "ytm-tools-current-actions__button";
  allowButton.textContent = t("allowArtist");
  const removeButton = document.createElement("button");
  removeButton.type = "button";
  removeButton.className = "ytm-tools-current-actions__button";
  removeButton.textContent = t("removeArtistRule");
  currentButtons.append(blockButton, allowButton, removeButton);
  currentSection.append(currentHeader, currentTrack, currentButtons);

  const saveBar = document.createElement("div");
  saveBar.className = "ytm-tools-save-bar";
  const saveInfo = document.createElement("div");
  saveInfo.className = "ytm-tools-save-bar__info";
  const saveStatus = document.createElement("span");
  saveStatus.className = "ytm-tools-form-status";
  const saveButton = document.createElement("button");
  saveButton.type = "submit";
  saveButton.className = "ytm-tools-button ytm-tools-button--primary";
  saveButton.textContent = t("saveRules");
  saveInfo.append(saveStatus);
  saveBar.append(saveInfo, saveButton);

  function applyRules(value: SmartSkipRules): void {
    rules = value;
    mainToggle.input.checked = value.enabled;
    notificationToggle.input.checked = value.showNotification;
    aiToggle.input.checked = value.labeledAiFilterEnabled;
    setList(blockedArtists, value.blockedArtists);
    setList(allowedArtists, value.allowedArtists);
    setList(keywords, value.blockedKeywords);
    setList(aiKeywords, value.aiLabelKeywords);
    dirty = false;
    saveStatus.textContent = "";
  }

  function markDirty(): void {
    dirty = true;
    saveStatus.textContent = t("unsavedChanges");
    saveStatus.classList.remove("is-error", "is-success");
  }

  for (const element of [form, blockedArtists.textarea, allowedArtists.textarea, keywords.textarea, aiKeywords.textarea]) {
    element.addEventListener("input", markDirty);
    element.addEventListener("change", markDirty);
  }

  function addUnique(list: string[], value: string): string[] {
    const normalized = value.normalize("NFKC").trim().toLocaleLowerCase();
    return [...list.filter((item) => item.normalize("NFKC").trim().toLocaleLowerCase() !== normalized), value];
  }

  function updateCurrentTrack(): void {
    const track = getCurrentSmartSkipTrack();
    if (!track) {
      currentTrack.textContent = t("noCurrentTrack");
      blockButton.disabled = allowButton.disabled = removeButton.disabled = true;
      return;
    }
    currentTrack.textContent = `${track.title} — ${track.artist}`;
    blockButton.disabled = allowButton.disabled = removeButton.disabled = !track.artist;
  }

  blockButton.addEventListener("click", () => {
    const track = getCurrentSmartSkipTrack();
    if (!track?.artist) return;
    setList(blockedArtists, addUnique(parseList(blockedArtists.textarea.value), track.artist));
    setList(allowedArtists, parseList(allowedArtists.textarea.value).filter((item) => item.toLocaleLowerCase() !== track.artist.toLocaleLowerCase()));
    markDirty();
  });
  allowButton.addEventListener("click", () => {
    const track = getCurrentSmartSkipTrack();
    if (!track?.artist) return;
    setList(allowedArtists, addUnique(parseList(allowedArtists.textarea.value), track.artist));
    setList(blockedArtists, parseList(blockedArtists.textarea.value).filter((item) => item.toLocaleLowerCase() !== track.artist.toLocaleLowerCase()));
    markDirty();
  });
  removeButton.addEventListener("click", () => {
    const track = getCurrentSmartSkipTrack();
    if (!track?.artist) return;
    const normalized = track.artist.toLocaleLowerCase();
    setList(allowedArtists, parseList(allowedArtists.textarea.value).filter((item) => item.toLocaleLowerCase() !== normalized));
    setList(blockedArtists, parseList(blockedArtists.textarea.value).filter((item) => item.toLocaleLowerCase() !== normalized));
    markDirty();
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const nextRules: SmartSkipRules = {
      enabled: mainToggle.input.checked,
      showNotification: notificationToggle.input.checked,
      blockedArtists: parseList(blockedArtists.textarea.value),
      allowedArtists: parseList(allowedArtists.textarea.value),
      blockedKeywords: parseList(keywords.textarea.value),
      labeledAiFilterEnabled: aiToggle.input.checked,
      aiLabelKeywords: parseList(aiKeywords.textarea.value),
    };
    saveButton.disabled = true;
    saveButton.textContent = t("saving");
    void saveSmartSkipRules(nextRules).then(() => {
      rules = nextRules;
      dirty = false;
      saveStatus.textContent = t("rulesSaved");
      saveStatus.classList.remove("is-error");
      saveStatus.classList.add("is-success");
    }).catch((error: unknown) => {
      console.error("[YTM Pulse] Could not save Smart Skip rules.", error);
      saveStatus.textContent = String(error);
      saveStatus.classList.add("is-error");
    }).finally(() => {
      saveButton.disabled = false;
      saveButton.textContent = t("saveRules");
    });
  });

  const beforeUnload = (event: BeforeUnloadEvent): void => { if (dirty) event.preventDefault(); };
  window.addEventListener("beforeunload", beforeUnload);
  const intervalId = window.setInterval(updateCurrentTrack, 1000);
  root.addEventListener("ytm-tools:dispose", () => {
    window.removeEventListener("beforeunload", beforeUnload);
    window.clearInterval(intervalId);
  }, { once: true });

  applyRules(rules);
  updateCurrentTrack();
  form.append(mainToggle.root, notificationToggle.root, artistsSection, keywordSection, aiSection, currentSection, saveBar);
  root.append(header, form);
  return root;
}
