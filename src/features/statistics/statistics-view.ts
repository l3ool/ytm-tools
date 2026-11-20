import { formatNumber, getResolvedLocale, t } from "../../core/i18n";
import {
  clearStatistics,
  exportStatisticsBackup,
  getAvailableStatisticsYears,
  getDailyListeningActivity,
  getStatisticsSummary,
  importStatisticsBackup,
  subscribeToStatistics,
} from "./statistics-service";
import type { StatisticsPeriod, StatisticsSummary } from "./statistics-types";

function searchUrl(query: string): string {
  return `https://music.youtube.com/search?q=${encodeURIComponent(query)}`;
}

function formatTime(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainder = seconds % 60;
  if (days > 0) return hours > 0 ? `${days} d ${hours} ${t("hoursShort")}` : `${days} d`;
  if (hours > 0) return minutes > 0 ? `${hours} ${t("hoursShort")} ${minutes} ${t("minutesShort")}` : `${hours} ${t("hoursShort")}`;
  if (minutes > 0) return `${minutes} ${t("minutesShort")}`;
  return `${remainder} ${t("secondsShort")}`;
}

function metric(label: string, value: string, description: string): HTMLElement {
  const card = document.createElement("article");
  card.className = "ytm-tools-statistics-metric";
  const labelElement = document.createElement("span");
  labelElement.className = "ytm-tools-statistics-metric__label";
  labelElement.textContent = label;
  const valueElement = document.createElement("strong");
  valueElement.className = "ytm-tools-statistics-metric__value";
  valueElement.textContent = value;
  const descriptionElement = document.createElement("small");
  descriptionElement.className = "ytm-tools-statistics-metric__description";
  descriptionElement.textContent = description;
  card.append(labelElement, valueElement, descriptionElement);
  return card;
}

function sectionHeader(eyebrow: string, title: string, description = ""): HTMLElement {
  const header = document.createElement("div");
  header.className = "ytm-tools-statistics-section__header";
  const eyebrowElement = document.createElement("span");
  eyebrowElement.className = "ytm-tools-statistics-section__eyebrow";
  eyebrowElement.textContent = eyebrow;
  const titleElement = document.createElement("h3");
  titleElement.textContent = title;
  const descriptionElement = document.createElement("p");
  descriptionElement.textContent = description;
  header.append(eyebrowElement, titleElement, descriptionElement);
  return header;
}

function emptyMessage(): HTMLElement {
  const element = document.createElement("div");
  element.className = "ytm-tools-statistics-empty";
  const icon = document.createElement("span");
  icon.className = "ytm-tools-statistics-empty__icon";
  icon.textContent = "—";
  const text = document.createElement("span");
  text.textContent = t("noDataPeriod");
  element.append(icon, text);
  return element;
}

function rankings(summary: StatisticsSummary): HTMLElement {
  const grid = document.createElement("div");
  grid.className = "ytm-tools-statistics-rankings-grid";
  const artists = document.createElement("section");
  artists.className = "ytm-tools-statistics-section";
  artists.append(sectionHeader(t("statistics"), t("topArtists")));
  const artistList = document.createElement("div");
  artistList.className = "ytm-tools-statistics-ranking-list";
  if (summary.topArtists.length === 0) artistList.append(emptyMessage());
  summary.topArtists.slice(0, 5).forEach((artist, index) => {
    const row = document.createElement("a");
    row.className = "ytm-tools-statistics-ranking ytm-tools-clickable-row";
    row.href = searchUrl(artist.artist);
    row.title = t("openInYtm");
    const position = document.createElement("span");
    position.className = "ytm-tools-statistics-ranking__position";
    position.textContent = String(index + 1);
    const content = document.createElement("div");
    content.className = "ytm-tools-statistics-ranking__content";
    const name = document.createElement("strong");
    name.textContent = artist.artist;
    const metadata = document.createElement("span");
    metadata.className = "ytm-tools-statistics-ranking__metadata";
    metadata.textContent = `${formatTime(artist.listeningSeconds)} · ${formatNumber(artist.playCount)}`;
    content.append(name, metadata);
    row.append(position, content);
    artistList.append(row);
  });
  artists.append(artistList);

  const songs = document.createElement("section");
  songs.className = "ytm-tools-statistics-section";
  songs.append(sectionHeader(t("statistics"), t("topSongs")));
  const songList = document.createElement("div");
  songList.className = "ytm-tools-statistics-song-list";
  if (summary.topSongs.length === 0) songList.append(emptyMessage());
  summary.topSongs.slice(0, 5).forEach((song, index) => {
    const row = document.createElement("a");
    row.className = "ytm-tools-statistics-song ytm-tools-clickable-row";
    row.href = searchUrl(`${song.artist} ${song.title}`);
    row.title = t("openInYtm");
    const position = document.createElement("span");
    position.className = "ytm-tools-statistics-song__position";
    position.textContent = String(index + 1);
    const content = document.createElement("div");
    content.className = "ytm-tools-statistics-song__content";
    const title = document.createElement("strong");
    title.textContent = song.title;
    const metadata = document.createElement("span");
    metadata.textContent = `${song.artist} · ${formatTime(song.listeningSeconds)} · ${formatNumber(song.playCount)}`;
    content.append(title, metadata);
    row.append(position, content);
    songList.append(row);
  });
  songs.append(songList);
  grid.append(artists, songs);
  return grid;
}

