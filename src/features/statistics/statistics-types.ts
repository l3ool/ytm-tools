export type StatisticsPeriod =
  | "today"
  | "7-days"
  | "30-days"
  | "year"
  | "all-time";

export type TrackEndReason =
  | "completed"
  | "manual-skip"
  | "smart-skip"
  | "track-change"
  | "unknown";

export interface ListeningHistoryEntry {
  id: string;
  title: string;
  artist: string;
  startedAt: number;
  endedAt: number;
  listenedSeconds: number;
  durationSeconds: number | null;
  endReason: TrackEndReason;
}

export interface ArtistStatistics {
  /**
   * Original display name.
   */
  artist: string;

  /**
   * Total number of seconds listened.
   */
  listeningSeconds: number;

  /**
   * Number of qualified plays.
   */
  playCount: number;
}

export interface SongStatistics {
  /**
   * Original track title.
   */
  title: string;

  /**
   * Original artist name.
   */
  artist: string;

  /**
   * Total number of seconds listened.
   */
  listeningSeconds: number;

  /**
   * Number of qualified plays.
   */
  playCount: number;
}

export interface MutableArtistStatistics {
  artist: string;
  listeningSeconds: number;
  playCount: number;
}

export interface MutableSongStatistics {
  title: string;
  artist: string;
  listeningSeconds: number;
  playCount: number;
}

export interface DailyStatistics {
  /**
   * Local date in YYYY-MM-DD format.
   */
  date: string;

  listeningSeconds: number;

  tracksStarted: number;
  tracksPlayed: number;
  tracksCompleted: number;

  manualSkips: number;
  smartSkips: number;

  /**
   * Keyed by normalized artist name.
   */
  artists: Record<
    string,
    MutableArtistStatistics
  >;

  /**
   * Keyed by normalized artist + title.
   */
  songs: Record<
    string,
    MutableSongStatistics
  >;
}

export interface MonthlyStatistics {
  /**
   * Local month in YYYY-MM format.
   */
  month: string;

  listeningSeconds: number;

  tracksStarted: number;
  tracksPlayed: number;
  tracksCompleted: number;

  manualSkips: number;
  smartSkips: number;

  /**
   * A compact long-term ranking is stored.
   */
  topArtists: ArtistStatistics[];

  /**
   * A compact long-term ranking is stored.
   */
  topSongs: SongStatistics[];
}

export interface LifetimeStatistics {
  listeningSeconds: number;

  tracksStarted: number;
  tracksPlayed: number;
  tracksCompleted: number;

  manualSkips: number;
  smartSkips: number;

  /**
   * Compact all-time ranking.
   */
  topArtists: ArtistStatistics[];

  /**
   * Compact all-time song ranking.
   */
  topSongs: SongStatistics[];
}

export interface StatisticsStorage {
  schemaVersion: number;

  /**
   * Detailed data for recent days.
   * Older data will later be compacted
   * into monthlyArchive.
   */
  detailedDays: Record<
    string,
    DailyStatistics
  >;

  /**
   * Compact summaries for older months.
   */
  monthlyArchive: Record<
    string,
    MonthlyStatistics
  >;

  /** Long-term daily listening totals used by the yearly activity map. */
  dailyActivity: Record<string, number>;

  /** Most recent qualified plays, newest first. */
  recentHistory: ListeningHistoryEntry[];

  lifetime: LifetimeStatistics;

  createdAt: number;
  updatedAt: number;
  lastCompactionAt: number;
}

export interface ActiveTrackStatistics {
  signature: string;

  title: string;
  artist: string;

  durationSeconds: number | null;

  media: HTMLMediaElement;
  lastPositionSeconds: number;
  lastSampleAt: number;
  playedSeconds: number;

  /**
   * Unix timestamp when the track
   * became active.
   */
  startedAt: number;

  /**
   * Real listening time accumulated
   * while playback was not paused.
   */
  listenedSeconds: number;

  /**
   * Prevents counting the same start
   * more than once.
   */
  playRegistered: boolean;
}

export interface StatisticsSummary {
  listeningSeconds: number;

  tracksStarted: number;
  tracksPlayed: number;
  tracksCompleted: number;

  manualSkips: number;
  smartSkips: number;

  completionRate: number;

  topArtists: ArtistStatistics[];
  topSongs: SongStatistics[];
}

export interface StatisticsUpdateEventDetail {
  reason:
    | "loaded"
    | "listening-time"
    | "track-started"
    | "track-ended"
    | "smart-skip"
    | "compaction"
    | "cleared";
}
