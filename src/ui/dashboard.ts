import {
  getCurrentTrackMetadata,
  getMediaElement,
} from "../core/media";

import {
  getSmartSkipRules,
  subscribeToSmartSkip,
} from "../features/smart-skip/smart-skip-service";

import {
  getStatisticsSummary,
  subscribeToStatistics,
} from "../features/statistics/statistics-service";

import type {
  StatisticsSummary,
} from "../features/statistics/statistics-types";

function formatInteger(
  value: number,
): string {
  return Math.round(
    value,
  ).toLocaleString();
}

function formatPercentage(
  value: number,
): string {
  if (!Number.isFinite(value)) {
    return "0%";
  }

  return `${Math.round(value)}%`;
}

function formatListeningTime(
  totalSeconds: number,
): string {
  const seconds =
    Math.max(
      0,
      Math.floor(totalSeconds),
    );

  const days =
    Math.floor(
      seconds / 86_400,
    );

  const hours =
    Math.floor(
      (
        seconds % 86_400
      ) / 3_600,
    );

  const minutes =
    Math.floor(
      (
        seconds % 3_600
      ) / 60,
    );

  const remainingSeconds =
    seconds % 60;

  if (days > 0) {
    if (hours > 0) {
      return `${days} d ${hours} h`;
    }

    return `${days} d`;
  }

  if (hours > 0) {
    if (minutes > 0) {
      return `${hours} h ${minutes} min`;
    }

    return `${hours} h`;
  }

  if (minutes > 0) {
    return `${minutes} min`;
  }

  return `${remainingSeconds} sec`;
}

function formatDuration(
  seconds: number | null,
): string {
  if (
    seconds === null ||
    !Number.isFinite(seconds) ||
    seconds <= 0
  ) {
    return "Unknown length";
  }

  const totalSeconds =
    Math.floor(seconds);

  const minutes =
    Math.floor(
      totalSeconds / 60,
    );

  const remainingSeconds =
    String(
      totalSeconds % 60,
    ).padStart(2, "0");

  return `${minutes}:${remainingSeconds}`;
}

function createMetricCard(
  labelText: string,
  valueText: string,
  descriptionText: string,
  modifier?: string,
): HTMLElement {
  const card =
    document.createElement(
      "article",
    );

  card.className =
    [
      "ytm-tools-dashboard-metric",
      modifier
        ? `ytm-tools-dashboard-metric--${modifier}`
        : "",
    ]
      .filter(Boolean)
      .join(" ");

  const label =
    document.createElement("span");

  label.className =
    "ytm-tools-dashboard-metric__label";

  label.textContent =
    labelText;

  const value =
    document.createElement("strong");

  value.className =
    "ytm-tools-dashboard-metric__value";

  value.textContent =
    valueText;

  const description =
    document.createElement("small");

  description.className =
    "ytm-tools-dashboard-metric__description";

  description.textContent =
    descriptionText;

  card.append(
    label,
    value,
    description,
  );

  return card;
}

function createStatusPill(
  label: string,
  active: boolean,
): HTMLElement {
  const pill =
    document.createElement("span");

  pill.className =
    [
      "ytm-tools-dashboard-status-pill",
      active
        ? "is-active"
        : "is-inactive",
    ].join(" ");

  pill.textContent =
    label;

  return pill;
}

function createEmptyMessage(
  text: string,
): HTMLElement {
  const empty =
    document.createElement("div");

  empty.className =
    "ytm-tools-dashboard-empty";

  empty.textContent =
    text;

  return empty;
}

function createTopArtistCard(
  summary: StatisticsSummary,
): HTMLElement {
  const card =
    document.createElement(
      "section",
    );

  card.className =
    "ytm-tools-dashboard-card";

  const header =
    document.createElement("div");

  header.className =
    "ytm-tools-dashboard-card__header";

  const title =
    document.createElement("h3");

  title.textContent =
    "Top artist today";

  const subtitle =
    document.createElement("span");

  subtitle.textContent =
    "Ranked by listening time";

  header.append(
    title,
    subtitle,
  );

  const artist =
    summary.topArtists[0];

  if (!artist) {
    card.append(
      header,
      createEmptyMessage(
        "No artist data yet. Play music for at least 5 seconds.",
      ),
    );

    return card;
  }

  const body =
    document.createElement("div");

  body.className =
    "ytm-tools-dashboard-top-artist";

  const name =
    document.createElement("strong");

  name.textContent =
    artist.artist;

  const meta =
    document.createElement("span");

  meta.textContent =
    [
      formatListeningTime(
        artist.listeningSeconds,
      ),

      `${formatInteger(
        artist.playCount,
      )} ${
        artist.playCount === 1
          ? "play"
          : "plays"
      }`,
    ].join(" · ");

  body.append(
    name,
    meta,
  );

  card.append(
    header,
    body,
  );

  return card;
}

