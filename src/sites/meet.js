// Meet mirrors your own preview with a CSS transform. On top of an already
// mirrored camera that shows you unmirrored, so the preview's mirror is undone.
(() => {
  const CHECK_INTERVAL_MS = 1000;
  const ANCESTORS_TO_CHECK = 4;
  // The `scale` property is separate from `transform`, so this neither fights
  // Meet's own inline transform nor changes what isMirroredByMeet reads.
  const UNDO_MIRROR_SCALE = '-1 1';
  let mirroring = false;
  let checkTimer = null;

  function isMirroredByMeet(video) {
    let mirrored = false;
    let element = video;
    for (let depth = 0; element && depth < ANCESTORS_TO_CHECK; depth++, element = element.parentElement) {
      const transform = getComputedStyle(element).transform;
      if (transform === 'none') continue;
      const { a, b, c, d } = new DOMMatrixReadOnly(transform);
      if (a * d - b * c < 0) mirrored = !mirrored;
    }
    return mirrored;
  }

  function correctPreview(video) {
    const undone = video.style.scale === UNDO_MIRROR_SCALE;
    const shouldUndo = mirroring && isMirroredByMeet(video);
    if (shouldUndo !== undone) video.style.scale = shouldUndo ? UNDO_MIRROR_SCALE : '';
  }

  function correctPreviews() {
    document.querySelectorAll('video').forEach(correctPreview);
  }

  // Corrects a preview before its first paint, so it never shows the wrong way
  // round. The timer still catches Meet restyling a tile afterwards.
  const srcObject = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'srcObject');
  Object.defineProperty(HTMLMediaElement.prototype, 'srcObject', {
    ...srcObject,
    set(stream) {
      srcObject.set.call(this, stream);
      if (mirroring && this instanceof HTMLVideoElement) requestAnimationFrame(() => correctPreview(this));
    },
  });

  window.__mirrored.onMirroringChange((nowMirroring) => {
    mirroring = nowMirroring;
    clearInterval(checkTimer);
    correctPreviews();
    if (mirroring) checkTimer = setInterval(correctPreviews, CHECK_INTERVAL_MS);
  });
})();
