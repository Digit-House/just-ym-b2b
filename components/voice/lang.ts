import type { VoiceLang } from "@/lib/voice/types";

export const LANG_NAME: Record<VoiceLang, string> = { en: "English", my: "Burmese" };

/** Myanmar fields are named "..._mm"; every other text field is English. */
export const voiceLangOf = (name: string): VoiceLang => (name.endsWith("_mm") ? "my" : "en");