function createTopSongsCard(
  summary: StatisticsSummary,
): HTMLElement {
  const card =
    document.createElement(
      "section",
    );

  card.className =
    "ytm-tools-dashboard-card";

  const header =
    document.createElement("div");

  header.className =
    "ytm-tools-dashboard-card__header";

  const title =
    document.createElement("h3");

  title.textContent =
    "Top songs today";

  const subtitle =
    document.createElement("span");

  subtitle.textContent =
    "Top 3 by listening time";

  header.append(
    title,
    subtitle,
  );

  const songs =
    summary.topSongs.slice(
      0,
      3,
    );

  if (songs.length === 0) {
    card.append(
      header,
      createEmptyMessage(
        "No song data yet.",
      ),
    );

    return card;
  }

  const list =
    document.createElement("div");

  list.className =
    "ytm-tools-dashboard-song-list";

  songs.forEach(
    (
      song,
      index,
    ) => {
      const row =
        document.createElement(
          "article",
        );

      row.className =
        "ytm-tools-dashboard-song";

      const position =
        document.createElement(
          "span",
        );

      position.className =
        "ytm-tools-dashboard-song__position";

      position.textContent =
        String(index + 1);

      const content =
        document.createElement(
          "div",
        );

      content.className =
        "ytm-tools-dashboard-song__content";

      const songTitle =
        document.createElement(
          "strong",
        );

      songTitle.textContent =
        song.title;

      const meta =
        document.createElement("span");

      meta.textContent =
        [
          song.artist,
          formatListeningTime(
            song.listeningSeconds,
          ),
        ].join(" · ");

      content.append(
        songTitle,
        meta,
      );

      row.append(
        position,
        content,
      );

      list.append(row);
    },
  );

  card.append(
    header,
    list,
  );

  return card;
}

