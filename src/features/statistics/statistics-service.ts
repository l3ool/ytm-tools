import {
  getMediaElement,
} from "../../core/media";

import type {
  ActiveTrackStatistics,
  ArtistStatistics,
  DailyStatistics,
  LifetimeStatistics,
  MonthlyStatistics,
  SongStatistics,
  StatisticsPeriod,
  StatisticsStorage,
  StatisticsSummary,
  StatisticsUpdateEventDetail,
  TrackEndReason,
} from "./statistics-types";

const STORAGE_KEY =
  "ytmToolsStatistics";

const SCHEMA_VERSION = 1;

/**
 * A track becomes a qualified play
 * after five seconds of listening.
 */
const QUALIFIED_PLAY_SECONDS = 5;

/**
 * A track is considered completed
 * after at least 80% was played.
 */
const COMPLETION_RATIO = 0.8;

/**
 * Detailed daily data is retained
 * for the most recent 90 days.
 */
const DETAILED_RETENTION_DAYS = 90;

/**
 * Long-term artist rankings retain
 * only the highest-ranking artists.
 */
const MAX_TOP_ARTISTS = 20;

/**
 * Long-term song rankings retain
 * only the top three songs.
 */
const MAX_TOP_SONGS = 3;

/**
 * Statistics are saved periodically
 * instead of writing every second.
 */
const SAVE_INTERVAL_MS = 30_000;

const MONITOR_INTERVAL_MS = 1_000;

const events =
  new EventTarget();

let storage: StatisticsStorage =
  createEmptyStorage();

let activeTrack:
  ActiveTrackStatistics | null = null;

let monitorIntervalId:
  number | null = null;

let saveIntervalId:
  number | null = null;

let lastTickAt = 0;

let initialized = false;
let dirty = false;

/**
 * When Smart Skip handles a track,
 * this signature prevents it from also
 * being counted as a manual skip.
 */
let smartSkippedSignature:
  string | null = null;

function normalizeText(
  value: string,
): string {
  return value
    .normalize("NFKC")
    .trim()
    .toLocaleLowerCase();
}

function getLocalDateKey(
  date = new Date(),
): string {
  const year =
    date.getFullYear();

  const month =
    String(
      date.getMonth() + 1,
    ).padStart(2, "0");

  const day =
    String(
      date.getDate(),
    ).padStart(2, "0");

  return [
    year,
    month,
    day,
  ].join("-");
}

function getLocalMonthKey(
  date = new Date(),
): string {
  const year =
    date.getFullYear();

  const month =
    String(
      date.getMonth() + 1,
    ).padStart(2, "0");

  return [
    year,
    month,
  ].join("-");
}

function parseLocalDateKey(
  value: string,
): Date | null {
  const match =
    /^(\d{4})-(\d{2})-(\d{2})$/
      .exec(value);

  if (!match) {
    return null;
  }

  const year =
    Number(match[1]);

  const month =
    Number(match[2]);

  const day =
    Number(match[3]);

  const date =
    new Date(
      year,
      month - 1,
      day,
    );

  if (
    Number.isNaN(
      date.getTime(),
    )
  ) {
    return null;
  }

  return date;
}

function getArtistKey(
  artist: string,
): string {
  return normalizeText(
    artist || "Unknown artist",
  );
}

function getSongKey(
  title: string,
  artist: string,
): string {
  return [
    normalizeText(
      artist || "Unknown artist",
    ),

    normalizeText(
      title || "Unknown track",
    ),
  ].join("|");
}

function createEmptyLifetime():
  LifetimeStatistics {
  return {
    listeningSeconds: 0,

    tracksStarted: 0,
    tracksPlayed: 0,
    tracksCompleted: 0,

    manualSkips: 0,
    smartSkips: 0,

    topArtists: [],
    topSongs: [],
  };
}

function createEmptyStorage():
  StatisticsStorage {
  const now =
    Date.now();

  return {
    schemaVersion:
      SCHEMA_VERSION,

    detailedDays: {},
    monthlyArchive: {},

    lifetime:
      createEmptyLifetime(),

    createdAt: now,
    updatedAt: now,
    lastCompactionAt: 0,
  };
}

