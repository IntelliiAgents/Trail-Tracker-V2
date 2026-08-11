/**
 * Captures frames from a Mapbox map for video export.
 */
export class FrameCapture {
  constructor(captureMap, cameraController, settings) {
    // settings: { fps, duration, tempDir }
    this.captureMap = captureMap;
    this.cameraController = cameraController;
    this.settings = settings;
    this.cancelled = false;
  }

  /**
   * @param {Function} onProgress - Called with { frameIndex, totalFrames, percent }
   * @returns {Promise<void>}
   */
  async startCapture(onProgress) {
    const totalFrames = this.settings.fps * this.settings.duration;
    
    for (let i = 0; i < totalFrames; i++) {
      if (this.cancelled) throw new Error('Export cancelled');
      
      const progress = totalFrames > 1 ? i / (totalFrames - 1) : 0;
      
      // 1. Get camera state
      const cameraState = this.cameraController.getCameraState(progress, this.captureMap);
      
      // 2. Apply camera to map
      this.captureMap.setFreeCameraOptions(cameraState);
      this.captureMap.triggerRepaint();
      
      // 3. Wait for tiles
      await this.waitForMapReady(this.captureMap);
      
      // 4. Double rAF for WebGL completion
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      
      // 5. Capture
      const dataUrl = this.captureMap.getCanvas().toDataURL('image/png');
      
      // 6. Write to disk
      await window.api.writeFrame(this.settings.tempDir, i, dataUrl);
      
      // 7. Report
      if (onProgress) {
        onProgress({
          frameIndex: i,
          totalFrames,
          percent: Math.round((i / totalFrames) * 100)
        });
      }
    }
  }

  cancel() {
    this.cancelled = true;
  }

  /**
   * Robust tile completion check.
   */
  async waitForMapReady(map, timeoutMs = 10000) {
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        cleanup();
        resolve(); // Don't hang on timeout
      }, timeoutMs);

      function checkState() {
        const tilesOk = map.areTilesLoaded();
        const styleOk = map.isStyleLoaded();
        let demOk = true;
        try { 
          demOk = map.isSourceLoaded('mapbox-dem'); 
        } catch(e) {
          // ignore if source not present
        }

        if (tilesOk && styleOk && demOk) {
          cleanup();
          resolve();
        } else {
          map.once('idle', checkState);
        }
      }

      function cleanup() {
        clearTimeout(timer);
        map.off('idle', checkState);
      }

      // Perform initial check in case map is already fully loaded
      checkState();
    });
  }
}
