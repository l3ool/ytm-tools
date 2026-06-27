# YTM Tools

YTM Tools is a local Chrome Extension for YouTube Music. It adds a custom tools panel with playback automation, listening statistics, Smart Skip rules, AI-music filtering heuristics, sleep timer controls and a live dashboard.

This is not an official YouTube or Google product.

## Features

### Dashboard

The Dashboard shows a live overview of the current YouTube Music session:

* current track title and artist
* artwork when available
* today's listening time
* tracks played today
* completed tracks
* completion rate
* Smart Skip status
* AI filter status
* top artist today
* top songs today

### Smart Skip

Smart Skip can automatically skip tracks based on local rules.

Supported rules:

* blocked artists
* allowed artists
* blocked title or metadata keywords
* minimum track duration
* maximum track duration
* suspected AI music filtering
* local built-in AI artist database
* user-managed AI artist list
* AI filter allowlist
* AI metadata keywords
* quick actions for the currently playing artist

Smart Skip rules are stored locally in the browser using `chrome.storage.local`.

### AI Music Filtering

The AI filter is heuristic. It does not analyze audio.

It uses:

* current artist name
* current track title
* user-defined AI artist rules
* user-defined AI allowlist
* metadata keywords such as `ai generated`, `ai cover`, `suno`, `udio`
* built-in local AI artist database

Detection modes:

* `Strict`
* `Balanced`
* `Aggressive`

The AI filter can produce false positives. Use the allowlist for artists that should never be skipped by the AI filter.

### Statistics

The Statistics view tracks local listening data:

* listening time
* tracks started
* tracks played
* completed tracks
* manual skips
* Smart Skips
* completion rate
* top artists
* top songs

Supported periods:

* Today
* 7 days
* 30 days
* Year
* All time

A track counts as played after at least 5 seconds of actual playback. A track counts as completed after at least 80% of its duration has been listened to.

Statistics can be deleted from the UI using the `Clear statistics` button. Deleting statistics requires confirmation and does not delete Smart Skip or Sleep Timer settings.

### Sleep Timer

The Sleep Timer can pause playback after a selected time.

Supported options:

* preset timers
* custom timer
* countdown display
* cancel timer
* persistent timer state

## Tech Stack

This extension is intentionally built without a frontend framework.

Used technologies:

* Chrome Extension Manifest V3
* TypeScript
* Vanilla DOM API
* Plain CSS
* esbuild
* `chrome.storage.local`

No React, Vue, Svelte, Tailwind or backend server is used.

## Project Structure

```text
manifest.json
package.json
tsconfig.json
styles.css
src/
  content.ts
  core/
    dom.ts
    media.ts
    settings.ts
  data/
    ai-music-database.ts
    ai-music-database-types.ts
  ui/
    dashboard.ts
    panel.ts
  features/
    statistics/
      statistics-types.ts
      statistics-service.ts
      statistics-view.ts
    smart-skip/
      ai-database.ts
      smart-skip-service.ts
      smart-skip-view.ts
    sleep-timer/
      sleep-timer-service.ts
      sleep-timer-view.ts
```

## Installation for Development

Install dependencies:

```bash
npm install
```

Build the extension:

```bash
npm run build
```

Run TypeScript checking only:

```bash
npm run typecheck
```

Run esbuild in watch mode:

```bash
npm run watch
```

## Loading the Extension in Chrome

1. Open Chrome.
2. Go to `chrome://extensions`.
3. Enable `Developer mode`.
4. Click `Load unpacked`.
5. Select the project folder.
6. Open or refresh YouTube Music.

If the extension does not start, run:

```bash
npm run build
```

Then reload the extension in `chrome://extensions` and refresh YouTube Music.

## Local Data

YTM Tools stores data locally in the user's browser.

Stored data includes:

* Smart Skip rules
* AI filter rules
* Sleep Timer state
* listening statistics

The extension does not use a backend server.

## Build Output

The source entry point is:

```text
src/content.ts
```

The compiled content script is generated at:

```text
dist/content.js
```

The Chrome extension manifest loads the generated file from `dist`.

## Notes

This project modifies the YouTube Music web page through a content script. Some features depend on YouTube Music's DOM structure and may need updates if YouTube changes its internal page layout.

## Disclaimer

YTM Tools is an independent project and is not affiliated with YouTube, YouTube Music, Google or Alphabet.
