const fs = require('fs');
const GpxParser = require('gpxparser');

function haversineDistance(lat1, lon1, lat2, lon2) {
  const R = 6371e3; // metres
  const phi1 = lat1 * Math.PI / 180;
  const phi2 = lat2 * Math.PI / 180;
  const deltaPhi = (lat2 - lat1) * Math.PI / 180;
  const deltaLambda = (lon2 - lon1) * Math.PI / 180;

  const a = Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
            Math.cos(phi1) * Math.cos(phi2) *
            Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

async function parseGPXFile(filePath) {
  const gpxData = await fs.promises.readFile(filePath, 'utf8');
  const gpx = new GpxParser();
  gpx.parse(gpxData);

  const track = gpx.tracks[0];
  if (!track) {
    throw new Error('No track found in GPX file');
  }

  const name = track.name || 'Unknown Track';
  const points = [];
  
  let totalDistance = 0;
  let elevationGain = 0;
  let elevationLoss = 0;
  
  let minLat = Infinity, maxLat = -Infinity, minLng = Infinity, maxLng = -Infinity;
  let startTime = null, endTime = null;

  for (let i = 0; i < track.points.length; i++) {
    const pt = track.points[i];
    const lat = pt.lat;
    const lon = pt.lon;
    const ele = pt.ele;
    const time = pt.time ? new Date(pt.time).getTime() : null;

    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
    if (lon < minLng) minLng = lon;
    if (lon > maxLng) maxLng = lon;

    if (time) {
      if (!startTime || time < startTime) startTime = time;
      if (!endTime || time > endTime) endTime = time;
    }

    if (i > 0) {
      const prevPt = track.points[i - 1];
      const dist = haversineDistance(prevPt.lat, prevPt.lon, lat, lon);
      totalDistance += dist;

      if (ele !== undefined && ele !== null && prevPt.ele !== undefined && prevPt.ele !== null) {
        const delta = ele - prevPt.ele;
        if (delta > 2) {
          elevationGain += delta;
        } else if (delta < -2) {
          elevationLoss += Math.abs(delta);
        }
      }
    }

    points.push({ lat, lon, ele, time });
  }

  const duration = (startTime && endTime) ? endTime - startTime : 0;

  return {
    name,
    points,
    bounds: { minLat, maxLat, minLng, maxLng },
    stats: { totalDistance, elevationGain, elevationLoss, duration, startTime, endTime }
  };
}

module.exports = {
  parseGPXFile
};
