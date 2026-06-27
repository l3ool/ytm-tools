export type AiArtistStatus =
  | "confirmed"
  | "strongly-suspected"
  | "possible";

export type AiMusicCategory =
  | "fully-generated"
  | "ai-vocals"
  | "voice-clone"
  | "ai-cover"
  | "hybrid-production";

export interface AiDatabaseSource {
  type:
    | "official-statement"
    | "youtube-disclosure"
    | "artist-profile"
    | "publisher"
    | "manual-review"
    | "other";

  url?: string;
  note?: string;
}

export interface AiArtistRecord {
  id: string;

  /**
   * All artist names and aliases that should match.
   */
  names: string[];

  status: AiArtistStatus;

  categories: AiMusicCategory[];

  sources: AiDatabaseSource[];

  notes?: string;
}

export interface AiMusicDatabase {
  schemaVersion: number;
  databaseVersion: number;
  updatedAt: string;

  artists: AiArtistRecord[];
}