import { t } from "./i18n";

export function getMediaElement():
  HTMLMediaElement | null {
  return document.querySelector<HTMLMediaElement>(
    "video, audio",
  );
}

export function getCurrentTrackMetadata(): {
  title: string;
  artist: string;
  artworkUrl: string | null;
} {
  const metadata =
    navigator.mediaSession.metadata;

  return {
    title:
      metadata?.title ||
      t("nothingPlaying"),

    artist:
      metadata?.artist ||
      t("unknownArtist"),

    artworkUrl:
      metadata?.artwork?.at(-1)?.src ??
      null,
  };
}
