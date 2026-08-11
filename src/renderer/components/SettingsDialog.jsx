import React, { useState } from 'react';

export default function SettingsDialog({ onSave, onClose, hasToken }) {
  const [token, setToken] = useState('');

  return (
    <div style={{
      position: 'absolute', top: 0, left: 0, width: '100vw', height: '100vh',
      background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(10px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100
    }}>
      <div className="glass-panel animate-slide-up" style={{ width: '450px', padding: '30px' }}>
        <h2 style={{ marginBottom: '20px' }}>Setup Mapbox</h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '20px', fontSize: '14px' }}>
          Trail Tracker requires a Mapbox API token to render maps. You can get one for free at <a href="https://account.mapbox.com" target="_blank" rel="noreferrer" style={{ color: 'var(--accent-primary)', textDecoration: 'none' }}>mapbox.com/account</a>.
        </p>
        
        <input 
          type="password" 
          placeholder="pk.eyJ1Ijo..." 
          value={token}
          onChange={(e) => setToken(e.target.value)}
          style={{ marginBottom: '25px' }}
        />

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '15px' }}>
          {hasToken && <button className="btn btn-secondary" onClick={onClose}>Cancel</button>}
          <button className="btn btn-primary" onClick={() => onSave(token)} disabled={!token.startsWith('pk.')}>
            Save Token
          </button>
        </div>
      </div>
    </div>
  );
}
