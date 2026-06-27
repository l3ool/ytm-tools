import type {
  ExtensionSettings,
} from "../../core/settings";

import {
  getCurrentTrackMetadata,
} from "../../core/media";

import {
  getSmartSkipRules,
  loadSmartSkipRules,
  saveSmartSkipRules,
  type AiFilterMode,
  type SmartSkipRules,
} from "./smart-skip-service";

import {
  getBuiltInAiDatabaseInfo,
} from "./ai-database";

interface TextareaField {
  wrapper: HTMLLabelElement;
  textarea: HTMLTextAreaElement;
  count: HTMLSpanElement;
}

interface NumberField {
  wrapper: HTMLLabelElement;
  input: HTMLInputElement;
}

function parseList(
  value: string,
): string[] {
  const uniqueValues =
    new Set<string>();

  const entries = value
    .split(/\r?\n|,/)
    .map((item) => item.trim())
    .filter(Boolean);

  for (const entry of entries) {
    uniqueValues.add(entry);
  }

  return Array.from(uniqueValues);
}

function formatList(
  values: string[],
): string {
  return values.join("\n");
}

function parseOptionalNumber(
  value: string,
): number | null {
  const trimmed =
    value.trim();

  if (!trimmed) {
    return null;
  }

  const parsed =
    Number(trimmed);

  if (
    !Number.isFinite(parsed) ||
    parsed < 0
  ) {
    return null;
  }

  return Math.round(parsed);
}

function createSectionHeader(
  eyebrow: string,
  title: string,
  description: string,
): HTMLElement {
  const header =
    document.createElement("div");

  header.className =
    "ytm-tools-rule-section__header";

  const text =
    document.createElement("div");

  text.className =
    "ytm-tools-rule-section__header-text";

  const eyebrowElement =
    document.createElement("span");

  eyebrowElement.className =
    "ytm-tools-rule-section__eyebrow";

  eyebrowElement.textContent =
    eyebrow;

  const titleElement =
    document.createElement("h3");

  titleElement.textContent =
    title;

  const descriptionElement =
    document.createElement("p");

  descriptionElement.textContent =
    description;

  text.append(
    eyebrowElement,
    titleElement,
    descriptionElement,
  );

  header.append(text);

  return header;
}

function createRuleSection(
  eyebrow: string,
  title: string,
  description: string,
): HTMLElement {
  const section =
    document.createElement("section");

  section.className =
    "ytm-tools-rule-section";

  section.append(
    createSectionHeader(
      eyebrow,
      title,
      description,
    ),
  );

  return section;
}

function createTextareaField(
  label: string,
  description: string,
  placeholder: string,
): TextareaField {
  const wrapper =
    document.createElement("label");

  wrapper.className =
    "ytm-tools-rule-field";

  const topRow =
    document.createElement("div");

  topRow.className =
    "ytm-tools-rule-field__top";

  const text =
    document.createElement("div");

  text.className =
    "ytm-tools-rule-field__text";

  const title =
    document.createElement("strong");

  title.textContent =
    label;

  const helper =
    document.createElement("small");

  helper.textContent =
    description;

  const count =
    document.createElement("span");

  count.className =
    "ytm-tools-rule-count";

  count.textContent =
    "0 rules";

  text.append(
    title,
    helper,
  );

  topRow.append(
    text,
    count,
  );

  const textarea =
    document.createElement("textarea");

  textarea.rows = 5;
  textarea.placeholder =
    placeholder;

  const hint =
    document.createElement("span");

  hint.className =
    "ytm-tools-rule-field__hint";

  hint.textContent =
    "Use one entry per line. Commas are also supported.";

  const updateCount = (): void => {
    const length =
      parseList(
        textarea.value,
      ).length;

    count.textContent =
      `${length} ${
        length === 1
          ? "rule"
          : "rules"
      }`;
  };

  textarea.addEventListener(
    "input",
    updateCount,
  );

  wrapper.append(
    topRow,
    textarea,
    hint,
  );

  return {
    wrapper,
    textarea,
    count,
  };
}

