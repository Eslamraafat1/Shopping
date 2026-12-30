import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ExpoConfig } from 'expo/config';
import { withAndroidManifest, withInfoPlist, withMainApplication } from 'expo/config-plugins';
import { brand } from './src/config/brand.ts';

/** `development` can sit beside the store app on one phone. `preview` and `production` are the same app. */
const dev = process.env.APP_VARIANT === 'development';
const id = dev ? `${brand.bundleId}.dev` : brand.bundleId;
/** Given by `eas init`. Push messages and over-the-air fixes need it; everything else works without. */
const projectId = process.env.EAS_PROJECT_ID;
/** Firebase's file for Android notices, put here by `npm run firebase` in the website folder. It holds no secret: it ships inside every app. Without it the app works and has no push. */
const firebase = process.env.GOOGLE_SERVICES_JSON || './google-services.json', firebaseAt = firebase.startsWith('./') ? join(__dirname, firebase) : firebase, hasFirebase = existsSync(firebaseAt);
if (hasFirebase && !readFileSync(firebaseAt, 'utf8').includes(`"${id}"`)) throw new Error(`google-services.json has no Android app called ${id}. Add it in Firebase and download the file again.`);
const pages = ['/track', '/ar/track', '/en/track', '/shared', '/ar/shared', '/en/shared'];

/** Words of the permission questions live in locales/; these English ones are the fallback. */
const why = {
  camera: `${brand.name.en} uses the camera to read the code on a parcel or on another phone, and to photograph a seal or your documents when you choose to.`,
  photos: `${brand.name.en} opens the photo you choose, of a seal, a problem or a document. It sees no other photo.`,
  location: `${brand.name.en} uses your place once, when you ask, to find the station nearest to you. It is not saved or sent.`,
};

/** The development launcher asks for the local network. The store app never uses it, so it must not ask. */
const withoutDevelopmentAsks = (c: ExpoConfig): ExpoConfig => withInfoPlist(c, (x) => { if (!dev) for (const k of ['NSLocalNetworkUsageDescription', 'NSBonjourServices']) delete x.modResults[k]; return x; });

/**
 * The app opens in Arabic. Without this, Android draws the first start left to right and the app has to restart itself
 * before showing anything. Later starts keep whatever the chosen language saved (src/lib/direction.ts).
 */
const startsRightToLeft = (c: ExpoConfig): ExpoConfig => withMainApplication(c, (x) => {
  const line = '    super.onCreate()\n', add = `${line}    if (!getSharedPreferences("com.facebook.react.modules.i18nmanager.I18nUtil", MODE_PRIVATE).contains("RCTI18nUtil_forceRTL")) {
      com.facebook.react.modules.i18nmanager.I18nUtil.instance.allowRTL(this, true)
      com.facebook.react.modules.i18nmanager.I18nUtil.instance.forceRTL(this, true)
    }\n`;
  if (!x.modResults.contents.includes(line)) throw new Error('MainApplication has changed; update startsRightToLeft in app.config.ts.');
  x.modResults.contents = x.modResults.contents.replace(line, () => add);
  return x;
});

/**
 * Android 14 samples some starts with GWP-ASan. Its stack walk runs off Hermes' own stacks and kills the app
 * (seen on the phone check: opened without signal, SIGSEGV in android_unsafe_frame_pointer_chase).
 */
const withoutGwpAsan = (c: ExpoConfig): ExpoConfig => withAndroidManifest(c, (x) => {
  for (const app of x.modResults.manifest.application ?? []) (app.$ as Record<string, string>)['android:gwpAsanMode'] = 'never';
  return x;
});

