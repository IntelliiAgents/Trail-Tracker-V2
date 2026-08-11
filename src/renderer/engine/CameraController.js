import mapboxgl from 'mapbox-gl';
import * as turf from '@turf/turf';

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

/**
 * Controls the camera flight path along a GPX route.
 */
export class CameraController {
  /**
   * @param {Array} points - Resampled track points from TrackProcessor
   * @param {Object} settings - { cameraHeight, cameraTilt, cameraDistance, terrainExaggeration }
   */
  constructor(points, settings) {
    this.points = points;
    this.settings = settings;
  }

  /**
   * Get camera state for a given animation progress.
   * @param {number} progress - 0 to 1
   * @param {mapboxgl.Map} map - Map instance for terrain elevation queries
   * @returns {Object} { position, lookAtTarget, altitude }
   */
  getCameraState(progress, map) {
    // 1. Apply ease-in-out to progress for smooth start/end
    const easedProgress = easeInOutCubic(Math.max(0, Math.min(1, progress)));
    
    // 2. Find current point index from eased progress
    const totalPoints = this.points.length;
    const exactIndex = easedProgress * (totalPoints - 1);
    const idx1 = Math.floor(exactIndex);
    const idx2 = Math.min(idx1 + 1, totalPoints - 1);
    const t = exactIndex - idx1;
    
    const p1 = this.points[idx1];
    const p2 = this.points[idx2];
    
    // 3. Interpolate between adjacent points using LERP
    const lng = lerp(p1.lng, p2.lng, t);
    const lat = lerp(p1.lat, p2.lat, t);
    const ele = lerp(p1.ele, p2.ele, t);
    
    // Handle bearing interpolation across the -180/180 boundary
    let bearingDiff = p2.bearing - p1.bearing;
    if (bearingDiff > 180) bearingDiff -= 360;
    if (bearingDiff < -180) bearingDiff += 360;
    const bearing = p1.bearing + bearingDiff * t;
    
    // 5. Calculate camera position
    const currentPoint = turf.point([lng, lat]);
    const cameraDistanceKm = (this.settings.cameraDistance || 500) / 1000;
    
    // Offset BEHIND current point along bearing
    const cameraPos = turf.destination(currentPoint, cameraDistanceKm, bearing - 180);
    const [camLng, camLat] = cameraPos.geometry.coordinates;
    
    // Query terrain elevation at camera position
    let camTerrainEle = map && map.queryTerrainElevation ? map.queryTerrainElevation([camLng, camLat]) : null;
    if (camTerrainEle === null) camTerrainEle = ele;
    
    const exaggeration = this.settings.terrainExaggeration || 1;
    const camAltitude = (camTerrainEle * exaggeration) + (this.settings.cameraHeight || 200);
    
    // 6. Calculate look-at target
    const targetDistanceKm = 0.2; // A short distance ahead to lock the camera target
    const targetPos = turf.destination(currentPoint, targetDistanceKm, bearing);
    const [targetLng, targetLat] = targetPos.geometry.coordinates;
    
    let targetTerrainEle = map && map.queryTerrainElevation ? map.queryTerrainElevation([targetLng, targetLat]) : null;
    if (targetTerrainEle === null) targetTerrainEle = ele;
    
    const targetAltitude = (targetTerrainEle * exaggeration) + 100;
    
    // 7. Build FreeCameraOptions
    const camera = map.getFreeCameraOptions();
    camera.position = mapboxgl.MercatorCoordinate.fromLngLat({lng: camLng, lat: camLat}, camAltitude);
    camera.lookAtPoint({lng: targetLng, lat: targetLat}, targetAltitude);
    
    // 8. Return the FreeCameraOptions object
    return camera;
  }

  updateSettings(newSettings) {
    this.settings = { ...this.settings, ...newSettings };
  }
}