function createEmptyDay(
  date: string,
): DailyStatistics {
  return {
    date,

    listeningSeconds: 0,

    tracksStarted: 0,
    tracksPlayed: 0,
    tracksCompleted: 0,

    manualSkips: 0,
    smartSkips: 0,

    artists: {},
    songs: {},
  };
}

function createEmptyMonth(
  month: string,
): MonthlyStatistics {
  return {
    month,

    listeningSeconds: 0,

    tracksStarted: 0,
    tracksPlayed: 0,
    tracksCompleted: 0,

    manualSkips: 0,
    smartSkips: 0,

    topArtists: [],
    topSongs: [],
  };
}

function getOrCreateDay(
  date = getLocalDateKey(),
): DailyStatistics {
  const existing =
    storage.detailedDays[date];

  if (existing) {
    return existing;
  }

  const created =
    createEmptyDay(date);

  storage.detailedDays[date] =
    created;

  return created;
}

function cloneArtistStatistics(
  value: ArtistStatistics,
): ArtistStatistics {
  return {
    artist:
      value.artist,

    listeningSeconds:
      value.listeningSeconds,

    playCount:
      value.playCount,
  };
}

function cloneSongStatistics(
  value: SongStatistics,
): SongStatistics {
  return {
    title:
      value.title,

    artist:
      value.artist,

    listeningSeconds:
      value.listeningSeconds,

    playCount:
      value.playCount,
  };
}

function sanitizeNumber(
  value: unknown,
): number {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < 0
  ) {
    return 0;
  }

  return value;
}

function sanitizeArtistList(
  value: unknown,
): ArtistStatistics[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter(
      (
        item,
      ): item is ArtistStatistics =>
        typeof item === "object" &&
        item !== null &&
        typeof item.artist ===
          "string",
    )
    .map((item) => ({
      artist:
        item.artist,

      listeningSeconds:
        sanitizeNumber(
          item.listeningSeconds,
        ),

      playCount:
        sanitizeNumber(
          item.playCount,
        ),
    }))
    .slice(
      0,
      MAX_TOP_ARTISTS,
    );
}

function sanitizeSongList(
  value: unknown,
): SongStatistics[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter(
      (
        item,
      ): item is SongStatistics =>
        typeof item === "object" &&
        item !== null &&
        typeof item.title ===
          "string" &&
        typeof item.artist ===
          "string",
    )
    .map((item) => ({
      title:
        item.title,

      artist:
        item.artist,

      listeningSeconds:
        sanitizeNumber(
          item.listeningSeconds,
        ),

      playCount:
        sanitizeNumber(
          item.playCount,
        ),
    }))
    .slice(
      0,
      MAX_TOP_SONGS,
    );
}

