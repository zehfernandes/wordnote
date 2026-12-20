import ExpoModulesCore

// iCloud key-value storage: no login, no container, follows the device's
// Apple ID. All notebooks live in one JSON value merged in JS (lib/sync.js).
// ponytail: KVS caps at 1 MB per app; move to an iCloud Documents file if
// notebooks ever outgrow that.
public class CloudStoreModule: Module {
  private let store = NSUbiquitousKeyValueStore.default
  private let key = "wordnote"
  private var observer: NSObjectProtocol?

  public func definition() -> ModuleDefinition {
    Name("CloudStore")
    Events("onChange")

    OnCreate { self.store.synchronize() }

    // Signed in to iCloud on this device?
    Function("isAvailable") { FileManager.default.ubiquityIdentityToken != nil }

    AsyncFunction("read") { () -> String? in
      self.store.string(forKey: self.key)
    }

    AsyncFunction("write") { (value: String) in
      self.store.set(value, forKey: self.key)
      self.store.synchronize()
    }

    OnStartObserving {
      self.observer = NotificationCenter.default.addObserver(
        forName: NSUbiquitousKeyValueStore.didChangeExternallyNotification,
        object: self.store, queue: .main
      ) { [weak self] _ in self?.sendEvent("onChange") }
    }

    OnStopObserving {
      if let o = self.observer { NotificationCenter.default.removeObserver(o) }
      self.observer = nil
    }
  }
}
