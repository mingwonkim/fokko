// 콘텐츠 스크립트가 '돌았다'고 알리면 앱(App Group)에 마지막 동작 시각을 남긴다. 앱의 '확장 연결됨' 표시용.
browser.runtime.onMessage.addListener((msg) => {
  if (msg && msg.type === 'alive') {
    browser.runtime.sendNativeMessage('application.id', { type: 'alive' }).catch(() => {});
  }
});
