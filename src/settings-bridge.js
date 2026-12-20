// The page-world scripts can't read extension storage, so the setting is
// published as an attribute they can observe.
function publish(mirrorEnabled) {
  document.documentElement.dataset.mirrored = mirrorEnabled ? 'on' : 'off';
}

chrome.storage.local.get({ mirrorEnabled: true }).then(({ mirrorEnabled }) => publish(mirrorEnabled));

chrome.storage.onChanged.addListener((changes) => {
  if (changes.mirrorEnabled) publish(changes.mirrorEnabled.newValue);
});

// Tells the popup which supported site this tab is on, so it needs no tabs permission.
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message === 'mirrored:site' && window === window.top) sendResponse(location.hostname);
});
