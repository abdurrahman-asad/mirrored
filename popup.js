const mirrorEnabledCheckbox = document.getElementById('mirror-enabled');

chrome.storage.local.get({ mirrorEnabled: true }).then(({ mirrorEnabled }) => {
  mirrorEnabledCheckbox.checked = mirrorEnabled;
});

mirrorEnabledCheckbox.addEventListener('change', () => {
  chrome.storage.local.set({ mirrorEnabled: mirrorEnabledCheckbox.checked });
});
