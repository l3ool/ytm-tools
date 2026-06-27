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
      "Nothing playing",

    artist:
      metadata?.artist ||
      "Unknown artist",

    artworkUrl:
      metadata?.artwork?.at(-1)?.src ??
      null,
  };
}