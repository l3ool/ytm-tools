export type LocalePreference = "auto" | "en" | "cs" | "ru";
export type SupportedLocale = Exclude<LocalePreference, "auto">;

type MessageVariables = Record<string, string | number>;

const EN = {
  appName: "YTM Pulse",
  openTools: "Open YTM Pulse",
  closeTools: "Close YTM Pulse",
  personalExtension: "Personal extension",
  dashboard: "Dashboard",
  statistics: "Statistics",
  smartSkip: "Smart Skip",
  sleepTimer: "Sleep Timer",
  history: "History",
  language: "Language",
  languageAuto: "Automatic",
  languageEnglish: "English",
  languageCzech: "Czech",
  languageRussian: "Russian",
  liveOverview: "Live overview of playback, local listening statistics and filtering rules.",
  live: "Live",
  nowPlaying: "Now playing",
  currentTrack: "Current track",
  nothingPlaying: "Nothing playing",
  unknownArtist: "Unknown artist",
  unknownLength: "Unknown length",
  playing: "Playing",
  paused: "Paused",
  todayListening: "Listening today",
  actualPlaybackToday: "Actual playback time recorded on this computer.",
  tracksPlayed: "Tracks played",
  playedThreshold: "Played for at least 5 seconds.",
  completed: "Completed",
  completedThreshold: "Listened to at least 80% without seeking.",
  completionRate: "Completion rate",
  completionRateHelp: "Share of qualified plays completed.",
  topArtistToday: "Top artist today",
  rankedByTime: "Ranked by listening time",
  topSongsToday: "Top songs today",
  topThreeByTime: "Top 3 by listening time",
  noArtistData: "No artist data yet. Play music for at least 5 seconds.",
  noSongData: "No song data yet.",
  automaticFiltering: "Automatic filtering status",
  smartSkipOn: "Smart Skip on",
  smartSkipOff: "Smart Skip off",
  labeledAiOn: "AI-label filter on",
  labeledAiOff: "AI-label filter off",
  blockedArtists: "Blocked artists",
  allowedArtists: "Allowed artists",
  blockedKeywords: "Blocked keywords",
  aiLabelKeywords: "AI-label keywords",
  plays: "plays",
  play: "play",
  statsTitle: "Listening statistics",
  statsDescription: "Local statistics from this browser on this computer.",
  localOnlyTitle: "Why only this computer?",
  localOnlyDescription: "YTM Pulse records playback observed in the YouTube Music website while this extension is running. It cannot read listening history from the YouTube Music mobile app or other devices, because Google does not expose that history to extensions.",
  today: "Today",
  sevenDays: "7 days",
  thirtyDays: "30 days",
  year: "Year",
  allTime: "All time",
  listeningTime: "Listening time",
  tracksStarted: "Tracks started",
  manualSkips: "Manual skips",
  smartSkips: "Smart Skips",
  topArtists: "Top artists",
  topSongs: "Top songs",
  noDataPeriod: "No data for this period yet.",
  listeningHistory: "Listening history",
  historyDescription: "Recent tracks recorded by this extension on this computer.",
  noHistory: "No listening history yet.",
  historyCompleted: "Completed",
  historyManualSkip: "Skipped",
  historySmartSkip: "Smart Skip",
  historyChanged: "Track changed",
  historyUnknown: "Stopped",
  listenedFor: "Listened for {value}",
  openInYtm: "Open in YouTube Music",
  historyPageDescription: "Browse and filter tracks recorded by this extension.",
  filterDate: "Date",
  filterArtist: "Filter by artist",
  filterAll: "All",
  filterCompleted: "Completed",
  filterSkipped: "Skipped",
  clearFilters: "Clear filters",
  yearActivity: "Listening activity",
  activityDescription: "Your listening days across the selected year.",
  less: "Less",
  more: "More",
  dataManagement: "Data management",
  dataManagementDescription: "Download a backup, restore a backup, or clear local statistics.",
  exportJson: "Export JSON",
  importJson: "Import JSON",
  clearStatistics: "Clear statistics",
  clearConfirmTitle: "Clear all statistics?",
  clearConfirmDescription: "This permanently removes local listening statistics. Smart Skip and Sleep Timer settings stay intact.",
  cancel: "Cancel",
  clear: "Clear",
  clearing: "Clearing…",
  importSuccess: "Statistics imported.",
  importError: "The selected file is not a valid YTM Pulse backup.",
  exportError: "The backup could not be created.",
  smartSkipTitle: "Playback rules",
  smartSkipDescription: "Skip unwanted artists or metadata keywords. Rules are stored locally.",
  enableSmartSkip: "Enable Smart Skip",
  enableSmartSkipHelp: "Automatically evaluate each new track.",
  notifications: "Show skip notifications",
  notificationsHelp: "Show which rule caused a track to be skipped.",
  artistsRules: "Artist rules",
  artistsRulesHelp: "One artist per line. Artist matching is exact, including names in collaborative credits.",
  allowedArtistsHelp: "Allowed artists override every other Smart Skip rule.",
  keywordRules: "Title and metadata keywords",
  keywordRulesHelp: "One phrase per line. Matching is case-insensitive.",
  labeledAiTitle: "Explicit AI labels",
  labeledAiDescription: "This is not AI detection. It only skips tracks whose visible title or artist contains one of the explicit labels below.",
  enableAiLabels: "Filter explicitly labeled AI content",
  enableAiLabelsHelp: "Uses only visible metadata; no artist database and no fabricated confidence score.",
  currentTrackActions: "Current track actions",
  currentTrackActionsHelp: "Quickly allow or block the artist currently playing.",
  blockArtist: "Block artist",
  allowArtist: "Allow artist",
  removeArtistRule: "Remove artist rule",
  noCurrentTrack: "No current track detected.",
  saveRules: "Save rules",
  saving: "Saving…",
  rulesSaved: "Rules saved",
  unsavedChanges: "Unsaved changes",
  skipBlockedArtist: "Blocked artist: {value}",
  skipBlockedKeyword: "Blocked keyword: {value}",
  skipAiLabel: "Explicit AI label: {value}",
  sleepTimerTitle: "Sleep Timer",
  sleepTimerDescription: "Pause playback after a selected time.",
  timerInactive: "Timer inactive",
  timerInactiveHelp: "Choose a preset or enter a custom duration.",
  timerActive: "Timer active",
  timerActiveHelp: "Playback will pause when the countdown reaches zero.",
  cancelTimer: "Cancel timer",
  presets: "Presets",
  customDuration: "Custom duration",
  minutes: "Minutes",
  startTimer: "Start timer",
  invalidMinutes: "Enter a number from 1 to 1440.",
  minutesShort: "min",
  hoursShort: "h",
  secondsShort: "sec",
} as const;