function sanitizeStorage(
  value: unknown,
): StatisticsStorage {
  if (
    typeof value !== "object" ||
    value === null
  ) {
    return createEmptyStorage();
  }

  const candidate =
    value as Partial<
      StatisticsStorage
    >;

  const result =
    createEmptyStorage();

  result.createdAt =
    sanitizeNumber(
      candidate.createdAt,
    ) || Date.now();

  result.updatedAt =
    sanitizeNumber(
      candidate.updatedAt,
    ) || Date.now();

  result.lastCompactionAt =
    sanitizeNumber(
      candidate.lastCompactionAt,
    );

  if (
    candidate.detailedDays &&
    typeof candidate.detailedDays ===
      "object"
  ) {
    for (
      const [
        date,
        rawDay,
      ]
      of Object.entries(
        candidate.detailedDays,
      )
    ) {
      if (
        typeof rawDay !== "object" ||
        rawDay === null
      ) {
        continue;
      }

      const day =
        rawDay as DailyStatistics;

      result.detailedDays[date] = {
        date,

        listeningSeconds:
          sanitizeNumber(
            day.listeningSeconds,
          ),

        tracksStarted:
          sanitizeNumber(
            day.tracksStarted,
          ),

        tracksPlayed:
          sanitizeNumber(
            day.tracksPlayed,
          ),

        tracksCompleted:
          sanitizeNumber(
            day.tracksCompleted,
          ),

        manualSkips:
          sanitizeNumber(
            day.manualSkips,
          ),

        smartSkips:
          sanitizeNumber(
            day.smartSkips,
          ),

        artists:
          typeof day.artists ===
            "object" &&
          day.artists !== null
            ? day.artists
            : {},

        songs:
          typeof day.songs ===
            "object" &&
          day.songs !== null
            ? day.songs
            : {},
      };
    }
  }

  if (
    candidate.monthlyArchive &&
    typeof candidate.monthlyArchive ===
      "object"
  ) {
    for (
      const [
        month,
        rawMonth,
      ]
      of Object.entries(
        candidate.monthlyArchive,
      )
    ) {
      if (
        typeof rawMonth !== "object" ||
        rawMonth === null
      ) {
        continue;
      }

      const monthData =
        rawMonth as MonthlyStatistics;

      result.monthlyArchive[month] = {
        month,

        listeningSeconds:
          sanitizeNumber(
            monthData.listeningSeconds,
          ),

        tracksStarted:
          sanitizeNumber(
            monthData.tracksStarted,
          ),

        tracksPlayed:
          sanitizeNumber(
            monthData.tracksPlayed,
          ),

        tracksCompleted:
          sanitizeNumber(
            monthData.tracksCompleted,
          ),

        manualSkips:
          sanitizeNumber(
            monthData.manualSkips,
          ),

        smartSkips:
          sanitizeNumber(
            monthData.smartSkips,
          ),

        topArtists:
          sanitizeArtistList(
            monthData.topArtists,
          ),

        topSongs:
          sanitizeSongList(
            monthData.topSongs,
          ),
      };
    }
  }

  const lifetime =
    candidate.lifetime;

  if (
    lifetime &&
    typeof lifetime === "object"
  ) {
    result.lifetime = {
      listeningSeconds:
        sanitizeNumber(
          lifetime.listeningSeconds,
        ),

      tracksStarted:
        sanitizeNumber(
          lifetime.tracksStarted,
        ),

      tracksPlayed:
        sanitizeNumber(
          lifetime.tracksPlayed,
        ),

      tracksCompleted:
        sanitizeNumber(
          lifetime.tracksCompleted,
        ),

      manualSkips:
        sanitizeNumber(
          lifetime.manualSkips,
        ),

      smartSkips:
        sanitizeNumber(
          lifetime.smartSkips,
        ),

      topArtists:
        sanitizeArtistList(
          lifetime.topArtists,
        ),

      topSongs:
        sanitizeSongList(
          lifetime.topSongs,
        ),
    };
  }

  return result;
}

function emitUpdate(
  reason:
    StatisticsUpdateEventDetail[
      "reason"
    ],
): void {
  events.dispatchEvent(
    new CustomEvent<
      StatisticsUpdateEventDetail
    >(
      "update",
      {
        detail: {
          reason,
        },
      },
    ),
  );
}

async function persistStorage():
  Promise<void> {
  if (!dirty) {
    return;
  }

  storage.updatedAt =
    Date.now();

  await chrome.storage.local.set({
    [STORAGE_KEY]:
      storage,
  });

  dirty = false;
}

function markDirty(): void {
  dirty = true;
}

function sortArtists(
  artists: ArtistStatistics[],
): ArtistStatistics[] {
  return artists.sort(
    (a, b) => {
      if (
        b.listeningSeconds !==
        a.listeningSeconds
      ) {
        return (
          b.listeningSeconds -
          a.listeningSeconds
        );
      }

      return (
        b.playCount -
        a.playCount
      );
    },
  );
}

function sortSongs(
  songs: SongStatistics[],
): SongStatistics[] {
  return songs.sort(
    (a, b) => {
      if (
        b.listeningSeconds !==
        a.listeningSeconds
      ) {
        return (
          b.listeningSeconds -
          a.listeningSeconds
        );
      }

      return (
        b.playCount -
        a.playCount
      );
    },
  );
}

