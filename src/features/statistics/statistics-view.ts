import {
  clearStatistics,
  getStatisticsSummary,
  subscribeToStatistics,
} from "./statistics-service";

import type {
  ArtistStatistics,
  SongStatistics,
  StatisticsPeriod,
  StatisticsSummary,
} from "./statistics-types";

interface PeriodOption {
  value: StatisticsPeriod;
  label: string;
}

const PERIOD_OPTIONS:
  PeriodOption[] = [
  {
    value: "today",
    label: "Today",
  },
  {
    value: "7-days",
    label: "7 days",
  },
  {
    value: "30-days",
    label: "30 days",
  },
  {
    value: "year",
    label: "Year",
  },
  {
    value: "all-time",
    label: "All time",
  },
];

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
  if (
    !Number.isFinite(value)
  ) {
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
    if (
      minutes < 10 &&
      remainingSeconds > 0
    ) {
      return (
        `${minutes} min ` +
        `${remainingSeconds} sec`
      );
    }

    return `${minutes} min`;
  }

  return `${remainingSeconds} sec`;
}

function createSectionHeader(
  eyebrowText: string,
  titleText: string,
  descriptionText: string,
): HTMLElement {
  const header =
    document.createElement("div");

  header.className =
    "ytm-tools-statistics-section__header";

  const eyebrow =
    document.createElement("span");

  eyebrow.className =
    "ytm-tools-statistics-section__eyebrow";

  eyebrow.textContent =
    eyebrowText;

  const title =
    document.createElement("h3");

  title.textContent =
    titleText;

  const description =
    document.createElement("p");

  description.textContent =
    descriptionText;

  header.append(
    eyebrow,
    title,
    description,
  );

  return header;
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
      "ytm-tools-statistics-metric",
      modifier
        ? `ytm-tools-statistics-metric--${modifier}`
        : "",
    ]
      .filter(Boolean)
      .join(" ");

  const label =
    document.createElement("span");

  label.className =
    "ytm-tools-statistics-metric__label";

  label.textContent =
    labelText;

  const value =
    document.createElement("strong");

  value.className =
    "ytm-tools-statistics-metric__value";

  value.textContent =
    valueText;

  const description =
    document.createElement("small");

  description.className =
    "ytm-tools-statistics-metric__description";

  description.textContent =
    descriptionText;

  card.append(
    label,
    value,
    description,
  );

  return card;
}

function createEmptyRanking(
  message: string,
): HTMLElement {
  const empty =
    document.createElement("div");

  empty.className =
    "ytm-tools-statistics-empty";

  const icon =
    document.createElement("span");

  icon.className =
    "ytm-tools-statistics-empty__icon";

  icon.textContent = "—";

  const text =
    document.createElement("span");

  text.textContent =
    message;

  empty.append(
    icon,
    text,
  );

  return empty;
}

function createArtistRow(
  artist: ArtistStatistics,
  index: number,
  maximumListeningSeconds: number,
): HTMLElement {
  const row =
    document.createElement(
      "article",
    );

  row.className =
    "ytm-tools-statistics-ranking";

  const position =
    document.createElement("span");

  position.className =
    "ytm-tools-statistics-ranking__position";

  position.textContent =
    String(index + 1);

  const content =
    document.createElement("div");

  content.className =
    "ytm-tools-statistics-ranking__content";

  const heading =
    document.createElement("div");

  heading.className =
    "ytm-tools-statistics-ranking__heading";

  const name =
    document.createElement("strong");

  name.textContent =
    artist.artist;

  const time =
    document.createElement("span");

  time.textContent =
    formatListeningTime(
      artist.listeningSeconds,
    );

  heading.append(
    name,
    time,
  );

  const metadata =
    document.createElement("div");

  metadata.className =
    "ytm-tools-statistics-ranking__metadata";

  metadata.textContent =
    `${formatInteger(
      artist.playCount,
    )} ${
      artist.playCount === 1
        ? "play"
        : "plays"
    }`;

  const progress =
    document.createElement("div");

  progress.className =
    "ytm-tools-statistics-ranking__progress";

  const progressBar =
    document.createElement("span");

  const ratio =
    maximumListeningSeconds > 0
      ? (
          artist.listeningSeconds /
          maximumListeningSeconds
        ) * 100
      : 0;

  progressBar.style.width =
    `${Math.max(
      3,
      Math.min(100, ratio),
    )}%`;

  progress.append(
    progressBar,
  );

  content.append(
    heading,
    metadata,
    progress,
  );

  row.append(
    position,
    content,
  );

  return row;
}

