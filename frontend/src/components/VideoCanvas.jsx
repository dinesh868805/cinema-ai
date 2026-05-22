import { useRef, useState, useEffect, useCallback } from 'react'

export default function VideoCanvas({ mode, sourceImage, processedImage, isProcessing, onUpload, onLiveFrame, onLiveChange }) {
  const [isDragging, setIsDragging] = useState(false)
  const [webcamActive, setWebcamActive] = useState(false)
  const [showOriginal, setShowOriginal] = useState(false)
  const webcamRef = useRef(null)
  const streamRef = useRef(null)
  const frameLoopRef = useRef(null)
  const canvasRef = useRef(null)

  useEffect(() => { if (mode !== 'webcam') stopWebcam() }, [mode])
  useEffect(() => () => stopWebcam(), [])

  const stopWebcam = () => {
    cancelAnimationFrame(frameLoopRef.current)
    if (streamRef.current) { streamRef.current.getTracks().forEach(t => t.stop()); streamRef.current = null }
    setWebcamActive(false)
    onLiveChange(false)
  }

  const startWebcam = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } })
      streamRef.current = stream
      webcamRef.current.srcObject = stream
      await webcamRef.current.play()
      setWebcamActive(true)
      onLiveChange(true)
      captureLoop()
    } catch { alert('Camera access denied or unavailable.') }
  }

  const captureLoop = useCallback(() => {
    const tick = () => {
      if (!webcamRef.current || !canvasRef.current || !streamRef.current) return
      const ctx = canvasRef.current.getContext('2d')
      canvasRef.current.width = webcamRef.current.videoWidth
      canvasRef.current.height = webcamRef.current.videoHeight
      ctx.drawImage(webcamRef.current, 0, 0)
      onLiveFrame(canvasRef.current.toDataURL('image/jpeg', 0.7))
      frameLoopRef.current = requestAnimationFrame(tick)
    }
    tick()
  }, [onLiveFrame])

  const handleDrop = (e) => { e.preventDefault(); setIsDragging(false); const f = e.dataTransfer.files[0]; if (f?.type.startsWith('image/')) onUpload(f) }
  const displayImage = showOriginal ? sourceImage : (processedImage || sourceImage)

  return (
    <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', overflow: 'hidden', background: 'var(--black)' }}>
      <video ref={webcamRef} style={{ display: 'none' }} muted playsInline />
      <canvas ref={canvasRef} style={{ display: 'none' }} />

      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'hidden', background: mode === 'upload' && !displayImage ? 'var(--surface)' : 'var(--black)', border: isDragging ? '1px dashed var(--accent)' : 'none' }}
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}>

        {mode === 'upload' && !displayImage && (
          <div style={{ textAlign: 'center', padding: 40 }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 42, letterSpacing: 4, color: isDragging ? 'var(--accent)' : 'var(--text-muted)', marginBottom: 16 }}>
              {isDragging ? 'DROP IT' : 'FRAME ZERO'}
            </div>
            <p style={{ color: 'var(--text-muted)', marginBottom: 24, fontFamily: 'var(--font-serif)', fontStyle: 'italic' }}>drag & drop an image or</p>
            <label>
              <input type="file" accept="image/*" onChange={e => onUpload(e.target.files[0])} style={{ display: 'none' }} />
              <span style={{ padding: '8px 20px', border: '0.5px solid var(--border-hover)', borderRadius: 4, fontSize: 11, cursor: 'pointer', color: 'var(--text-primary)' }}>choose file</span>
            </label>
          </div>
        )}

        {mode === 'webcam' && !webcamActive && (
          <div style={{ textAlign: 'center', padding: 40 }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 42, letterSpacing: 4, color: 'var(--text-muted)', marginBottom: 16 }}>LIVE FEED</div>
            <p style={{ color: 'var(--text-muted)', marginBottom: 24, fontFamily: 'var(--font-serif)', fontStyle: 'italic' }}>Real-time cinematic grading</p>
            <button onClick={startWebcam} style={{ padding: '8px 20px', border: '0.5px solid var(--accent)', borderRadius: 4, fontSize: 11, color: 'var(--accent)', background: 'transparent', cursor: 'pointer' }}>● start camera</button>
          </div>
        )}

        {displayImage && <img src={displayImage} alt="Cinema preview" style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', display: 'block', opacity: isProcessing ? 0.85 : 1 }} />}
        {webcamActive && processedImage && <img src={processedImage} alt="Live" style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', position: 'absolute' }} />}

        {isProcessing && (
          <div style={{ position: 'absolute', top: 12, right: 12, display: 'flex', alignItems: 'center', gap: 6, background: 'rgba(0,0,0,0.7)', padding: '4px 10px', borderRadius: 4, border: '0.5px solid var(--border)' }}>
            <span style={{ fontSize: 10, color: 'var(--text-muted)', letterSpacing: 1 }}>● RENDERING</span>
          </div>
        )}
      </div>

      {(sourceImage || webcamActive) && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 16px', borderTop: '0.5px solid var(--border)', background: 'var(--surface)' }}>
          <div style={{ display: 'flex', gap: 8 }}>
            {mode === 'upload' && sourceImage && (
              <button onMouseDown={() => setShowOriginal(true)} onMouseUp={() => setShowOriginal(false)} onMouseLeave={() => setShowOriginal(false)}
                style={{ fontSize: 10, padding: '4px 10px', border: '0.5px solid var(--border)', borderRadius: 4, background: 'var(--surface-2)', color: 'var(--text-secondary)', letterSpacing: 1, textTransform: 'uppercase' }}>
                hold to compare
              </button>
            )}
            {mode === 'upload' && (
              <label>
                <input type="file" accept="image/*" onChange={e => onUpload(e.target.files[0])} style={{ display: 'none' }} />
                <span style={{ fontSize: 10, padding: '4px 10px', border: '0.5px solid var(--border)', borderRadius: 4, background: 'var(--surface-2)', color: 'var(--text-secondary)', letterSpacing: 1, textTransform: 'uppercase', cursor: 'pointer' }}>new image</span>
              </label>
            )}
            {webcamActive && <button onClick={stopWebcam} style={{ fontSize: 10, padding: '4px 10px', border: '0.5px solid var(--border)', borderRadius: 4, background: 'var(--surface-2)', color: 'var(--accent)', letterSpacing: 1, textTransform: 'uppercase' }}>stop camera</button>}
          </div>
          {processedImage && mode === 'upload' && (
            <a href={processedImage} download="cinema-stylized.jpg" style={{ fontSize: 10, padding: '4px 10px', border: '0.5px solid var(--border)', borderRadius: 4, background: 'var(--surface-2)', color: 'var(--accent-amber)', letterSpacing: 1, textTransform: 'uppercase', textDecoration: 'none' }}>↓ export</a>
          )}
        </div>
      )}
    </div>
  )
}