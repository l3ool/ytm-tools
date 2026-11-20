import { getResolvedLocale, t } from "../../core/i18n";
import { getListeningHistory, subscribeToStatistics } from "../statistics/statistics-service";
import type { ListeningHistoryEntry } from "../statistics/statistics-types";

type ResultFilter = "all" | "completed" | "skipped";

function searchUrl(entry: ListeningHistoryEntry): string {
  return `https://music.youtube.com/search?q=${encodeURIComponent(`${entry.artist} ${entry.title}`)}`;
}

function localDateKey(timestamp: number): string {
  const date = new Date(timestamp);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function formatTime(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainder = seconds % 60;
  if (hours > 0) return `${hours} ${t("hoursShort")} ${minutes} ${t("minutesShort")}`;
  if (minutes > 0) return `${minutes} ${t("minutesShort")}`;
  return `${remainder} ${t("secondsShort")}`;
}

function reasonText(entry: ListeningHistoryEntry): string {
  switch (entry.endReason) {
    case "completed": return t("historyCompleted");
    case "manual-skip": return t("historyManualSkip");
    case "smart-skip": return t("historySmartSkip");
    case "track-change": return t("historyChanged");
    default: return t("historyUnknown");
  }
}

export function createHistoryView(): HTMLElement {
  let resultFilter: ResultFilter = "all";
  let frame: number | null = null;
  const root = document.createElement("section");
  root.className = "ytm-tools-history-view";

  const hero = document.createElement("div");
  hero.className = "ytm-tools-statistics-hero";
  const heroText = document.createElement("div");
  heroText.className = "ytm-tools-statistics-hero__text";
  const eyebrow = document.createElement("span");
  eyebrow.className = "ytm-tools-statistics-hero__eyebrow";
  eyebrow.textContent = t("history");
  const title = document.createElement("h2");
  title.textContent = t("listeningHistory");
  const description = document.createElement("p");
  description.textContent = t("historyPageDescription");
  heroText.append(eyebrow, title, description);
  hero.append(heroText);

  const filters = document.createElement("section");
  filters.className = "ytm-tools-history-filters";
  const dateField = document.createElement("label");
  const dateLabel = document.createElement("span");
  dateLabel.textContent = t("filterDate");
  const dateInput = document.createElement("input");
  dateInput.type = "date";
  dateField.append(dateLabel, dateInput);
  const artistField = document.createElement("label");
  const artistLabel = document.createElement("span");
  artistLabel.textContent = t("filterArtist");
  const artistInput = document.createElement("input");
  artistInput.type = "search";
  artistInput.placeholder = t("filterArtist");
  artistField.append(artistLabel, artistInput);

  const resultGroup = document.createElement("div");
  resultGroup.className = "ytm-tools-history-filter-chips";
  const resultButtons = new Map<ResultFilter, HTMLButtonElement>();
  for (const [value, label] of [
    ["all", t("filterAll")],
    ["completed", t("filterCompleted")],
    ["skipped", t("filterSkipped")],
  ] as Array<[ResultFilter, string]>) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.addEventListener("click", () => { resultFilter = value; render(); });
    resultButtons.set(value, button);
    resultGroup.append(button);
  }
  const clearButton = document.createElement("button");
  clearButton.type = "button";
  clearButton.className = "ytm-tools-history-clear";
  clearButton.textContent = t("clearFilters");
  clearButton.addEventListener("click", () => {
    dateInput.value = "";
    artistInput.value = "";
    resultFilter = "all";
    render();
  });
  filters.append(dateField, artistField, resultGroup, clearButton);

  const resultHeader = document.createElement("div");
  resultHeader.className = "ytm-tools-history-results-header";
  const resultTitle = document.createElement("strong");
  resultTitle.textContent = t("listeningHistory");
  const resultCount = document.createElement("span");
  resultHeader.append(resultTitle, resultCount);
  const list = document.createElement("div");
  list.className = "ytm-tools-history__list";

  function render(): void {
    const allEntries = getListeningHistory(200);
    const artistQuery = artistInput.value.normalize("NFKC").trim().toLocaleLowerCase();
    const entries = allEntries.filter((entry) => {
      if (dateInput.value && localDateKey(entry.endedAt) !== dateInput.value) return false;
      if (artistQuery && !entry.artist.normalize("NFKC").toLocaleLowerCase().includes(artistQuery)) return false;
      if (resultFilter === "completed" && entry.endReason !== "completed") return false;
      if (resultFilter === "skipped" && entry.endReason !== "manual-skip" && entry.endReason !== "smart-skip") return false;
      return true;
    });
    for (const [value, button] of resultButtons) button.classList.toggle("is-active", value === resultFilter);
    resultCount.textContent = `${entries.length} / ${allEntries.length}`;
    list.replaceChildren();
    if (entries.length === 0) {
      const empty = document.createElement("div");
      empty.className = "ytm-tools-statistics-empty";
      empty.textContent = allEntries.length === 0 ? t("noHistory") : t("noDataPeriod");
      list.append(empty);
      return;
    }
    const dateFormatter = new Intl.DateTimeFormat(getResolvedLocale(), { dateStyle: "medium", timeStyle: "short" });
    for (const entry of entries) {
      const row = document.createElement("a");
      row.className = "ytm-tools-history__row ytm-tools-clickable-row";
      row.href = searchUrl(entry);
      row.title = t("openInYtm");
      const marker = document.createElement("span");
      marker.className = `ytm-tools-history__marker is-${entry.endReason}`;
      const content = document.createElement("span");
      content.className = "ytm-tools-history__content";
      const trackTitle = document.createElement("strong");
      trackTitle.textContent = entry.title;
      const artist = document.createElement("span");
      artist.textContent = entry.artist;
      content.append(trackTitle, artist);
      const metadata = document.createElement("span");
      metadata.className = "ytm-tools-history__metadata";
      const reason = document.createElement("strong");
      reason.textContent = reasonText(entry);
      const listened = document.createElement("span");
      listened.textContent = t("listenedFor", { value: formatTime(entry.listenedSeconds) });
      const time = document.createElement("time");
      time.dateTime = new Date(entry.endedAt).toISOString();
      time.textContent = dateFormatter.format(entry.endedAt);
      metadata.append(reason, listened, time);
      row.append(marker, content, metadata);
      list.append(row);
    }
  }

  dateInput.addEventListener("input", render);
  artistInput.addEventListener("input", render);
  const unsubscribe = subscribeToStatistics(() => {
    if (frame !== null) return;
    frame = requestAnimationFrame(() => { frame = null; render(); });
  });
  root.addEventListener("ytm-tools:dispose", () => {
    unsubscribe();
    if (frame !== null) cancelAnimationFrame(frame);
  }, { once: true });
  root.append(hero, filters, resultHeader, list);
  render();
  return root;
}