function createSongRow(
  song: SongStatistics,
  index: number,
): HTMLElement {
  const row =
    document.createElement(
      "article",
    );

  row.className =
    "ytm-tools-statistics-song";

  const position =
    document.createElement("span");

  position.className =
    "ytm-tools-statistics-song__position";

  position.textContent =
    String(index + 1);

  const content =
    document.createElement("div");

  content.className =
    "ytm-tools-statistics-song__content";

  const title =
    document.createElement("strong");

  title.textContent =
    song.title;

  const artist =
    document.createElement("span");

  artist.textContent =
    song.artist;

  const metadata =
    document.createElement("small");

  metadata.textContent =
    [
      `${formatInteger(
        song.playCount,
      )} ${
        song.playCount === 1
          ? "play"
          : "plays"
      }`,

      formatListeningTime(
        song.listeningSeconds,
      ),
    ].join(" · ");

  content.append(
    title,
    artist,
    metadata,
  );

  row.append(
    position,
    content,
  );

  return row;
}

function createConfirmationDialog(
  onConfirm: () => Promise<void>,
): HTMLElement {
  const overlay =
    document.createElement("div");

  overlay.className =
    "ytm-tools-statistics-dialog-overlay";

  overlay.hidden = true;

  const dialog =
    document.createElement("section");

  dialog.className =
    "ytm-tools-statistics-dialog";

  dialog.setAttribute(
    "role",
    "dialog",
  );

  dialog.setAttribute(
    "aria-modal",
    "true",
  );

  dialog.setAttribute(
    "aria-labelledby",
    "ytm-tools-statistics-dialog-title",
  );

  const icon =
    document.createElement("div");

  icon.className =
    "ytm-tools-statistics-dialog__icon";

  icon.textContent = "!";

  const title =
    document.createElement("h3");

  title.id =
    "ytm-tools-statistics-dialog-title";

  title.textContent =
    "Delete all statistics?";

  const description =
    document.createElement("p");

  description.textContent =
    "This permanently removes your listening time, play counts, top artists and top songs.";

  const warning =
    document.createElement("div");

  warning.className =
    "ytm-tools-statistics-dialog__warning";

  warning.textContent =
    "This action cannot be undone. Smart Skip and other extension settings will not be deleted.";

  const actions =
    document.createElement("div");

  actions.className =
    "ytm-tools-statistics-dialog__actions";

  const cancelButton =
    document.createElement("button");

  cancelButton.type =
    "button";

  cancelButton.className =
    "ytm-tools-button ytm-tools-button--secondary";

  cancelButton.textContent =
    "Cancel";

  const confirmButton =
    document.createElement("button");

  confirmButton.type =
    "button";

  confirmButton.className =
    "ytm-tools-button ytm-tools-button--danger";

  confirmButton.textContent =
    "Delete statistics";

  actions.append(
    cancelButton,
    confirmButton,
  );

  dialog.append(
    icon,
    title,
    description,
    warning,
    actions,
  );

  overlay.append(
    dialog,
  );

  function closeDialog(): void {
    overlay.hidden = true;

    confirmButton.disabled =
      false;

    cancelButton.disabled =
      false;

    confirmButton.textContent =
      "Delete statistics";
  }

  cancelButton.addEventListener(
    "click",
    closeDialog,
  );

  overlay.addEventListener(
    "click",
    (event) => {
      if (
        event.target === overlay
      ) {
        closeDialog();
      }
    },
  );

  document.addEventListener(
    "keydown",
    (event) => {
      if (
        event.key === "Escape" &&
        !overlay.hidden
      ) {
        closeDialog();
      }
    },
  );

  confirmButton.addEventListener(
    "click",
    async () => {
      confirmButton.disabled =
        true;

      cancelButton.disabled =
        true;

      confirmButton.textContent =
        "Deleting…";

      try {
        await onConfirm();

        closeDialog();
      } catch (error) {
        console.error(
          "[YTM Tools] Could not clear statistics.",
          error,
        );

        confirmButton.disabled =
          false;

        cancelButton.disabled =
          false;

        confirmButton.textContent =
          "Try again";
      }
    },
  );

  return overlay;
}

