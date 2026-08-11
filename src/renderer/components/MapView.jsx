import React, { useEffect, useRef, useImperativeHandle, forwardRef, useCallback } from 'react';
import mapboxgl from 'mapbox-gl';
import { CameraController } from '../engine/CameraController';

const MapView = forwardRef(function MapView(
  { trackData, processedTrack, settings, mapboxToken, isPlaying, playbackProgress, onProgressChange, appState },
  ref
) {
  const previewMapContainer = useRef(null);
  const captureMapContainer = useRef(null);
  const previewMapRef = useRef(null);
  const captureMapRef = useRef(null);
  const animationRef = useRef(null);
  const cameraControllerRef = useRef(null);
  const progressRef = useRef(playbackProgress);
  const startTimeRef = useRef(null);

  // Keep progressRef in sync
  useEffect(() => { progressRef.current = playbackProgress; }, [playbackProgress]);

  // Rebuild camera controller when track or settings change
  useEffect(() => {
    if (processedTrack?.points?.length > 0) {
      cameraControllerRef.current = new CameraController(processedTrack.points, settings);
    }
  }, [processedTrack, settings.cameraHeight, settings.cameraTilt, settings.cameraDistance, settings.terrainExaggeration]);

  const setupMapLayers = useCallback((map) => {
    // Add terrain DEM
    if (!map.getSource('mapbox-dem')) {
      map.addSource('mapbox-dem', {
        type: 'raster-dem',
        url: 'mapbox://mapbox.mapbox-terrain-dem-v1',
        tileSize: 512,
        maxzoom: 14
      });
    }
    map.setTerrain({ source: 'mapbox-dem', exaggeration: settings.terrainExaggeration });

    // Add sky layer
    if (!map.getLayer('sky')) {
      map.addLayer({
        id: 'sky',
        type: 'sky',
        paint: {
          'sky-type': 'atmosphere',
          'sky-atmosphere-sun': [0.0, 45.0],
          'sky-atmosphere-sun-intensity': 15
        }
      });
    }

    // Add track line
    if (processedTrack?.geojson) {
      if (map.getSource('track-source')) {
        map.getSource('track-source').setData(processedTrack.geojson);
      } else {
        map.addSource('track-source', {
          type: 'geojson',
          data: processedTrack.geojson
        });
        map.addLayer({
          id: 'track-line',
          type: 'line',
          source: 'track-source',
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-color': settings.routeColor || '#f0a050',
            'line-width': settings.routeWidth || 3,
            'line-opacity': 0.9
          }
        });
      }

      // Fit map to track bounds
      const coords = processedTrack.geojson.geometry.coordinates;
      const bounds = coords.reduce(
        (b, c) => b.extend(c),
        new mapboxgl.LngLatBounds(coords[0], coords[0])
      );
      map.fitBounds(bounds, { padding: 80, pitch: settings.cameraTilt, duration: 1500 });
    }
  }, [processedTrack, settings]);

  // Initialize preview map
  useEffect(() => {
    if (!previewMapContainer.current || !mapboxToken) return;
    mapboxgl.accessToken = mapboxToken;

    const map = new mapboxgl.Map({
      container: previewMapContainer.current,
      style: settings.mapStyle,
      center: [0, 30],
      zoom: 3,
      pitch: settings.cameraTilt,
      preserveDrawingBuffer: false,
      antialias: true
    });

    map.on('style.load', () => {
      setupMapLayers(map);
    });

    previewMapRef.current = map;

    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
      map.remove();
      previewMapRef.current = null;
    };
  }, [mapboxToken]);

  // Update map when style changes
  useEffect(() => {
    const map = previewMapRef.current;
    if (!map) return;
    // setStyle triggers style.load which calls setupMapLayers
    map.setStyle(settings.mapStyle);
  }, [settings.mapStyle]);

  // Update terrain exaggeration
  useEffect(() => {
    const map = previewMapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    try { map.setTerrain({ source: 'mapbox-dem', exaggeration: settings.terrainExaggeration }); } catch(e) {}
  }, [settings.terrainExaggeration]);

  // Update route styling
  useEffect(() => {
    const map = previewMapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    try {
      if (map.getLayer('track-line')) {
        map.setPaintProperty('track-line', 'line-color', settings.routeColor);
        map.setPaintProperty('track-line', 'line-width', settings.routeWidth);
      }
    } catch(e) {}
  }, [settings.routeColor, settings.routeWidth]);

  // Re-add layers when processedTrack changes (new file loaded)
  useEffect(() => {
    const map = previewMapRef.current;
    if (!map || !map.isStyleLoaded() || !processedTrack) return;
    setupMapLayers(map);
  }, [processedTrack]);

  // Camera animation loop
  useEffect(() => {
    if (!isPlaying || !previewMapRef.current || !cameraControllerRef.current) {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = null;
      }
      return;
    }

    startTimeRef.current = performance.now() - (progressRef.current * settings.duration * 1000);

    function animate(timestamp) {
      const elapsed = timestamp - startTimeRef.current;
      const progress = Math.min(elapsed / (settings.duration * 1000), 1);

      const cameraState = cameraControllerRef.current.getCameraState(progress, previewMapRef.current);
      previewMapRef.current.setFreeCameraOptions(cameraState);
      onProgressChange(progress);

      if (progress < 1) {
        animationRef.current = requestAnimationFrame(animate);
      } else {
        animationRef.current = null;
        onProgressChange(1);
      }
    }

    animationRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [isPlaying, settings.duration]);

  // Expose capture map methods
  useImperativeHandle(ref, () => ({
    createCaptureMap: () => {
      return new Promise((resolve) => {
        if (!captureMapContainer.current || !mapboxToken) {
          resolve(null);
          return;
        }
        mapboxgl.accessToken = mapboxToken;
        const map = new mapboxgl.Map({
          container: captureMapContainer.current,
          style: settings.mapStyle,
          center: [0, 30],
          zoom: 3,
          preserveDrawingBuffer: true,
          interactive: false,
          antialias: true,
          fadeDuration: 0
        });

        map.on('style.load', () => {
          setupMapLayers(map);
          captureMapRef.current = map;
          // Wait for idle to ensure tiles are loaded
          map.once('idle', () => resolve(map));
        });
      });
    },
    destroyCaptureMap: () => {
      if (captureMapRef.current) {
        captureMapRef.current.remove();
        captureMapRef.current = null;
      }
    },
    getCaptureMap: () => captureMapRef.current,
    getPreviewMap: () => previewMapRef.current,
  }));

  return (
    <>
      <div
        id="preview-map"
        ref={previewMapContainer}
        style={{ width: '100%', height: '100%', position: 'absolute', top: 0, left: 0, zIndex: 1 }}
      />
      <div
        id="capture-map"
        ref={captureMapContainer}
        style={{
          position: 'absolute', top: '-9999px', left: '-9999px',
          width: '1920px', height: '1080px',
          pointerEvents: 'none', overflow: 'hidden'
        }}
      />
    </>
  );
});

export default MapView;
