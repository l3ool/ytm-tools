import {
  BUILT_IN_AI_DATABASE,
} from "../../data/ai-music-database";

import type {
  AiArtistRecord,
  AiArtistStatus,
  AiMusicCategory,
} from "../../data/ai-music-database-types";

export interface AiDatabaseMatch {
  artist: AiArtistRecord;
  matchedName: string;
  score: number;
}

export interface AiDatabaseInfo {
  source: "built-in";

  schemaVersion: number;
  databaseVersion: number;
  updatedAt: string;

  artistCount: number;

  confirmedCount: number;
  stronglySuspectedCount: number;
  possibleCount: number;
}

function normalizeText(
  value: string,
): string {
  return value
    .normalize("NFKC")
    .trim()
    .toLocaleLowerCase();
}

function getStatusScore(
  status: AiArtistStatus,
): number {
  switch (status) {
    case "confirmed":
      return 100;

    case "strongly-suspected":
      return 75;

    case "possible":
      return 40;
  }
}

export function formatAiCategory(
  category: AiMusicCategory,
): string {
  switch (category) {
    case "fully-generated":
      return "fully generated";

    case "ai-vocals":
      return "AI vocals";

    case "voice-clone":
      return "voice clone";

    case "ai-cover":
      return "AI cover";

    case "hybrid-production":
      return "hybrid production";
  }
}

export function findBuiltInAiArtist(
  artistName: string,
): AiDatabaseMatch | null {
  const normalizedArtist =
    normalizeText(artistName);

  if (!normalizedArtist) {
    return null;
  }

  for (
    const artist
    of BUILT_IN_AI_DATABASE.artists
  ) {
    for (
      const name
      of artist.names
    ) {
      const normalizedName =
        normalizeText(name);

      if (!normalizedName) {
        continue;
      }

      /*
       * Exact match is preferred.
       */
      if (
        normalizedArtist ===
        normalizedName
      ) {
        return {
          artist,
          matchedName: name,
          score:
            getStatusScore(
              artist.status,
            ),
        };
      }

      /*
       * Allow aliases inside compound artist metadata,
       * for example "Artist A & Artist B".
       *
       * Very short names are excluded to reduce false positives.
       */
      if (
        normalizedName.length >= 4 &&
        normalizedArtist.includes(
          normalizedName,
        )
      ) {
        return {
          artist,
          matchedName: name,
          score:
            getStatusScore(
              artist.status,
            ),
        };
      }
    }
  }

  return null;
}

export function getBuiltInAiDatabaseInfo():
  AiDatabaseInfo {
  const artists =
    BUILT_IN_AI_DATABASE.artists;

  return {
    source: "built-in",

    schemaVersion:
      BUILT_IN_AI_DATABASE
        .schemaVersion,

    databaseVersion:
      BUILT_IN_AI_DATABASE
        .databaseVersion,

    updatedAt:
      BUILT_IN_AI_DATABASE
        .updatedAt,

    artistCount:
      artists.length,

    confirmedCount:
      artists.filter(
        (artist) =>
          artist.status ===
          "confirmed",
      ).length,

    stronglySuspectedCount:
      artists.filter(
        (artist) =>
          artist.status ===
          "strongly-suspected",
      ).length,

    possibleCount:
      artists.filter(
        (artist) =>
          artist.status ===
          "possible",
      ).length,
  };
}

export function getBuiltInAiArtists():
  AiArtistRecord[] {
  return BUILT_IN_AI_DATABASE
    .artists
    .map((artist) => ({
      ...artist,

      names: [
        ...artist.names,
      ],

      categories: [
        ...artist.categories,
      ],

      sources:
        artist.sources.map(
          (source) => ({
            ...source,
          }),
        ),
    }));
}