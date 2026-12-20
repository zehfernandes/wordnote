import { requireOptionalNativeModule } from "expo";

// iOS 18+ (Apple Translation) and Android (ML Kit). Null elsewhere.
const Translate = requireOptionalNativeModule("Translate");

export const isTranslationAvailable = !!Translate?.isAvailable;

// "installed" | "supported" (needs a download) | "unsupported"
export const translationStatus = (from, to) => Translate.status(from, to);

export const translate = (text, from, to) => Translate.translate(text, from, to);

// Codes the device can translate into: ["es", "fr", ...]
export const translationLanguages = () => Translate.languages();

// "es" -> "Spanish", in the device language
export const languageName = (code) => Translate.displayName(code);
