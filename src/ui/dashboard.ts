import { formatNumber, t } from "../core/i18n";
import { getCurrentTrackMetadata, getMediaElement } from "../core/media";
import { getStatisticsSummary, subscribeToStatistics } from "../features/statistics/statistics-service";
import type { StatisticsSummary } from "../features/statistics/statistics-types";
import { getSmartSkipRules, subscribeToSmartSkip } from "../features/smart-skip/smart-skip-service";

function searchUrl(query: string): string {
  return `https://music.youtube.com/search?q=${encodeURIComponent(query)}`;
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

function formatDuration(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds) || seconds <= 0) return t("unknownLength");
  const total = Math.floor(seconds);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

function metric(label: string, value: string, description: string, primary = false): HTMLElement {
  const card = document.createElement("article");
  card.className = `ytm-tools-dashboard-metric${primary ? " ytm-tools-dashboard-metric--primary" : ""}`;
  const labelElement = document.createElement("span");
  labelElement.className = "ytm-tools-dashboard-metric__label";
  labelElement.textContent = label;
  const valueElement = document.createElement("strong");
  valueElement.className = "ytm-tools-dashboard-metric__value";
  valueElement.textContent = value;
  const descriptionElement = document.createElement("small");
  descriptionElement.className = "ytm-tools-dashboard-metric__description";
  descriptionElement.textContent = description;
  card.append(labelElement, valueElement, descriptionElement);
  return card;
}

function cardHeader(title: string, subtitle: string): HTMLElement {
  const header = document.createElement("div");
  header.className = "ytm-tools-dashboard-card__header";
  const heading = document.createElement("h3");
  heading.textContent = title;
  const description = document.createElement("span");
  description.textContent = subtitle;
  header.append(heading, description);
  return header;
}

function empty(text: string): HTMLElement {
  const element = document.createElement("div");
  element.className = "ytm-tools-dashboard-empty";
  element.textContent = text;
  return element;
}

function rankingCards(summary: StatisticsSummary): HTMLElement[] {
  const artistCard = document.createElement("section");
  artistCard.className = "ytm-tools-dashboard-card";
  artistCard.append(cardHeader(t("topArtistToday"), t("rankedByTime")));
  const artist = summary.topArtists[0];
  if (!artist) artistCard.append(empty(t("noArtistData")));
  else {
    const body = document.createElement("a");
    body.className = "ytm-tools-dashboard-top-artist ytm-tools-clickable-row";
    body.href = searchUrl(artist.artist);
    body.title = t("openInYtm");
    const name = document.createElement("strong");
    name.textContent = artist.artist;
    const metadata = document.createElement("span");
    metadata.textContent = `${formatTime(artist.listeningSeconds)} · ${formatNumber(artist.playCount)} ${artist.playCount === 1 ? t("play") : t("plays")}`;
    body.append(name, metadata);
    artistCard.append(body);
  }

  const songCard = document.createElement("section");
  songCard.className = "ytm-tools-dashboard-card";
  songCard.append(cardHeader(t("topSongsToday"), t("topThreeByTime")));
  const songs = summary.topSongs.slice(0, 3);
  if (songs.length === 0) songCard.append(empty(t("noSongData")));
  else {
    const list = document.createElement("div");
    list.className = "ytm-tools-dashboard-song-list";
    songs.forEach((song, index) => {
      const row = document.createElement("a");
      row.className = "ytm-tools-dashboard-song ytm-tools-clickable-row";
      row.href = searchUrl(`${song.artist} ${song.title}`);
      row.title = t("openInYtm");
      const position = document.createElement("span");
      position.className = "ytm-tools-dashboard-song__position";
      position.textContent = String(index + 1);
      const content = document.createElement("div");
      content.className = "ytm-tools-dashboard-song__content";
      const title = document.createElement("strong");
      title.textContent = song.title;
      const metadata = document.createElement("span");
      metadata.textContent = `${song.artist} · ${formatTime(song.listeningSeconds)}`;
      content.append(title, metadata);
      row.append(position, content);
      list.append(row);
    });
    songCard.append(list);
  }
  return [artistCard, songCard];
}

function statusPill(label: string, active: boolean): HTMLElement {
  const pill = document.createElement("span");
  pill.className = `ytm-tools-dashboard-status-pill ${active ? "is-active" : "is-inactive"}`;
  pill.textContent = label;
  return pill;
}

