import React, { useState } from 'react';

export default function WelcomeScreen({ onFileLoad }) {
  const [isDragActive, setIsDragActive] = useState(false);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragActive(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragActive(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragActive(false);
    const file = e.dataTransfer.files[0];
    if (file && (file.name.endsWith('.gpx') || file.name.endsWith('.fit'))) {
      onFileLoad(file.path);
    }
  };

  const handleBrowse = async () => {
    if (window.api?.openFile) {
      const filePath = await window.api.openFile();
      if (filePath) onFileLoad(filePath);
    }
  };

  return (
    <div className="welcome-screen" style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      height: '100%', width: '100%', position: 'relative', overflow: 'hidden',
      animation: 'fadeIn 0.6s ease forwards'
    }}>
      {/* Animated gradient background */}
      <div style={{
        position: 'absolute', inset: 0, zIndex: 0,
        background: 'radial-gradient(ellipse at 30% 50%, rgba(240,160,80,0.04) 0%, transparent 60%), radial-gradient(ellipse at 70% 30%, rgba(224,120,48,0.03) 0%, transparent 50%), radial-gradient(circle at center, var(--bg-secondary) 0%, var(--bg-primary) 100%)',
      }} />

      <div style={{ position: 'relative', zIndex: 1, textAlign: 'center', marginBottom: '48px' }}>
        <h1 style={{
          fontSize: '56px', fontFamily: 'var(--font-heading)', fontWeight: 700,
          background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))',
          WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
          textShadow: 'none', filter: 'drop-shadow(0 0 30px rgba(240,160,80,0.2))'
        }}>Trail Tracker</h1>
        <p style={{ fontSize: '18px', color: 'var(--text-secondary)', marginTop: '12px', letterSpacing: '0.3px' }}>
          Turn your adventures into cinematic flyovers
        </p>
      </div>

      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={handleBrowse}
        style={{
          position: 'relative', zIndex: 1,
          width: '560px', height: '280px',
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          background: isDragActive ? 'rgba(240,160,80,0.06)' : 'var(--bg-panel)',
          backdropFilter: 'var(--glass-blur)',
          border: `2px dashed ${isDragActive ? 'var(--accent-primary)' : 'var(--border-subtle)'}`,
          borderRadius: 'var(--radius-lg)',
          cursor: 'pointer',
          transition: 'all var(--transition-base)',
          boxShadow: isDragActive ? '0 0 40px rgba(240,160,80,0.1), var(--shadow-lg)' : 'var(--shadow-lg)'
        }}
      >
        <div style={{ fontSize: '52px', marginBottom: '20px', opacity: isDragActive ? 1 : 0.5, transition: 'opacity var(--transition-base)' }}>⛰️</div>
        <h3 style={{ marginBottom: '8px', fontSize: '16px', fontWeight: 500 }}>Drag & Drop your GPX file here</h3>
        <p style={{ color: 'var(--text-muted)', marginBottom: '24px', fontSize: '14px' }}>or click to browse</p>
        <button className="btn btn-primary" onClick={(e) => { e.stopPropagation(); handleBrowse(); }} style={{ padding: '10px 28px' }}>
          Browse Files
        </button>
      </div>

      <p style={{ position: 'relative', zIndex: 1, marginTop: '32px', color: 'var(--text-muted)', fontSize: '13px' }}>
        Supported formats: GPX, FIT
      </p>
    </div>
  );
}
