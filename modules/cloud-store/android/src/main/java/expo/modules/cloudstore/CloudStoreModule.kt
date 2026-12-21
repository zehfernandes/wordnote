package expo.modules.cloudstore

import android.app.Activity
import com.google.android.gms.auth.api.identity.AuthorizationRequest
import com.google.android.gms.auth.api.identity.Identity
import com.google.android.gms.common.api.Scope
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

// Hands JS an OAuth token for the Drive app data folder (the Drive calls
// themselves are plain REST in lib/cloud.js). Google matches the app by
// package name + signing SHA-1 registered in Google Cloud: no client id here.
class CloudStoreModule : Module() {
  private val scope = Scope("https://www.googleapis.com/auth/drive.appdata")
  private val requestCode = 7311
  private var pending: Promise? = null

  override fun definition() = ModuleDefinition {
    Name("CloudStore")

    // interactive = false: resolve null instead of showing the account picker
    AsyncFunction("getToken") { interactive: Boolean, promise: Promise ->
      val activity = appContext.currentActivity
        ?: return@AsyncFunction promise.reject(CodedException("No activity"))
      val request = AuthorizationRequest.builder().setRequestedScopes(listOf(scope)).build()
      Identity.getAuthorizationClient(activity).authorize(request)
        .addOnSuccessListener { result ->
          when {
            !result.hasResolution() -> promise.resolve(result.accessToken)
            !interactive -> promise.resolve(null)
            else -> {
              pending = promise
              activity.startIntentSenderForResult(
                result.pendingIntent!!.intentSender, requestCode, null, 0, 0, 0
              )
            }
          }
        }
        .addOnFailureListener { promise.reject(CodedException(it)) }
    }

    OnActivityResult { activity: Activity, payload ->
      if (payload.requestCode != requestCode) return@OnActivityResult
      val promise = pending ?: return@OnActivityResult
      pending = null
      try {
        val result = Identity.getAuthorizationClient(activity)
          .getAuthorizationResultFromIntent(payload.data)
        promise.resolve(result.accessToken)
      } catch (e: Exception) {
        promise.resolve(null) // cancelled or denied
      }
    }
  }
}
