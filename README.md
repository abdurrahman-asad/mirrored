# Mirrored

![Without Mirrored you and others see two different pictures; with it you both see the same one](docs/screenshot.png)

A Chrome extension that sends your camera mirrored in video calls, so others
see you the way you see yourself in a mirror. On Google Meet it also corrects
your own preview, so what you see is exactly what they see.

Works on Google Meet, Zoom and Microsoft Teams in the browser.

## Install

Install it from the
[Chrome Web Store](https://chromewebstore.google.com/detail/afbmalmjeabkdaclbbiioncblhkklech),
then reload any open Meet, Zoom or Teams tab.

Requires Chrome 111 or later (or another Chromium browser of the same age).

### From source

1. Download or clone this repository.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the repository folder.
4. Reload any open Meet, Zoom or Teams tab.

## Use

Mirroring is on by default. Click the extension's toolbar icon to switch it
off or on; the change applies immediately, even mid-call.

## Zoom and Teams

Zoom and Teams draw your preview themselves, so the extension can't correct it
there. Keep **Mirror my video** off in the app's own settings and your preview
will match what others see. The popup reminds you of this when you open it on
those sites.

## Good to know

- Everything is mirrored for the other side, including text: writing on your
  clothes, a whiteboard or anything you hold up reads backwards for them.
- Only your camera is affected. Screen sharing and other people's video are
  left alone.
- The video is flipped locally in your browser. Nothing is recorded, stored or
  sent anywhere by the extension.
- The only permission is `storage`, used to remember the on/off switch. The
  extension runs only on Google Meet, Zoom and Microsoft Teams pages.

## License

[MIT](LICENSE)
