const PRESET_COLORS = {
  nolan:     { accent: '#378ADD', bg: 'rgba(55,138,221,0.08)',  border: 'rgba(55,138,221,0.25)' },
  villeneuve:{ accent: '#EF9F27', bg: 'rgba(239,159,39,0.08)',  border: 'rgba(239,159,39,0.25)' },
  bay:       { accent: '#E24B4A', bg: 'rgba(226,75,74,0.08)',   border: 'rgba(226,75,74,0.25)'  },
  kubrick:   { accent: '#B4B2A9', bg: 'rgba(180,178,169,0.08)', border: 'rgba(180,178,169,0.25)'},
  tarantino: { accent: '#1D9E75', bg: 'rgba(29,158,117,0.08)',  border: 'rgba(29,158,117,0.25)' },
}

export default function StylePresets({ presets, activePreset, onSelect }) {
  if (!Object.keys(presets).length) return null
  return (
    <div style={{ borderTop: '0.5px solid var(--border)', background: 'var(--surface)', padding: '10px 16px', display: 'flex', alignItems: 'center', gap: 10, overflowX: 'auto' }}>
      <span style={{ fontSize: 9, color: 'var(--text-muted)', letterSpacing: 1.5, whiteSpace: 'nowrap', flexShrink: 0 }}>DIRECTORS</span>
      {Object.entries(presets).map(([key, preset]) => {
        const colors = PRESET_COLORS[key] || { accent: 'var(--text-secondary)', bg: 'transparent', border: 'var(--border)' }
        const isActive = activePreset === key
        return (
          <button key={key} onClick={() => onSelect(key)} title={preset.description}
            style={{ flexShrink: 0, padding: '5px 14px', borderRadius: 4, fontSize: 10, letterSpacing: 1, textTransform: 'uppercase', color: isActive ? colors.accent : 'var(--text-secondary)', background: isActive ? colors.bg : 'transparent', border: `0.5px solid ${isActive ? colors.border : 'var(--border)'}`, cursor: 'pointer', whiteSpace: 'nowrap' }}>
            {preset.name}
          </button>
        )
      })}
    </div>
  )
}