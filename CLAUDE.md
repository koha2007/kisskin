# 배포 규칙: 웹 자동 반영(A) vs 앱 새 버전(B)

안드로이드 앱(`net.kissinskin.app`, 소스 `kisskin-app/`)은 kissinskin.net 을 웹뷰로 보여준다.
웹을 배포하면 앱에도 바로 반영되고, 앱 자체를 바꿨을 때만 새 버전이 필요하다.
**작업이 끝나면 A/B 를 판정해서 보고할 것.**

> 이 앱은 Capacitor 가 아니라 **Expo(React Native)** 다. `android/` 폴더는 저장소에 없고
> 빌드할 때 `app.json` 과 `plugins/` 로 만들어진다. 직접 만들거나 커밋하지 말 것.

## A. 웹 배포만
`kisskin-app/` 밖의 변경: 화면·문구·이미지·페이지, 웹 기능, Cloudflare Functions, Supabase, 크레딧, 다국어.

1. 로컬 빌드·테스트 → 2. 커밋 (push·배포는 사용자 확인 후)
3. 배포 후 앱을 다시 열면 반영된다. 안 보이면 앱을 완전히 종료하고 재실행.

웹의 새 기능에 새 권한·네이티브 기능(카메라, 저장, 알림, 공유, 새 브릿지 메시지)이 필요하면 **B**.

## B. 앱 새 버전 (Play Console 에 새 AAB)
앱 빌드에 들어가는 파일의 변경: `App.tsx`, `index.ts`, `app.json`, `eas.json`, `package.json`/`package-lock.json`,
`plugins/`, `assets/`, `google-services.json`.
(앱 이름·아이콘·스플래시·권한·targetSdk·Expo/패키지 버전·R8 규칙·처음 여는 주소·딥링크·네이티브 SDK)
`kisskin-app/store/`(스토어 문구·그래픽)만 바뀌면 새 빌드는 필요 없다.

1. **버전**
   - versionCode: EAS 가 관리(`appVersionSource: remote`, production 빌드마다 자동 +1). 손으로 적지 말고 빌드 결과로 확인. 재사용 불가.
   - versionName: `app.json` 과 `package.json` 의 `version` 을 같이 올린다. 수정·설정 1.0.0→1.0.1 / 새 기능 →1.1.0 / 큰 개편 →2.0.0
   - Play 의 출시 이름은 실제 버전과 다를 수 있다(출시 "2 (1.0.0)" 의 실제 versionCode 는 3). `eas build:list` 로 확인.
2. **빌드** (`kisskin-app/` 에서)
   - 정식 AAB: `eas build -p android --profile production --non-interactive --no-wait`
   - 폰 테스트 APK: 같은 명령에 `--profile preview`
   - 서명은 EAS 에 보관된 기존 업로드 키. 키·비밀번호는 출력·커밋 금지.
   - mapping.txt 는 AAB 안에 들어 있다(`BUNDLE-METADATA/com.android.tools.build.obfuscation/proguard.map`).
3. **테스트** (release 빌드로)
   - 실제 폰(세로): 실행 → 로그인 → 사진 업로드 → AI 메이크업 생성 → 저장·공유
   - 태블릿(가로): 레이아웃. 상태바·내비게이션 바에 가려지지 않는지, 키보드가 입력칸을 가리지 않는지
   - 크래시는 logcat 확인 후 수정(R8 이면 `app.json` 의 `extraProguardRules` 보완)
   - Codespace 에서는 에뮬레이터가 부팅 약 2분 뒤 바깥에서 종료된다 → 폰 테스트는 사용자에게 APK 로 부탁. 못 한 항목은 "미확인"으로 적는다.
4. **출시 노트**: `kisskin-app/store/release-notes.txt` (`<ko-KR>`, `<en-US>`, 사용자 입장에서 2~3줄)
5. 커밋까지만. push 와 Play Console 업로드는 사용자가 한다.

## 애매할 때
확실하지 않으면 작업 전에 사용자에게 먼저 묻는다.

## 보고 형식
- 판정 A / B 와 이유(바뀐 파일)
- [B] versionCode·versionName 전 → 후, AAB 링크·크기, mapping.txt 위치
- 테스트 결과(항목별 통과 / 실패 / 미확인)
- 사용자가 할 일

## 사용자가 Play Console 에서 할 일 (B)
1. 테스트 및 출시 → 프로덕션 → 새 버전 만들기 (이전 버전이 검토 중이면 끝난 뒤에)
2. AAB 업로드 (가독화 파일 경고가 뜰 때만 App Bundle 탐색기에서 mapping.txt 업로드)
3. release-notes.txt 붙여넣기
4. 검토 → 출시. 20% 단계적 출시 → 문제 없으면 100% (첫 출시가 이미 공개된 뒤의 업데이트에서만 가능)
5. 심사 통과 후 자동 업데이트