function activityMap(year: number, onYearChange: (year: number) => void): HTMLElement {
  const section = document.createElement("section");
  section.className = "ytm-tools-statistics-section ytm-tools-activity";
  const headerRow = document.createElement("div");
  headerRow.className = "ytm-tools-activity__header";
  headerRow.append(sectionHeader(t("statistics"), t("yearActivity"), t("activityDescription")));
  const yearPicker = document.createElement("div");
  yearPicker.className = "ytm-tools-language-picker ytm-tools-activity-year-picker";
  const yearButton = document.createElement("button");
  yearButton.type = "button";
  yearButton.className = "ytm-tools-language-picker__button";
  yearButton.setAttribute("aria-haspopup", "listbox");
  yearButton.setAttribute("aria-expanded", "false");
  const yearValue = document.createElement("span");
  yearValue.textContent = String(year);
  const yearChevron = document.createElement("span");
  yearChevron.className = "ytm-tools-language-picker__chevron";
  yearChevron.textContent = "⌄";
  yearButton.append(yearValue, yearChevron);
  const yearMenu = document.createElement("div");
  yearMenu.className = "ytm-tools-language-picker__menu";
  yearMenu.setAttribute("role", "listbox");
  yearMenu.hidden = true;

  const closeYearPicker = (): void => {
    yearMenu.hidden = true;
    yearButton.setAttribute("aria-expanded", "false");
    yearPicker.classList.remove("is-open");
  };
  for (const availableYear of getAvailableStatisticsYears()) {
    const option = document.createElement("button");
    option.type = "button";
    option.className = "ytm-tools-language-picker__option";
    option.setAttribute("role", "option");
    const selected = availableYear === year;
    option.classList.toggle("is-selected", selected);
    option.setAttribute("aria-selected", String(selected));
    const check = document.createElement("span");
    check.className = "ytm-tools-language-picker__check";
    check.textContent = selected ? "✓" : "";
    const optionText = document.createElement("span");
    optionText.textContent = String(availableYear);
    option.append(check, optionText);
    option.addEventListener("click", () => {
      closeYearPicker();
      if (!selected) onYearChange(availableYear);
    });
    yearMenu.append(option);
  }
  yearButton.addEventListener("click", () => {
    const open = yearMenu.hidden;
    yearMenu.hidden = !open;
    yearButton.setAttribute("aria-expanded", String(open));
    yearPicker.classList.toggle("is-open", open);
    if (open) yearMenu.querySelector<HTMLButtonElement>(".is-selected")?.focus();
  });
  yearPicker.addEventListener("focusout", (event) => {
    if (!yearPicker.contains(event.relatedTarget as Node | null)) closeYearPicker();
  });
  yearPicker.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || yearMenu.hidden) return;
    event.preventDefault();
    closeYearPicker();
    yearButton.focus();
  });
  yearPicker.append(yearButton, yearMenu);
  headerRow.append(yearPicker);

  const activity = getDailyListeningActivity(year);
  const monthLabels = document.createElement("div");
  monthLabels.className = "ytm-tools-activity__months";
  const monthFormatter = new Intl.DateTimeFormat(getResolvedLocale(), { month: "short" });
  for (let month = 0; month < 12; month += 1) {
    const label = document.createElement("span");
    label.textContent = monthFormatter.format(new Date(year, month, 1));
    monthLabels.append(label);
  }

  const chartRow = document.createElement("div");
  chartRow.className = "ytm-tools-activity__chart-row";
  const weekdayLabels = document.createElement("div");
  weekdayLabels.className = "ytm-tools-activity__weekdays";
  const weekdayFormatter = new Intl.DateTimeFormat(getResolvedLocale(), { weekday: "short" });
  const weekdayTexts = Array.from({ length: 7 }, (_, index) =>
    weekdayFormatter.format(new Date(2024, 0, 1 + index)),
  );
  for (const labelText of ["", weekdayTexts[0], "", weekdayTexts[2], "", weekdayTexts[4], ""]) {
    const label = document.createElement("span");
    label.textContent = labelText;
    weekdayLabels.append(label);
  }
  const cells = document.createElement("div");
  cells.className = "ytm-tools-activity__cells";
  const first = new Date(year, 0, 1);
  const firstDay = (first.getDay() + 6) % 7;
  for (let blank = 0; blank < firstDay; blank += 1) {
    const spacer = document.createElement("span");
    spacer.className = "ytm-tools-activity__cell is-empty";
    cells.append(spacer);
  }
  const dateFormatter = new Intl.DateTimeFormat(getResolvedLocale(), { dateStyle: "medium" });
  for (const date = new Date(year, 0, 1); date.getFullYear() === year; date.setDate(date.getDate() + 1)) {
    const key = `${year}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    const seconds = activity[key] ?? 0;
    const minutes = seconds / 60;
    const level = minutes === 0 ? 0 : minutes < 10 ? 1 : minutes < 30 ? 2 : minutes < 60 ? 3 : 4;
    const cell = document.createElement("span");
    cell.className = `ytm-tools-activity__cell level-${level}`;
    cell.title = `${dateFormatter.format(date)} · ${formatTime(seconds)}`;
    cell.setAttribute("aria-label", cell.title);
    cells.append(cell);
  }
  chartRow.append(weekdayLabels, cells);

  const legend = document.createElement("div");
  legend.className = "ytm-tools-activity__legend";
  const less = document.createElement("span");
  less.textContent = t("less");
  legend.append(less);
  for (let level = 0; level <= 4; level += 1) {
    const cell = document.createElement("span");
    cell.className = `ytm-tools-activity__cell level-${level}`;
    legend.append(cell);
  }
  const more = document.createElement("span");
  more.textContent = t("more");
  legend.append(more);
  section.append(headerRow, monthLabels, chartRow, legend);
  return section;
}

export function createStatisticsView(): HTMLElement {
  let selectedPeriod: StatisticsPeriod = "today";
  let selectedActivityYear = new Date().getFullYear();
  let activityDirty = true;
  let updateFrame: number | null = null;
  const root = document.createElement("section");
  root.className = "ytm-tools-statistics-view";

  const hero = document.createElement("div");
  hero.className = "ytm-tools-statistics-hero";
  const heroText = document.createElement("div");
  heroText.className = "ytm-tools-statistics-hero__text";
  const eyebrow = document.createElement("span");
  eyebrow.className = "ytm-tools-statistics-hero__eyebrow";
  eyebrow.textContent = t("statistics");
  const title = document.createElement("h2");
  title.textContent = t("statsTitle");
  const description = document.createElement("p");
  description.textContent = t("statsDescription");
  heroText.append(eyebrow, title, description);
  const live = document.createElement("span");
  live.className = "ytm-tools-statistics-live";
  live.textContent = t("live");
  hero.append(heroText, live);

  const scopeNotice = document.createElement("section");
  scopeNotice.className = "ytm-tools-statistics-section";
  scopeNotice.append(sectionHeader(t("statistics"), t("localOnlyTitle"), t("localOnlyDescription")));

  const periodNavigation = document.createElement("div");
  periodNavigation.className = "ytm-tools-statistics-periods";
  const periodOptions: Array<[StatisticsPeriod, string]> = [
    ["today", t("today")], ["7-days", t("sevenDays")], ["30-days", t("thirtyDays")],
    ["year", t("year")], ["all-time", t("allTime")],
  ];
  const periodButtons = new Map<StatisticsPeriod, HTMLButtonElement>();
  for (const [value, label] of periodOptions) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "ytm-tools-statistics-period";
    button.textContent = label;
    button.addEventListener("click", () => { selectedPeriod = value; render(); });
    periodButtons.set(value, button);
    periodNavigation.append(button);
  }

  const metrics = document.createElement("div");
  metrics.className = "ytm-tools-statistics-metrics";
  const rankingContainer = document.createElement("div");
  const activityContainer = document.createElement("div");

  const dataSection = document.createElement("section");
  dataSection.className = "ytm-tools-statistics-danger-zone";
  const dataText = document.createElement("div");
  dataText.className = "ytm-tools-statistics-danger-zone__text";
  dataText.append(sectionHeader(t("statistics"), t("dataManagement"), t("dataManagementDescription")));
  const actions = document.createElement("div");
  const exportButton = document.createElement("button");
  exportButton.type = "button";
  exportButton.className = "ytm-tools-button ytm-tools-button--secondary";
  exportButton.textContent = t("exportJson");
  const importButton = document.createElement("button");
  importButton.type = "button";
  importButton.className = "ytm-tools-button ytm-tools-button--secondary";
  importButton.textContent = t("importJson");
  const fileInput = document.createElement("input");
  fileInput.type = "file";
  fileInput.accept = "application/json,.json";
  fileInput.hidden = true;
  const clearButton = document.createElement("button");
  clearButton.type = "button";
  clearButton.className = "ytm-tools-button ytm-tools-button--danger-outline";
  clearButton.textContent = t("clearStatistics");
  const status = document.createElement("span");
  status.className = "ytm-tools-form-status";
  actions.append(exportButton, importButton, clearButton, fileInput, status);
  dataSection.append(dataText, actions);

  exportButton.addEventListener("click", () => {
    try {
      const blob = new Blob([exportStatisticsBackup()], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `ytm-pulse-statistics-${new Date().toISOString().slice(0, 10)}.json`;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error(error);
      status.textContent = t("exportError");
      status.className = "ytm-tools-form-status is-error";
    }
  });
  importButton.addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    void file.text().then((text) => importStatisticsBackup(JSON.parse(text))).then(() => {
      status.textContent = t("importSuccess");
      status.className = "ytm-tools-form-status is-success";
      render();
    }).catch((error: unknown) => {
      console.error(error);
      status.textContent = t("importError");
      status.className = "ytm-tools-form-status is-error";
    }).finally(() => { fileInput.value = ""; });
  });
  clearButton.addEventListener("click", () => {
    if (!window.confirm(`${t("clearConfirmTitle")}\n\n${t("clearConfirmDescription")}`)) return;
    clearButton.disabled = true;
    clearButton.textContent = t("clearing");
    void clearStatistics().finally(() => {
      clearButton.disabled = false;
      clearButton.textContent = t("clearStatistics");
      render();
    });
  });

  function render(): void {
    const summary = getStatisticsSummary(selectedPeriod);
    for (const [period, button] of periodButtons) {
      const active = period === selectedPeriod;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    }
    metrics.replaceChildren(
      metric(t("listeningTime"), formatTime(summary.listeningSeconds), t("actualPlaybackToday")),
      metric(t("tracksStarted"), formatNumber(summary.tracksStarted), t("playedThreshold")),
      metric(t("tracksPlayed"), formatNumber(summary.tracksPlayed), t("playedThreshold")),
      metric(t("completed"), formatNumber(summary.tracksCompleted), t("completedThreshold")),
      metric(t("manualSkips"), formatNumber(summary.manualSkips), t("manualSkips")),
      metric(t("completionRate"), `${Math.round(summary.completionRate)}%`, t("completionRateHelp")),
    );
    rankingContainer.replaceChildren(rankings(summary));
    if (activityDirty) {
      activityDirty = false;
      activityContainer.replaceChildren(activityMap(selectedActivityYear, (year) => {
        selectedActivityYear = year;
        activityDirty = true;
        render();
      }));
    }
  }

  const unsubscribe = subscribeToStatistics((detail) => {
    if (detail.reason !== "listening-time") activityDirty = true;
    if (updateFrame !== null) return;
    updateFrame = requestAnimationFrame(() => { updateFrame = null; render(); });
  });
  root.addEventListener("ytm-tools:dispose", () => {
    unsubscribe();
    if (updateFrame !== null) cancelAnimationFrame(updateFrame);
  }, { once: true });
  root.append(hero, scopeNotice, periodNavigation, metrics, rankingContainer, activityContainer, dataSection);
  render();
  return root;
}
