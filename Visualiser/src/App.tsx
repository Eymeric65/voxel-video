import { useEffect, useMemo, useRef, useState } from 'react'
import './App.css'
import { TerrainTuning } from './core/terrainTuning'

import { ThreeDVisualizer } from './components/ThreeDVisualizer'
import { LANGS, articleUrl, initialLang, rememberLang, t, type Key, type Lang } from './i18n'

type TerrainRenderResult = {
  width: number
  height: number
  heightMapBuffer: ArrayBuffer
  shadedPixelsBuffer: ArrayBuffer
  rawPixelsBuffer: ArrayBuffer
  perlinContribBuffer: ArrayBuffer
  valueContribBuffer: ArrayBuffer
}

type WorkerResponse =
  | { type: 'ready' }
  | { type: 'result'; requestId: number; payload: TerrainRenderResult }
  | { type: 'error'; requestId?: number; message: string }

const defaultSeed = 8742
const defaultSize = 512

function createImageDataFromBuffer(buffer: ArrayBuffer, width: number, height: number) {
  return new ImageData(new Uint8ClampedArray(buffer), width, height)
}

function drawCanvas(canvas: HTMLCanvasElement | null, buffer: ArrayBuffer, width: number, height: number) {
  if (!canvas) {
    return
  }

  const context = canvas.getContext('2d')
  if (!context) {
    return
  }

  canvas.width = width
  canvas.height = height
  context.putImageData(createImageDataFromBuffer(buffer, width, height), 0, 0)
}

// The status line: a message key and its numbers, so it follows a language switch; or the
// worker's own error text.
type Status = { key: Key; vars?: Record<string, number> } | { raw: string }

// The terrain settings, in the order of the panel, with their range.
const TUNING: { key: keyof TerrainTuning & Key; min: number; max: number }[] = [
  { key: 'water_line', min: 0, max: 1 },
  { key: 'shore_line', min: 0, max: 1 },
  { key: 'mountain_start', min: 0, max: 1 },
  { key: 'mountain_end', min: 0, max: 1 },
  { key: 'grass_line', min: 0, max: 1 },
  { key: 'snow_line', min: 0, max: 1 },
  { key: 'base_strength', min: 0, max: 2 },
  { key: 'value_strength', min: 0, max: 1 },
  { key: 'land_bias', min: -0.5, max: 0.5 },
]
const DEFAULTS = new TerrainTuning()

