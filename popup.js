const mirrorEnabledSwitch = document.getElementById('mirror-enabled');

chrome.storage.local.get({ mirrorEnabled: true }).then(({ mirrorEnabled }) => {
  mirrorEnabledSwitch.checked = mirrorEnabled;
  requestAnimationFrame(() => document.body.classList.add('ready'));
});

mirrorEnabledSwitch.addEventListener('change', () => {
  chrome.storage.local.set({ mirrorEnabled: mirrorEnabledSwitch.checked });
});
