import React from 'react';

export default function ExportDialog({ progress, onCancel, onOpenFolder, isDone }) {
  if (!progress) return null;

  const isComplete = progress.percent >= 100 || isDone;

  return (
    <div style={{
      position: 'absolute', top: 0, left: 0, width: '100vw', height: '100vh',
      background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(12px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100,
      animation: 'fadeIn 0.3s ease forwards'
    }}>
      <div className="glass-panel" style={{
        width: '420px', padding: '32px', textAlign: 'center',
        animation: 'slideUp 0.4s ease forwards'
      }}>
        <h2 style={{ marginBottom: '24px', color: isComplete ? '#4ade80' : 'var(--accent-primary)', fontFamily: 'var(--font-heading)' }}>
          {isComplete ? '✓ Export Complete' : progress.encoding ? 'Encoding Video...' : 'Capturing Frames...'}
        </h2>

        {/* Progress bar */}
        <div style={{
          width: '100%', height: '6px', background: 'rgba(255,255,255,0.06)',
          borderRadius: '3px', overflow: 'hidden', marginBottom: '16px'
        }}>
          <div style={{
            width: `${Math.min(progress.percent, 100)}%`, height: '100%',
            background: isComplete
              ? 'linear-gradient(90deg, #22c55e, #4ade80)'
              : 'linear-gradient(90deg, var(--accent-primary), var(--accent-secondary))',
            borderRadius: '3px',
            transition: 'width 0.3s ease'
          }} />
        </div>

        {!isComplete ? (
          <>
            <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '24px' }}>
              {progress.encoding
                ? `Encoding video... ${Math.round(progress.encodingPercent || 0)}%`
                : `Frame ${progress.frames} of ${progress.totalFrames} — ${progress.percent}%`
              }
            </p>
            <button className="btn btn-secondary" onClick={onCancel} style={{ padding: '8px 24px' }}>Cancel</button>
          </>
        ) : (
          <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', marginTop: '8px' }}>
            <button className="btn btn-secondary" onClick={onCancel} style={{ padding: '8px 24px' }}>Close</button>
            <button className="btn btn-primary" onClick={onOpenFolder} style={{ padding: '8px 24px' }}>Open Folder</button>
          </div>
        )}
      </div>
    </div>
  );
}
