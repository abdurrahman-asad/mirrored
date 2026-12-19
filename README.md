# Mirrored

A Chrome extension that sends your camera mirrored in video calls, so others
see you the way you see yourself in a mirror. It also corrects your own
preview, so what you see is exactly what they see.

Works on Google Meet.

## Install

1. Download or clone this repository.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the repository folder.
4. Reload any open Meet tab.

Requires Chrome 111 or later (or another Chromium browser of the same age).

## Use

Mirroring is on by default. Click the extension's toolbar icon to switch it
off or on; the change applies immediately, even mid-call.

## Good to know

- Everything is mirrored for the other side, including text: writing on your
  clothes, a whiteboard or anything you hold up reads backwards for them.
- Only your camera is affected. Screen sharing and other people's video are
  left alone.
- The video is flipped locally in your browser. Nothing is recorded, stored or
  sent anywhere by the extension.
- The only permission is `storage`, used to remember the on/off switch. The
  extension runs on `meet.google.com` and nowhere else.
