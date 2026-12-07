import { createRequire } from 'node:module'
import { describe, expect, it } from 'vitest'

const require = createRequire(import.meta.url)
const appJson = require('../app.json') as {
  expo: { android: { blockedPermissions?: string[] }; name: string; slug: string }
}
const withFairMarkAndroid = require('./with-fairmark-android.js') as (config: unknown) => {
  mods: { android: { manifest: (config: unknown) => Promise<{ modResults: AndroidManifest }> } }
}

type AndroidManifest = {
  manifest: {
    application: { $: Record<string, string>; activity: { $: Record<string, string> }[]; receiver?: unknown[] }[]
  }
}

function baseManifest(): AndroidManifest {
  return {
    manifest: {
      application: [
        {
          $: { 'android:name': '.MainApplication' },
          activity: [{ $: { 'android:name': '.MainActivity' } }],
        },
      ],
    },
  }
}

async function runManifestMod() {
  const config = withFairMarkAndroid({
    name: appJson.expo.name,
    slug: appJson.expo.slug,
    android: { package: 'com.fairmark.seeker' },
  })
  const result = await config.mods.android.manifest({
    ...config,
    modResults: baseManifest(),
    modRequest: { platform: 'android', modName: 'manifest', projectRoot: __dirname, introspect: true },
  })
  return result.modResults.manifest.application[0]
}

describe('dApp Store permission policy', () => {
  it('blocks storage and overlay permissions the app never uses', () => {
    expect(appJson.expo.android.blockedPermissions).toEqual(
      expect.arrayContaining([
        'android.permission.READ_EXTERNAL_STORAGE',
        'android.permission.WRITE_EXTERNAL_STORAGE',
        'android.permission.SYSTEM_ALERT_WINDOW',
      ]),
    )
  })
})

describe('withFairMarkAndroid manifest mod', () => {
  it('leaves cleartext HTTP to the debug manifests so release builds stay HTTPS-only', async () => {
    const app = await runManifestMod()
    expect(app.$['android:usesCleartextTraffic']).toBeUndefined()
  })

  it('still registers the home-screen widget receiver', async () => {
    const app = await runManifestMod()
    expect(app.receiver).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ $: expect.objectContaining({ 'android:name': '.FairMarkWidgetProvider' }) }),
      ]),
    )
  })
})
