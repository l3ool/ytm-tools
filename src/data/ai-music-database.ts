import type {
  AiMusicDatabase,
} from "./ai-music-database-types";

export const BUILT_IN_AI_DATABASE:
  AiMusicDatabase = {
  schemaVersion: 1,
  databaseVersion: 1,

  updatedAt:
    "2026-06-22T00:00:00Z",

  artists: [
    /*
     * Example record:
     *
     * {
     *   id: "example-ai-artist",
     *
     *   names: [
     *     "Example AI Artist",
     *     "Example Alias",
     *   ],
     *
     *   status: "confirmed",
     *
     *   categories: [
     *     "fully-generated",
     *   ],
     *
     *   sources: [
     *     {
     *       type: "official-statement",
     *       url: "https://example.com/source",
     *       note: "The creator explicitly states that the music is AI-generated.",
     *     },
     *   ],
     *
     *   notes:
     *     "Example record only.",
     * },
     */

    {
        id: "the_velvet_sundown",

        names: [
        "The Velvet Sundown",
        ],

        status: "confirmed",

        categories: [
        "fully-generated",
        ],

        sources: [
            {
                type: "manual-review",
                url: "https://ct24.ceskatelevize.cz/clanek/kultura/kapelu-s-milionem-fanousku-vytvorila-ai-a-i-ten-mluvci-je-nejaky-divny-362793",
                note:"The creator explicitly states that the music is AI-generated."
            },
        ],
    },
  ],
};