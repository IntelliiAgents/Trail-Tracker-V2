import * as turf from '@turf/turf';

/**
 * Processes raw GPX track data into camera-ready format.
 * @param {Object} trackData - From gpx-parser: { points: [{lat, lon, ele, time}], ... }
 * @returns {Object} { geojson, points, stats, elevationProfile }
 */
export function processTrack(trackData) {
  const originalPoints = trackData.points;
  if (!originalPoints || originalPoints.length === 0) {
    throw new Error('No points found in track data');
  }

  // 1. Create GeoJSON LineString from raw points
  const coordinates = originalPoints.map(p => [p.lon, p.lat]);
  const geojson = turf.lineString(coordinates);

  // 2. Calculate total line length
  const totalDistance = turf.length(geojson, { units: 'kilometers' });

  // 3. Resample to ~500 uniformly-spaced points using turf.along()
  const numPoints = 500;
  const step = totalDistance / (numPoints - 1);
  const resampledPoints = [];

  const originalFeatures = turf.featureCollection(
    originalPoints.map(p => turf.point([p.lon, p.lat], { ele: p.ele || 0 }))
  );

  for (let i = 0; i < numPoints; i++) {
    const dist = i * step;
    const pt = turf.along(geojson, dist, { units: 'kilometers' });
    const ptCoord = pt.geometry.coordinates;
    
    // 4. Interpolate elevation from nearest original points
    const nearest = turf.nearestPoint(pt, originalFeatures);
    const ele = nearest.properties.ele;

    resampledPoints.push({
      lng: ptCoord[0],
      lat: ptCoord[1],
      ele: ele,
      distance: dist,
      progress: dist / totalDistance
    });
  }

  // Calculate bearing to next point
  for (let i = 0; i < numPoints; i++) {
    const p1 = [resampledPoints[i].lng, resampledPoints[i].lat];
    const p2 = i < numPoints - 1 
      ? [resampledPoints[i + 1].lng, resampledPoints[i + 1].lat]
      : p1;
      
    if (i < numPoints - 1) {
      resampledPoints[i].bearing = turf.bearing(turf.point(p1), turf.point(p2));
    } else {
      resampledPoints[i].bearing = resampledPoints[i - 1].bearing;
    }
  }

  // 5. Smooth elevation using 5-point moving average
  for (let i = 0; i < numPoints; i++) {
    let sum = 0;
    let count = 0;
    for (let j = Math.max(0, i - 2); j <= Math.min(numPoints - 1, i + 2); j++) {
      sum += resampledPoints[j].ele;
      count++;
    }
    resampledPoints[i].smoothedEle = sum / count;
  }
  
  // Apply smoothed elevation
  resampledPoints.forEach(p => {
    p.ele = p.smoothedEle;
    delete p.smoothedEle;
  });

  // 6. Compute stats
  let elevationGain = 0;
  let elevationLoss = 0;
  let minEle = Infinity;
  let maxEle = -Infinity;
  
  for (let i = 0; i < originalPoints.length; i++) {
    const e = originalPoints[i].ele || 0;
    if (e < minEle) minEle = e;
    if (e > maxEle) maxEle = e;
    
    if (i > 0) {
      const diff = e - (originalPoints[i - 1].ele || 0);
      if (diff > 0) elevationGain += diff;
      else elevationLoss += Math.abs(diff);
    }
  }
  
  let duration = 0;
  if (originalPoints[0].time && originalPoints[originalPoints.length - 1].time) {
      const start = new Date(originalPoints[0].time).getTime();
      const end = new Date(originalPoints[originalPoints.length - 1].time).getTime();
      duration = (end - start) / 1000;
  }

  const stats = {
    totalDistance,
    elevationGain,
    elevationLoss,
    minEle: minEle === Infinity ? 0 : minEle,
    maxEle: maxEle === -Infinity ? 0 : maxEle,
    duration
  };

  // 7. Generate elevationProfile
  const elevationProfile = resampledPoints.map(p => ({
    distance: p.distance,
    elevation: p.ele
  }));

  return {
    geojson,
    points: resampledPoints,
    stats,
    elevationProfile
  };
}