export type MessageKey = keyof typeof EN;

const CS: Record<MessageKey, string> = {
  appName: "YTM Pulse", openTools: "Otevřít YTM Pulse", closeTools: "Zavřít YTM Pulse", personalExtension: "Osobní rozšíření", dashboard: "Přehled", statistics: "Statistiky", smartSkip: "Chytré přeskakování", sleepTimer: "Časovač spánku", history: "Historie", language: "Jazyk", languageAuto: "Automaticky", languageEnglish: "Angličtina", languageCzech: "Čeština", languageRussian: "Ruština",
  liveOverview: "Živý přehled přehrávání, místních statistik a pravidel filtrování.", live: "Živě", nowPlaying: "Právě hraje", currentTrack: "Aktuální skladba", nothingPlaying: "Nic se nepřehrává", unknownArtist: "Neznámý interpret", unknownLength: "Neznámá délka", playing: "Přehrává se", paused: "Pozastaveno",
  todayListening: "Dnešní poslech", actualPlaybackToday: "Skutečný čas přehrávání zaznamenaný na tomto počítači.", tracksPlayed: "Přehrané skladby", playedThreshold: "Přehráno alespoň 5 sekund.", completed: "Dokončeno", completedThreshold: "Poslechnuto alespoň 80 % bez přeskakování v čase.", completionRate: "Míra dokončení", completionRateHelp: "Podíl dokončených započítaných přehrání.",
  topArtistToday: "Nejlepší interpret dnes", rankedByTime: "Seřazeno podle času poslechu", topSongsToday: "Nejlepší skladby dnes", topThreeByTime: "3 nejlepší podle času poslechu", noArtistData: "Zatím nejsou data o interpretech. Přehrávej hudbu alespoň 5 sekund.", noSongData: "Zatím nejsou data o skladbách.", automaticFiltering: "Stav automatického filtrování", smartSkipOn: "Chytré přeskakování zapnuto", smartSkipOff: "Chytré přeskakování vypnuto", labeledAiOn: "Filtr AI štítků zapnut", labeledAiOff: "Filtr AI štítků vypnut", blockedArtists: "Blokovaní interpreti", allowedArtists: "Povolení interpreti", blockedKeywords: "Blokovaná klíčová slova", aiLabelKeywords: "Klíčová slova AI štítků", plays: "přehrání", play: "přehrání",
  statsTitle: "Statistiky poslechu", statsDescription: "Místní statistiky z tohoto prohlížeče a počítače.", localOnlyTitle: "Proč pouze tento počítač?", localOnlyDescription: "YTM Pulse zaznamenává přehrávání, které vidí na webu YouTube Music, když je rozšíření spuštěné. Historii z mobilní aplikace YouTube Music ani jiných zařízení nemůže načíst, protože ji Google rozšířením nezpřístupňuje.", today: "Dnes", sevenDays: "7 dní", thirtyDays: "30 dní", year: "Rok", allTime: "Celkem", listeningTime: "Doba poslechu", tracksStarted: "Spuštěné skladby", manualSkips: "Ruční přeskočení", smartSkips: "Chytrá přeskočení", topArtists: "Nejlepší interpreti", topSongs: "Nejlepší skladby", noDataPeriod: "Pro toto období zatím nejsou data.", listeningHistory: "Historie poslechu", historyDescription: "Poslední skladby zaznamenané tímto rozšířením na tomto počítači.", noHistory: "Historie poslechu je zatím prázdná.", historyCompleted: "Dokončeno", historyManualSkip: "Přeskočeno", historySmartSkip: "Chytré přeskočení", historyChanged: "Změna skladby", historyUnknown: "Zastaveno", listenedFor: "Poslech {value}", openInYtm: "Otevřít v YouTube Music", historyPageDescription: "Procházej a filtruj skladby zaznamenané tímto rozšířením.", filterDate: "Datum", filterArtist: "Filtrovat podle interpreta", filterAll: "Vše", filterCompleted: "Dokončené", filterSkipped: "Přeskočené", clearFilters: "Vymazat filtry", yearActivity: "Aktivita poslechu", activityDescription: "Dny poslechu ve vybraném roce.", less: "Méně", more: "Více",
  dataManagement: "Správa dat", dataManagementDescription: "Stáhni zálohu, obnov zálohu nebo vymaž místní statistiky.", exportJson: "Exportovat JSON", importJson: "Importovat JSON", clearStatistics: "Vymazat statistiky", clearConfirmTitle: "Vymazat všechny statistiky?", clearConfirmDescription: "Tím trvale odstraníš místní statistiky poslechu. Nastavení Chytrého přeskakování a Časovače spánku zůstane zachované.", cancel: "Zrušit", clear: "Vymazat", clearing: "Mazání…", importSuccess: "Statistiky byly importovány.", importError: "Vybraný soubor není platná záloha YTM Pulse.", exportError: "Zálohu se nepodařilo vytvořit.",
  smartSkipTitle: "Pravidla přehrávání", smartSkipDescription: "Přeskakuj nechtěné interprety nebo klíčová slova v metadatech. Pravidla jsou uložena místně.", enableSmartSkip: "Zapnout chytré přeskakování", enableSmartSkipHelp: "Automaticky vyhodnotí každou novou skladbu.", notifications: "Zobrazovat upozornění", notificationsHelp: "Ukáže pravidlo, které způsobilo přeskočení skladby.", artistsRules: "Pravidla interpretů", artistsRulesHelp: "Jeden interpret na řádek. Shoda je přesná, včetně jmen ve společných kreditech.", allowedArtistsHelp: "Povolení interpreti mají přednost před všemi ostatními pravidly.", keywordRules: "Klíčová slova názvu a metadat", keywordRulesHelp: "Jedna fráze na řádek. Nerozlišují se malá a velká písmena.",
  labeledAiTitle: "Výslovné AI štítky", labeledAiDescription: "Nejde o rozpoznávání AI. Přeskočí pouze skladby, jejichž viditelný název nebo interpret obsahuje některý z níže uvedených štítků.", enableAiLabels: "Filtrovat výslovně označený AI obsah", enableAiLabelsHelp: "Používá pouze viditelná metadata; bez databáze interpretů a smyšleného skóre jistoty.", currentTrackActions: "Akce pro aktuální skladbu", currentTrackActionsHelp: "Rychle povol nebo zablokuj právě přehrávaného interpreta.", blockArtist: "Blokovat interpreta", allowArtist: "Povolit interpreta", removeArtistRule: "Odstranit pravidlo interpreta", noCurrentTrack: "Nebyla rozpoznána žádná aktuální skladba.", saveRules: "Uložit pravidla", saving: "Ukládání…", rulesSaved: "Pravidla uložena", unsavedChanges: "Neuložené změny", skipBlockedArtist: "Blokovaný interpret: {value}", skipBlockedKeyword: "Blokované klíčové slovo: {value}", skipAiLabel: "Výslovný AI štítek: {value}",
  sleepTimerTitle: "Časovač spánku", sleepTimerDescription: "Po zvolené době pozastaví přehrávání.", timerInactive: "Časovač není aktivní", timerInactiveHelp: "Vyber předvolbu nebo zadej vlastní dobu.", timerActive: "Časovač je aktivní", timerActiveHelp: "Přehrávání se pozastaví, až odpočet dosáhne nuly.", cancelTimer: "Zrušit časovač", presets: "Předvolby", customDuration: "Vlastní doba", minutes: "Minuty", startTimer: "Spustit časovač", invalidMinutes: "Zadej číslo od 1 do 1440.", minutesShort: "min", hoursShort: "h", secondsShort: "s",
};

