interface TranslatorPair {
  sourceLanguage: string;
  targetLanguage: string;
}

declare class Translator {
  static availability(pair: TranslatorPair): Promise<"unavailable" | "downloadable" | "downloading" | "available">;
  static create(
    options: TranslatorPair & { monitor?: (monitor: EventTarget) => void; signal?: AbortSignal },
  ): Promise<Translator>;
  translate(text: string): Promise<string>;
  destroy(): void;
}
