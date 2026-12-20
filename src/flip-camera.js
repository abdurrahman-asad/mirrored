(() => {
  const WORKER_START_TIMEOUT_MS = 1000;
  const root = document.documentElement;

  // Each entry is one camera whose flipped copies are still in use.
  const liveCameras = new Set();
  const mirroringListeners = new Set();
  let mirrorEnabled = true;
  let wasMirroring = false;

  function notifyMirroringChange() {
    const mirroring = mirrorEnabled && liveCameras.size > 0;
    if (mirroring === wasMirroring) return;
    wasMirroring = mirroring;
    mirroringListeners.forEach((listener) => listener(mirroring));
  }

  new MutationObserver(() => {
    mirrorEnabled = root.dataset.mirrored !== 'off';
    liveCameras.forEach((camera) => camera.setMirror(mirrorEnabled));
    notifyMirroringChange();
  }).observe(root, { attributes: true, attributeFilter: ['data-mirrored'] });

  // Runs in a worker when the page allows one, so it must not use anything from the outer scope.
  function createFlipTransform() {
    const state = { mirror: true };
    let canvas = null;
    let context = null;

    function transform(frame, controller) {
      if (!state.mirror) {
        controller.enqueue(frame);
        return;
      }
      const width = frame.displayWidth;
      const height = frame.displayHeight;
      if (!canvas || canvas.width !== width || canvas.height !== height) {
        canvas = new OffscreenCanvas(width, height);
        context = canvas.getContext('2d', { alpha: false });
        context.setTransform(-1, 0, 0, 1, width, 0);
      }
      context.drawImage(frame, 0, 0, width, height);
      const flippedFrame = new VideoFrame(canvas, { timestamp: frame.timestamp });
      frame.close();
      controller.enqueue(flippedFrame);
    }

    return { state, transform };
  }

  const workerSource = `
    const flip = (${createFlipTransform})();
    onmessage = ({ data }) => {
      if ('mirror' in data) flip.state.mirror = data.mirror;
      if (data.readable) {
        data.readable
          .pipeThrough(new TransformStream({ transform: flip.transform }))
          .pipeTo(data.writable)
          .catch(() => {});
      }
    };
    postMessage('ready');
  `;

  // Unset until first needed; null once the page has refused it.
  let workerUrl;

  function getWorkerUrl() {
    if (workerUrl === undefined) {
      const blobUrl = URL.createObjectURL(new Blob([workerSource], { type: 'text/javascript' }));
      try {
        // Pages that enforce Trusted Types (Meet does) reject a plain string here.
        workerUrl = window.trustedTypes
          .createPolicy('mirrored', { createScriptURL: (url) => url })
          .createScriptURL(blobUrl);
      } catch {
        // Teams only allows its own policy names, so the flip runs without a worker there.
        workerUrl = null;
      }
    }
    return workerUrl;
  }

  // Resolves to null when the page's security policy blocks the worker.
  function startFlipWorker() {
    return new Promise((resolve) => {
      const url = getWorkerUrl();
      if (!url) {
        resolve(null);
        return;
      }
      let worker;
      try {
        worker = new Worker(url);
      } catch {
        resolve(null);
        return;
      }
      const settle = (started) => {
        clearTimeout(timeout);
        worker.onerror = null;
        worker.onmessage = null;
        if (!started) worker.terminate();
        resolve(started ? worker : null);
      };
      const timeout = setTimeout(settle, WORKER_START_TIMEOUT_MS, false);
      worker.onerror = () => settle(false);
      worker.onmessage = () => settle(true);
    });
  }

  function flipCameraTrack(cameraTrack) {
    const { readable } = new MediaStreamTrackProcessor({ track: cameraTrack });
    const flippedTrack = new MediaStreamTrackGenerator({ kind: 'video' });
    const flippedTrackCopies = new Set();
    let worker = null;
    let mainThreadFlip = null;
    let released = false;

    const camera = {
      setMirror(mirror) {
        if (worker) worker.postMessage({ mirror });
        if (mainThreadFlip) mainThreadFlip.state.mirror = mirror;
      },
    };

    function release() {
      if (released) return;
      released = true;
      cameraTrack.stop();
      if (worker) worker.terminate();
      liveCameras.delete(camera);
      notifyMirroringChange();
    }

    // The page must not be able to tell the flipped track from the camera: it
    // reads the label and settings, and changes resolution through constraints.
    function actAsCamera(track) {
      const stopTrack = track.stop.bind(track);
      const cloneTrack = track.clone.bind(track);
      flippedTrackCopies.add(track);
      Object.defineProperties(track, {
        label: { get: () => cameraTrack.label },
        getSettings: { value: () => cameraTrack.getSettings() },
        getCapabilities: { value: () => cameraTrack.getCapabilities() },
        getConstraints: { value: () => cameraTrack.getConstraints() },
        applyConstraints: { value: (constraints) => cameraTrack.applyConstraints(constraints) },
        clone: { value: () => actAsCamera(cloneTrack()) },
        stop: {
          value: () => {
            stopTrack();
            flippedTrackCopies.delete(track);
            if (flippedTrackCopies.size === 0) release();
          },
        },
      });
      return track;
    }

    cameraTrack.addEventListener('ended', () => {
      [...flippedTrackCopies].forEach((track) => {
        track.stop();
        track.dispatchEvent(new Event('ended'));
      });
    });

    actAsCamera(flippedTrack);
    liveCameras.add(camera);
    notifyMirroringChange();

    startFlipWorker().then((startedWorker) => {
      if (released) {
        if (startedWorker) startedWorker.terminate();
        return;
      }
      if (startedWorker) {
        worker = startedWorker;
        worker.postMessage({ mirror: mirrorEnabled, readable, writable: flippedTrack.writable }, [
          readable,
          flippedTrack.writable,
        ]);
      } else {
        mainThreadFlip = createFlipTransform();
        mainThreadFlip.state.mirror = mirrorEnabled;
        readable
          .pipeThrough(new TransformStream({ transform: mainThreadFlip.transform }))
          .pipeTo(flippedTrack.writable)
          .catch(() => {});
      }
    });

    return flippedTrack;
  }

  const getUserMedia = MediaDevices.prototype.getUserMedia;

  MediaDevices.prototype.getUserMedia = async function (constraints) {
    const stream = await getUserMedia.call(this, constraints);
    stream.getVideoTracks().forEach((cameraTrack) => {
      let flippedTrack;
      try {
        flippedTrack = flipCameraTrack(cameraTrack);
      } catch {
        // An unmirrored camera is a better failure than no camera in a call.
        return;
      }
      stream.removeTrack(cameraTrack);
      stream.addTrack(flippedTrack);
    });
    return stream;
  };

  // For the per-site scripts in src/sites/, which fix that site's own preview.
  window.__mirrored = {
    /** `listener(mirroring)` runs whenever a mirrored camera starts or stops being sent. */
    onMirroringChange(listener) {
      mirroringListeners.add(listener);
    },
  };
})();