const RU: Record<MessageKey, string> = {
  appName: "YTM Pulse", openTools: "Открыть YTM Pulse", closeTools: "Закрыть YTM Pulse", personalExtension: "Личное расширение", dashboard: "Обзор", statistics: "Статистика", smartSkip: "Умный пропуск", sleepTimer: "Таймер сна", history: "История", language: "Язык", languageAuto: "Автоматически", languageEnglish: "Английский", languageCzech: "Чешский", languageRussian: "Русский",
  liveOverview: "Текущий обзор воспроизведения, локальной статистики и правил фильтрации.", live: "Сейчас", nowPlaying: "Сейчас играет", currentTrack: "Текущий трек", nothingPlaying: "Ничего не воспроизводится", unknownArtist: "Неизвестный исполнитель", unknownLength: "Неизвестная длительность", playing: "Воспроизводится", paused: "Приостановлено",
  todayListening: "Прослушано сегодня", actualPlaybackToday: "Фактическое время воспроизведения на этом компьютере.", tracksPlayed: "Прослушанные треки", playedThreshold: "Воспроизводились не менее 5 секунд.", completed: "Завершено", completedThreshold: "Прослушано не менее 80% без перемотки.", completionRate: "Доля завершённых", completionRateHelp: "Доля завершённых учтённых прослушиваний.",
  topArtistToday: "Лучший исполнитель сегодня", rankedByTime: "По времени прослушивания", topSongsToday: "Лучшие треки сегодня", topThreeByTime: "Топ-3 по времени прослушивания", noArtistData: "Данных об исполнителях пока нет. Воспроизводите музыку не менее 5 секунд.", noSongData: "Данных о треках пока нет.", automaticFiltering: "Состояние автоматической фильтрации", smartSkipOn: "Умный пропуск включён", smartSkipOff: "Умный пропуск выключен", labeledAiOn: "Фильтр AI-меток включён", labeledAiOff: "Фильтр AI-меток выключен", blockedArtists: "Заблокированные исполнители", allowedArtists: "Разрешённые исполнители", blockedKeywords: "Заблокированные слова", aiLabelKeywords: "Ключевые слова AI-меток", plays: "прослушиваний", play: "прослушивание",
  statsTitle: "Статистика прослушивания", statsDescription: "Локальная статистика этого браузера и компьютера.", localOnlyTitle: "Почему только этот компьютер?", localOnlyDescription: "YTM Pulse записывает воспроизведение на сайте YouTube Music, пока расширение запущено. Оно не может прочитать историю мобильного приложения YouTube Music или других устройств, поскольку Google не предоставляет расширениям такой доступ.", today: "Сегодня", sevenDays: "7 дней", thirtyDays: "30 дней", year: "Год", allTime: "За всё время", listeningTime: "Время прослушивания", tracksStarted: "Запущено треков", manualSkips: "Ручные пропуски", smartSkips: "Умные пропуски", topArtists: "Лучшие исполнители", topSongs: "Лучшие треки", noDataPeriod: "За этот период данных пока нет.", listeningHistory: "История прослушивания", historyDescription: "Недавние треки, записанные расширением на этом компьютере.", noHistory: "История прослушивания пока пуста.", historyCompleted: "Завершено", historyManualSkip: "Пропущено", historySmartSkip: "Умный пропуск", historyChanged: "Смена трека", historyUnknown: "Остановлено", listenedFor: "Прослушано {value}", openInYtm: "Открыть в YouTube Music", historyPageDescription: "Просматривайте и фильтруйте треки, записанные расширением.", filterDate: "Дата", filterArtist: "Фильтр по исполнителю", filterAll: "Все", filterCompleted: "Завершённые", filterSkipped: "Пропущенные", clearFilters: "Очистить фильтры", yearActivity: "Активность прослушивания", activityDescription: "Дни прослушивания за выбранный год.", less: "Меньше", more: "Больше",
  dataManagement: "Управление данными", dataManagementDescription: "Скачайте резервную копию, восстановите её или удалите локальную статистику.", exportJson: "Экспорт JSON", importJson: "Импорт JSON", clearStatistics: "Удалить статистику", clearConfirmTitle: "Удалить всю статистику?", clearConfirmDescription: "Локальная статистика будет удалена безвозвратно. Настройки Умного пропуска и Таймера сна сохранятся.", cancel: "Отмена", clear: "Удалить", clearing: "Удаление…", importSuccess: "Статистика импортирована.", importError: "Выбранный файл не является резервной копией YTM Pulse.", exportError: "Не удалось создать резервную копию.",
  smartSkipTitle: "Правила воспроизведения", smartSkipDescription: "Пропускайте нежелательных исполнителей или слова в метаданных. Правила хранятся локально.", enableSmartSkip: "Включить Умный пропуск", enableSmartSkipHelp: "Автоматически проверяет каждый новый трек.", notifications: "Показывать уведомления", notificationsHelp: "Показывает правило, вызвавшее пропуск.", artistsRules: "Правила исполнителей", artistsRulesHelp: "Один исполнитель на строку. Используется точное совпадение, включая совместные кредиты.", allowedArtistsHelp: "Разрешённые исполнители имеют приоритет над остальными правилами.", keywordRules: "Ключевые слова названия и метаданных", keywordRulesHelp: "Одна фраза на строку. Регистр не учитывается.",
  labeledAiTitle: "Явные AI-метки", labeledAiDescription: "Это не распознавание AI. Фильтр пропускает только треки, в названии или исполнителе которых есть одна из указанных ниже меток.", enableAiLabels: "Фильтровать явно помеченный AI-контент", enableAiLabelsHelp: "Используются только видимые метаданные — без базы исполнителей и выдуманного процента уверенности.", currentTrackActions: "Действия с текущим треком", currentTrackActionsHelp: "Быстро разрешите или заблокируйте текущего исполнителя.", blockArtist: "Заблокировать исполнителя", allowArtist: "Разрешить исполнителя", removeArtistRule: "Удалить правило исполнителя", noCurrentTrack: "Текущий трек не обнаружен.", saveRules: "Сохранить правила", saving: "Сохранение…", rulesSaved: "Правила сохранены", unsavedChanges: "Несохранённые изменения", skipBlockedArtist: "Заблокированный исполнитель: {value}", skipBlockedKeyword: "Заблокированное слово: {value}", skipAiLabel: "Явная AI-метка: {value}",
  sleepTimerTitle: "Таймер сна", sleepTimerDescription: "Приостанавливает воспроизведение через выбранное время.", timerInactive: "Таймер неактивен", timerInactiveHelp: "Выберите готовый вариант или задайте время.", timerActive: "Таймер активен", timerActiveHelp: "Воспроизведение остановится, когда отсчёт достигнет нуля.", cancelTimer: "Отменить таймер", presets: "Готовые варианты", customDuration: "Своя длительность", minutes: "Минуты", startTimer: "Запустить таймер", invalidMinutes: "Введите число от 1 до 1440.", minutesShort: "мин", hoursShort: "ч", secondsShort: "с",
};

const MESSAGES: Record<SupportedLocale, Record<MessageKey, string>> = { en: EN, cs: CS, ru: RU };
let preference: LocalePreference = "auto";

export function isLocalePreference(value: unknown): value is LocalePreference {
  return value === "auto" || value === "en" || value === "cs" || value === "ru";
}

export function setLocalePreference(value: LocalePreference): void {
  preference = value;
}

export function getLocalePreference(): LocalePreference { return preference; }

export function getResolvedLocale(): SupportedLocale {
  if (preference !== "auto") return preference;
  const language = navigator.language.toLowerCase();
  if (language.startsWith("cs")) return "cs";
  if (language.startsWith("ru")) return "ru";
  return "en";
}

export function t(key: MessageKey, variables: MessageVariables = {}): string {
  let message: string = MESSAGES[getResolvedLocale()][key] ?? EN[key];
  for (const [name, value] of Object.entries(variables)) {
    message = message.replaceAll(`{${name}}`, String(value));
  }
  return message;
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat(getResolvedLocale()).format(Math.round(value));
}

