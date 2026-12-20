const mirrorEnabledSwitch = document.getElementById('mirror-enabled');
const siteNote = document.getElementById('site-note');

const UNSUPPORTED_SITE_NOTE = 'Works on Google Meet, Zoom and Microsoft Teams.';

// Zoom and Teams draw your preview themselves, so only their own setting can un-mirror it.
function noteForSite(hostname) {
  if (hostname === 'meet.google.com') return '';
  const app = hostname === 'zoom.us' || hostname.endsWith('.zoom.us') ? 'Zoom' : 'Teams';
  return `Keep "Mirror my video" off in ${app} to see yourself as others do.`;
}

async function showSiteNote() {
  let hostname;
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    hostname = await chrome.tabs.sendMessage(tab.id, 'mirrored:site');
  } catch {
    // Nothing answers on a site the extension doesn't run on.
  }
  siteNote.textContent = hostname ? noteForSite(hostname) : UNSUPPORTED_SITE_NOTE;
  siteNote.hidden = !siteNote.textContent;
}

chrome.storage.local.get({ mirrorEnabled: true }).then(({ mirrorEnabled }) => {
  mirrorEnabledSwitch.checked = mirrorEnabled;
  requestAnimationFrame(() => document.body.classList.add('ready'));
});

mirrorEnabledSwitch.addEventListener('change', () => {
  chrome.storage.local.set({ mirrorEnabled: mirrorEnabledSwitch.checked });
});

showSiteNote();
