package app.cartequestion.son

import android.media.AudioAttributes
import android.media.SoundPool
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** Petits sons chargés en mémoire une fois pour toutes : lecture immédiate, sans bloquer l'affichage. */
class SonModule : Module() {
  private var pool: SoundPool? = null
  private val ids = HashMap<String, Int>()

  override fun definition() = ModuleDefinition {
    Name("Son")

    OnCreate {
      val context = appContext.reactContext ?: return@OnCreate
      val p = SoundPool.Builder().setMaxStreams(4).setAudioAttributes(
        AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_GAME).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build()
      ).build()
      ids["tap"] = p.load(context, R.raw.tap, 1)
      ids["good"] = p.load(context, R.raw.good, 1)
      ids["bad"] = p.load(context, R.raw.bad, 1)
      ids["tick"] = p.load(context, R.raw.tick, 1)
      ids["end"] = p.load(context, R.raw.end, 1)
      pool = p
    }

    Function("play") { name: String ->
      ids[name]?.let { pool?.play(it, 1f, 1f, 1, 0, 1f) }
      Unit
    }

    OnDestroy {
      pool?.release()
      pool = null
    }
  }
}