function createNumberField(
  label: string,
  description: string,
  suffix: string,
): NumberField {
  const wrapper =
    document.createElement("label");

  wrapper.className =
    "ytm-tools-rule-field ytm-tools-rule-field--compact";

  const title =
    document.createElement("strong");

  title.textContent =
    label;

  const helper =
    document.createElement("small");

  helper.textContent =
    description;

  const inputRow =
    document.createElement("div");

  inputRow.className =
    "ytm-tools-number-input";

  const input =
    document.createElement("input");

  input.type = "number";
  input.min = "0";
  input.step = "1";
  input.placeholder =
    "No limit";

  const suffixElement =
    document.createElement("span");

  suffixElement.textContent =
    suffix;

  inputRow.append(
    input,
    suffixElement,
  );

  wrapper.append(
    title,
    helper,
    inputRow,
  );

  return {
    wrapper,
    input,
  };
}

function createToggleRow(
  title: string,
  description: string,
): {
  wrapper: HTMLLabelElement;
  input: HTMLInputElement;
} {
  const wrapper =
    document.createElement("label");

  wrapper.className =
    "ytm-tools-rule-toggle";

  const text =
    document.createElement("span");

  text.className =
    "ytm-tools-rule-toggle__text";

  const titleElement =
    document.createElement("strong");

  titleElement.textContent =
    title;

  const descriptionElement =
    document.createElement("small");

  descriptionElement.textContent =
    description;

  text.append(
    titleElement,
    descriptionElement,
  );

  const switchElement =
    document.createElement("span");

  switchElement.className =
    "ytm-tools-switch";

  const input =
    document.createElement("input");

  input.type = "checkbox";

  const slider =
    document.createElement("span");

  slider.className =
    "ytm-tools-switch__slider";

  switchElement.append(
    input,
    slider,
  );

  wrapper.append(
    text,
    switchElement,
  );

  return {
    wrapper,
    input,
  };
}

function formatDatabaseDate(
  value: string,
): string {
  const date =
    new Date(value);

  if (
    Number.isNaN(
      date.getTime(),
    )
  ) {
    return value;
  }

  return date.toLocaleDateString(
    undefined,
    {
      year: "numeric",
      month: "short",
      day: "numeric",
    },
  );
}

function createAiDatabaseOverview():
  HTMLElement {
  const info =
    getBuiltInAiDatabaseInfo();

  const wrapper =
    document.createElement(
      "section",
    );

  wrapper.className =
    "ytm-tools-ai-database";

  const header =
    document.createElement("div");

  header.className =
    "ytm-tools-ai-database__header";

  const headerText =
    document.createElement("div");

  headerText.className =
    "ytm-tools-ai-database__header-text";

  const eyebrow =
    document.createElement("span");

  eyebrow.className =
    "ytm-tools-ai-database__eyebrow";

  eyebrow.textContent =
    "Local data source";

  const title =
    document.createElement("h4");

  title.textContent =
    "Built-in AI artist database";

  const description =
    document.createElement("p");

  description.textContent =
    "Bundled with the extension and available offline.";

  headerText.append(
    eyebrow,
    title,
    description,
  );

  const sourceBadge =
    document.createElement("span");

  sourceBadge.className =
    "ytm-tools-ai-database__source";

  sourceBadge.textContent =
    "Built-in";

  header.append(
    headerText,
    sourceBadge,
  );

  const stats =
    document.createElement("div");

  stats.className =
    "ytm-tools-ai-database__stats";

  const statItems = [
    {
      label: "Artists",
      value:
        info.artistCount,
    },
    {
      label: "Confirmed",
      value:
        info.confirmedCount,
    },
    {
      label: "Suspected",
      value:
        info.stronglySuspectedCount,
    },
    {
      label: "Possible",
      value:
        info.possibleCount,
    },
  ];

  for (
    const item
    of statItems
  ) {
    const card =
      document.createElement(
        "article",
      );

    card.className =
      "ytm-tools-ai-database__stat";

    const value =
      document.createElement(
        "strong",
      );

    value.textContent =
      String(item.value);

    const label =
      document.createElement(
        "span",
      );

    label.textContent =
      item.label;

    card.append(
      value,
      label,
    );

    stats.append(card);
  }

  const metadata =
    document.createElement("div");

  metadata.className =
    "ytm-tools-ai-database__metadata";

  metadata.innerHTML = `
    <span>
      Database version
      <strong>${info.databaseVersion}</strong>
    </span>

    <span>
      Schema version
      <strong>${info.schemaVersion}</strong>
    </span>

    <span>
      Updated
      <strong>${formatDatabaseDate(
        info.updatedAt,
      )}</strong>
    </span>
  `;

  wrapper.append(
    header,
    stats,
    metadata,
  );

  return wrapper;
}

