# Photo Metadata Viewer & Stripper

Upload a photo and see everything hidden inside it — camera, date, **exact GPS location**,
exposure settings — then download a clean copy with all of it removed.

**Live demo:** https://photo-metadata-stripper.vercel.app
**GitHub repo:** https://github.com/Aayush-Poonia/photo-metadata-stripper (repo creation pending — see note below)

Built with **React + Vite**, 100% client-side. No backend, no paid APIs, no API keys,
no tracking. Your photos are processed in your browser and never uploaded anywhere.

## What it shows

- **File details** — name, type, size, dimensions (width × height)
- **Camera** — make, model, lens, software
- **Date/time** — when the photo was taken, digitized, and modified
- **Location** — GPS latitude/longitude, with a link to open the exact spot in Google Maps,
  plus a warning when a photo contains location data
- **Camera settings** — exposure time, aperture (f-number), ISO, focal length, flash, orientation, colour space
- **Everything else** — a collapsible "Show all raw EXIF tags" view with the full parsed EXIF object

If a photo has no EXIF data, it clearly says **"No EXIF metadata found in this photo."**

## Strip option

Click **"Strip metadata & download clean copy"**. The app re-encodes the image through
a canvas (`canvas.toBlob(..., 'image/jpeg')`), which drops all EXIF/IPTC/XMP data, then:

- shows a **before/after comparison** — metadata fields (e.g. 22 → 0), file size, and the list of removed fields
- verifies the cleaned copy by re-parsing it with exifr (it should read 0 fields)
- offers the cleaned file for download as `<original-name>-clean.jpg`

## Demo photos

No photo handy? Two built-in samples with **real EXIF** are included in `public/`:

- `sample-mountains.jpg` — Canon EOS R6, 15 Dec 2026, GPS 28.6139° N, 77.2090° E (New Delhi)
- `sample-city.jpg` — iPhone 15 Pro, 18 Dec 2026, GPS 19.0760° N, 72.8777° E (Mumbai)

They were generated with Pillow + piexif (`gen_samples.py`). Click either sample button in the app to load it.

## How it works

- **EXIF parsing:** the free [`exifr`](https://github.com/MikeKovarik/exifr) library
  (`exifr.parse(file, { tiff: true, exif: true, gps: true, iptc: true, xmp: true })`)
  reads EXIF/GPS/IPTC/XMP straight from the file in the browser. Human-readable labels
  are built in `src/App.jsx` (`buildRows`).
- **Stripping:** drawing the image to a `<canvas>` and exporting it as JPEG creates a new
  file that contains only pixels — no metadata segments survive the re-encode.
- **Upload:** file picker + drag & drop. Dimensions are read from the image itself.

## Run it locally

```bash
npm install
npm run dev      # dev server, usually http://localhost:5173
npm run build    # production build into dist/
npm run preview  # serve the production build locally
```

## Deploy free on Vercel

```bash
npx vercel          # follow the prompts; framework preset: Vite
# or: import the repo in the Vercel dashboard — no build settings to change
# (build command: npm run build, output directory: dist)
```

GitHub Pages also works for this static site (`npm run build`, publish `dist/`).

## Test

```bash
node screenshot.cjs   # serves dist/, loads the sample in real Chromium,
                      # checks the metadata table + strip result,
                      # writes screenshot-desktop.png and screenshot-mobile.png
```

## Disclaimer

EXIF is only part of the story — a clean result here means no EXIF/IPTC/XMP was found
in the file. Always double-check before sharing a photo that could reveal where you live or work.
