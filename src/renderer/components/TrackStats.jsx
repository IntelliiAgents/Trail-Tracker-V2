import React from 'react';

export default function TrackStats({ trackData, processedTrack, playbackProgress }) {
  if (!trackData || !processedTrack) return null;

  const { stats, elevationProfile } = processedTrack;

  const formatDistance = (m) => {
    if (m >= 1000) return `${(m / 1000).toFixed(1)} km`;
    return `${Math.round(m)} m`;
  };

  const formatDuration = (ms) => {
    if (!ms) return '--';
    const totalMin = Math.floor(ms / 60000);
    const h = Math.floor(totalMin / 60);
    const m = totalMin % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  };

  const formatElevation = (m) => {
    if (m === undefined || m === null) return '--';
    return `${Math.round(m)} m`;
  };

  // Build SVG elevation profile
  const profileWidth = 240;
  const profileHeight = 50;
  let svgPath = '';
  if (elevationProfile && elevationProfile.length > 0) {
    const maxDist = elevationProfile[elevationProfile.length - 1].distance || 1;
    const minEle = Math.min(...elevationProfile.map(p => p.elevation));
    const maxEle = Math.max(...elevationProfile.map(p => p.elevation));
    const eleRange = maxEle - minEle || 1;

    const pts = elevationProfile.map((p, i) => {
      const x = (p.distance / maxDist) * profileWidth;
      const y = profileHeight - ((p.elevation - minEle) / eleRange) * (profileHeight - 4);
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' ');
    svgPath = pts;
  }

  const statItems = [
    { label: 'Distance', value: formatDistance(stats.totalDistance) },
    { label: 'Elev. Gain', value: `↑ ${formatElevation(stats.elevationGain)}` },
    { label: 'Elev. Loss', value: `↓ ${formatElevation(stats.elevationLoss)}` },
    { label: 'Duration', value: formatDuration(stats.duration) },
  ];

  return (
    <div className="glass-panel" style={{
      position: 'absolute', bottom: '100px', left: '20px', zIndex: 10,
      width: '280px', padding: '16px',
      animation: 'fadeIn 0.4s ease forwards'
    }}>
      <div style={{ marginBottom: '12px' }}>
        <h3 style={{ fontSize: '15px', color: 'var(--accent-primary)', fontFamily: 'var(--font-heading)', marginBottom: '2px' }}>
          {trackData.name || 'Trail Activity'}
        </h3>
        <p style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Track Overview</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '12px' }}>
        {statItems.map((item) => (
          <div key={item.label} style={{
            background: 'rgba(0,0,0,0.25)', padding: '8px 10px', borderRadius: 'var(--radius-sm)'
          }}>
            <div style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.4px', marginBottom: '3px' }}>{item.label}</div>
            <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>{item.value}</div>
          </div>
        ))}
      </div>

      {svgPath && (
        <div style={{ background: 'rgba(0,0,0,0.2)', borderRadius: 'var(--radius-sm)', padding: '8px', position: 'relative' }}>
          <svg width={profileWidth} height={profileHeight} viewBox={`0 0 ${profileWidth} ${profileHeight}`} style={{ display: 'block', width: '100%', height: 'auto' }}>
            <defs>
              <linearGradient id="eleGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--accent-primary)" stopOpacity="0.4" />
                <stop offset="100%" stopColor="var(--accent-primary)" stopOpacity="0.02" />
              </linearGradient>
            </defs>
            <path d={`${svgPath} L${profileWidth},${profileHeight} L0,${profileHeight} Z`} fill="url(#eleGrad)" />
            <path d={svgPath} fill="none" stroke="var(--accent-primary)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            {/* Playback indicator */}
            {playbackProgress > 0 && (
              <line
                x1={playbackProgress * profileWidth} y1="0"
                x2={playbackProgress * profileWidth} y2={profileHeight}
                stroke="var(--text-primary)" strokeWidth="1" strokeDasharray="2,2" opacity="0.6"
              />
            )}
          </svg>
        </div>
      )}
    </div>
  );
}
