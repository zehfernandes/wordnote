import ExpoModulesCore

public class TranslateModule: Module {
  public func definition() -> ModuleDefinition {
    Name("Translate")

    Constant("isAvailable") { () -> Bool in
      if #available(iOS 18.0, *) { return true }
      return false
    }

    // Every language Apple Translation supports on this device
    AsyncFunction("languages") { () async -> [String] in
      guard #available(iOS 18.0, *) else { return [] }
      return await Translator.languages()
    }

    // Language name in the device language, e.g. "es" -> "Spanish"
    Function("displayName") { (code: String) -> String in
      Locale.current.localizedString(forLanguageCode: code) ?? code
    }

    AsyncFunction("status") { (from: String, to: String) async -> String in
      guard #available(iOS 18.0, *) else { return "unsupported" }
      return await Translator.status(from: from, to: to)
    }

    AsyncFunction("translate") { (text: String, from: String, to: String) async throws -> String in
      guard #available(iOS 18.0, *) else { throw TranslatorError.noWindow }
      return try await Translator.translate(text, from: from, to: to)
    }
  }
}
