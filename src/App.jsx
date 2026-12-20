import { useCallback, useRef, useState } from 'react'
import exifr from 'exifr'
import './App.css'

const DEMOS = [
  { label: 'Sample 1 — mountains (Canon EOS R6, New Delhi)', url: '/sample-mountains.jpg', name: 'sample-mountains.jpg' },
  { label: 'Sample 2 — city at night (iPhone 15 Pro, Mumbai)', url: '/sample-city.jpg', name: 'sample-city.jpg' },
]

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function formatValue(v) {
  if (v === undefined || v === null || v === '') return null
  if (v instanceof Date) return v.toLocaleString()
  if (Array.isArray(v)) {
    // rational [num, den] or GPS arrays
    if (v.length === 2 && typeof v[0] === 'number' && typeof v[1] === 'number') {
      return v[1] === 1 ? String(v[0]) : `${v[0]}/${v[1]}`
    }
    return v.map((x) => (typeof x === 'number' ? x.toFixed(4) : String(x))).join(', ')
  }
  if (typeof v === 'object') return JSON.stringify(v)
  return String(v)
}

function exposureLabel(v) {
  if (typeof v === 'number') return v >= 1 ? `${v}s` : `1/${Math.round(1 / v)}s`
  return formatValue(v)
}

function fNumberLabel(v) {
  if (typeof v === 'number') return `f/${v}`
  return formatValue(v)
}

function flashLabel(v) {
  if (v === undefined || v === null) return null
  if (typeof v === 'number') return v === 0 ? 'Did not fire' : `Fired (code ${v})`
  return formatValue(v)
}

function orientationLabel(v) {
  if (v === undefined || v === null) return null
  if (typeof v === 'string') return v
  const map = { 1: 'Normal', 2: 'Mirrored horizontally', 3: 'Rotated 180°', 4: 'Mirrored vertically', 5: 'Mirrored + rotated 90° CCW', 6: 'Rotated 90° CW', 7: 'Mirrored + rotated 90° CW', 8: 'Rotated 90° CCW' }
  return map[v] ? `${v} — ${map[v]}` : String(v)
}

function buildRows(exif) {
  if (!exif) return []
  const rows = []
  const add = (label, value) => {
    if (value !== null && value !== undefined && value !== '') rows.push({ label, value })
  }
  add('Camera make', exif.Make)
  add('Camera model', exif.Model)
  add('Lens model', exif.LensModel || exif.LensMake)
  add('Software', exif.Software)
  add('Date/time taken', exif.DateTimeOriginal ? formatValue(exif.DateTimeOriginal) : null)
  add('Date/time digitized', exif.DateTimeDigitized ? formatValue(exif.DateTimeDigitized) : null)
  add('Date/time modified', exif.DateTime ? formatValue(exif.DateTime) : null)
  if (exif.latitude !== undefined && exif.longitude !== undefined) {
    add('GPS latitude', `${exif.latitude.toFixed(6)}° ${exif.latitude >= 0 ? 'N' : 'S'}`)
    add('GPS longitude', `${exif.longitude.toFixed(6)}° ${exif.longitude >= 0 ? 'E' : 'W'}`)
  }
  add('GPS altitude', exif.GPSAltitude !== undefined ? `${exif.GPSAltitude} m` : null)
  add('Exposure time', exif.ExposureTime !== undefined ? exposureLabel(exif.ExposureTime) : null)
  add('Aperture', exif.FNumber !== undefined ? fNumberLabel(exif.FNumber) : null)
  add('ISO speed', exif.ISO)
  add('Focal length', exif.FocalLength !== undefined ? `${formatValue(exif.FocalLength)} mm` : null)
  add('Focal length (35mm equiv.)', exif.FocalLengthIn35mmFilm ? `${exif.FocalLengthIn35mmFilm} mm` : null)
  add('Flash', flashLabel(exif.Flash))
  add('Orientation', orientationLabel(exif.Orientation))
  add('Colour space', exif.ColorSpace === 1 ? 'sRGB' : exif.ColorSpace)
  add('White balance', exif.WhiteBalance === 0 ? 'Auto' : exif.WhiteBalance === 1 ? 'Manual' : exif.WhiteBalance)
  add('Image width (EXIF)', exif.ExifImageWidth || exif.ImageWidth)
  add('Image height (EXIF)', exif.ExifImageHeight || exif.ImageHeight)
  add('Artist / author', exif.Artist)
  add('Copyright', exif.Copyright)
  add('Description', exif.ImageDescription)
  return rows
}

