import assert from "node:assert/strict";
import test from "node:test";
import {
  evaluateTrackAgainstRules,
  type SmartSkipRules,
} from "../src/features/smart-skip/smart-skip-service";

const baseRules: SmartSkipRules = {
  enabled: true,
  blockedArtists: [],
  blockedKeywords: [],
  allowedArtists: [],
  showNotification: false,
  labeledAiFilterEnabled: false,
  aiLabelKeywords: ["ai generated"],
};

const track = {
  title: "A regular song",
  artist: "Muse",
  durationSeconds: 180,
};

test("artist rules use exact credits instead of unsafe substrings", () => {
  assert.equal(evaluateTrackAgainstRules(track, { ...baseRules, blockedArtists: ["Muse"] }).shouldSkip, true);
  assert.equal(evaluateTrackAgainstRules({ ...track, artist: "Museum" }, { ...baseRules, blockedArtists: ["Muse"] }).shouldSkip, false);
  assert.equal(evaluateTrackAgainstRules({ ...track, artist: "Muse & Guest" }, { ...baseRules, blockedArtists: ["Guest"] }).shouldSkip, true);
});

test("artist allowlist has priority over all filtering rules", () => {
  const result = evaluateTrackAgainstRules(
    { ...track, title: "AI generated nightcore" },
    {
      ...baseRules,
      allowedArtists: ["Muse"],
      blockedArtists: ["Muse"],
      blockedKeywords: ["nightcore"],
      labeledAiFilterEnabled: true,
    },
  );
  assert.equal(result.shouldSkip, false);
});

test("AI-label filtering only reacts to configured explicit metadata", () => {
  const rules = { ...baseRules, labeledAiFilterEnabled: true };
  assert.equal(evaluateTrackAgainstRules({ ...track, title: "AI generated cover" }, rules).shouldSkip, true);
  assert.equal(evaluateTrackAgainstRules({ ...track, title: "A regular song" }, rules).shouldSkip, false);
});