function updateLifetimeArtist(
  artist: string,
  listeningDelta: number,
  playDelta: number,
): void {
  const key =
    getArtistKey(artist);

  const entries =
    new Map<
      string,
      ArtistStatistics
    >();

  for (
    const item
    of storage.lifetime.topArtists
  ) {
    entries.set(
      getArtistKey(item.artist),
      cloneArtistStatistics(item),
    );
  }

  const existing =
    entries.get(key);

  if (existing) {
    existing.listeningSeconds +=
      listeningDelta;

    existing.playCount +=
      playDelta;
  } else {
    entries.set(
      key,
      {
        artist:
          artist ||
          "Unknown artist",

        listeningSeconds:
          listeningDelta,

        playCount:
          playDelta,
      },
    );
  }

  storage.lifetime.topArtists =
    sortArtists(
      Array.from(
        entries.values(),
      ),
    ).slice(
      0,
      MAX_TOP_ARTISTS,
    );
}

function updateLifetimeSong(
  title: string,
  artist: string,
  listeningDelta: number,
  playDelta: number,
): void {
  const key =
    getSongKey(
      title,
      artist,
    );

  const entries =
    new Map<
      string,
      SongStatistics
    >();

  for (
    const item
    of storage.lifetime.topSongs
  ) {
    entries.set(
      getSongKey(
        item.title,
        item.artist,
      ),
      cloneSongStatistics(item),
    );
  }

  const existing =
    entries.get(key);

  if (existing) {
    existing.listeningSeconds +=
      listeningDelta;

    existing.playCount +=
      playDelta;
  } else {
    entries.set(
      key,
      {
        title:
          title ||
          "Unknown track",

        artist:
          artist ||
          "Unknown artist",

        listeningSeconds:
          listeningDelta,

        playCount:
          playDelta,
      },
    );
  }

  storage.lifetime.topSongs =
    sortSongs(
      Array.from(
        entries.values(),
      ),
    ).slice(
      0,
      MAX_TOP_SONGS,
    );
}

function addListeningTime(
  track: ActiveTrackStatistics,
  seconds: number,
): void {
  if (seconds <= 0) {
    return;
  }

  const day =
    getOrCreateDay();

  const artistKey =
    getArtistKey(
      track.artist,
    );

  const songKey =
    getSongKey(
      track.title,
      track.artist,
    );

  const artist =
    day.artists[artistKey] ?? {
      artist:
        track.artist ||
        "Unknown artist",

      listeningSeconds: 0,
      playCount: 0,
    };

  const song =
    day.songs[songKey] ?? {
      title:
        track.title ||
        "Unknown track",

      artist:
        track.artist ||
        "Unknown artist",

      listeningSeconds: 0,
      playCount: 0,
    };

  day.listeningSeconds +=
    seconds;

  artist.listeningSeconds +=
    seconds;

  song.listeningSeconds +=
    seconds;

  day.artists[artistKey] =
    artist;

  day.songs[songKey] =
    song;

  storage.lifetime
    .listeningSeconds +=
    seconds;

  updateLifetimeArtist(
    track.artist,
    seconds,
    0,
  );

  updateLifetimeSong(
    track.title,
    track.artist,
    seconds,
    0,
  );

  track.listenedSeconds +=
    seconds;

  markDirty();
}

function registerQualifiedPlay(
  track: ActiveTrackStatistics,
): void {
  if (track.playRegistered) {
    return;
  }

  track.playRegistered = true;

  const day =
    getOrCreateDay();

  day.tracksPlayed += 1;

  storage.lifetime
    .tracksPlayed += 1;

  const artistKey =
    getArtistKey(
      track.artist,
    );

  const songKey =
    getSongKey(
      track.title,
      track.artist,
    );

  const artist =
    day.artists[artistKey] ?? {
      artist:
        track.artist ||
        "Unknown artist",

      listeningSeconds: 0,
      playCount: 0,
    };

  const song =
    day.songs[songKey] ?? {
      title:
        track.title ||
        "Unknown track",

      artist:
        track.artist ||
        "Unknown artist",

      listeningSeconds: 0,
      playCount: 0,
    };

  artist.playCount += 1;
  song.playCount += 1;

  day.artists[artistKey] =
    artist;

  day.songs[songKey] =
    song;

  updateLifetimeArtist(
    track.artist,
    0,
    1,
  );

  updateLifetimeSong(
    track.title,
    track.artist,
    0,
    1,
  );

  markDirty();

  emitUpdate(
    "track-started",
  );
}