function countExifFields(exif) {
  if (!exif) return 0
  return Object.keys(exif).filter((k) => exif[k] !== undefined && exif[k] !== null && exif[k] !== '').length
}

export default function App() {
  const [fileInfo, setFileInfo] = useState(null)
  const [preview, setPreview] = useState(null)
  const [exif, setExif] = useState(null)
  const [exifChecked, setExifChecked] = useState(false)
  const [dimensions, setDimensions] = useState(null)
  const [dragOver, setDragOver] = useState(false)
  const [error, setError] = useState(null)
  const [stripped, setStripped] = useState(null) // { url, name, size, fieldsRemoved, removedLabels }
  const [stripping, setStripping] = useState(false)
  const inputRef = useRef(null)

  const loadFile = useCallback(async (file) => {
    if (!file || !file.type.startsWith('image/')) {
      setError('Please choose an image file (JPEG, PNG, WebP…).')
      return
    }
    setError(null)
    setStripped(null)
    setExif(null)
    setExifChecked(false)
    setDimensions(null)
    const url = URL.createObjectURL(file)
    setPreview(url)
    setFileInfo({ name: file.name, type: file.type, size: file.size })

    const img = new Image()
    img.onload = () => setDimensions({ width: img.naturalWidth, height: img.naturalHeight })
    img.src = url

    try {
      const data = await exifr.parse(file, { tiff: true, exif: true, gps: true, iptc: true, xmp: true, icc: false })
      setExif(data || null)
    } catch {
      setExif(null)
    }
    setExifChecked(true)
  }, [])

  const loadDemo = useCallback(async (demo) => {
    try {
      const res = await fetch(demo.url)
      const blob = await res.blob()
      await loadFile(new File([blob], demo.name, { type: blob.type || 'image/jpeg' }))
    } catch {
      setError('Could not load the sample photo. Check your connection and try again.')
    }
  }, [loadFile])

  const stripMetadata = useCallback(async () => {
    if (!preview || !fileInfo) return
    setStripping(true)
    try {
      const img = new Image()
      await new Promise((resolve, reject) => {
        img.onload = resolve
        img.onerror = reject
        img.src = preview
      })
      const canvas = document.createElement('canvas')
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 0, 0)
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92))
      const cleanUrl = URL.createObjectURL(blob)
      const cleanName = fileInfo.name.replace(/\.[^.]+$/, '') + '-clean.jpg'
      // verify the cleaned copy really has no EXIF
      let cleanExif = null
      try { cleanExif = await exifr.parse(blob) } catch { cleanExif = null }
      const removed = buildRows(exif)
      setStripped({
        url: cleanUrl,
        name: cleanName,
        size: blob.size,
        fieldsBefore: countExifFields(exif),
        fieldsAfter: countExifFields(cleanExif),
        removedLabels: removed.map((r) => r.label),
      })
    } catch {
      setError('Could not strip the metadata from this image. Try a JPEG photo.')
    }
    setStripping(false)
  }, [preview, fileInfo, exif])

  const rows = buildRows(exif)
  const primaryRows = rows.slice(0, 8)
  const extraRows = rows.slice(8)
  const hasGps = exif && exif.latitude !== undefined && exif.longitude !== undefined
  const mapsUrl = hasGps ? `https://maps.google.com/?q=${exif.latitude},${exif.longitude}` : null

  return (
    <main className="page">
      <header className="hero">
        <h1>📷 Photo Metadata Viewer &amp; Stripper</h1>
        <p className="sub">
          See everything hidden inside your photo — camera, date, location, settings —
          then download a clean copy with it all removed. 100% free, 100% in your browser.
          Nothing is uploaded anywhere.
        </p>
      </header>

      <section
        className={`dropzone ${dragOver ? 'drag' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => { e.preventDefault(); setDragOver(false); loadFile(e.dataTransfer.files[0]) }}
        onClick={() => inputRef.current?.click()}
      >
        <div className="drop-icon">⬆️</div>
        <p><strong>Drop a photo here</strong> or click to choose one</p>
        <p className="muted">JPEG, PNG, WebP — your photo never leaves this device</p>
        <input ref={inputRef} type="file" accept="image/*" hidden onChange={(e) => loadFile(e.target.files[0])} />
      </section>

      <div className="demos">
        <span>No photo handy? Try a sample:</span>
        {DEMOS.map((d) => (
          <button key={d.url} type="button" className="demo-btn" onClick={() => loadDemo(d)}>
            {d.label}
          </button>
        ))}
      </div>

      {error && <p className="error" role="alert">{error}</p>}

      {fileInfo && (
        <section className="result">
          <div className="preview-col">
            <img src={preview} alt="Uploaded preview" className="preview" />
            <div className="file-card">
              <h2>File details</h2>
              <dl>
                <div><dt>File name</dt><dd>{fileInfo.name}</dd></div>
                <div><dt>File type</dt><dd>{fileInfo.type || 'Unknown'}</dd></div>
                <div><dt>File size</dt><dd>{formatSize(fileInfo.size)}</dd></div>
                <div><dt>Dimensions</dt><dd>{dimensions ? `${dimensions.width} × ${dimensions.height} px` : 'Reading…'}</dd></div>
              </dl>
            </div>
          </div>

          <div className="meta-col">
            <h2>Metadata found</h2>
            {!exifChecked && <p className="muted">Reading metadata…</p>}
            {exifChecked && rows.length === 0 && (
              <p className="no-exif">✅ No EXIF metadata found in this photo. Nothing to strip — it&apos;s already clean.</p>
            )}
            {rows.length > 0 && (
              <>
                <p className="count">{rows.length} metadata fields found</p>
                <table className="meta-table">
                  <tbody>
                    {primaryRows.map((r) => (
                      <tr key={r.label}>
                        <th>{r.label}</th>
                        <td>{r.value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {extraRows.length > 0 && (
                  <details className="more-meta">
                    <summary>Show all {rows.length} metadata fields</summary>
                    <table className="meta-table">
                      <tbody>
                        {extraRows.map((r) => (
                          <tr key={r.label}>
                            <th>{r.label}</th>
                            <td>{r.value}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </details>
                )}
                {hasGps && (
                  <p className="gps-warning">
                    ⚠️ This photo contains your exact location.{' '}
                    <a href={mapsUrl} target="_blank" rel="noreferrer">Open in Google Maps ↗</a>
                  </p>
                )}
                <details className="raw">
                  <summary>Show all raw EXIF tags ({countExifFields(exif)})</summary>
                  <pre>{JSON.stringify(exif, (k, v) => (v instanceof Date ? v.toISOString() : v), 2)}</pre>
                </details>
              </>
            )}

            {rows.length > 0 && (
              <div className="strip-box">
                <h3>Remove it all?</h3>
                <p>Download a cleaned copy of this photo with every metadata field removed — same image, no camera, date or location attached.</p>
                <button type="button" className="strip-btn" onClick={stripMetadata} disabled={stripping}>
                  {stripping ? 'Stripping…' : '🧹 Strip metadata & download clean copy'}
                </button>
              </div>
            )}

            {stripped && (
              <div className="after">
                <h3>Before / after</h3>
                <table className="meta-table">
                  <tbody>
                    <tr><th>Metadata fields</th><td>{stripped.fieldsBefore} → {stripped.fieldsAfter}</td></tr>
                    <tr><th>File size</th><td>{formatSize(fileInfo.size)} → {formatSize(stripped.size)}</td></tr>
                  </tbody>
                </table>
                <details className="removed-list">
                  <summary>{stripped.removedLabels.length} fields removed — show list</summary>
                  {stripped.removedLabels.join(', ')}
                </details>
                <p className="clean-note">✅ Clean copy has {stripped.fieldsAfter} metadata fields left.</p>
                <a className="download-btn" href={stripped.url} download={stripped.name}>
                  ⬇️ Download {stripped.name}
                </a>
              </div>
            )}
          </div>
        </section>
      )}

      <footer className="footer">
        <p>Built with React + Vite and the free <code>exifr</code> library. Your photos are processed locally in your browser — nothing is sent to a server.</p>
      </footer>
    </main>
  )
}
