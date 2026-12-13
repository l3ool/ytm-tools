import assert from "node:assert/strict";
import { before, beforeEach, test } from "node:test";
import {
  clearStatistics,
  getListeningHistory,
  getStatisticsSummary,
  initializeStatistics,
  recordSmartSkip,
} from "../src/features/statistics/statistics-service";

const page = Object.assign(new EventTarget(), { querySelector: () => media });
const media = { currentTime: 0, duration: 120, playbackRate: 1, ended: false, seeking: false };
const mediaSession = { metadata: { title: "First song", artist: "Artist" } };
let now = 0;
let inspect: () => void;

function mediaEvent(type: string): void {
  const event = new Event(type);
  Object.defineProperty(event, "target", { value: media });
  page.dispatchEvent(event);
}

function advance(seconds: number, position: number): void {
  now += seconds * 1000;
  media.currentTime = position;
  inspect();
}

before(async () => {
  Object.assign(globalThis, {
    chrome: { storage: {
      local: { get: async () => ({}), set: async () => {} },
      onChanged: { addListener: () => {} },
    } },
    document: page,
    performance: { now: () => now },
    window: {
      setInterval(callback: () => void, delay: number) {
        if (delay === 1000) inspect = callback;
      },
      addEventListener() {},
    },
  });
  Object.assign(navigator, { mediaSession });
  await initializeStatistics();
});

beforeEach(async () => {
  await clearStatistics();
  now = 0;
  mediaSession.metadata.title = "First song";
  Object.assign(media, { currentTime: 0, duration: 120, playbackRate: 1, ended: false, seeking: false });
  mediaEvent("playing");
});

test("records a natural finish even when background checks are delayed", () => {
  advance(60, 60);
  now += 60_000;
  media.currentTime = 120;
  media.ended = true;
  // The next title is already visible by the time the previous audio ends.
  mediaSession.metadata.title = "Next song";
  mediaEvent("ended");
  inspect();

  const history = getListeningHistory();
  assert.equal(history.length, 1);
  assert.equal(history[0].title, "First song");
  assert.equal(history[0].endReason, "completed");
  assert.equal(history[0].listenedSeconds, 120);
  assert.equal(getStatisticsSummary("today").tracksCompleted, 1);
  assert.equal(getStatisticsSummary("today").manualSkips, 0);
});

test("uses the duration of the playing song when metadata changed first", () => {
  // The media initially still exposes the prior song's duration.
  media.duration = 300;
  advance(1, 0);
  media.duration = 120;
  advance(118, 118);
  mediaSession.metadata.title = "Next song";
  media.currentTime = 0;
  inspect();

  assert.equal(getListeningHistory()[0].durationSeconds, 120);
  assert.equal(getListeningHistory()[0].endReason, "completed");
});

test("the periodic check can also recognize the end of the previous song", () => {
  advance(60, 60);
  mediaSession.metadata.title = "Next song";
  media.ended = true;
  advance(60, 120);
  mediaEvent("ended");

  const history = getListeningHistory();
  assert.equal(history.length, 1);
  assert.equal(history[0].title, "First song");
  assert.equal(history[0].endReason, "completed");
});

test("seeking forward does not count the skipped portion as listened", () => {
  advance(15, 15);
  now += 90_000;
  media.currentTime = 105;
  mediaEvent("seeking");
  mediaEvent("seeked");
  advance(15, 120);
  media.ended = true;
  mediaEvent("ended");

  assert.equal(getListeningHistory()[0].listenedSeconds, 30);
  assert.equal(getListeningHistory()[0].endReason, "track-change");
  assert.equal(getStatisticsSummary("today").tracksCompleted, 0);
  assert.equal(getStatisticsSummary("today").manualSkips, 0);
});

test("an early track change still counts as a manual skip", () => {
  advance(15, 15);
  mediaSession.metadata.title = "Next song";
  media.currentTime = 0;
  inspect();

  assert.equal(getListeningHistory()[0].endReason, "manual-skip");
  assert.equal(getStatisticsSummary("today").manualSkips, 1);
});

test("Smart Skip retains its own result", () => {
  recordSmartSkip();

  assert.equal(getListeningHistory()[0].endReason, "smart-skip");
  assert.equal(getStatisticsSummary("today").smartSkips, 1);
});