function App() {
  const workerRef = useRef<Worker | null>(null)
  const generationTokenRef = useRef(0)

  const mainCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const rawCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const perlinCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const valueCanvasRef = useRef<HTMLCanvasElement | null>(null)

  const [lang, setLang] = useState<Lang>(initialLang)
  const [seed, setSeed] = useState(String(defaultSeed))
  const [size, setSize] = useState(String(defaultSize))
  const [heightScale, setHeightScale] = useState(0.5)
  const [tuning, setTuning] = useState(new TerrainTuning())
  const [isTuningCollapsed, setIsTuningCollapsed] = useState(true)
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle')
  const [statusMessage, setStatusMessage] = useState<Status>({ key: 'idle' })
  const [terrain, setTerrain] = useState<TerrainRenderResult | null>(null)

  useEffect(() => {
    rememberLang(lang)
    document.title = `${t(lang, 'title')} · Eymeric Chauchat`
  }, [lang])

  useEffect(() => {
    const worker = new Worker(new URL('./workers/terrainWorker.ts', import.meta.url), { type: 'module' })
    workerRef.current = worker

    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      if (event.data.type === 'ready') {
        return
      }

      if (event.data.type === 'error') {
        setStatus('error')
        setStatusMessage({ raw: event.data.message })
        return
      }

      if (event.data.type === 'result') {
        if (event.data.requestId !== generationTokenRef.current) {
          return
        }

        setTerrain(event.data.payload)
        setStatus('ready')
        setStatusMessage({ key: 'ready', vars: { n: event.data.payload.width, m: event.data.payload.height } })
      }
    }

    worker.onerror = (error) => {
      setStatus('error')
      setStatusMessage(error.message ? { raw: error.message } : { key: 'workerError' })
    }

    return () => {
      worker.terminate()
      workerRef.current = null
    }
  }, [])

  useEffect(() => {
    if (!terrain) {
      return
    }

    drawCanvas(mainCanvasRef.current, terrain.shadedPixelsBuffer, terrain.width, terrain.height)
    drawCanvas(rawCanvasRef.current, terrain.rawPixelsBuffer, terrain.width, terrain.height)
    drawCanvas(perlinCanvasRef.current, terrain.perlinContribBuffer, terrain.width, terrain.height)
    drawCanvas(valueCanvasRef.current, terrain.valueContribBuffer, terrain.width, terrain.height)
  }, [terrain])

  const generateTerrain = () => {
    const parsedSeed = Number(seed)
    const parsedSize = Number(size)

    if (!Number.isInteger(parsedSeed) || !Number.isInteger(parsedSize) || parsedSize < 64 || parsedSize > 1024) {
      setStatus('error')
      setStatusMessage({ key: 'badInput' })
      return
    }

    const worker = workerRef.current
    if (!worker) {
      setStatus('error')
      setStatusMessage({ key: 'notReady' })
      return
    }

    generationTokenRef.current += 1
    const requestId = generationTokenRef.current

    setStatus('loading')
    setStatusMessage({ key: 'loading', vars: { n: parsedSize } })

    worker.postMessage({
      type: 'generate',
      requestId,
      seed: parsedSeed,
      size: parsedSize,
      tuning: tuning,
    })
  }

  useEffect(() => {
    if (workerRef.current) {
      generateTerrain()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const terrainData = useMemo(() => {
    if (!terrain) return null
    return {
      heightMap: new Float32Array(terrain.heightMapBuffer),
      rawPixels: new Uint8ClampedArray(terrain.rawPixelsBuffer),
      width: terrain.width,
      height: terrain.height
    }
  }, [terrain])

  const message = 'raw' in statusMessage ? statusMessage.raw : t(lang, statusMessage.key, statusMessage.vars)
  const previews: { key: Key; ref: typeof mainCanvasRef }[] = [
    { key: 'shaded', ref: mainCanvasRef },
    { key: 'raw', ref: rawCanvasRef },
    { key: 'perlin', ref: perlinCanvasRef },
    { key: 'value', ref: valueCanvasRef },
  ]

  return (
    <div className="app-shell">
      <aside className="control-panel">
        <header className="brand-bar">
          <a className="brand" href={articleUrl(lang)}>
            <span className="logo" aria-hidden="true" />
            Eymeric Chauchat
          </a>
          <nav className="langs" aria-label="Language">
            {(Object.keys(LANGS) as Lang[]).map((code) => (
              <button key={code} type="button" lang={code} aria-pressed={code === lang} onClick={() => setLang(code)}>
                {LANGS[code]}
              </button>
            ))}
          </nav>
        </header>

        <div className="panel-copy">
          <p className="eyebrow">{t(lang, 'eyebrow')}</p>
          <h1>{t(lang, 'title')}</h1>
          <p className="intro">{t(lang, 'intro')}</p>
          <p className="links">
            <a className="link-article" href={articleUrl(lang)}>← {t(lang, 'article')}</a>
            <a href="https://www.youtube.com/@eymericchauchat" target="_blank" rel="noopener noreferrer">{t(lang, 'youtube')} ↗</a>
            <a href="https://github.com/Eymeric65/voxel-video" target="_blank" rel="noopener noreferrer">{t(lang, 'code')} ↗</a>
            <a href="https://ko-fi.com/eymericchauchat" target="_blank" rel="noopener noreferrer">Ko-fi ↗</a>
          </p>
        </div>

        <div className="controls">
          <label>
            <span className="label">{t(lang, 'seed')}</span>
            <div className="input-with-button">
              <input type="number" value={seed} onChange={(event) => setSeed(event.target.value)} />
              <button
                className="small-button"
                type="button"
                title={t(lang, 'randomSeed')}
                aria-label={t(lang, 'randomSeed')}
                onClick={() => setSeed(String(Math.floor(Math.random() * 10000)))}
              >
                ⚄
              </button>
            </div>
          </label>

          <label>
            <span className="label">{t(lang, 'size')}</span>
            <input type="number" min="64" max="1024" step="64" value={size} onChange={(event) => setSize(event.target.value)} />
          </label>

          <label>
            <span className="label">
              {t(lang, 'heightScale')} <output>{heightScale.toFixed(2)}</output>
            </span>
            <input
              type="range"
              min="0.05"
              max="2.5"
              step="0.05"
              value={heightScale}
              onChange={(event) => setHeightScale(Number(event.target.value))}
            />
          </label>

          <div className="section-header">
            <button
              type="button"
              className="section-title"
              aria-expanded={!isTuningCollapsed}
              onClick={() => setIsTuningCollapsed(!isTuningCollapsed)}
            >
              {t(lang, 'settings')} <span className={`collapse-icon ${isTuningCollapsed ? '' : 'open'}`}>▾</span>
            </button>
            {!isTuningCollapsed && (
              <button className="text-button" type="button" onClick={() => setTuning(new TerrainTuning())}>
                {t(lang, 'reset')}
              </button>
            )}
          </div>

          {!isTuningCollapsed && (
            <div className="collapsible-content">
              {TUNING.map(({ key, min, max }) => (
                <label key={key} title={`${DEFAULTS[key]}`}>
                  <span className="label">
                    {t(lang, key)} <output>{Number(tuning[key]).toFixed(2)}</output>
                  </span>
                  <input
                    type="range"
                    min={min}
                    max={max}
                    step="0.01"
                    value={tuning[key]}
                    onChange={(e) => setTuning((prev) => ({ ...prev, [key]: Number(e.target.value) }))}
                  />
                </label>
              ))}
            </div>
          )}

          <button className="generate-button" type="button" onClick={generateTerrain}>
            {t(lang, 'generate')} <span aria-hidden="true">→</span>
          </button>
        </div>

        <p className="hint">{t(lang, 'hint')}</p>
        <p className="status-line" role="status">{message}</p>
      </aside>

      <main className="viewer-panel">
        <section className="hero-map">
          <div className="map-frame">
            {terrainData ? (
              <ThreeDVisualizer
                heightMap={terrainData.heightMap}
                rawPixels={terrainData.rawPixels}
                width={terrainData.width}
                height={terrainData.height}
                heightScale={heightScale}
              />
            ) : null}

            <div className="map-overlay-info">
              <p>{t(lang, 'view3d')}</p>
              <strong>{terrain ? `${terrain.width} × ${terrain.height}` : t(lang, 'noData')}</strong>
            </div>

            {status !== 'ready' ? (
              <div className="loading-overlay">
                <span className="eyebrow">{t(lang, status === 'error' ? 'failed' : 'generating')}</span>
                <strong>{message}</strong>
              </div>
            ) : null}
          </div>
        </section>

        <section className="preview-grid">
          {previews.map(({ key, ref }) => (
            <article className="preview-card" key={key}>
              <p className="preview-label">{t(lang, key)}</p>
              <div className="preview-canvas-wrapper">
                <canvas ref={ref} className="preview-canvas" />
                {status === 'loading' && <div className="mini-loading-shimmer" />}
              </div>
            </article>
          ))}
        </section>
      </main>
    </div>
  )
}

export default App