function createTrackSignature(
  title: string,
  artist: string,
): string {
  return [
    normalizeText(title),
    normalizeText(artist),
  ].join("|");
}

function getCurrentTrackData(): {
  title: string;
  artist: string;
  durationSeconds: number | null;
} | null {
  const metadata =
    navigator.mediaSession.metadata;

  const media =
    getMediaElement();

  const title =
    metadata?.title?.trim() ?? "";

  const artist =
    metadata?.artist?.trim() ?? "";

  if (!title && !artist) {
    return null;
  }

  const duration =
    media?.duration;

  const durationSeconds =
    typeof duration === "number" &&
    Number.isFinite(duration) &&
    duration > 0
      ? duration
      : null;

  return {
    title:
      title ||
      "Unknown track",

    artist:
      artist ||
      "Unknown artist",

    durationSeconds,
  };
}

function startTrack(
  title: string,
  artist: string,
  durationSeconds:
    number | null,
): void {
    const signature =
      createTrackSignature(
        title,
        artist,
      );

  activeTrack = {
    signature,

    title,
    artist,

    durationSeconds,

    maxPositionSeconds: 0,

    startedAt:
      Date.now(),

    listenedSeconds: 0,

    playRegistered: false,
  };

  const day =
    getOrCreateDay();

  day.tracksStarted += 1;

  storage.lifetime
    .tracksStarted += 1;

  smartSkippedSignature =
    null;

  markDirty();

  emitUpdate(
    "track-started",
  );
}

function getCompletionRatio(
  track: ActiveTrackStatistics,
): number {
  if (
    track.durationSeconds === null ||
    track.durationSeconds <= 0
  ) {
    return 0;
  }

  const effectiveProgress =
    Math.max(
      track.listenedSeconds,
      track.maxPositionSeconds,
    );

  return (
    effectiveProgress /
    track.durationSeconds
  );
}

function determineEndReason(
  track: ActiveTrackStatistics,
): TrackEndReason {
  if (
    smartSkippedSignature ===
    track.signature
  ) {
    return "smart-skip";
  }

  if (
    getCompletionRatio(track) >=
    COMPLETION_RATIO
  ) {
    return "completed";
  }

  /*
   * Very short metadata transitions or tracks
   * that never became qualified plays must not
   * count as manual skips.
   */
  if (!track.playRegistered) {
    return "unknown";
  }

  return "manual-skip";
}

function finalizeTrack(
  reason?: TrackEndReason,
): void {
  if (!activeTrack) {
    return;
  }

  const finishedTrack =
    activeTrack;

  activeTrack = null;

  const resolvedReason =
    reason ??
    determineEndReason(
      finishedTrack,
    );

  const day =
    getOrCreateDay();

  if (
    resolvedReason ===
    "completed"
  ) {
    day.tracksCompleted += 1;

    storage.lifetime
      .tracksCompleted += 1;
  }

  if (
    resolvedReason ===
    "manual-skip"
  ) {
    day.manualSkips += 1;

    storage.lifetime
      .manualSkips += 1;
  }

  if (
    resolvedReason ===
    "smart-skip"
  ) {
    day.smartSkips += 1;

    storage.lifetime
      .smartSkips += 1;
  }

  smartSkippedSignature =
    null;

  markDirty();

  emitUpdate(
    resolvedReason ===
      "smart-skip"
      ? "smart-skip"
      : "track-ended",
  );

  void persistStorage();
}

