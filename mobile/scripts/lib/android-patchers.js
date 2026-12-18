/**
 * Pure, idempotent patchers for Android native files.
 * Each patcher returns `{ content, changed }`.
 */

const INTENT_FILTERS_SNIPPET = `
            <!-- Intent Filter para Deep Linking Custom Scheme (habits://) -->
            <intent-filter android:autoVerify="true">
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="habits" />
            </intent-filter>

            <!-- Intent Filter para Android App Links (HTTPS) -->
            <intent-filter android:autoVerify="true">
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="http" />
                <data android:scheme="https" />
                <data android:host="habits.davidfreitas.dev.br" android:pathPrefix="/verify-email" />
            </intent-filter>`;

export function patchAndroidManifest(manifestContent) {
  if (manifestContent.includes('android:scheme="habits"')) {
    return { content: manifestContent, changed: false };
  }

  const targetPattern = /<activity[\s\S]*?\.MainActivity[\s\S]*?>[\s\S]*?<\/intent-filter>/;
  if (!targetPattern.test(manifestContent)) {
    throw new Error('MainActivity não encontrada no AndroidManifest.xml');
  }

  const next = manifestContent.replace(targetPattern, (match) => `${match}\n${INTENT_FILTERS_SNIPPET}`);
  return { content: next, changed: next !== manifestContent };
}

export function patchAndroidStyles(stylesContent) {
  const launchStylePattern = /<style name="AppTheme\.NoActionBarLaunch"[\s\S]*?<\/style>/;
  const customLaunchStyle = `<style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="windowSplashScreenBackground">#C6FF34</item>
        <item name="windowSplashScreenAnimatedIcon">@drawable/ic_splash_logo</item>
        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>
    </style>`;

  if (
    stylesContent.includes('windowSplashScreenBackground') &&
    stylesContent.includes('@drawable/ic_splash_logo') &&
    stylesContent.includes('<item name="windowActionBar">false</item>\n        <item name="windowNoTitle">true</item>\n        <item name="windowSplashScreenBackground">')
  ) {
    return { content: stylesContent, changed: false };
  }

  if (!launchStylePattern.test(stylesContent)) {
    throw new Error('Estilo AppTheme.NoActionBarLaunch não encontrado no styles.xml');
  }

  const next = stylesContent.replace(launchStylePattern, customLaunchStyle);
  return { content: next, changed: next !== stylesContent };
}

export function patchAndroidGradle(gradleContent, versionName) {
  const safeVersion = versionName || '0.0.1';
  const [major = 0, minor = 0, patch = 1] = safeVersion.split('.').map((n) => parseInt(n, 10) || 0);
  const computedVersionCode = major * 10000 + minor * 100 + patch;

  let next = gradleContent;

  const versionCodeMatch = next.match(/versionCode\s+(\d+)/);
  const currentVersionCode = versionCodeMatch ? parseInt(versionCodeMatch[1], 10) : 1;
  const targetVersionCode = Math.max(currentVersionCode, computedVersionCode);

  next = next.replace(/versionCode\s+\d+/, `versionCode ${targetVersionCode}`);
  next = next.replace(/versionName\s+"[^"]+"/, `versionName "${safeVersion}"`);

  const releaseBlockPattern = /buildTypes\s*\{\s*release\s*\{[\s\S]*?\}\s*\}/;
  const optimizedReleaseBlock = `buildTypes {
        release {
            minifyEnabled true
            shrinkResources true
            proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'), 'proguard-rules.pro'
            ndk {
                debugSymbolLevel 'FULL'
            }
        }
    }`;

  if (
    !next.includes('minifyEnabled true') ||
    !next.includes('shrinkResources true') ||
    !next.includes('proguard-android-optimize.txt')
  ) {
    if (releaseBlockPattern.test(next)) {
      next = next.replace(releaseBlockPattern, optimizedReleaseBlock);
    }
  }

  if (!next.includes('androidx.activity:activity:')) {
    next = next.replace(
      'implementation "androidx.appcompat:appcompat:$androidxAppCompatVersion"',
      'implementation "androidx.activity:activity:$androidxActivityVersion"\n    implementation "androidx.appcompat:appcompat:$androidxAppCompatVersion"',
    );
  }

  if (!next.includes('module: \'androidbrowserhelper\'')) {
    const excludeBlock = '\nconfigurations.configureEach {\n    exclude group: \'com.google.androidbrowserhelper\', module: \'androidbrowserhelper\'\n}\n';
    next = next.replace(/\n([ \t]*)repositories\s*\{/, `${excludeBlock}\n$1repositories {`);
  }

  return { content: next, changed: next !== gradleContent, targetVersionCode };
}
