import SwiftUI
import Translation
import UIKit

// Apple only hands out a download-capable TranslationSession through SwiftUI's
// `.translationTask`, so each call mounts an invisible view that runs the task
// and removes itself. Works from iOS 18 and shows the system download sheet
// when a language is missing.
@available(iOS 18.0, *)
enum Translator {
  /// Language codes ("es", "zh"...), deduped: Apple lists regional variants
  static func languages() async -> [String] {
    let codes = await LanguageAvailability().supportedLanguages
      .compactMap { $0.languageCode?.identifier }
    return Array(Set(codes))
  }

  /// "installed" | "supported" (needs download) | "unsupported"
  static func status(from: String, to: String) async -> String {
    let s = await LanguageAvailability().status(
      from: Locale.Language(identifier: from),
      to: Locale.Language(identifier: to)
    )
    switch s {
    case .installed: return "installed"
    case .supported: return "supported"
    default: return "unsupported"
    }
  }

  @MainActor
  static func translate(_ text: String, from: String, to: String) async throws -> String {
    try await withCheckedThrowingContinuation { continuation in
      guard let root = UIApplication.shared.connectedScenes
        .compactMap({ ($0 as? UIWindowScene)?.keyWindow?.rootViewController })
        .first
      else {
        continuation.resume(throwing: TranslatorError.noWindow)
        return
      }

      var host: UIHostingController<TaskView>?
      var finished = false
      let view = TaskView(
        configuration: .init(
          source: Locale.Language(identifier: from),
          target: Locale.Language(identifier: to)
        )
      ) { session in
        guard !finished else { return }
        finished = true
        do {
          let response = try await session.translate(text)
          continuation.resume(returning: response.targetText)
        } catch {
          continuation.resume(throwing: error)
        }
        host?.willMove(toParent: nil)
        host?.view.removeFromSuperview()
        host?.removeFromParent()
      }

      let hosting = UIHostingController(rootView: view)
      hosting.view.frame = CGRect(x: 0, y: 0, width: 1, height: 1)
      hosting.view.isUserInteractionEnabled = false
      hosting.view.backgroundColor = .clear
      root.addChild(hosting)
      root.view.addSubview(hosting.view)
      hosting.didMove(toParent: root)
      host = hosting
    }
  }

  struct TaskView: View {
    let configuration: TranslationSession.Configuration
    let action: (TranslationSession) async -> Void

    var body: some View {
      Color.clear.translationTask(configuration, action: action)
    }
  }
}

enum TranslatorError: Error {
  case noWindow
}