function inspectPlayback(): void {
  const now =
    performance.now();

  if (lastTickAt === 0) {
    lastTickAt = now;
  }

  const elapsedSeconds =
    Math.min(
      Math.max(
        (
          now -
          lastTickAt
        ) / 1000,
        0,
      ),
      2,
    );

  lastTickAt = now;

  const current =
    getCurrentTrackData();

  if (!current) {
    return;
  }

  const signature =
    createTrackSignature(
      current.title,
      current.artist,
    );

  const media = getMediaElement();

  const restartedSameTrack =
    activeTrack !== null &&
    activeTrack.signature ===
      signature &&
    activeTrack.maxPositionSeconds >
      QUALIFIED_PLAY_SECONDS &&
    media !== null &&
    media.currentTime < 2;

  if (
    activeTrack &&
    (
      activeTrack.signature !==
        signature ||
      restartedSameTrack
    )
  ) {
    finalizeTrack();
  }

  if (!activeTrack) {
    startTrack(
      current.title,
      current.artist,
      current.durationSeconds,
    );
  }

  if (!activeTrack) {
    return;
  }

  /**
   * Duration can become available
   * shortly after the track starts.
   */
  if (
    activeTrack.durationSeconds ===
      null &&
    current.durationSeconds !== null
  ) {
    activeTrack.durationSeconds =
      current.durationSeconds;
  }

  if (!media) {
    return;
  }

  if (
    Number.isFinite(
      media.currentTime,
    ) &&
    media.currentTime >= 0
  ) {
    activeTrack.maxPositionSeconds =
      Math.max(
        activeTrack
          .maxPositionSeconds,

        media.currentTime,
      );
  }

  if (
    media.paused ||
    media.ended ||
    media.readyState < 2
  ) {
    return;
  }

  addListeningTime(
    activeTrack,
    elapsedSeconds,
  );

  if (
    !activeTrack.playRegistered &&
    activeTrack.listenedSeconds >=
      QUALIFIED_PLAY_SECONDS
  ) {
    registerQualifiedPlay(
      activeTrack,
    );
  }

  emitUpdate(
    "listening-time",
  );
}

function mergeArtistRankings(
  base: ArtistStatistics[],
  additions: ArtistStatistics[],
): ArtistStatistics[] {
  const entries =
    new Map<
      string,
      ArtistStatistics
    >();

  for (
    const item
    of [
      ...base,
      ...additions,
    ]
  ) {
    const key =
      getArtistKey(
        item.artist,
      );

    const existing =
      entries.get(key);

    if (existing) {
      existing.listeningSeconds +=
        item.listeningSeconds;

      existing.playCount +=
        item.playCount;
    } else {
      entries.set(
        key,
        cloneArtistStatistics(
          item,
        ),
      );
    }
  }

  return sortArtists(
    Array.from(
      entries.values(),
    ),
  ).slice(
    0,
    MAX_TOP_ARTISTS,
  );
}

function mergeSongRankings(
  base: SongStatistics[],
  additions: SongStatistics[],
): SongStatistics[] {
  const entries =
    new Map<
      string,
      SongStatistics
    >();

  for (
    const item
    of [
      ...base,
      ...additions,
    ]
  ) {
    const key =
      getSongKey(
        item.title,
        item.artist,
      );

    const existing =
      entries.get(key);

    if (existing) {
      existing.listeningSeconds +=
        item.listeningSeconds;

      existing.playCount +=
        item.playCount;
    } else {
      entries.set(
        key,
        cloneSongStatistics(
          item,
        ),
      );
    }
  }

  return sortSongs(
    Array.from(
      entries.values(),
    ),
  ).slice(
    0,
    MAX_TOP_SONGS,
  );
}

function compactOldDailyData():
  void {
  const cutoff =
    new Date();

  cutoff.setHours(
    0,
    0,
    0,
    0,
  );

  cutoff.setDate(
    cutoff.getDate() -
      DETAILED_RETENTION_DAYS,
  );

  let changed = false;

  for (
    const [
      dateKey,
      day,
    ]
    of Object.entries(
      storage.detailedDays,
    )
  ) {
    const date =
      parseLocalDateKey(
        dateKey,
      );

    if (
      !date ||
      date >= cutoff
    ) {
      continue;
    }

    const monthKey =
      getLocalMonthKey(
        date,
      );

    const month =
      storage
        .monthlyArchive[
          monthKey
        ] ??
      createEmptyMonth(
        monthKey,
      );

    month.listeningSeconds +=
      day.listeningSeconds;

    month.tracksStarted +=
      day.tracksStarted;

    month.tracksPlayed +=
      day.tracksPlayed;

    month.tracksCompleted +=
      day.tracksCompleted;

    month.manualSkips +=
      day.manualSkips;

    month.smartSkips +=
      day.smartSkips;

    month.topArtists =
      mergeArtistRankings(
        month.topArtists,

        Object.values(
          day.artists,
        ),
      );

    month.topSongs =
      mergeSongRankings(
        month.topSongs,

        Object.values(
          day.songs,
        ),
      );

    storage.monthlyArchive[
      monthKey
    ] = month;

    delete storage
      .detailedDays[
        dateKey
      ];

    changed = true;
  }

  storage.lastCompactionAt =
    Date.now();

  if (changed) {
    markDirty();

    emitUpdate(
      "compaction",
    );
  }
}

