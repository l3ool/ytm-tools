import {
  getMediaElement,
} from "../../core/media";

import type {
  ActiveTrackStatistics,
  ArtistStatistics,
  DailyStatistics,
  LifetimeStatistics,
  ListeningHistoryEntry,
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

const SESSION_STORAGE_PREFIX =
  "ytmToolsStatisticsSession:";

const RESET_STORAGE_KEY =
  "ytmToolsStatisticsResetAt";

const sessionStorageKey =
  `${SESSION_STORAGE_PREFIX}${Date.now()}-${crypto.randomUUID()}`;

const SCHEMA_VERSION = 3;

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
const MAX_TOP_ARTISTS = 100;

/**
 * Long-term song rankings retain
 * only the top three songs.
 */
const MAX_TOP_SONGS = 100;

const MAX_HISTORY_ENTRIES = 200;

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

const otherStorages =
  new Map<string, StatisticsStorage>();

let activeTrack:
  ActiveTrackStatistics | null = null;

let monitorIntervalId:
  number | null = null;

let saveIntervalId:
  number | null = null;

let initialized = false;
let dirty = false;
let resetVersion = 0;

type PlaybackEnd = "changed" | "ended" | "smart-skip";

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
    dailyActivity: {},
    recentHistory: [],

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

function sanitizeHistory(value: unknown): ListeningHistoryEntry[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is ListeningHistoryEntry =>
      typeof item === "object" && item !== null &&
      typeof item.id === "string" && typeof item.title === "string" &&
      typeof item.artist === "string" && typeof item.startedAt === "number" &&
      typeof item.endedAt === "number" && typeof item.listenedSeconds === "number" &&
      typeof item.endReason === "string",
    )
    .map((item) => ({
      id: item.id,
      title: item.title,
      artist: item.artist,
      startedAt: sanitizeNumber(item.startedAt),
      endedAt: sanitizeNumber(item.endedAt),
      listenedSeconds: sanitizeNumber(item.listenedSeconds),
      durationSeconds: typeof item.durationSeconds === "number" && Number.isFinite(item.durationSeconds)
        ? Math.max(0, item.durationSeconds)
        : null,
      endReason: ["completed", "manual-skip", "smart-skip", "track-change", "unknown"].includes(item.endReason)
        ? item.endReason
        : "unknown",
    }))
    .sort((a, b) => b.endedAt - a.endedAt)
    .slice(0, MAX_HISTORY_ENTRIES);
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

  if (candidate.dailyActivity && typeof candidate.dailyActivity === "object") {
    for (const [date, seconds] of Object.entries(candidate.dailyActivity)) {
      result.dailyActivity[date] = sanitizeNumber(seconds);
    }
  } else {
    for (const [date, day] of Object.entries(result.detailedDays)) {
      result.dailyActivity[date] = day.listeningSeconds;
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

  result.recentHistory = sanitizeHistory(candidate.recentHistory);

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
    [sessionStorageKey]:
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

  storage.dailyActivity[day.date] =
    (storage.dailyActivity[day.date] ?? 0) + seconds;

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
} | null {
  const metadata =
    navigator.mediaSession.metadata;

  const title =
    metadata?.title?.trim() ?? "";

  const artist =
    metadata?.artist?.trim() ?? "";

  if (!title && !artist) {
    return null;
  }

  return {
    title:
      title ||
      "Unknown track",

    artist:
      artist ||
      "Unknown artist",
  };
}

function startTrack(
  title: string,
  artist: string,
  media: HTMLMediaElement,
  now: number,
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

    durationSeconds: null,
    media,
    lastPositionSeconds: media.currentTime,
    lastSampleAt: now,
    playedSeconds: 0,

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

  return (
    track.playedSeconds /
    track.durationSeconds
  );
}

function determineEndReason(
  track: ActiveTrackStatistics,
  end: PlaybackEnd,
): TrackEndReason {
  if (end === "smart-skip") {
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

  return end === "ended" ? "track-change" : "manual-skip";
}

function finalizeTrack(
  end: PlaybackEnd = "changed",
): void {
  if (!activeTrack) {
    return;
  }

  const finishedTrack =
    activeTrack;

  activeTrack = null;

  const resolvedReason = determineEndReason(finishedTrack, end);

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

  if (finishedTrack.listenedSeconds >= 0.5 || resolvedReason === "smart-skip") {
    storage.recentHistory.unshift({
      id: crypto.randomUUID(),
      title: finishedTrack.title,
      artist: finishedTrack.artist,
      startedAt: finishedTrack.startedAt,
      endedAt: Date.now(),
      listenedSeconds: finishedTrack.listenedSeconds,
      durationSeconds: finishedTrack.durationSeconds,
      endReason: resolvedReason,
    });
    storage.recentHistory = storage.recentHistory.slice(0, MAX_HISTORY_ENTRIES);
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

  markDirty();

  emitUpdate(
    resolvedReason ===
      "smart-skip"
      ? "smart-skip"
      : "track-ended",
  );

  void persistStorage();
}

function samplePlayback(track: ActiveTrackStatistics, now: number): void {
  const { media } = track;
  const progress = media.currentTime - track.lastPositionSeconds;
  const elapsed = (now - track.lastSampleAt) / 1000;
  track.lastPositionSeconds = media.currentTime;
  track.lastSampleAt = now;

  const rate = media.playbackRate;
  if (media.seeking || rate <= 0 || elapsed <= 0 || progress <= 0) return;

  // A discontinuity can occur when YouTube replaces the source between samples.
  if (progress > elapsed * rate + 0.25) return;

  if (Number.isFinite(media.duration) && media.duration > 0) {
    track.durationSeconds = media.duration;
  }
  track.playedSeconds += progress;
  addListeningTime(track, Math.min(progress / rate, elapsed));
  if (!track.playRegistered && track.listenedSeconds >= QUALIFIED_PLAY_SECONDS) {
    registerQualifiedPlay(track);
  }
  emitUpdate("listening-time");
}

function inspectPlayback(): void {
  // The title can already describe the next song as the previous media ends.
  if (activeTrack?.media.ended) {
    samplePlayback(activeTrack, performance.now());
    finalizeTrack("ended");
  }

  const now = performance.now();
  const current = getCurrentTrackData();
  const media = getMediaElement();
  if (!current || !media) return;

  const signature = createTrackSignature(current.title, current.artist);
  if (activeTrack) {
    const samePlayback = activeTrack.signature === signature && activeTrack.media === media;
    const restarted = !media.seeking && media.currentTime < 2 &&
      activeTrack.lastPositionSeconds > QUALIFIED_PLAY_SECONDS;
    if (!samePlayback || restarted) {
      finalizeTrack();
    } else {
      samplePlayback(activeTrack, now);
      return;
    }
  }

  if (!media.ended) startTrack(current.title, current.artist, media, now);
}

function resetPositionAfterSeek(event: Event): void {
  if (!activeTrack || event.target !== activeTrack.media) return;
  activeTrack.lastPositionSeconds = activeTrack.media.currentTime;
  activeTrack.lastSampleAt = performance.now();
}

function finishEndedPlayback(event: Event): void {
  if (!activeTrack || event.target !== activeTrack.media) return;
  samplePlayback(activeTrack, performance.now());
  finalizeTrack("ended");
}

function inspectOnPlaying(event: Event): void {
  if (event.target === getMediaElement()) inspectPlayback();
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

function mergeStorageInto(
  target: StatisticsStorage,
  source: StatisticsStorage,
): void {
  target.createdAt = Math.min(target.createdAt, source.createdAt);
  target.updatedAt = Math.max(target.updatedAt, source.updatedAt);
  target.lastCompactionAt = Math.max(target.lastCompactionAt, source.lastCompactionAt);

  for (const [dateKey, sourceDay] of Object.entries(source.detailedDays)) {
    const day = target.detailedDays[dateKey] ?? createEmptyDay(dateKey);
    day.listeningSeconds += sourceDay.listeningSeconds;
    day.tracksStarted += sourceDay.tracksStarted;
    day.tracksPlayed += sourceDay.tracksPlayed;
    day.tracksCompleted += sourceDay.tracksCompleted;
    day.manualSkips += sourceDay.manualSkips;
    day.smartSkips += sourceDay.smartSkips;

    for (const [key, item] of Object.entries(sourceDay.artists)) {
      const current = day.artists[key] ?? { artist: item.artist, listeningSeconds: 0, playCount: 0 };
      current.listeningSeconds += item.listeningSeconds;
      current.playCount += item.playCount;
      day.artists[key] = current;
    }
    for (const [key, item] of Object.entries(sourceDay.songs)) {
      const current = day.songs[key] ?? { title: item.title, artist: item.artist, listeningSeconds: 0, playCount: 0 };
      current.listeningSeconds += item.listeningSeconds;
      current.playCount += item.playCount;
      day.songs[key] = current;
    }
    target.detailedDays[dateKey] = day;
  }

  for (const [monthKey, sourceMonth] of Object.entries(source.monthlyArchive)) {
    const month = target.monthlyArchive[monthKey] ?? createEmptyMonth(monthKey);
    month.listeningSeconds += sourceMonth.listeningSeconds;
    month.tracksStarted += sourceMonth.tracksStarted;
    month.tracksPlayed += sourceMonth.tracksPlayed;
    month.tracksCompleted += sourceMonth.tracksCompleted;
    month.manualSkips += sourceMonth.manualSkips;
    month.smartSkips += sourceMonth.smartSkips;
    month.topArtists = mergeArtistRankings(month.topArtists, sourceMonth.topArtists);
    month.topSongs = mergeSongRankings(month.topSongs, sourceMonth.topSongs);
    target.monthlyArchive[monthKey] = month;
  }

  for (const [date, seconds] of Object.entries(source.dailyActivity)) {
    target.dailyActivity[date] = (target.dailyActivity[date] ?? 0) + seconds;
  }

  const history = new Map<string, ListeningHistoryEntry>();
  for (const entry of [...target.recentHistory, ...source.recentHistory]) history.set(entry.id, entry);
  target.recentHistory = [...history.values()]
    .sort((a, b) => b.endedAt - a.endedAt)
    .slice(0, MAX_HISTORY_ENTRIES);

  target.lifetime.listeningSeconds += source.lifetime.listeningSeconds;
  target.lifetime.tracksStarted += source.lifetime.tracksStarted;
  target.lifetime.tracksPlayed += source.lifetime.tracksPlayed;
  target.lifetime.tracksCompleted += source.lifetime.tracksCompleted;
  target.lifetime.manualSkips += source.lifetime.manualSkips;
  target.lifetime.smartSkips += source.lifetime.smartSkips;
  target.lifetime.topArtists = mergeArtistRankings(target.lifetime.topArtists, source.lifetime.topArtists);
  target.lifetime.topSongs = mergeSongRankings(target.lifetime.topSongs, source.lifetime.topSongs);
}

function getAllStorages(): StatisticsStorage[] {
  return [storage, ...otherStorages.values()];
}

export async function loadStatistics():
  Promise<StatisticsStorage> {
  const result =
    await chrome.storage.local.get(null);

  storage = createEmptyStorage();
  otherStorages.clear();
  resetVersion = typeof result[RESET_STORAGE_KEY] === "number" ? result[RESET_STORAGE_KEY] : 0;
  for (const [key, value] of Object.entries(result)) {
    if (key === STORAGE_KEY || key.startsWith(SESSION_STORAGE_PREFIX)) {
      otherStorages.set(key, sanitizeStorage(value));
    }
  }

  compactOldDailyData();

  emitUpdate(
    "loaded",
  );

  return getStatisticsStorage();
}

export function getStatisticsStorage():
  StatisticsStorage {
  const merged = createEmptyStorage();
  for (const item of getAllStorages()) mergeStorageInto(merged, item);
  return structuredClone(merged);
}

export function getListeningHistory(limit = 50): ListeningHistoryEntry[] {
  const entries = new Map<string, ListeningHistoryEntry>();
  for (const item of getAllStorages()) {
    for (const entry of item.recentHistory) entries.set(entry.id, entry);
  }
  return [...entries.values()]
    .sort((a, b) => b.endedAt - a.endedAt)
    .slice(0, Math.max(0, limit))
    .map((entry) => ({ ...entry }));
}

export function getDailyListeningActivity(year: number): Record<string, number> {
  const activity: Record<string, number> = {};
  const prefix = `${year}-`;
  for (const item of getAllStorages()) {
    for (const [date, seconds] of Object.entries(item.dailyActivity)) {
      if (date.startsWith(prefix)) activity[date] = (activity[date] ?? 0) + seconds;
    }
  }
  return activity;
}

export function getAvailableStatisticsYears(): number[] {
  const years = new Set<number>([new Date().getFullYear()]);
  for (const item of getAllStorages()) {
    for (const date of Object.keys(item.dailyActivity)) years.add(Number(date.slice(0, 4)));
    for (const date of Object.keys(item.detailedDays)) years.add(Number(date.slice(0, 4)));
    for (const month of Object.keys(item.monthlyArchive)) years.add(Number(month.slice(0, 4)));
  }
  return [...years].filter(Number.isFinite).sort((a, b) => b - a);
}

export function getStatisticsSummary(
  period: StatisticsPeriod,
): StatisticsSummary {
  if (
  period === "all-time"
) {
  const summary =
    createEmptySummary();

  for (const item of getAllStorages()) {
    for (const day of Object.values(item.detailedDays)) addDayToSummary(summary, day);
    for (const month of Object.values(item.monthlyArchive)) addMonthToSummary(summary, month);
  }

  return finishSummary(
    summary,
  );
}

  const summary =
    createEmptySummary();

  if (
    period === "today"
  ) {
    for (const item of getAllStorages()) {
      const today = item.detailedDays[getLocalDateKey()];
      if (today) addDayToSummary(summary, today);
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

    for (const item of getAllStorages()) {
      for (const [dateKey, day] of Object.entries(item.detailedDays)) {
        if (isDateInsideRecentPeriod(dateKey, numberOfDays)) addDayToSummary(summary, day);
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

  for (const item of getAllStorages()) {
    for (const [dateKey, day] of Object.entries(item.detailedDays)) {
      if (dateKey.startsWith(`${currentYear}-`)) addDayToSummary(summary, day);
    }
    for (const [monthKey, month] of Object.entries(item.monthlyArchive)) {
      if (monthKey.startsWith(`${currentYear}-`)) addMonthToSummary(summary, month);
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
  finalizeTrack("smart-skip");
}

export function exportStatisticsBackup(): string {
  return JSON.stringify({
    format: "ytm-pulse-statistics",
    exportedAt: new Date().toISOString(),
    data: getStatisticsStorage(),
  }, null, 2);
}

export async function importStatisticsBackup(value: unknown): Promise<void> {
  if (typeof value !== "object" || value === null) throw new Error("Invalid backup");
  const envelope = value as { format?: unknown; data?: unknown };
  if (
    envelope.format !== "ytm-pulse-statistics" && envelope.format !== "ytm-tools-statistics" ||
    typeof envelope.data !== "object" || envelope.data === null
  ) {
    throw new Error("Invalid backup");
  }
  const candidate = envelope.data as Partial<StatisticsStorage>;
  if (typeof candidate.detailedDays !== "object" || typeof candidate.monthlyArchive !== "object") {
    throw new Error("Invalid backup");
  }
  const imported = sanitizeStorage(envelope.data);
  const nextResetVersion = Math.max(Date.now(), resetVersion + 1);
  const all = await chrome.storage.local.get(null);
  const keys = Object.keys(all).filter((key) => key === STORAGE_KEY || key.startsWith(SESSION_STORAGE_PREFIX));
  if (keys.length > 0) await chrome.storage.local.remove(keys);
  await chrome.storage.local.set({ [STORAGE_KEY]: imported, [RESET_STORAGE_KEY]: nextResetVersion });
  storage = createEmptyStorage();
  otherStorages.clear();
  otherStorages.set(STORAGE_KEY, imported);
  dirty = false;
  resetVersion = nextResetVersion;
  emitUpdate("loaded");
}

export async function clearStatistics():
  Promise<void> {
  storage =
    createEmptyStorage();

  activeTrack = null;

  dirty = false;

  otherStorages.clear();
  const all = await chrome.storage.local.get(null);
  const keys = Object.keys(all).filter((key) => key === STORAGE_KEY || key.startsWith(SESSION_STORAGE_PREFIX));
  if (keys.length > 0) await chrome.storage.local.remove(keys);
  resetVersion = Math.max(Date.now(), resetVersion + 1);
  await chrome.storage.local.set({ [RESET_STORAGE_KEY]: resetVersion });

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

  // Capture events from the current media element before the player advances.
  document.addEventListener("ended", finishEndedPlayback, true);
  document.addEventListener("playing", inspectOnPlaying, true);
  document.addEventListener("seeking", resetPositionAfterSeek, true);
  document.addEventListener("seeked", resetPositionAfterSeek, true);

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

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== "local") return;
    let changed = false;
    for (const [key, change] of Object.entries(changes)) {
      if (key === RESET_STORAGE_KEY && typeof change.newValue === "number" && change.newValue > resetVersion) {
        resetVersion = change.newValue;
        storage = createEmptyStorage();
        activeTrack = null;
        dirty = false;
        changed = true;
        continue;
      }
      if (key === sessionStorageKey) continue;
      if (key !== STORAGE_KEY && !key.startsWith(SESSION_STORAGE_PREFIX)) continue;
      if (change.newValue === undefined) otherStorages.delete(key);
      else otherStorages.set(key, sanitizeStorage(change.newValue));
      changed = true;
    }
    if (changed) emitUpdate("loaded");
  });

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
