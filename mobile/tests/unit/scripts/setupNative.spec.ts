import { describe, expect, it } from 'vitest';
import {
  patchAndroidGradle,
  patchAndroidManifest,
  patchAndroidStyles,
} from '../../../scripts/lib/android-patchers.js';
import { patchIosInfoPlist } from '../../../scripts/lib/ios-patchers.js';

describe('native setup patchers', () => {
  it('patches AndroidManifest.xml with deep links and is idempotent', () => {
    const raw = `
      <manifest>
        <application>
          <activity android:name=".MainActivity">
            <intent-filter>
              <action android:name="android.intent.action.MAIN" />
            </intent-filter>
          </activity>
        </application>
      </manifest>
    `;

    const first = patchAndroidManifest(raw);
    expect(first.changed).toBe(true);
    expect(first.content).toContain('android:scheme="habits"');
    expect(first.content).toContain('habits.davidfreitas.dev.br');

    const second = patchAndroidManifest(first.content);
    expect(second.changed).toBe(false);
  });

  it('patches Android styles.xml with Android 12+ SplashScreen and is idempotent', () => {
    const raw = `
      <resources>
        <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
          <item name="android:background">@drawable/splash</item>
        </style>
      </resources>
    `;

    const first = patchAndroidStyles(raw);
    expect(first.changed).toBe(true);
    expect(first.content).toContain('@drawable/ic_splash_logo');

    const second = patchAndroidStyles(first.content);
    expect(second.changed).toBe(false);
  });

  it('patches android/app/build.gradle with version, R8 and exclusions idempotently', () => {
    const raw = `
      android {
        defaultConfig {
          versionCode 1
          versionName "0.0.1"
        }
        buildTypes {
          release {
            minifyEnabled false
          }
        }
      }
      repositories {
      }
      dependencies {
        implementation "androidx.appcompat:appcompat:$androidxAppCompatVersion"
      }
    `;

    const first = patchAndroidGradle(raw, '0.0.21');
    expect(first.changed).toBe(true);
    expect(first.content).toContain('versionCode 21');
    expect(first.content).toContain('versionName "0.0.21"');
    expect(first.content).toContain('minifyEnabled true');
    expect(first.content).toContain('androidx.activity:activity:');
    expect(first.content).toContain('androidbrowserhelper');

    const second = patchAndroidGradle(first.content, '0.0.21');
    expect(second.changed).toBe(false);
  });

  it('patches iOS Info.plist with habits URL scheme and is idempotent', () => {
    const raw = `<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0">
<dict>
\t<key>CFBundleName</key>
\t<string>Habitus</string>
</dict>
</plist>`;

    const first = patchIosInfoPlist(raw);
    expect(first.changed).toBe(true);
    expect(first.content).toContain('<string>habits</string>');

    const second = patchIosInfoPlist(first.content);
    expect(second.changed).toBe(false);
  });
});
