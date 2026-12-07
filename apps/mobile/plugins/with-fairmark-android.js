const fs = require('node:fs')
const path = require('node:path')
const {
  withAndroidManifest,
  withAppBuildGradle,
  withDangerousMod,
  withGradleProperties,
  withMainActivity,
} = require('@expo/config-plugins')

const WIDGET_LAYOUT_XML = `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/fairmark_widget_root"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:background="#0D1117"
    android:orientation="vertical"
    android:padding="14dp">

    <LinearLayout
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:orientation="horizontal"
        android:gravity="center_vertical">

        <TextView
            android:id="@+id/widget_brand"
            android:layout_width="0dp"
            android:layout_height="wrap_content"
            android:layout_weight="1"
            android:text="FAIRMARK · SOLANA RWAs"
            android:textColor="#10B981"
            android:textSize="11sp"
            android:textStyle="bold" />

        <TextView
            android:id="@+id/widget_session"
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:text="24/7 LIVE"
            android:textColor="#F59E0B"
            android:textSize="10sp"
            android:textStyle="bold" />
    </LinearLayout>

    <TextView
        android:id="@+id/widget_row_1"
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:layout_marginTop="8dp"
        android:fontFamily="monospace"
        android:text="NVDA  Loading consensus..."
        android:textColor="#F8FAFC"
        android:textSize="13sp"
        android:textStyle="bold" />

    <TextView
        android:id="@+id/widget_row_2"
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:layout_marginTop="4dp"
        android:fontFamily="monospace"
        android:text="TSLA  Tap to compare mints"
        android:textColor="#CBD5E1"
        android:textSize="12sp" />

    <TextView
        android:id="@+id/widget_row_3"
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:layout_marginTop="4dp"
        android:fontFamily="monospace"
        android:text="GOLD  Tap to compare mints"
        android:textColor="#CBD5E1"
        android:textSize="12sp" />

    <TextView
        android:id="@+id/widget_footer"
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:layout_marginTop="8dp"
        android:text="Data by Coingecko API · Tap to swap best mint"
        android:textColor="#64748B"
        android:textSize="9sp" />
</LinearLayout>
`

const WIDGET_INFO_XML = `<?xml version="1.0" encoding="utf-8"?>
<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
    android:initialLayout="@layout/fairmark_widget"
    android:minWidth="250dp"
    android:minHeight="110dp"
    android:resizeMode="horizontal|vertical"
    android:targetCellWidth="4"
    android:targetCellHeight="2"
    android:updatePeriodMillis="1800000"
    android:widgetCategory="home_screen" />
`

function buildWidgetKotlin(pkg) {
  return `package ${pkg}

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.widget.RemoteViews
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors

class FairMarkWidgetProvider : AppWidgetProvider() {
    override fun onUpdate(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray
    ) {
        val executor = Executors.newSingleThreadExecutor()
        for (appWidgetId in appWidgetIds) {
            executor.execute {
                updateWidget(context, appWidgetManager, appWidgetId)
            }
        }
    }

    private fun updateWidget(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetId: Int
    ) {
        val views = RemoteViews(context.packageName, R.layout.fairmark_widget)
        val openIntent = Intent(Intent.ACTION_VIEW, Uri.parse("fairmark://rwa/nvidia")).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val pending = PendingIntent.getActivity(
            context,
            0,
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        views.setOnClickPendingIntent(R.id.fairmark_widget_root, pending)

        try {
            val prefs = context.getSharedPreferences("fairmark_prefs", Context.MODE_PRIVATE)
            val baseUrl = prefs.getString("api_url", "https://fairmark.chainsona.dev") ?: "https://fairmark.chainsona.dev"
            val conn = (URL("\$baseUrl/api/widget/summary").openConnection() as HttpURLConnection).apply {
                connectTimeout = 8000
                readTimeout = 8000
            }
            if (conn.responseCode == 200) {
                val body = conn.inputStream.bufferedReader().readText()
                val json = JSONObject(body)
                val session = json.optJSONObject("session")?.optString("label") ?: "24/7 LIVE"
                views.setTextViewText(R.id.widget_session, session.uppercase())
                val items = json.optJSONArray("items")
                val rowIds = intArrayOf(R.id.widget_row_1, R.id.widget_row_2, R.id.widget_row_3)
                if (items != null) {
                    for (i in 0 until minOf(items.length(), rowIds.size)) {
                        val item = items.getJSONObject(i)
                        val sym = item.optString("symbol", "?")
                        val mark = item.optDouble("consensusMarkUsd", 0.0)
                        val mintSym = item.optString("bestMintSymbol", sym)
                        val bps = item.optDouble("bestMintBps", Double.NaN)
                        val bpsText = if (bps.isNaN()) "live" else String.format("%+.0f bps", bps)
                        views.setTextViewText(
                            rowIds[i],
                            String.format("%-5s \$%.2f  -> %s (%s)", sym, mark, mintSym, bpsText)
                        )
                    }
                }
            }
            conn.disconnect()
        } catch (_: Exception) {
            // Keep default tap-to-open state when proxy unreachable
        }

        appWidgetManager.updateAppWidget(appWidgetId, views)
    }
}
`
}

