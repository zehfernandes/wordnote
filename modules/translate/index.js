import { requireOptionalNativeModule } from "expo";

// iOS 18+ only (Apple Translation framework). Null on Android and older iOS.
const Translate = requireOptionalNativeModule("Translate");

export const isTranslationAvailable = !!Translate?.isAvailable;

// "installed" | "supported" (needs a download) | "unsupported"
export const translationStatus = (from, to) => Translate.status(from, to);

export const translate = (text, from, to) => Translate.translate(text, from, to);