function createEmptySummary():
  StatisticsSummary {
  return {
    listeningSeconds: 0,

    tracksStarted: 0,
    tracksPlayed: 0,
    tracksCompleted: 0,

    manualSkips: 0,
    smartSkips: 0,

    completionRate: 0,

    topArtists: [],
    topSongs: [],
  };
}

function addDayToSummary(
  summary: StatisticsSummary,
  day: DailyStatistics,
): void {
  summary.listeningSeconds +=
    day.listeningSeconds;

  summary.tracksStarted +=
    day.tracksStarted;

  summary.tracksPlayed +=
    day.tracksPlayed;

  summary.tracksCompleted +=
    day.tracksCompleted;

  summary.manualSkips +=
    day.manualSkips;

  summary.smartSkips +=
    day.smartSkips;

  summary.topArtists =
    mergeArtistRankings(
      summary.topArtists,

      Object.values(
        day.artists,
      ),
    );

  summary.topSongs =
    mergeSongRankings(
      summary.topSongs,

      Object.values(
        day.songs,
      ),
    );
}

function addMonthToSummary(
  summary: StatisticsSummary,
  month: MonthlyStatistics,
): void {
  summary.listeningSeconds +=
    month.listeningSeconds;

  summary.tracksStarted +=
    month.tracksStarted;

  summary.tracksPlayed +=
    month.tracksPlayed;

  summary.tracksCompleted +=
    month.tracksCompleted;

  summary.manualSkips +=
    month.manualSkips;

  summary.smartSkips +=
    month.smartSkips;

  summary.topArtists =
    mergeArtistRankings(
      summary.topArtists,
      month.topArtists,
    );

  summary.topSongs =
    mergeSongRankings(
      summary.topSongs,
      month.topSongs,
    );
}

function finishSummary(
  summary: StatisticsSummary,
): StatisticsSummary {
  summary.completionRate =
    summary.tracksPlayed > 0
      ? (
          summary.tracksCompleted /
          summary.tracksPlayed
        ) * 100
      : 0;

  summary.topArtists =
    summary.topArtists.slice(
      0,
      MAX_TOP_ARTISTS,
    );

  summary.topSongs =
    summary.topSongs.slice(
      0,
      MAX_TOP_SONGS,
    );

  return summary;
}

function isDateInsideRecentPeriod(
  dateKey: string,
  numberOfDays: number,
): boolean {
  const date =
    parseLocalDateKey(
      dateKey,
    );

  if (!date) {
    return false;
  }

  const today =
    new Date();

  today.setHours(
    0,
    0,
    0,
    0,
  );

  const start =
    new Date(today);

  start.setDate(
    start.getDate() -
      (
        numberOfDays -
        1
      ),
  );

  return (
    date >= start &&
    date <= today
  );
}

export async function loadStatistics():
  Promise<StatisticsStorage> {
  const result =
    await chrome.storage.local.get(
      STORAGE_KEY,
    );

  storage =
    sanitizeStorage(
      result[STORAGE_KEY],
    );

  compactOldDailyData();

  emitUpdate(
    "loaded",
  );

  return getStatisticsStorage();
}

export function getStatisticsStorage():
  StatisticsStorage {
  return structuredClone(
    storage,
  );
}