export function createStatisticsView():
  HTMLElement {
  let selectedPeriod:
    StatisticsPeriod =
      "today";

  let updateFrame:
    number | null = null;

  const root =
    document.createElement(
      "section",
    );

  root.className =
    "ytm-tools-statistics-view";

  const hero =
    document.createElement("div");

  hero.className =
    "ytm-tools-statistics-hero";

  const heroText =
    document.createElement("div");

  heroText.className =
    "ytm-tools-statistics-hero__text";

  const eyebrow =
    document.createElement("span");

  eyebrow.className =
    "ytm-tools-statistics-hero__eyebrow";

  eyebrow.textContent =
    "Listening insights";

  const heading =
    document.createElement("h2");

  heading.textContent =
    "Statistics";

  const description =
    document.createElement("p");

  description.textContent =
    "Track your listening time, completed songs, skips and favorite music.";

  heroText.append(
    eyebrow,
    heading,
    description,
  );

  const liveBadge =
    document.createElement("span");

  liveBadge.className =
    "ytm-tools-statistics-live";

  liveBadge.textContent =
    "Tracking active";

  hero.append(
    heroText,
    liveBadge,
  );

  const periodNavigation =
    document.createElement("div");

  periodNavigation.className =
    "ytm-tools-statistics-periods";

  const periodButtons =
    new Map<
      StatisticsPeriod,
      HTMLButtonElement
    >();

  for (
    const option
    of PERIOD_OPTIONS
  ) {
    const button =
      document.createElement("button");

    button.type =
      "button";

    button.className =
      "ytm-tools-statistics-period";

    button.textContent =
      option.label;

    button.dataset.period =
      option.value;

    button.addEventListener(
      "click",
      () => {
        selectedPeriod =
          option.value;

        render();
      },
    );

    periodButtons.set(
      option.value,
      button,
    );

    periodNavigation.append(
      button,
    );
  }

  const metrics =
    document.createElement("div");

  metrics.className =
    "ytm-tools-statistics-metrics";

  const rankingsGrid =
    document.createElement("div");

  rankingsGrid.className =
    "ytm-tools-statistics-rankings-grid";

  const artistsSection =
    document.createElement("section");

  artistsSection.className =
    "ytm-tools-statistics-section";

  const artistsHeader =
    createSectionHeader(
      "Ranking",
      "Top artists",
      "Artists ranked by total listening time.",
    );

  const artistsList =
    document.createElement("div");

  artistsList.className =
    "ytm-tools-statistics-ranking-list";

  artistsSection.append(
    artistsHeader,
    artistsList,
  );

  const songsSection =
    document.createElement("section");

  songsSection.className =
    "ytm-tools-statistics-section";

  const songsHeader =
    createSectionHeader(
      "Top three",
      "Top songs",
      "Your most-listened tracks for the selected period.",
    );

  const songsList =
    document.createElement("div");

  songsList.className =
    "ytm-tools-statistics-song-list";

  songsSection.append(
    songsHeader,
    songsList,
  );

  rankingsGrid.append(
    artistsSection,
    songsSection,
  );

  const dataSection =
    document.createElement("section");

  dataSection.className =
    [
      "ytm-tools-statistics-section",
      "ytm-tools-statistics-danger-zone",
    ].join(" ");

  const dataText =
    document.createElement("div");

  dataText.className =
    "ytm-tools-statistics-danger-zone__text";

  const dataEyebrow =
    document.createElement("span");

  dataEyebrow.className =
    "ytm-tools-statistics-section__eyebrow";

  dataEyebrow.textContent =
    "Data management";

  const dataTitle =
    document.createElement("h3");

  dataTitle.textContent =
    "Clear statistics";

  const dataDescription =
    document.createElement("p");

  dataDescription.textContent =
    "Permanently remove all locally stored listening statistics.";

  dataText.append(
    dataEyebrow,
    dataTitle,
    dataDescription,
  );

  const clearButton =
    document.createElement("button");

  clearButton.type =
    "button";

  clearButton.className =
    "ytm-tools-button ytm-tools-button--danger-outline";

  clearButton.textContent =
    "Clear statistics";

  dataSection.append(
    dataText,
    clearButton,
  );

  const confirmationDialog =
    createConfirmationDialog(
      async () => {
        await clearStatistics();

        render();

        const previousText =
          liveBadge.textContent;

        liveBadge.textContent =
          "Statistics cleared";

        liveBadge.classList.add(
          "is-success",
        );

        window.setTimeout(
          () => {
            liveBadge.textContent =
              previousText;

            liveBadge.classList.remove(
              "is-success",
            );
          },
          2500,
        );
      },
    );

  clearButton.addEventListener(
    "click",
    () => {
      confirmationDialog.hidden =
        false;

      const confirmButton =
        confirmationDialog
          .querySelector<HTMLButtonElement>(
            ".ytm-tools-button--danger",
          );

      confirmButton?.focus();
    },
  );

  function renderMetrics(
    summary: StatisticsSummary,
  ): void {
    metrics.replaceChildren(
      createMetricCard(
        "Listening time",
        formatListeningTime(
          summary.listeningSeconds,
        ),
        "Actual time while playback was active.",
        "primary",
      ),

      createMetricCard(
        "Tracks played",
        formatInteger(
          summary.tracksPlayed,
        ),
        "Tracks listened to for at least 5 seconds.",
      ),

      createMetricCard(
        "Completed",
        formatInteger(
          summary.tracksCompleted,
        ),
        "Tracks listened to at least 80%.",
      ),

      createMetricCard(
        "Completion rate",
        formatPercentage(
          summary.completionRate,
        ),
        "Completed tracks compared with qualified plays.",
      ),

      createMetricCard(
        "Manual skips",
        formatInteger(
          summary.manualSkips,
        ),
        "Tracks changed before reaching 80%.",
      ),

      createMetricCard(
        "Smart Skips",
        formatInteger(
          summary.smartSkips,
        ),
        "Tracks skipped automatically by Smart Skip.",
        "accent",
      ),
    );
  }

  function renderArtists(
    summary: StatisticsSummary,
  ): void {
    artistsList.replaceChildren();

    const artists =
      summary.topArtists.slice(
        0,
        5,
      );

    if (artists.length === 0) {
      artistsList.append(
        createEmptyRanking(
          "No artist statistics for this period yet.",
        ),
      );

      return;
    }

    const maximumListeningSeconds =
      artists[0]
        ?.listeningSeconds ??
      0;

    artists.forEach(
      (
        artist,
        index,
      ) => {
        artistsList.append(
          createArtistRow(
            artist,
            index,
            maximumListeningSeconds,
          ),
        );
      },
    );
  }

  function renderSongs(
    summary: StatisticsSummary,
  ): void {
    songsList.replaceChildren();

    const songs =
      summary.topSongs.slice(
        0,
        3,
      );

    if (songs.length === 0) {
      songsList.append(
        createEmptyRanking(
          "No song statistics for this period yet.",
        ),
      );

      return;
    }

    songs.forEach(
      (
        song,
        index,
      ) => {
        songsList.append(
          createSongRow(
            song,
            index,
          ),
        );
      },
    );
  }

  function render(): void {
    const summary =
      getStatisticsSummary(
        selectedPeriod,
      );

    for (
      const [
        period,
        button,
      ]
      of periodButtons
    ) {
      const active =
        period ===
        selectedPeriod;

      button.classList.toggle(
        "is-active",
        active,
      );

      button.setAttribute(
        "aria-pressed",
        String(active),
      );
    }

    renderMetrics(summary);
    renderArtists(summary);
    renderSongs(summary);
  }

  const unsubscribe =
    subscribeToStatistics(
      () => {
        /*
         * The service can emit listening updates once
         * per second. One animation-frame render prevents
         * several events from causing duplicate work.
         */
        if (
          updateFrame !== null
        ) {
          return;
        }

        updateFrame =
          window.requestAnimationFrame(
            () => {
              updateFrame = null;

              render();
            },
          );
      },
    );

  const observer =
    new MutationObserver(() => {
      if (
        document.contains(root)
      ) {
        return;
      }

      unsubscribe();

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
    periodNavigation,
    metrics,
    rankingsGrid,
    dataSection,
    confirmationDialog,
  );

  render();

  return root;
}