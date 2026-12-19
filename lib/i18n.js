import * as Localization from "expo-localization";
import i18n from "i18n-js";

// Languages
import en from "../lang/en.json";
import pt from "../lang/pt.json";

// Configuring translations.
i18n.fallbacks = true;
i18n.translations = { en, pt };
i18n.defaultLocale = "en";
i18n.locale = Localization.getLocales()[0]?.languageTag ?? "en";

// Exports translations lib.
export default i18n;
