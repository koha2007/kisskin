// Expo 설정만으로 안 되는 안드로이드 빌드 조정 3가지 (Play Console 경고 대응, 2026-12)
const { withAppBuildGradle, withAndroidManifest, withAndroidStyles, AndroidConfig } =
  require('expo/config-plugins');

// 1) R8 최적화 — 기본 템플릿의 proguard-android.txt 는 -dontoptimize 가 들어 있다
const withOptimize = (config) =>
  withAppBuildGradle(config, (cfg) => {
    const re = /getDefaultProguardFile\((["'])proguard-android(?:-optimize)?\.txt\1\)/;
    if (!re.test(cfg.modResults.contents)) {
      // 템플릿이 바뀌면 조용히 넘어가지 말고 빌드를 멈춘다
      throw new Error('withAndroidRelease: build.gradle 에서 proguard 기본 파일 줄을 못 찾음');
    }
    cfg.modResults.contents = cfg.modResults.contents.replace(
      re,
      'getDefaultProguardFile("proguard-android-optimize.txt")'
    );
    return cfg;
  });

// 2) 폴더블을 펴거나 창 크기를 바꿔도 화면이 다시 시작되지 않게 — 고르던 사진·입력이 날아간다
const withFoldable = (config) =>
  withAndroidManifest(config, (cfg) => {
    const { $ } = AndroidConfig.Manifest.getMainActivityOrThrow(cfg.modResults);
    const set = new Set(($['android:configChanges'] || '').split('|').filter(Boolean));
    set.add('smallestScreenSize');
    $['android:configChanges'] = [...set].join('|');
    return cfg;
  });

// 3) 테마의 상태바 색 제거 — Android 15 부터 무시되는 지원 중단 속성
const withoutStatusBarColor = (config) =>
  withAndroidStyles(config, (cfg) => {
    for (const style of cfg.modResults.resources.style || []) {
      style.item = (style.item || []).filter((i) => i.$.name !== 'android:statusBarColor');
    }
    return cfg;
  });

module.exports = (config) => withoutStatusBarColor(withFoldable(withOptimize(config)));