const config: ExpoConfig = {
  name: dev ? `${brand.name.en} dev` : brand.name.en,
  slug: brand.appScheme,
  version: '1.0.0',
  scheme: brand.appScheme,
  platforms: ['ios', 'android', 'web'],
  orientation: 'portrait',
  userInterfaceStyle: 'automatic',
  icon: './assets/icon.png',
  locales: { ar: './locales/ar.json', en: './locales/en.json' },
  runtimeVersion: { policy: 'fingerprint' },
  updates: projectId ? { url: `https://u.expo.dev/${projectId}`, fallbackToCacheTimeout: 0 } : { enabled: false },
  ios: {
    bundleIdentifier: id,
    supportsTablet: false,
    icon: { light: './assets/icon.png', dark: './assets/icon-dark.png', tinted: './assets/icon-tinted.png' },
    associatedDomains: [`applinks:${brand.domain}`],
    config: { usesNonExemptEncryption: false },
    infoPlist: { CFBundleDevelopmentRegion: 'ar', CFBundleAllowMixedLocalizations: true, NSAppTransportSecurity: { NSAllowsArbitraryLoads: false, NSAllowsLocalNetworking: dev } },
    privacyManifests: {
      NSPrivacyTracking: false,
      NSPrivacyTrackingDomains: [],
      NSPrivacyAccessedAPITypes: [
        { NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryUserDefaults', NSPrivacyAccessedAPITypeReasons: ['CA92.1'] },
        { NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryFileTimestamp', NSPrivacyAccessedAPITypeReasons: ['C617.1', '3B52.1'] },
        { NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryDiskSpace', NSPrivacyAccessedAPITypeReasons: ['E174.1'] },
        { NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategorySystemBootTime', NSPrivacyAccessedAPITypeReasons: ['35F9.1'] },
      ],
      NSPrivacyCollectedDataTypes: ['Name', 'EmailAddress', 'PhoneNumber', 'OtherFinancialInfo', 'PhotosorVideos', 'CustomerSupport', 'OtherUserContent', 'UserID', 'DeviceID', 'OtherDataTypes'].map((kind) => ({
        NSPrivacyCollectedDataType: `NSPrivacyCollectedDataType${kind}`,
        NSPrivacyCollectedDataTypeLinked: true,
        NSPrivacyCollectedDataTypeTracking: false,
        NSPrivacyCollectedDataTypePurposes: ['NSPrivacyCollectedDataTypePurposeAppFunctionality'],
      })),
    },
  },
  android: {
    package: id,
    // Google Play refuses a number it has seen. Raise it before each upload.
    versionCode: 1,
    adaptiveIcon: { foregroundImage: './assets/adaptive-front.png', monochromeImage: './assets/adaptive-mono.png', backgroundColor: '#6a1b52' },
    predictiveBackGestureEnabled: true,
    softwareKeyboardLayoutMode: 'resize',
    allowBackup: false,
    permissions: ['CAMERA', 'ACCESS_COARSE_LOCATION', 'ACCESS_FINE_LOCATION', 'POST_NOTIFICATIONS', 'VIBRATE'],
    blockedPermissions: [
      'ACCESS_BACKGROUND_LOCATION', 'FOREGROUND_SERVICE', 'FOREGROUND_SERVICE_LOCATION', 'ACTIVITY_RECOGNITION', 'RECORD_AUDIO',
      'READ_EXTERNAL_STORAGE', 'WRITE_EXTERNAL_STORAGE', 'READ_MEDIA_IMAGES', 'READ_MEDIA_VIDEO', 'READ_MEDIA_AUDIO', 'READ_MEDIA_VISUAL_USER_SELECTED',
      'USE_BIOMETRIC', 'USE_FINGERPRINT', ...(dev ? [] : ['SYSTEM_ALERT_WINDOW']),
    ].map((p) => `android.permission.${p}`),
    intentFilters: [{ action: 'VIEW', autoVerify: true, category: ['BROWSABLE', 'DEFAULT'], data: pages.map((pathPrefix) => ({ scheme: 'https', host: brand.domain, pathPrefix })) }],
    ...(hasFirebase ? { googleServicesFile: firebase } : {}),
  },
  web: { bundler: 'metro', output: 'single', favicon: './assets/favicon.png', name: brand.name.ar, lang: 'ar', themeColor: '#6a1b52' },
  plugins: [
    'expo-router', 'expo-font', 'expo-asset', 'expo-image', 'expo-sharing', 'expo-web-browser', 'expo-system-ui', ['expo-dev-client', { addGeneratedScheme: dev }],
    // The letter without its dot. The dot lands in src/ui/splash.tsx, on the same field, at the same size.
    ['expo-splash-screen', { backgroundColor: '#6a1b52', image: './assets/splash.png', imageWidth: 168, resizeMode: 'contain' }],
    ['expo-status-bar', { style: 'auto' }],
    ['expo-localization', { supportsRTL: true, supportedLocales: { ios: ['ar', 'en'], android: ['ar', 'en'] } }],
    ['expo-secure-store', { configureAndroidBackup: true, faceIDPermission: false }],
    ['expo-camera', { cameraPermission: why.camera, microphonePermission: false, recordAudioAndroid: false, barcodeScannerEnabled: true }],
    ['expo-image-picker', { photosPermission: why.photos, cameraPermission: why.camera, microphonePermission: false }],
    ['expo-location', { locationWhenInUsePermission: why.location, locationAlwaysPermission: false, locationAlwaysAndWhenInUsePermission: false, motionUsagePermission: false, locationFullAccuracyPermission: false, isIosBackgroundLocationEnabled: false, isAndroidBackgroundLocationEnabled: false, isAndroidForegroundServiceEnabled: false }],
    ['expo-notifications', { icon: './assets/notification.png', color: '#6a1b52', defaultChannel: 'default', mode: dev ? 'development' : 'production', enableBackgroundRemoteNotifications: false }],
    ['expo-build-properties', { android: { targetSdkVersion: 36, enableMinifyInReleaseBuilds: true, enableShrinkResourcesInReleaseBuilds: true, usesCleartextTraffic: dev } }],
  ],
  experiments: { typedRoutes: false, reactCompiler: true },
  extra: { ...(projectId ? { eas: { projectId } } : {}) },
  ...(process.env.EXPO_OWNER ? { owner: process.env.EXPO_OWNER } : {}),
};
export default withoutGwpAsan(startsRightToLeft(withoutDevelopmentAsks(config)));
