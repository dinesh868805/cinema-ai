import { useState, useCallback, useRef, useEffect } from 'react'
import VideoCanvas from './components/VideoCanvas.jsx'
import DirectorPanel from './components/DirectorPanel.jsx'
import StylePresets from './components/StylePresets.jsx'

const DEFAULT_PARAMS = {
  drama: 50, suspense: 50, heroic: 50,
  saturation: 50, vignette: 50, grain: 20, color_temp: 0,
}

export default function App() {
  const [params, setParams] = useState(DEFAULT_PARAMS)
  const [processedImage, setProcessedImage] = useState(null)
  const [sourceImage, setSourceImage] = useState(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [presets, setPresets] = useState({})
  const [activePreset, setActivePreset] = useState(null)
  const [mode, setMode] = useState('upload')
  const [isLive, setIsLive] = useState(false)
  const debounceRef = useRef(null)

  useEffect(() => {
    fetch('/api/presets').then(r => r.json()).then(setPresets).catch(console.error)
  }, [])

  const processImage = useCallback(async (imgB64, overrideParams) => {
    const p = overrideParams || params
    if (!imgB64) return
    setIsProcessing(true)
    try {
      const res = await fetch('/api/process/frame', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: imgB64, params: p }),
      })
      const data = await res.json()
      if (data.success) setProcessedImage(data.image)
    } catch (err) {
      console.error('Processing error:', err)
    } finally {
      setIsProcessing(false)
    }
  }, [params])

  const handleParamChange = useCallback((key, value) => {
    setParams(prev => {
      const next = { ...prev, [key]: value }
      if (sourceImage) {
        clearTimeout(debounceRef.current)
        debounceRef.current = setTimeout(() => processImage(sourceImage, next), 60)
      }
      return next
    })
    setActivePreset(null)
  }, [sourceImage, processImage])

  const handlePresetSelect = useCallback((presetKey) => {
    const preset = presets[presetKey]
    if (!preset) return
    const { name, description, ...presetParams } = preset
    setParams(presetParams)
    setActivePreset(presetKey)
    if (sourceImage) processImage(sourceImage, presetParams)
  }, [presets, sourceImage, processImage])

  const handleImageUpload = useCallback(async (file) => {
    const reader = new FileReader()
    reader.onload = async (e) => {
      const b64 = e.target.result
      setSourceImage(b64)
      setProcessedImage(null)
      await processImage(b64)
    }
    reader.readAsDataURL(file)
  }, [processImage])

  return (
    <div style={{ display: 'grid', gridTemplateRows: 'auto 1fr', height: '100vh', background: 'var(--black)', overflow: 'hidden' }}>
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 24px', borderBottom: '0.5px solid var(--border)', background: 'var(--surface)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span style={{ fontFamily: 'var(--font-display)', fontSize: 26, letterSpacing: 3 }}>CINEMA AI</span>
          <span style={{ fontSize: 10, color: 'var(--text-muted)', borderLeft: '0.5px solid var(--border)', paddingLeft: 14, letterSpacing: 1 }}>STYLIZER & DIRECTOR</span>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {isLive && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--accent)', display: 'block' }} />
              <span style={{ fontSize: 10, color: 'var(--accent)', letterSpacing: 1 }}>LIVE</span>
            </div>
          )}
          <div style={{ display: 'flex', background: 'var(--surface-2)', border: '0.5px solid var(--border)', borderRadius: 6, padding: 2, gap: 2 }}>
            {['upload', 'webcam'].map(m => (
              <button key={m} onClick={() => { setMode(m); setIsLive(false) }}
                style={{ padding: '4px 12px', borderRadius: 4, fontSize: 10, letterSpacing: 1, textTransform: 'uppercase', background: mode === m ? 'var(--surface-3)' : 'transparent', color: mode === m ? 'var(--text-primary)' : 'var(--text-muted)', border: mode === m ? '0.5px solid var(--border-hover)' : 'none' }}>
                {m}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', overflow: 'hidden' }}>
        <div style={{ display: 'grid', gridTemplateRows: '1fr auto', borderRight: '0.5px solid var(--border)', overflow: 'hidden' }}>
          <VideoCanvas mode={mode} sourceImage={sourceImage} processedImage={processedImage} isProcessing={isProcessing} onUpload={handleImageUpload} params={params} onLiveFrame={(b64) => processImage(b64)} onLiveChange={setIsLive} />
          <StylePresets presets={presets} activePreset={activePreset} onSelect={handlePresetSelect} />
        </div>
        <DirectorPanel params={params} onChange={handleParamChange} isProcessing={isProcessing} />
      </div>
    </div>
  )
}