function withFairMarkAndroid(config) {
  const pkg = config.android?.package || 'com.fairmark.seeker'

  // 1. Add ACTION_SEND (Share Sheet), ACTION_PROCESS_TEXT, and AppWidget receiver to AndroidManifest.xml
  config = withAndroidManifest(config, (mod) => {
    const manifest = mod.modResults.manifest
    const app = manifest.application?.[0]
    if (!app) return mod

    const mainActivity = app.activity?.find((a) => a.$['android:name'] === '.MainActivity')
    if (mainActivity) {
      mainActivity['intent-filter'] = mainActivity['intent-filter'] || []
      const hasSend = mainActivity['intent-filter'].some((f) =>
        f.action?.some((a) => a.$['android:name'] === 'android.intent.action.SEND'),
      )
      if (!hasSend) {
        mainActivity['intent-filter'].push({
          action: [{ $: { 'android:name': 'android.intent.action.SEND' } }],
          category: [{ $: { 'android:name': 'android.intent.category.DEFAULT' } }],
          data: [{ $: { 'android:mimeType': 'text/plain' } }],
        })
      }
      const hasProcessText = mainActivity['intent-filter'].some((f) =>
        f.action?.some((a) => a.$['android:name'] === 'android.intent.action.PROCESS_TEXT'),
      )
      if (!hasProcessText) {
        mainActivity['intent-filter'].push({
          action: [{ $: { 'android:name': 'android.intent.action.PROCESS_TEXT' } }],
          category: [{ $: { 'android:name': 'android.intent.category.DEFAULT' } }],
          data: [{ $: { 'android:mimeType': 'text/plain' } }],
        })
      }
    }

    // Cleartext HTTP (local USB adb-reverse proxy testing) stays debug-only: Expo's
    // src/debug and src/debugOptimized manifests already set usesCleartextTraffic=true,
    // so release builds ship HTTPS-only for dApp Store review.

    app.receiver = app.receiver || []
    const hasWidget = app.receiver.some((r) => r.$['android:name'] === '.FairMarkWidgetProvider')
    if (!hasWidget) {
      app.receiver.push({
        $: {
          'android:name': '.FairMarkWidgetProvider',
          'android:exported': 'true',
          'android:label': 'FairMark Live Spreads',
        },
        'intent-filter': [
          {
            action: [{ $: { 'android:name': 'android.appwidget.action.APPWIDGET_UPDATE' } }],
          },
        ],
        'meta-data': [
          {
            $: {
              'android:name': 'android.appwidget.provider',
              'android:resource': '@xml/fairmark_widget_info',
            },
          },
        ],
      })
    }

    return mod
  })

  // 2. Write widget Kotlin provider, XML layout, and widget provider info
  config = withDangerousMod(config, [
    'android',
    async (mod) => {
      const root = mod.modRequest.platformProjectRoot
      const pkgPath = path.join(root, 'app/src/main/java', ...pkg.split('.'))
      const layoutDir = path.join(root, 'app/src/main/res/layout')
      const xmlDir = path.join(root, 'app/src/main/res/xml')

      fs.mkdirSync(pkgPath, { recursive: true })
      fs.mkdirSync(layoutDir, { recursive: true })
      fs.mkdirSync(xmlDir, { recursive: true })

      fs.writeFileSync(path.join(pkgPath, 'FairMarkWidgetProvider.kt'), buildWidgetKotlin(pkg))
      fs.writeFileSync(path.join(layoutDir, 'fairmark_widget.xml'), WIDGET_LAYOUT_XML)
      fs.writeFileSync(path.join(xmlDir, 'fairmark_widget_info.xml'), WIDGET_INFO_XML)

      const proguardPath = path.join(root, 'app/proguard-rules.pro')
      const keepRule = `-keep class ${pkg}.** { *; }`
      if (fs.existsSync(proguardPath)) {
        const cur = fs.readFileSync(proguardPath, 'utf8')
        if (!cur.includes(keepRule)) {
          fs.writeFileSync(proguardPath, `${cur.trimEnd()}\n${keepRule}\n`)
        }
      }

      // Wire native Android 12+ bottom CoinGecko branding image so there is one unified OS splash screen
      const brandingSrc = path.join(mod.modRequest.projectRoot, 'assets/images/splash-branding.png')
      if (fs.existsSync(brandingSrc)) {
        for (const bucket of [
          'drawable-mdpi',
          'drawable-hdpi',
          'drawable-xhdpi',
          'drawable-xxhdpi',
          'drawable-xxxhdpi',
        ]) {
          const dir = path.join(root, 'app/src/main/res', bucket)
          fs.mkdirSync(dir, { recursive: true })
          fs.copyFileSync(brandingSrc, path.join(dir, 'splashscreen_branding.png'))
        }
        const stylesPath = path.join(root, 'app/src/main/res/values/styles.xml')
        if (fs.existsSync(stylesPath)) {
          const stylesXml = fs.readFileSync(stylesPath, 'utf8')
          if (!stylesXml.includes('windowSplashScreenBrandingImage')) {
            fs.writeFileSync(
              stylesPath,
              stylesXml.replace(
                '<item name="windowSplashScreenAnimatedIcon">@drawable/splashscreen_logo</item>',
                '<item name="windowSplashScreenAnimatedIcon">@drawable/splashscreen_logo</item>\n    <item name="android:windowSplashScreenBrandingImage" tools:targetApi="s">@drawable/splashscreen_branding</item>',
              ),
            )
          }
        }
      }
      return mod
    },
  ])

  // 3. Patch MainActivity.kt to convert ACTION_SEND / ACTION_PROCESS_TEXT into fairmark://resolve?text=...
  config = withMainActivity(config, (mod) => {
    let contents = mod.modResults.contents
    if (!contents.includes('handleFairMarkShareIntent')) {
      if (!contents.includes('import android.content.Intent')) {
        contents = contents.replace(
          'import android.os.Bundle',
          'import android.content.Intent\nimport android.net.Uri\nimport android.os.Bundle',
        )
      }
      const helper = `
  private fun handleFairMarkShareIntent(incoming: Intent?) {
    if (incoming == null) return
    val sharedText = when (incoming.action) {
      Intent.ACTION_SEND -> incoming.getStringExtra(Intent.EXTRA_TEXT)
      Intent.ACTION_PROCESS_TEXT -> incoming.getCharSequenceExtra(Intent.EXTRA_PROCESS_TEXT)?.toString()
      else -> null
    }
    if (!sharedText.isNullOrBlank()) {
      val deepLink = Uri.parse("fairmark://resolve?text=" + Uri.encode(sharedText.trim()))
      incoming.action = Intent.ACTION_VIEW
      incoming.data = deepLink
      setIntent(incoming)
    }
  }

  override fun onNewIntent(intent: Intent) {
    handleFairMarkShareIntent(intent)
    super.onNewIntent(intent)
  }
`
      contents = contents.replace('super.onCreate(null)', 'handleFairMarkShareIntent(intent)\n    super.onCreate(null)')
      contents = contents.replace(/\}\s*$/, `${helper}\n}\n`)
      mod.modResults.contents = contents
    }
    return mod
  })

  // 4. Target arm64-v8a (Solana Seeker) with R8 minify + resource shrinking for compact release APKs
  config = withGradleProperties(config, (mod) => {
    const overrides = {
      reactNativeArchitectures: 'arm64-v8a',
      'android.enableMinifyInReleaseBuilds': 'true',
      'android.enableShrinkResourcesInReleaseBuilds': 'true',
    }
    for (const [key, value] of Object.entries(overrides)) {
      const existing = mod.modResults.find((item) => item.type === 'property' && item.key === key)
      if (existing) existing.value = value
      else mod.modResults.push({ type: 'property', key, value })
    }
    return mod
  })

  // 5. Wire production release keystore loading (env / ~/.keys/fairmark/keystore.properties) when present
  config = withAppBuildGradle(config, (mod) => {
    const src = mod.modResults.contents
    if (src.includes('releaseKeystoreProps')) return mod
    const releaseSigningBlock = `    def releaseKeystoreProps = new Properties()
    def propsCandidates = [
        System.getenv('FAIRMARK_KEYSTORE_PROPS') ? new File(System.getenv('FAIRMARK_KEYSTORE_PROPS')) : null,
        rootProject.file('keystore.properties'),
        new File(System.getProperty('user.home'), '.keys/fairmark/keystore.properties')
    ].findAll { it != null && it.exists() }
    def hasReleaseKeystore = !propsCandidates.isEmpty()
    if (hasReleaseKeystore) {
        propsCandidates[0].withInputStream { releaseKeystoreProps.load(it) }
    }
    signingConfigs {`
    mod.modResults.contents = src
      .replace('    signingConfigs {', releaseSigningBlock)
      .replace(
        "            keyPassword 'android'\n        }\n    }",
        "            keyPassword 'android'\n        }\n        release {\n            if (hasReleaseKeystore) {\n                storeFile file(releaseKeystoreProps.getProperty('storeFile'))\n                storePassword releaseKeystoreProps.getProperty('storePassword')\n                keyAlias releaseKeystoreProps.getProperty('keyAlias')\n                keyPassword releaseKeystoreProps.getProperty('keyPassword')\n                enableV2Signing true\n                enableV3Signing true\n            }\n        }\n    }",
      )
      .replace(
        '            signingConfig signingConfigs.debug\n            def enableShrinkResources',
        '            signingConfig hasReleaseKeystore ? signingConfigs.release : signingConfigs.debug\n            def enableShrinkResources',
      )
    return mod
  })

  return config
}

module.exports = withFairMarkAndroid
