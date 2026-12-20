package expo.modules.translate

import com.google.mlkit.common.model.DownloadConditions
import com.google.mlkit.common.model.RemoteModelManager
import com.google.mlkit.nl.translate.TranslateLanguage
import com.google.mlkit.nl.translate.TranslateRemoteModel
import com.google.mlkit.nl.translate.Translation
import com.google.mlkit.nl.translate.TranslatorOptions
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.util.Locale

// Offline translation with Google ML Kit. Same contract as the iOS module:
// status -> "installed" | "supported" | "unsupported"; translate downloads the
// language models if needed (the JS side only calls it after the user asks).
class TranslateModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("Translate")

    Constant("isAvailable") { true }

    // Every language ML Kit can translate offline
    AsyncFunction("languages") { -> TranslateLanguage.getAllLanguages() }

    // Language name in the device language, e.g. "es" -> "Spanish"
    Function("displayName") { code: String ->
      Locale.forLanguageTag(code).getDisplayLanguage(Locale.getDefault())
    }

    AsyncFunction("status") { from: String, to: String, promise: Promise ->
      val src = TranslateLanguage.fromLanguageTag(from)
      val dst = TranslateLanguage.fromLanguageTag(to)
      if (src == null || dst == null) {
        promise.resolve("unsupported")
        return@AsyncFunction
      }
      RemoteModelManager.getInstance()
        .getDownloadedModels(TranslateRemoteModel::class.java)
        .addOnSuccessListener { models ->
          val have = models.map { it.language }.toSet()
          promise.resolve(if (src in have && dst in have) "installed" else "supported")
        }
        .addOnFailureListener { promise.reject(CodedException(it)) }
    }

    AsyncFunction("translate") { text: String, from: String, to: String, promise: Promise ->
      val src = TranslateLanguage.fromLanguageTag(from)
      val dst = TranslateLanguage.fromLanguageTag(to)
      if (src == null || dst == null) {
        promise.reject(CodedException("Unsupported language pair $from>$to"))
        return@AsyncFunction
      }
      val translator = Translation.getClient(
        TranslatorOptions.Builder().setSourceLanguage(src).setTargetLanguage(dst).build()
      )
      translator.downloadModelIfNeeded(DownloadConditions.Builder().build())
        .onSuccessTask { translator.translate(text) }
        .addOnSuccessListener { promise.resolve(it) }
        .addOnFailureListener { promise.reject(CodedException(it)) }
        .addOnCompleteListener { translator.close() }
    }
  }
}
