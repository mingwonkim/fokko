// 콘텐츠 스크립트가 '돌았다'고 알리면 앱(공유 키체인)에 마지막 동작 시각을 남기고(앱의 '확장 연결됨' 표시용),
// 앱이 돌려준 Fokko 플러스 여부를 저장한다(콘텐츠 스크립트가 플러스일 때만 카드를 띄운다).
browser.runtime.onMessage.addListener((msg) => {
  if (msg && msg.type === 'alive') {
    browser.runtime.sendNativeMessage('application.id', { type: 'alive' })
      .then((r) => browser.storage.local.set({ fokkoPlus: !!(r && r.plus) }))
      .catch(() => {});
  }
});
