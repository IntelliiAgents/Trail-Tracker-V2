import React, { useState, useEffect, useRef, useCallback } from 'react';
import WelcomeScreen from './components/WelcomeScreen';
import MapView from './components/MapView';
import ControlPanel from './components/ControlPanel';
import PlaybackBar from './components/PlaybackBar';
import ExportDialog from './components/ExportDialog';
import SettingsDialog from './components/SettingsDialog';
import TrackStats from './components/TrackStats';
import { processTrack } from './engine/TrackProcessor';
import { CameraController } from './engine/CameraController';
import { FrameCapture } from './engine/FrameCapture';

function App() {
  const [appState, setAppState] = useState('idle');
  const [trackData, setTrackData] = useState(null);
  const [processedTrack, setProcessedTrack] = useState(null);
  const [settings, setSettings] = useState({
    duration: 60,
    cameraHeight: 500,
    cameraTilt: 60,
    cameraDistance: 500,
    terrainExaggeration: 1.5,
    mapStyle: 'mapbox://styles/mapbox/satellite-v9',
    routeColor: '#f0a050',
    routeWidth: 3
  });
  const [mapboxToken, setMapboxToken] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [exportProgress, setExportProgress] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackProgress, setPlaybackProgress] = useState(0);
  const [exportOutputPath, setExportOutputPath] = useState(null);

  const mapViewRef = useRef(null);
  const frameCaptureRef = useRef(null);

  // Load saved settings on mount
  useEffect(() => {
    (async () => {
      try {
        const savedSettings = await window.api?.getSettings();
        if (savedSettings?.mapboxToken) {
          setMapboxToken(savedSettings.mapboxToken);
        } else {
          setShowSettings(true);
        }
      } catch {
        setShowSettings(true);
      }
    })();
  }, []);

  const handleFileLoad = useCallback(async (filePath) => {
    try {
      const data = await window.api.parseGPX(filePath);
      setTrackData(data);
      const processed = processTrack(data);
      setProcessedTrack(processed);
      setPlaybackProgress(0);
      setAppState('file-loaded');
    } catch (error) {
      console.error('Error loading file:', error);
      alert(`Failed to load GPX file: ${error.message}`);
    }
  }, []);

  const handlePlay = useCallback(() => {
    setIsPlaying(true);
    setAppState('previewing');
  }, []);

  const handlePause = useCallback(() => {
    setIsPlaying(false);
  }, []);

  const handleSeek = useCallback((progress) => {
    setPlaybackProgress(progress);
    // If playing, animation loop picks it up. If paused, manually update camera.
    if (!isPlaying && mapViewRef.current?.getPreviewMap()) {
      const map = mapViewRef.current.getPreviewMap();
      const ctrl = new CameraController(processedTrack.points, settings);
      const cameraState = ctrl.getCameraState(progress, map);
      map.setFreeCameraOptions(cameraState);
    }
  }, [isPlaying, processedTrack, settings]);

  const handleExport = useCallback(async () => {
    if (!processedTrack || !mapViewRef.current) return;

    // Ask for save location
    const outputPath = await window.api.saveFile(`${trackData?.name || 'trail-flyover'}.mp4`);
    if (!outputPath) return;

    setIsPlaying(false);
    setAppState('exporting');
    setExportOutputPath(outputPath);

    const totalFrames = 60 * settings.duration;
    setExportProgress({ percent: 0, frames: 0, totalFrames });

    let tempDir = null;
    try {
      // 1. Create temp directory
      tempDir = await window.api.createTempDir();

      // 2. Create capture map
      const captureMap = await mapViewRef.current.createCaptureMap();
      if (!captureMap) throw new Error('Failed to create capture map');

      // 3. Set up frame capture
      const cameraController = new CameraController(processedTrack.points, settings);
      const capture = new FrameCapture(captureMap, cameraController, {
        fps: 60,
        duration: settings.duration,
        tempDir
      });
      frameCaptureRef.current = capture;

      // 4. Capture frames
      await capture.startCapture(({ frameIndex, totalFrames: tf, percent }) => {
        setExportProgress({ percent, frames: frameIndex + 1, totalFrames: tf });
      });

      // 5. Encode video
      setExportProgress(prev => ({ ...prev, encoding: true }));
      await window.api.encodeVideo(tempDir, outputPath, { fps: 60 });

      // Listen for encoding progress
      window.api.onExportProgress((data) => {
        setExportProgress(prev => ({
          ...prev,
          percent: Math.min(99 + (data.percent || 0) * 0.01, 100),
          encodingPercent: data.percent
        }));
      });

      setExportProgress({ percent: 100, frames: totalFrames, totalFrames });
      setAppState('done');

    } catch (err) {
      if (err.message !== 'Export cancelled') {
        console.error('Export failed:', err);
        alert(`Export failed: ${err.message}`);
      }
      setAppState('file-loaded');
    } finally {
      // Cleanup
      frameCaptureRef.current = null;
      mapViewRef.current?.destroyCaptureMap();
      window.api.removeExportProgressListener();
      if (tempDir) {
        try { await window.api.cleanupTempDir(tempDir); } catch(e) {}
      }
    }
  }, [processedTrack, settings, trackData]);

  const handleCancelExport = useCallback(() => {
    if (frameCaptureRef.current) {
      frameCaptureRef.current.cancel();
    }
    setAppState('file-loaded');
    setExportProgress(null);
  }, []);

  const handleSettingsChange = useCallback((key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  }, []);

  const saveMapboxToken = useCallback(async (token) => {
    setMapboxToken(token);
    try {
      await window.api?.setSettings('mapboxToken', token);
    } catch(e) {
      localStorage.setItem('mapboxToken', token);
    }
    setShowSettings(false);
  }, []);

  const handleOpenFolder = useCallback(() => {
    if (exportOutputPath) {
      window.api?.openFolder?.(exportOutputPath);
    }
  }, [exportOutputPath]);

  return (
    <div className="app-container">
      {!mapboxToken || showSettings ? (
        <SettingsDialog
          onSave={saveMapboxToken}
          onClose={() => setShowSettings(false)}
          hasToken={!!mapboxToken}
        />
      ) : appState === 'idle' ? (
        <WelcomeScreen onFileLoad={handleFileLoad} />
      ) : (
        <>
          <MapView
            ref={mapViewRef}
            trackData={trackData}
            processedTrack={processedTrack}
            settings={settings}
            mapboxToken={mapboxToken}
            isPlaying={isPlaying}
            playbackProgress={playbackProgress}
            onProgressChange={setPlaybackProgress}
            appState={appState}
          />
          <ControlPanel settings={settings} onSettingsChange={handleSettingsChange} />
          <TrackStats
            trackData={trackData}
            processedTrack={processedTrack}
            playbackProgress={playbackProgress}
          />
          <PlaybackBar
            isPlaying={isPlaying}
            onPlay={handlePlay}
            onPause={handlePause}
            progress={playbackProgress}
            onProgressChange={handleSeek}
            onExport={handleExport}
            processedTrack={processedTrack}
            settings={settings}
          />
          {(appState === 'exporting' || appState === 'done') && (
            <ExportDialog
              progress={exportProgress}
              onCancel={handleCancelExport}
              onOpenFolder={handleOpenFolder}
              isDone={appState === 'done'}
            />
          )}
        </>
      )}
    </div>
  );
}

export default App;
