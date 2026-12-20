# LinkedIn post draft — Photo Metadata Viewer & Stripper

> **Status: DRAFT — not posted, not queued. Deployed to Vercel. Awaiting Aayush's approval.**
> Live demo: https://photo-metadata-stripper.vercel.app
> GitHub repo link to be added once the repo is created (creation via the GitHub integration returned a 403).

---

Your photos know more about you than you think.

I uploaded a photo to a tool I just built, and it told me: the camera I used, the exact date and time I took it, the lens, the exposure — and my exact location, down to the street.

Most people share photos online without ever seeing that data. Every photo you post can carry it.

So I built **Photo Metadata Viewer & Stripper**.

Upload a photo and it shows you everything hidden inside it — camera make and model, date taken, GPS coordinates (with a Google Maps link), ISO, aperture, focal length. Then one click strips it all out and downloads a clean copy: same photo, zero metadata. I tested it on a sample — 22 metadata fields in, 0 out.

Built with React + Vite, and it's 100% client-side using the free exifr library — nothing is uploaded anywhere, because the whole point is privacy.

Check your own photos before you share them. You might be surprised what's in there.

Try it here: https://photo-metadata-stripper.vercel.app

Code will be on my GitHub.

#CyberSecurity #Privacy #WebDevelopment #React #OpenSource #BuildInPublic #InfoSec
