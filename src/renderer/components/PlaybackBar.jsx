import React, { useState } from 'react';

export default function PlaybackBar({ isPlaying, onPlay, onPause, progress, onProgressChange, onExport, processedTrack, settings }) {
  const [speed, setSpeed] = useState(1);

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  const currentTime = progress * (settings?.duration || 60);
  const totalTime = settings?.duration || 60;

  let currentDistance = '--';
  let currentElevation = '--';
  if (processedTrack?.points?.length > 0) {
    const idx = Math.min(Math.floor(progress * (processedTrack.points.length - 1)), processedTrack.points.length - 1);
    const pt = processedTrack.points[idx];
    currentDistance = `${pt.distance.toFixed(1)} km`;
    currentElevation = `${Math.round(pt.ele)} m`;
  }

  return (
    <div className="glass-panel" style={{
      position: 'absolute', bottom: '20px', left: '50%', transform: 'translateX(-50%)', zIndex: 10,
      width: '92%', maxWidth: '1200px', padding: '14px 24px',
      display: 'flex', alignItems: 'center', gap: '16px',
      animation: 'slideUp 0.4s ease forwards'
    }}>
      {/* Play/Pause */}
      <button
        className="btn btn-primary"
        onClick={isPlaying ? onPause : onPlay}
        style={{
          width: '42px', height: '42px', borderRadius: '50%', padding: 0, flexShrink: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px'
        }}
      >
        {isPlaying ? '⏸' : '▶'}
      </button>

      {/* Time */}
      <span style={{ fontSize: '12px', color: 'var(--text-secondary)', minWidth: '40px', fontVariantNumeric: 'tabular-nums' }}>
        {formatTime(currentTime)}
      </span>

      {/* Scrubber */}
      <div style={{ flex: 1, position: 'relative' }}>
        <input
          type="range"
          min="0" max="1" step="0.001"
          value={progress}
          onChange={(e) => onProgressChange(Number(e.target.value))}
          style={{ width: '100%' }}
        />
      </div>

      <span style={{ fontSize: '12px', color: 'var(--text-secondary)', minWidth: '40px', fontVariantNumeric: 'tabular-nums' }}>
        {formatTime(totalTime)}
      </span>

      {/* Stats */}
      <div style={{ display: 'flex', gap: '12px', fontSize: '12px', color: 'var(--text-secondary)', borderLeft: '1px solid var(--border-subtle)', paddingLeft: '16px', marginLeft: '4px' }}>
        <span title="Distance">{currentDistance}</span>
        <span title="Elevation">{currentElevation}</span>
      </div>

      {/* Export */}
      <button
        className="btn btn-primary"
        onClick={onExport}
        style={{ padding: '10px 22px', fontWeight: 600, flexShrink: 0 }}
      >
        ✦ Export
      </button>
    </div>
  );
}