function addUniqueListItem(
  textarea: HTMLTextAreaElement,
  value: string,
): boolean {
  const trimmed =
    value.trim();

  if (!trimmed) {
    return false;
  }

  const existingItems =
    parseList(
      textarea.value,
    );

  const normalizedValue =
    trimmed.toLocaleLowerCase();

  const alreadyExists =
    existingItems.some(
      (item) =>
        item.toLocaleLowerCase() ===
        normalizedValue,
    );

  if (alreadyExists) {
    return false;
  }

  textarea.value =
    formatList([
      ...existingItems,
      trimmed,
    ]);

  textarea.dispatchEvent(
    new Event("input", {
      bubbles: true,
    }),
  );

  return true;
}

function createCurrentTrackActions(
  actions: {
    onBlockArtist: (
      artist: string,
    ) => void;

    onAllowArtist: (
      artist: string,
    ) => void;

    onMarkAiArtist: (
      artist: string,
    ) => void;

    onAllowAiArtist: (
      artist: string,
    ) => void;
  },
): {
  wrapper: HTMLElement;
  refresh: () => void;
} {
  const wrapper =
    document.createElement(
      "section",
    );

  wrapper.className =
    "ytm-tools-current-actions";

  const header =
    document.createElement("div");

  header.className =
    "ytm-tools-current-actions__header";

  const eyebrow =
    document.createElement("span");

  eyebrow.className =
    "ytm-tools-current-actions__eyebrow";

  eyebrow.textContent =
    "Current track";

  const title =
    document.createElement("h3");

  title.textContent =
    "Quick actions";

  const description =
    document.createElement("p");

  description.textContent =
    "Add the current artist to Smart Skip rules without copying names manually.";

  header.append(
    eyebrow,
    title,
    description,
  );

  const trackBox =
    document.createElement("div");

  trackBox.className =
    "ytm-tools-current-actions__track";

  const artistText =
    document.createElement("strong");

  const titleText =
    document.createElement("span");

  trackBox.append(
    artistText,
    titleText,
  );

  const actionsGrid =
    document.createElement("div");

  actionsGrid.className =
    "ytm-tools-current-actions__buttons";

  function createActionButton(
    label: string,
    modifier: string,
    callback: (
      artist: string,
    ) => void,
  ): HTMLButtonElement {
    const button =
      document.createElement(
        "button",
      );

    button.type =
      "button";

    button.className =
      [
        "ytm-tools-current-actions__button",
        `ytm-tools-current-actions__button--${modifier}`,
      ].join(" ");

    button.textContent =
      label;

    button.addEventListener(
      "click",
      () => {
        const metadata =
          getCurrentTrackMetadata();

        const artist =
          metadata.artist.trim();

        if (
          !artist ||
          artist ===
            "Unknown artist"
        ) {
          return;
        }

        callback(artist);
      },
    );

    return button;
  }

  const blockArtistButton =
    createActionButton(
      "Block artist",
      "block",
      actions.onBlockArtist,
    );

  const allowArtistButton =
    createActionButton(
      "Allow artist",
      "allow",
      actions.onAllowArtist,
    );

  const markAiArtistButton =
    createActionButton(
      "Mark as AI artist",
      "ai",
      actions.onMarkAiArtist,
    );

  const allowAiArtistButton =
    createActionButton(
      "Allow in AI filter",
      "ai-allow",
      actions.onAllowAiArtist,
    );

  actionsGrid.append(
    blockArtistButton,
    allowArtistButton,
    markAiArtistButton,
    allowAiArtistButton,
  );

  function refresh(): void {
    const metadata =
      getCurrentTrackMetadata();

    const hasArtist =
      metadata.artist &&
      metadata.artist !==
        "Unknown artist";

    artistText.textContent =
      hasArtist
        ? metadata.artist
        : "No artist detected";

    titleText.textContent =
      metadata.title &&
      metadata.title !==
        "Nothing playing"
        ? metadata.title
        : "Start playback to use quick actions.";

    for (
      const button
      of [
        blockArtistButton,
        allowArtistButton,
        markAiArtistButton,
        allowAiArtistButton,
      ]
    ) {
      button.disabled =
        !hasArtist;
    }
  }

  wrapper.append(
    header,
    trackBox,
    actionsGrid,
  );

  refresh();

  return {
    wrapper,
    refresh,
  };
}

