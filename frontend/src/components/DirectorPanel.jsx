const SLIDERS = [
  { key: 'drama', label: 'Drama Level', description: 'S-curve contrast crush', min: 0, max: 100, accentColor: '#e24b4a', icon: '◈' },
  { key: 'suspense', label: 'Suspense Index', description: 'Edge vignette darkness', min: 0, max: 100, accentColor: '#7F77DD', icon: '◉' },
  { key: 'heroic', label: 'Heroic Framing', description: 'Teal-orange split grade', min: 0, max: 100, accentColor: '#ef9f27', icon: '◆' },
  { key: 'saturation', label: 'Saturation', description: 'Color intensity', min: 0, max: 100, accentColor: '#1d9e75', icon: '◎' },
  { key: 'vignette', label: 'Vignette', description: 'Lens edge falloff', min: 0, max: 100, accentColor: '#B4B2A9', icon: '○' },
  { key: 'grain', label: 'Film Grain', description: 'Analog noise texture', min: 0, max: 100, accentColor: '#888780', icon: '∷' },
  { key: 'color_temp', label: 'Color Temperature', description: 'Cool ← neutral → warm', min: -100, max: 100, accentColor: '#ef9f27', icon: '◐', bipolar: true },
]

export default function DirectorPanel({ params, onChange, isProcessing }) {
  return (
    <aside style={{ background: 'var(--surface)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <div style={{ padding: '14px 20px', borderBottom: '0.5px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontFamily: 'var(--font-display)', fontSize: 16, letterSpacing: 2 }}>DIRECTOR</span>
        <span style={{ fontSize: 9, color: isProcessing ? 'var(--accent)' : 'var(--text-muted)', letterSpacing: 1 }}>
          {isProcessing ? 'PROCESSING' : 'STANDBY'}
        </span>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '8px 0' }}>
        {SLIDERS.map(slider => (
          <SliderRow key={slider.key} slider={slider} value={params[slider.key]} onChange={(v) => onChange(slider.key, v)} />
        ))}
      </div>

      <div style={{ padding: '12px 20px', borderTop: '0.5px solid var(--border)', background: 'var(--surface-2)' }}>
        <p style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-serif)', fontStyle: 'italic', lineHeight: 1.6 }}>
          Pipeline: Color Temp → Saturation → S-Curve LUT → Split Grade → Vignette → Grain
        </p>
      </div>
    </aside>
  )
}

function SliderRow({ slider, value, onChange }) {
  const { label, description, min, max, accentColor, icon, bipolar } = slider
  const pct = ((value - min) / (max - min)) * 100
  const displayVal = bipolar ? (value > 0 ? `+${value}` : `${value}`) : value

  return (
    <div style={{ padding: '12px 20px', borderBottom: '0.5px solid var(--border)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <span style={{ fontSize: 12, color: accentColor }}>{icon}</span>
          <div>
            <div style={{ fontSize: 11, letterSpacing: 0.5 }}>{label.toUpperCase()}</div>
            <div style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-serif)', fontStyle: 'italic', marginTop: 1 }}>{description}</div>
          </div>
        </div>
        <span style={{ fontSize: 12, color: accentColor, minWidth: 32, textAlign: 'right', fontWeight: 500 }}>{displayVal}</span>
      </div>
      <input type="range" min={min} max={max} step={1} value={value} onChange={e => onChange(Number(e.target.value))} />
    </div>
  )
}