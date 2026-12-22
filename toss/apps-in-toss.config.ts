import { defineConfig } from '@apps-in-toss/web-framework/config';

export default defineConfig({
  // 콘솔 '앱 등록'의 appName과 똑같아야 해요. 한 번 등록하면 바꿀 수 없어요. (intoss://filnote)
  appName: 'filnote',
  // 사진·마이크·위치 등 기기 권한을 쓰지 않아요.
  permissions: [],
  navigationBar: {
    withTitle: true, // 콘솔에 등록한 로고·국문 이름을 그대로 보여 줘요(자체 로고 추가 금지)
    withBackButton: false, // 한 화면 안에서 탭만 바뀌는 앱이라 뒤로가기 버튼은 두지 않아요
    withHomeButton: false,
    theme: 'light',
  },
  webView: {
    pullToRefreshEnabled: false,
    allowsBackForwardNavigationGestures: false,
    bounces: false,
    overScrollMode: 'never',
  },
  webBundleDir: 'dist',
});