export function createSmartSkipView(
  settings: ExtensionSettings,
  onSettingsChange: () => void,
): HTMLElement {
  const root =
    document.createElement("section");

  root.className =
    "ytm-tools-view ytm-tools-smart-skip";

  const header =
    document.createElement("div");

  header.className =
    "ytm-tools-view__header";

  header.innerHTML = `
    <span class="ytm-tools-view__eyebrow">
      Playback automation
    </span>

    <h2>Smart Skip</h2>

    <p>
      Automatically skip tracks based on artist,
      title keywords and duration.
    </p>
  `;

  const form =
    document.createElement("form");

  form.className =
    "ytm-tools-smart-skip-form";

  const mainToggle =
    createToggleRow(
      "Enable Smart Skip",
      "Rules are evaluated whenever the current track changes.",
    );

  mainToggle.wrapper.classList.add(
    "ytm-tools-rule-toggle--primary",
  );

  const artistsSection =
    createRuleSection(
      "Artists",
      "Artist rules",
      "Block specific artists or create exceptions using the allowlist.",
    );

  const blockedArtistsField =
    createTextareaField(
      "Blocked artists",
      "Tracks from matching artists will be skipped.",
      "Artist name\nAnother artist",
    );

  const allowedArtistsField =
    createTextareaField(
      "Allowed artists",
      "Allowed artists override blocked keywords and blocked artist rules.",
      "Always allowed artist",
    );

  const artistGrid =
    document.createElement("div");

  artistGrid.className =
    "ytm-tools-rule-grid";

  artistGrid.append(
    blockedArtistsField.wrapper,
    allowedArtistsField.wrapper,
  );

  artistsSection.append(
    artistGrid,
  );

  const keywordsSection =
    createRuleSection(
      "Titles and metadata",
      "Keyword rules",
      "Keywords are matched against the track title and artist name.",
    );

  const keywordsField =
    createTextareaField(
      "Blocked keywords",
      "Use this for terms such as slowed, nightcore or remix.",
      "slowed\nsped up\nnightcore\nremix",
    );

  keywordsSection.append(
    keywordsField.wrapper,
  );

  const aiSection =
    createRuleSection(
      "Experimental detection",
      "AI music filtering",
      "Skip tracks that match known AI artists or suspicious metadata. This is heuristic detection and may produce false positives.",
    );

  aiSection.classList.add(
    "ytm-tools-ai-section",
  );

  const aiToggle =
    createToggleRow(
      "Enable suspected AI music filtering",
      "Evaluates the current artist and track title using your local AI rules.",
    );

  aiToggle.wrapper.classList.add(
    "ytm-tools-rule-toggle--ai",
  );

  const aiModeField =
    document.createElement("label");

  aiModeField.className =
    "ytm-tools-ai-mode-field";

  const aiModeText =
    document.createElement("div");

  aiModeText.className =
    "ytm-tools-ai-mode-field__text";

  const aiModeTitle =
    document.createElement("strong");

  aiModeTitle.textContent =
    "Detection mode";

  const aiModeDescription =
    document.createElement("small");

  aiModeDescription.textContent =
    "Strict requires a manually blocked artist. Balanced accepts strong metadata matches. Aggressive also accepts single keyword matches.";

  aiModeText.append(
    aiModeTitle,
    aiModeDescription,
  );

  const aiModeSelect =
    document.createElement("select");

  aiModeSelect.className =
    "ytm-tools-select";

  aiModeSelect.innerHTML = `
    <option value="strict">
      Strict
    </option>

    <option value="balanced">
      Balanced
    </option>

    <option value="aggressive">
      Aggressive
    </option>
  `;

  aiModeField.append(
    aiModeText,
    aiModeSelect,
  );

  const aiBlockedArtistsField =
    createTextareaField(
      "Known AI artists",
      "Artists in this list receive the maximum AI confidence score.",
      "AI artist\nAnother suspected artist",
    );

  const aiAllowedArtistsField =
    createTextareaField(
      "AI filter allowlist",
      "These artists will never be skipped by the AI filter.",
      "Allowed artist",
    );

  const aiArtistGrid =
    document.createElement("div");

  aiArtistGrid.className =
    "ytm-tools-rule-grid";

  aiArtistGrid.append(
    aiBlockedArtistsField.wrapper,
    aiAllowedArtistsField.wrapper,
  );

  const aiKeywordsField =
    createTextareaField(
      "AI metadata keywords",
      "Matched against the track title and artist name.",
      "ai generated\nai cover\nsuno\nudio",
    );

  const aiDatabaseOverview =
    createAiDatabaseOverview();

  const aiWarning =
    document.createElement("div");

  aiWarning.className =
    "ytm-tools-ai-warning";

  aiWarning.innerHTML = `
    <strong>Heuristic detection</strong>

    <p>
      This filter does not analyze the audio itself.
      It only uses artist names and visible track metadata.
    </p>
  `;

  aiSection.append(
    aiToggle.wrapper,
    aiDatabaseOverview,
    aiModeField,
    aiArtistGrid,
    aiKeywordsField.wrapper,
    aiWarning,
  );

  const currentTrackActions =
    createCurrentTrackActions({
      onBlockArtist: (
        artist,
      ) => {
        addUniqueListItem(
          blockedArtistsField.textarea,
          artist,
        );
      },

      onAllowArtist: (
        artist,
      ) => {
        addUniqueListItem(
          allowedArtistsField.textarea,
          artist,
        );
      },

      onMarkAiArtist: (
        artist,
      ) => {
        addUniqueListItem(
          aiBlockedArtistsField.textarea,
          artist,
        );
      },

      onAllowAiArtist: (
        artist,
      ) => {
        addUniqueListItem(
          aiAllowedArtistsField.textarea,
          artist,
        );
      },
    });

  const durationSection =
    createRuleSection(
      "Duration",
      "Track length rules",
      "Skip tracks that are shorter or longer than your preferred limits.",
    );

  const minDurationField =
    createNumberField(
      "Minimum duration",
      "Tracks shorter than this value will be skipped.",
      "seconds",
    );

  const maxDurationField =
    createNumberField(
      "Maximum duration",
      "Tracks longer than this value will be skipped.",
      "seconds",
    );

  const durationGrid =
    document.createElement("div");

  durationGrid.className =
    "ytm-tools-rule-grid ytm-tools-rule-grid--duration";

  durationGrid.append(
    minDurationField.wrapper,
    maxDurationField.wrapper,
  );

  durationSection.append(
    durationGrid,
  );

  const behaviorSection =
    createRuleSection(
      "Behavior",
      "Feedback and notifications",
      "Control how Smart Skip communicates its actions.",
    );

  const notificationToggle =
    createToggleRow(
      "Show skip notification",
      "Display the skipped track and the matching rule.",
    );

  behaviorSection.append(
    notificationToggle.wrapper,
  );

  const saveBar =
    document.createElement("div");

  saveBar.className =
    "ytm-tools-save-bar";

  const saveInfo =
    document.createElement("div");

  saveInfo.className =
    "ytm-tools-save-bar__info";

  const saveTitle =
    document.createElement("strong");

  saveTitle.textContent =
    "Smart Skip rules";

  const saveStatus =
    document.createElement("span");

  saveStatus.className =
    "ytm-tools-form-status";

  saveStatus.textContent =
    "No unsaved changes";

  saveInfo.append(
    saveTitle,
    saveStatus,
  );

  const saveButton =
    document.createElement("button");

  saveButton.type =
    "submit";

  saveButton.className =
    "ytm-tools-button ytm-tools-button--primary";

  saveButton.textContent =
    "Save rules";

  saveBar.append(
    saveInfo,
    saveButton,
  );

  form.append(
    mainToggle.wrapper,
    currentTrackActions.wrapper,
    artistsSection,
    keywordsSection,
    aiSection,
    durationSection,
    behaviorSection,
    saveBar,
  );

  root.append(
    header,
    form,
  );

  let dirty = false;

  const markDirty = (): void => {
    dirty = true;

    saveStatus.textContent =
      "Unsaved changes";

    saveStatus.classList.remove(
      "is-success",
      "is-error",
    );
  };

  const inputs = form.querySelectorAll<
    | HTMLInputElement
    | HTMLTextAreaElement
    | HTMLSelectElement
  >(
    "input, textarea, select",
  );

  for (const input of Array.from(inputs)) {
    input.addEventListener(
      "input",
      markDirty,
    );

    input.addEventListener(
      "change",
      markDirty,
    );
  }

  function applyRulesToForm(
    rules: SmartSkipRules,
  ): void {
    mainToggle.input.checked =
      rules.enabled;

    blockedArtistsField.textarea.value =
      formatList(
        rules.blockedArtists,
      );

    allowedArtistsField.textarea.value =
      formatList(
        rules.allowedArtists,
      );

    keywordsField.textarea.value =
      formatList(
        rules.blockedKeywords,
      );

    aiToggle.input.checked =
      rules.aiFilterEnabled;

    aiModeSelect.value =
      rules.aiFilterMode;

    aiBlockedArtistsField.textarea.value =
      formatList(
        rules.aiBlockedArtists,
      );

    aiAllowedArtistsField.textarea.value =
      formatList(
        rules.aiAllowedArtists,
      );

    aiKeywordsField.textarea.value =
      formatList(
        rules.aiKeywords,
      );

    aiBlockedArtistsField.count.textContent =
      `${rules.aiBlockedArtists.length} ${
        rules.aiBlockedArtists.length === 1
          ? "rule"
          : "rules"
      }`;

    aiAllowedArtistsField.count.textContent =
      `${rules.aiAllowedArtists.length} ${
        rules.aiAllowedArtists.length === 1
          ? "rule"
          : "rules"
      }`;

    aiKeywordsField.count.textContent =
      `${rules.aiKeywords.length} ${
        rules.aiKeywords.length === 1
          ? "rule"
          : "rules"
      }`;

    minDurationField.input.value =
      rules.minDurationSeconds === null
        ? ""
        : String(
            rules.minDurationSeconds,
          );

    maxDurationField.input.value =
      rules.maxDurationSeconds === null
        ? ""
        : String(
            rules.maxDurationSeconds,
          );

    notificationToggle.input.checked =
      rules.showNotification;

    blockedArtistsField.count.textContent =
      `${rules.blockedArtists.length} ${
        rules.blockedArtists.length === 1
          ? "rule"
          : "rules"
      }`;

    allowedArtistsField.count.textContent =
      `${rules.allowedArtists.length} ${
        rules.allowedArtists.length === 1
          ? "rule"
          : "rules"
      }`;

    keywordsField.count.textContent =
      `${rules.blockedKeywords.length} ${
        rules.blockedKeywords.length === 1
          ? "rule"
          : "rules"
      }`;

    dirty = false;

    saveStatus.textContent =
      "Rules are up to date";

    saveStatus.classList.remove(
      "is-error",
    );

    saveStatus.classList.add(
      "is-success",
    );
  }

  form.addEventListener(
    "submit",
    (event) => {
      event.preventDefault();

      const minDuration =
        parseOptionalNumber(
          minDurationField.input.value,
        );

      const maxDuration =
        parseOptionalNumber(
          maxDurationField.input.value,
        );

      if (
        minDuration !== null &&
        maxDuration !== null &&
        minDuration > maxDuration
      ) {
        saveStatus.textContent =
          "Minimum duration cannot be greater than maximum duration.";

        saveStatus.classList.remove(
          "is-success",
        );

        saveStatus.classList.add(
          "is-error",
        );

        return;
      }

      const nextRules:
        SmartSkipRules = {
        enabled:
          mainToggle.input.checked,

        blockedArtists:
          parseList(
            blockedArtistsField
              .textarea
              .value,
          ),

        allowedArtists:
          parseList(
            allowedArtistsField
              .textarea
              .value,
          ),

        blockedKeywords:
          parseList(
            keywordsField
              .textarea
              .value,
          ),

        minDurationSeconds:
          minDuration,

        maxDurationSeconds:
          maxDuration,

        showNotification:
          notificationToggle
            .input
            .checked,

        aiFilterEnabled:
          aiToggle.input.checked,

        aiFilterMode:
          aiModeSelect.value as AiFilterMode,

        aiBlockedArtists:
          parseList(
            aiBlockedArtistsField
              .textarea
              .value,
          ),

        aiAllowedArtists:
          parseList(
            aiAllowedArtistsField
              .textarea
              .value,
          ),

        aiKeywords:
          parseList(
            aiKeywordsField
              .textarea
              .value,
          ),
      };

      settings.smartSkipEnabled =
        nextRules.enabled;

      onSettingsChange();

      saveButton.disabled = true;

      saveButton.textContent =
        "Saving...";

      void saveSmartSkipRules(
        nextRules,
      ).then(() => {
        dirty = false;

        saveStatus.textContent =
          "Rules saved";

        saveStatus.classList.remove(
          "is-error",
        );

        saveStatus.classList.add(
          "is-success",
        );

        saveButton.disabled = false;

        saveButton.textContent =
          "Save rules";
      });
    },
  );

  applyRulesToForm(
    getSmartSkipRules(),
  );

  void loadSmartSkipRules().then(
    applyRulesToForm,
  );

  const currentTrackRefreshIntervalId =
    window.setInterval(
      currentTrackActions.refresh,
      1000,
    );

  const cleanupObserver =
    new MutationObserver(() => {
      if (
        document.contains(root)
      ) {
        return;
      }

      window.clearInterval(
        currentTrackRefreshIntervalId,
      );

      cleanupObserver.disconnect();
    });

  cleanupObserver.observe(
    document.documentElement,
    {
      childList: true,
      subtree: true,
    },
  );

  window.addEventListener(
    "beforeunload",
    (event) => {
      if (!dirty) {
        return;
      }

      event.preventDefault();
    },
  );

  return root;
}