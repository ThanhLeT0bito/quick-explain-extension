export interface Language {
  code: string;
  /** Name used in AI prompts. */
  name: string;
  nativeName: string;
  /** Code for Chrome's Translator API; missing when Chrome does not offer the language. */
  chrome?: string;
}

export const LANGUAGES: readonly Language[] = [
  { code: "vi", name: "Vietnamese", nativeName: "Tiếng Việt", chrome: "vi" },
  { code: "zh-Hans", name: "Simplified Chinese", nativeName: "简体中文", chrome: "zh" },
  { code: "zh-Hant", name: "Traditional Chinese", nativeName: "繁體中文", chrome: "zh-Hant" },
  { code: "ko", name: "Korean", nativeName: "한국어", chrome: "ko" },
  { code: "ja", name: "Japanese", nativeName: "日本語", chrome: "ja" },
  { code: "th", name: "Thai", nativeName: "ไทย", chrome: "th" },
  { code: "id", name: "Indonesian", nativeName: "Bahasa Indonesia", chrome: "id" },
  { code: "hi", name: "Hindi", nativeName: "हिन्दी", chrome: "hi" },
  { code: "ne", name: "Nepali", nativeName: "नेपाली" },
  { code: "es", name: "Spanish", nativeName: "Español", chrome: "es" },
  { code: "pt", name: "Portuguese", nativeName: "Português", chrome: "pt" },
  { code: "fr", name: "French", nativeName: "Français", chrome: "fr" },
  { code: "ru", name: "Russian", nativeName: "Русский", chrome: "ru" },
];

export const findLanguage = (code: unknown): Language =>
  LANGUAGES.find((language) => language.code === code) ?? LANGUAGES[0]!;