export function createDashboardView(): HTMLElement {
  let updateFrame: number | null = null;
  const root = document.createElement("section");
  root.className = "ytm-tools-dashboard-view";
  const hero = document.createElement("div");
  hero.className = "ytm-tools-dashboard-hero";
  const heroText = document.createElement("div");
  heroText.className = "ytm-tools-dashboard-hero__text";
  const eyebrow = document.createElement("span");
  eyebrow.className = "ytm-tools-dashboard-hero__eyebrow";
  eyebrow.textContent = t("personalExtension");
  const heading = document.createElement("h2");
  heading.textContent = t("dashboard");
  const description = document.createElement("p");
  description.textContent = t("liveOverview");
  heroText.append(eyebrow, heading, description);
  const live = document.createElement("span");
  live.className = "ytm-tools-dashboard-live";
  live.textContent = t("live");
  hero.append(heroText, live);

  const currentCard = document.createElement("section");
  currentCard.className = "ytm-tools-dashboard-current-track";
  const metrics = document.createElement("div");
  metrics.className = "ytm-tools-dashboard-metrics";
  const smartSkipCard = document.createElement("section");
  smartSkipCard.className = "ytm-tools-dashboard-card";
  const grid = document.createElement("div");
  grid.className = "ytm-tools-dashboard-grid";

  function render(): void {
    const metadata = getCurrentTrackMetadata();
    const media = getMediaElement();
    const duration = media?.duration;
    const durationSeconds = typeof duration === "number" && Number.isFinite(duration) && duration > 0 ? duration : null;
    const isPlaying = Boolean(media && !media.paused && !media.ended);
    const artwork = document.createElement("div");
    artwork.className = "ytm-tools-dashboard-current-track__artwork";
    if (metadata.artworkUrl) artwork.style.backgroundImage = `url("${metadata.artworkUrl}")`;
    else artwork.textContent = "♪";
    const currentContent = document.createElement("div");
    currentContent.className = "ytm-tools-dashboard-current-track__content";
    const label = document.createElement("span");
    label.className = "ytm-tools-dashboard-current-track__label";
    label.textContent = isPlaying ? t("nowPlaying") : t("currentTrack");
    const title = document.createElement("strong");
    title.textContent = metadata.title;
    const artist = document.createElement("span");
    artist.textContent = metadata.artist;
    const details = document.createElement("small");
    details.textContent = `${formatDuration(durationSeconds)} · ${isPlaying ? t("playing") : t("paused")}`;
    currentContent.append(label, title, artist, details);
    currentCard.replaceChildren(artwork, currentContent);

    const today = getStatisticsSummary("today");
    metrics.replaceChildren(
      metric(t("todayListening"), formatTime(today.listeningSeconds), t("actualPlaybackToday"), true),
      metric(t("tracksPlayed"), formatNumber(today.tracksPlayed), t("playedThreshold")),
      metric(t("completed"), formatNumber(today.tracksCompleted), t("completedThreshold")),
      metric(t("completionRate"), `${Math.round(today.completionRate)}%`, t("completionRateHelp")),
    );

    const rules = getSmartSkipRules();
    const body = document.createElement("div");
    body.className = "ytm-tools-dashboard-smart-skip";
    const statuses = document.createElement("div");
    statuses.className = "ytm-tools-dashboard-smart-skip__status";
    statuses.append(
      statusPill(rules.enabled ? t("smartSkipOn") : t("smartSkipOff"), rules.enabled),
      statusPill(rules.labeledAiFilterEnabled ? t("labeledAiOn") : t("labeledAiOff"), rules.labeledAiFilterEnabled),
    );
    const ruleStats = document.createElement("div");
    ruleStats.className = "ytm-tools-dashboard-smart-skip__rules";
    const items: Array<[string, number]> = [
      [t("blockedArtists"), rules.blockedArtists.length],
      [t("allowedArtists"), rules.allowedArtists.length],
      [t("blockedKeywords"), rules.blockedKeywords.length],
      [t("aiLabelKeywords"), rules.aiLabelKeywords.length],
    ];
    for (const [itemLabel, value] of items) {
      const row = document.createElement("div");
      const span = document.createElement("span");
      span.textContent = itemLabel;
      const strong = document.createElement("strong");
      strong.textContent = formatNumber(value);
      row.append(span, strong);
      ruleStats.append(row);
    }
    body.append(statuses, ruleStats);
    smartSkipCard.replaceChildren(cardHeader(t("smartSkip"), t("automaticFiltering")), body);
    grid.replaceChildren(smartSkipCard, ...rankingCards(today));
  }

  function scheduleRender(): void {
    if (updateFrame !== null) return;
    updateFrame = requestAnimationFrame(() => { updateFrame = null; render(); });
  }
  const unsubscribeStatistics = subscribeToStatistics(scheduleRender);
  const unsubscribeSmartSkip = subscribeToSmartSkip(scheduleRender);
  const intervalId = window.setInterval(scheduleRender, 1000);
  root.addEventListener("ytm-tools:dispose", () => {
    unsubscribeStatistics();
    unsubscribeSmartSkip();
    clearInterval(intervalId);
    if (updateFrame !== null) cancelAnimationFrame(updateFrame);
  }, { once: true });
  root.append(hero, currentCard, metrics, grid);
  render();
  return root;
}
