"""Generate two demo JPEGs with real EXIF (camera, GPS, exposure) for the app."""
from PIL import Image, ImageDraw, ImageFont
import piexif
import os

OUT = os.path.join(os.path.dirname(__file__), "public")
os.makedirs(OUT, exist_ok=True)

def to_deg(value, ref):
    deg = int(value)
    minutes = int((value - deg) * 60)
    seconds = round(((value - deg) * 60 - minutes) * 60 * 100)
    return ((deg, 1), (minutes, 1), (seconds, 100)), ref

def make_image(path, size, sky, ground, label):
    img = Image.new("RGB", size, sky)
    d = ImageDraw.Draw(img)
    d.rectangle([0, size[1] * 0.65, size[0], size[1]], fill=ground)
    d.ellipse([size[0] * 0.7, size[1] * 0.08, size[0] * 0.85, size[1] * 0.28], fill=(255, 214, 120))
    d.polygon([(size[0]*0.1, size[1]*0.65), (size[0]*0.3, size[1]*0.3), (size[0]*0.5, size[1]*0.65)], fill=(90, 120, 90))
    d.polygon([(size[0]*0.35, size[1]*0.65), (size[0]*0.55, size[1]*0.25), (size[0]*0.75, size[1]*0.65)], fill=(70, 100, 80))
    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 44)
    except Exception:
        font = ImageFont.load_default()
    d.text((40, size[1] - 80), label, fill=(255, 255, 255), font=font)
    return img

def exif_bytes(make, model, software, dt, lat, lon, exposure, fnumber, iso, focal, lens):
    lat_dms, lat_ref = to_deg(abs(lat), b"N" if lat >= 0 else b"S")
    lon_dms, lon_ref = to_deg(abs(lon), b"E" if lon >= 0 else b"W")
    zeroth = {
        piexif.ImageIFD.Make: make,
        piexif.ImageIFD.Model: model,
        piexif.ImageIFD.Software: software,
        piexif.ImageIFD.DateTime: dt,
        piexif.ImageIFD.Orientation: 1,
    }
    exif = {
        piexif.ExifIFD.DateTimeOriginal: dt,
        piexif.ExifIFD.DateTimeDigitized: dt,
        piexif.ExifIFD.ExposureTime: exposure,
        piexif.ExifIFD.FNumber: fnumber,
        piexif.ExifIFD.ISOSpeedRatings: iso,
        piexif.ExifIFD.FocalLength: focal,
        piexif.ExifIFD.LensModel: lens,
        piexif.ExifIFD.Flash: 0,
        piexif.ExifIFD.ColorSpace: 1,
    }
    gps = {
        piexif.GPSIFD.GPSLatitudeRef: lat_ref,
        piexif.GPSIFD.GPSLatitude: lat_dms,
        piexif.GPSIFD.GPSLongitudeRef: lon_ref,
        piexif.GPSIFD.GPSLongitude: lon_dms,
        piexif.GPSIFD.GPSAltitudeRef: 0,
        piexif.GPSIFD.GPSAltitude: (216, 1),
    }
    return piexif.dump({"0th": zeroth, "Exif": exif, "GPS": gps, "1st": {}, "thumbnail": None})

samples = [
    ("sample-mountains.jpg", (600, 400), (135, 190, 235), (60, 140, 90), "Sample photo — mountains",
     dict(make="Canon", model="Canon EOS R6", software="Adobe Lightroom 7.1",
          dt="2026:12:15 17:32:10", lat=28.6139, lon=77.2090,
          exposure=(1, 250), fnumber=(28, 10), iso=100, focal=(50, 1),
          lens="RF 50mm f/1.8 STM")),
    ("sample-city.jpg", (600, 400), (40, 60, 110), (30, 30, 40), "Sample photo — city at night",
     dict(make="Apple", model="iPhone 15 Pro", software="iOS 18.2",
          dt="2026:12-18 19:05:44".replace("-", ":"), lat=19.0760, lon=72.8777,
          exposure=(1, 60), fnumber=(18, 10), iso=400, focal=(24, 1),
          lens="iPhone 15 Pro back triple camera 6.86mm f/1.78")),
]

for name, size, sky, ground, label, ex in samples:
    img = make_image(os.path.join(OUT, name), size, sky, ground, label)
    img.save(os.path.join(OUT, name), "JPEG", quality=75, exif=exif_bytes(**ex))
    print("wrote", name)

# verify with exifr-equivalent: read back with PIL
from PIL import ExifTags
for name, *_ in samples:
    im = Image.open(os.path.join(OUT, name))
    ex = im.getexif()
    print(name, im.size, "Make:", ex.get(271), "Model:", ex.get(272), "GPS IFD:", bool(ex.get_ifd(0x8825)))