export function getStatisticsSummary(
  period: StatisticsPeriod,
): StatisticsSummary {
  if (
    period === "all-time"
  ) {
    return finishSummary({
      listeningSeconds:
        storage.lifetime
          .listeningSeconds,

      tracksStarted:
        storage.lifetime
          .tracksStarted,

      tracksPlayed:
        storage.lifetime
          .tracksPlayed,

      tracksCompleted:
        storage.lifetime
          .tracksCompleted,

      manualSkips:
        storage.lifetime
          .manualSkips,

      smartSkips:
        storage.lifetime
          .smartSkips,

      completionRate: 0,

      topArtists:
        storage.lifetime
          .topArtists
          .map(
            cloneArtistStatistics,
          ),

      topSongs:
        storage.lifetime
          .topSongs
          .map(
            cloneSongStatistics,
          ),
    });
  }

  const summary =
    createEmptySummary();

  if (
    period === "today"
  ) {
    const today =
      storage.detailedDays[
        getLocalDateKey()
      ];

    if (today) {
      addDayToSummary(
        summary,
        today,
      );
    }

    return finishSummary(
      summary,
    );
  }

  if (
    period === "7-days" ||
    period === "30-days"
  ) {
    const numberOfDays =
      period === "7-days"
        ? 7
        : 30;

    for (
      const [
        dateKey,
        day,
      ]
      of Object.entries(
        storage.detailedDays,
      )
    ) {
      if (
        isDateInsideRecentPeriod(
          dateKey,
          numberOfDays,
        )
      ) {
        addDayToSummary(
          summary,
          day,
        );
      }
    }

    return finishSummary(
      summary,
    );
  }

  /**
   * Current calendar year.
   */
  const currentYear =
    String(
      new Date().getFullYear(),
    );

  for (
    const [
      dateKey,
      day,
    ]
    of Object.entries(
      storage.detailedDays,
    )
  ) {
    if (
      dateKey.startsWith(
        `${currentYear}-`,
      )
    ) {
      addDayToSummary(
        summary,
        day,
      );
    }
  }

  for (
    const [
      monthKey,
      month,
    ]
    of Object.entries(
      storage.monthlyArchive,
    )
  ) {
    if (
      monthKey.startsWith(
        `${currentYear}-`,
      )
    ) {
      addMonthToSummary(
        summary,
        month,
      );
    }
  }

  return finishSummary(
    summary,
  );
}

/**
 * Call this after Smart Skip successfully
 * clicks the Next button.
 */
export function recordSmartSkip():
  void {
  if (!activeTrack) {
    return;
  }

  smartSkippedSignature =
    activeTrack.signature;

  finalizeTrack(
    "smart-skip",
  );
}

export async function clearStatistics():
  Promise<void> {
  storage =
    createEmptyStorage();

  activeTrack = null;

  smartSkippedSignature =
    null;

  lastTickAt =
    performance.now();

  dirty = false;

  await chrome.storage.local.remove(
    STORAGE_KEY,
  );

  emitUpdate(
    "cleared",
  );
}

export async function initializeStatistics():
  Promise<void> {
  if (initialized) {
    return;
  }

  initialized = true;

  await loadStatistics();

  lastTickAt =
    performance.now();

  monitorIntervalId =
    window.setInterval(
      inspectPlayback,
      MONITOR_INTERVAL_MS,
    );

  saveIntervalId =
    window.setInterval(
      () => {
        void persistStorage();
      },
      SAVE_INTERVAL_MS,
    );

  document.addEventListener(
    "visibilitychange",
    () => {
      if (
        document.visibilityState ===
        "hidden"
      ) {
        void persistStorage();
      }
    },
  );

  window.addEventListener(
    "pagehide",
    () => {
      void persistStorage();
    },
  );

  inspectPlayback();
}

export function subscribeToStatistics(
  listener: (
    detail:
      StatisticsUpdateEventDetail,
  ) => void,
): () => void {
  const handler =
    (
      event: Event,
    ): void => {
      const customEvent =
        event as CustomEvent<
          StatisticsUpdateEventDetail
        >;

      listener(
        customEvent.detail,
      );
    };

  events.addEventListener(
    "update",
    handler,
  );

  return () => {
    events.removeEventListener(
      "update",
      handler,
    );
  };
}