export function createDashboardView():
  HTMLElement {
  let updateFrame:
    number | null = null;

  let trackIntervalId:
    number | null = null;

  const root =
    document.createElement(
      "section",
    );

  root.className =
    "ytm-tools-dashboard-view";

  const hero =
    document.createElement("div");

  hero.className =
    "ytm-tools-dashboard-hero";

  const heroText =
    document.createElement("div");

  heroText.className =
    "ytm-tools-dashboard-hero__text";

  const eyebrow =
    document.createElement("span");

  eyebrow.className =
    "ytm-tools-dashboard-hero__eyebrow";

  eyebrow.textContent =
    "Personal extension";

  const title =
    document.createElement("h2");

  title.textContent =
    "Dashboard";

  const description =
    document.createElement("p");

  description.textContent =
    "Live overview of your current track, listening statistics and Smart Skip state.";

  heroText.append(
    eyebrow,
    title,
    description,
  );

  const heroBadge =
    document.createElement("span");

  heroBadge.className =
    "ytm-tools-dashboard-live";

  heroBadge.textContent =
    "Live";

  hero.append(
    heroText,
    heroBadge,
  );

  const currentTrackCard =
    document.createElement("section");

  currentTrackCard.className =
    "ytm-tools-dashboard-current-track";

  const metrics =
    document.createElement("div");

  metrics.className =
    "ytm-tools-dashboard-metrics";

  const grid =
    document.createElement("div");

  grid.className =
    "ytm-tools-dashboard-grid";

  const smartSkipCard =
    document.createElement("section");

  smartSkipCard.className =
    "ytm-tools-dashboard-card";

  function renderCurrentTrack(): void {
    const metadata =
      getCurrentTrackMetadata();

    const media =
      getMediaElement();

    const duration =
      media?.duration;

    const durationSeconds =
      typeof duration === "number" &&
      Number.isFinite(duration) &&
      duration > 0
        ? duration
        : null;

    const isPlaying =
      Boolean(
        media &&
        !media.paused &&
        !media.ended,
      );

    const artwork =
      document.createElement("div");

    artwork.className =
      "ytm-tools-dashboard-current-track__artwork";

    if (metadata.artworkUrl) {
      artwork.style.backgroundImage =
        `url("${metadata.artworkUrl}")`;
    } else {
      artwork.textContent = "♪";
    }

    const content =
      document.createElement("div");

    content.className =
      "ytm-tools-dashboard-current-track__content";

    const label =
      document.createElement("span");

    label.className =
      "ytm-tools-dashboard-current-track__label";

    label.textContent =
      isPlaying
        ? "Now playing"
        : "Current track";

    const trackTitle =
      document.createElement("strong");

    trackTitle.textContent =
      metadata.title;

    const artist =
      document.createElement("span");

    artist.textContent =
      metadata.artist;

    const details =
      document.createElement("small");

    details.textContent =
      [
        formatDuration(
          durationSeconds,
        ),

        isPlaying
          ? "Playing"
          : "Paused",
      ].join(" · ");

    content.append(
      label,
      trackTitle,
      artist,
      details,
    );

    currentTrackCard.replaceChildren(
      artwork,
      content,
    );
  }

  function renderMetrics(): void {
    const today =
      getStatisticsSummary(
        "today",
      );

    metrics.replaceChildren(
      createMetricCard(
        "Today listening",
        formatListeningTime(
          today.listeningSeconds,
        ),
        "Actual playback time today.",
        "primary",
      ),

      createMetricCard(
        "Tracks played",
        formatInteger(
          today.tracksPlayed,
        ),
        "Tracks played for at least 5 seconds.",
      ),

      createMetricCard(
        "Completed",
        formatInteger(
          today.tracksCompleted,
        ),
        "Tracks listened to at least 80%.",
      ),

      createMetricCard(
        "Completion rate",
        formatPercentage(
          today.completionRate,
        ),
        "Share of played tracks completed.",
      ),
    );
  }

  function renderSmartSkip(): void {
    const rules =
      getSmartSkipRules();

    const header =
      document.createElement("div");

    header.className =
      "ytm-tools-dashboard-card__header";

    const title =
      document.createElement("h3");

    title.textContent =
      "Smart Skip";

    const subtitle =
      document.createElement("span");

    subtitle.textContent =
      "Automatic filtering status";

    header.append(
      title,
      subtitle,
    );

    const body =
      document.createElement("div");

    body.className =
      "ytm-tools-dashboard-smart-skip";

    const statusRow =
      document.createElement("div");

    statusRow.className =
      "ytm-tools-dashboard-smart-skip__status";

    statusRow.append(
      createStatusPill(
        rules.enabled
          ? "Smart Skip on"
          : "Smart Skip off",
        rules.enabled,
      ),

      createStatusPill(
        rules.aiFilterEnabled
          ? "AI filter on"
          : "AI filter off",
        rules.aiFilterEnabled,
      ),
    );

    const ruleStats =
      document.createElement("div");

    ruleStats.className =
      "ytm-tools-dashboard-smart-skip__rules";

    const items = [
      {
        label: "Blocked artists",
        value:
          rules.blockedArtists.length,
      },
      {
        label: "Allowed artists",
        value:
          rules.allowedArtists.length,
      },
      {
        label: "Blocked keywords",
        value:
          rules.blockedKeywords.length,
      },
      {
        label: "AI artists",
        value:
          rules.aiBlockedArtists.length,
      },
      {
        label: "AI keywords",
        value:
          rules.aiKeywords.length,
      },
      {
        label: "AI mode",
        value:
          rules.aiFilterMode,
      },
    ];

    for (
      const item
      of items
    ) {
      const row =
        document.createElement("div");

      const label =
        document.createElement("span");

      label.textContent =
        item.label;

      const value =
        document.createElement("strong");

      value.textContent =
        String(item.value);

      row.append(
        label,
        value,
      );

      ruleStats.append(row);
    }

    body.append(
      statusRow,
      ruleStats,
    );

    smartSkipCard.replaceChildren(
      header,
      body,
    );
  }

  function renderRankings(): void {
    const today =
      getStatisticsSummary(
        "today",
      );

    grid.replaceChildren(
      createTopArtistCard(today),
      createTopSongsCard(today),
    );
  }

  function render(): void {
    renderCurrentTrack();
    renderMetrics();
    renderSmartSkip();
    renderRankings();
  }

  function scheduleRender(): void {
    if (updateFrame !== null) {
      return;
    }

    updateFrame =
      window.requestAnimationFrame(
        () => {
          updateFrame = null;

          render();
        },
      );
  }

  const unsubscribeStatistics =
    subscribeToStatistics(
      scheduleRender,
    );

  const unsubscribeSmartSkip =
    subscribeToSmartSkip(
      scheduleRender,
    );

  trackIntervalId =
    window.setInterval(
      scheduleRender,
      1000,
    );

  const observer =
    new MutationObserver(() => {
      if (
        document.contains(root)
      ) {
        return;
      }

      unsubscribeStatistics();
      unsubscribeSmartSkip();

      if (
        trackIntervalId !== null
      ) {
        window.clearInterval(
          trackIntervalId,
        );

        trackIntervalId = null;
      }

      if (
        updateFrame !== null
      ) {
        window.cancelAnimationFrame(
          updateFrame,
        );

        updateFrame = null;
      }

      observer.disconnect();
    });

  observer.observe(
    document.documentElement,
    {
      childList: true,
      subtree: true,
    },
  );

  root.append(
    hero,
    currentTrackCard,
    metrics,
    smartSkipCard,
    grid,
  );

  render();

  return root;
}