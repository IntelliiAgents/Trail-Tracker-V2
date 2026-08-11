import React, { useState } from 'react';

export default function ControlPanel({ settings, onSettingsChange }) {
  const [collapsed, setCollapsed] = useState(false);

  const styles = {
    panel: {
      position: 'absolute', top: '20px', right: '20px', zIndex: 10,
      width: '320px', padding: '15px', display: 'flex', flexDirection: 'column', gap: '15px'
    },
    header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' },
    section: { display: 'flex', flexDirection: 'column', gap: '8px' },
    labelRow: { display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: 'var(--text-secondary)' }
  };

  return (
    <div className="glass-panel" style={styles.panel}>
      <div style={styles.header} onClick={() => setCollapsed(!collapsed)}>
        <h3>Settings</h3>
        <span>{collapsed ? '▼' : '▲'}</span>
      </div>

      {!collapsed && (
        <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={styles.section}>
            <div style={styles.labelRow}><span>Video Duration</span><span>{settings.duration}s</span></div>
            <input type="range" min="30" max="120" step="5" value={settings.duration} onChange={(e) => onSettingsChange('duration', Number(e.target.value))} />
          </div>

          <div style={styles.section}>
            <div style={styles.labelRow}><span>Camera Height</span><span>{settings.cameraHeight}m</span></div>
            <input type="range" min="200" max="2000" step="50" value={settings.cameraHeight} onChange={(e) => onSettingsChange('cameraHeight', Number(e.target.value))} />
          </div>

          <div style={styles.section}>
            <div style={styles.labelRow}><span>Camera Tilt</span><span>{settings.cameraTilt}°</span></div>
            <input type="range" min="30" max="75" step="1" value={settings.cameraTilt} onChange={(e) => onSettingsChange('cameraTilt', Number(e.target.value))} />
          </div>

          <div style={styles.section}>
            <div style={styles.labelRow}><span>Terrain Exaggeration</span><span>{settings.terrainExaggeration}x</span></div>
            <input type="range" min="1.0" max="3.0" step="0.1" value={settings.terrainExaggeration} onChange={(e) => onSettingsChange('terrainExaggeration', Number(e.target.value))} />
          </div>

          <div style={styles.section}>
            <div style={styles.labelRow}><span>Map Style</span></div>
            <select value={settings.mapStyle} onChange={(e) => onSettingsChange('mapStyle', e.target.value)}>
              <option value="mapbox://styles/mapbox/satellite-v9">Satellite</option>
              <option value="mapbox://styles/mapbox/outdoors-v12">Outdoors</option>
              <option value="mapbox://styles/mapbox/satellite-streets-v12">Satellite Streets</option>
            </select>
          </div>
          
          <div style={styles.section}>
            <div style={styles.labelRow}><span>Route Width</span><span>{settings.routeWidth}px</span></div>
            <input type="range" min="1" max="6" step="1" value={settings.routeWidth} onChange={(e) => onSettingsChange('routeWidth', Number(e.target.value))} />
          </div>
        </div>
      )}
    </div>
  );
}
