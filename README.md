# 🔍 MetaPeek v2.4

> Drop a photo. See what it's hiding. Then make it hide nothing.

MetaPeek reads everything a photo or video quietly carries (GPS position, device, serial numbers, timestamps, editing history) and turns it into something useful: a privacy score, forensic red flags, maps, timelines and evidence-grade exports. It can also strip all of it out before you share.

Everything runs in your browser. No uploads, no accounts, no tracking, and it works offline once loaded.

---

## What's new in v2.3

- **Location now works for photos uploaded from phones.** Before, a photo picked from the phone gallery showed no map, even though the same file showed a location on desktop. The phone was removing the GPS in its photo picker (Android Photo Picker, iPhone Photos) before the browser ever saw the file. The new **Upload original (keeps location)** button opens the phone's file browser instead, which hands over the untouched file. See [Using MetaPeek on a phone](#-using-metapeek-on-a-phone).
- **Video metadata** (MP4, MOV, 3GP): GPS, device, creation date, duration, resolution and codec.
- **Route replay** on the map.
- **Light check:** flags photos exposed like daylight when the sun was actually down at that time and place.
- **Reverse image search** (Google Lens, Bing, Yandex, TinEye) with a metadata-free copy.
- **Clean & share** straight to WhatsApp, Messenger, email and more.
- **Compare two files** side by side, with differences highlighted.
- **Street View** and **Apple Maps** links for every geotagged photo.

Full details in [CHANGELOG.md](CHANGELOG.md).

---

## What's new in v2

v1 shipped as two separate pages. v2 merges them into **one app** that handles a single photo or a folder of thousands.

| Area | v1 | v2 |
|---|---|---|
| Apps | Two pages (single + OSINT) | One app; one photo opens straight into detail view |
| Security | EXIF text and filenames injected as HTML (XSS) | All metadata rendered as text; strict Content-Security-Policy |
| Performance | Every photo kept as a base64 data URL | Small canvas thumbnails + object URLs, parsed 4 at a time with progress |
| Formats | JPEG/PNG via `image/*` | + HEIC, AVIF, WebP, TIFF, RAW (DNG, CR2, NEF, ARW…); folders and paste |
| Metadata | EXIF/IPTC | + XMP, ICC, embedded thumbnails, PNG text chunks |
| Privacy | View only | **Privacy risk score** + **one-click clean** (lossless JPEG/PNG, batch ZIP, verified) |
| Forensics | none | Edit software, AI-tool markers, XMP history, modify-after-capture, GPS vs camera clock drift, thumbnail mismatch, Null Island, spoofed extensions, duplicates by SHA-256, serial numbers |
| Filters | GPS / no GPS | + search, flagged, high risk, device, date range, 6 sort orders |
| Map | Markers, heat, route | + trips coloured by journey, distance per trip, heading arrow, opt-in address lookup |
| Timeline | Bars + sessions | + pattern-of-life heatmap (weekday × hour) |
| Export | Promised in README, missing | JSON, CSV, GeoJSON, KML (with route), printable **case report** with hashes |
| UX | Light only | Dark mode, keyboard nav (← → Esc), mobile layout, installable PWA |
| Dependencies | Unpinned CDNs incl. Tailwind Play CDN | Pinned, vendored locally, no build step |

---

## Features

### 📱 Using MetaPeek on a phone
Phones remove the location from photos when you pick them through the **photo gallery picker**. That is a privacy feature of Android and iOS, not a MetaPeek bug. To keep the location:

- **Android:** tap **Upload original (keeps location)**, then choose **Files / Browse → DCIM → Camera** and pick your photo.
- **iPhone:** tap **Upload original (keeps location)** → **Choose File** → **Files**. Save photos to Files first (Photos → Share → **Save to Files**). Or, in the Photos picker, tap **Options** at the top and turn on **Location**.

If a photo arrives without its location, MetaPeek marks it **GPS removed**, shows a banner explaining what happened, and lists it in Forensics. Upload the originals and they **replace the stripped copies automatically** (matched by camera and capture time).

### 🛡 Privacy
- **Risk score (0–100)** per photo: what a stranger learns from that exact file (location, serial, owner name, capture time, device, IDs, comments).
- **Clean & download**: removes metadata from one photo or the whole filtered set (ZIP).
- **Clean & share**: cleans the photo (or every photo shown, up to 50) and opens the phone's share sheet for WhatsApp, Messenger, email and so on. Shown where the browser supports sharing files (Android Chrome, iPhone Safari, some desktops).
  - JPEG and PNG are cleaned **losslessly**: metadata segments are dropped and pixels are untouched. The ICC colour profile is kept so colours don't shift.
  - Rotated JPEGs and other formats are re-encoded at high quality with orientation applied.
  - Every output is **re-scanned** to confirm nothing remains, and the ZIP includes a log.

### 🎬 Video
- Reads **MP4, MOV, M4V and 3GP** from phones and cameras.
- **GPS** from iPhone (`com.apple.quicktime.location.ISO6709`), Android (`©xyz`) and 3GPP (`loci`) location tags.
- **Device** make, model and software; **creation date** with timezone when the phone stores it; **duration**, resolution, codec and rotation.
- Thumbnail in the grid and playback in the photo view. Videos show up on the map, timeline, places and exports like photos.
- Only the `moov` metadata box is read, so large videos stay fast. Files over 300 MB are not hashed (that would need the whole file in memory).
- Cleaning videos and writing a location into them are not supported yet.

### 🔎 Reverse image search
- One click for **Google Lens, Bing Visual Search, Yandex and TinEye**.
- MetaPeek copies a **metadata-free** version of the picture to your clipboard and opens the site; paste it there (Ctrl/⌘+V, or long-press → Paste on a phone).
- On phones you can also **Share to Lens app**.
- Pasting uploads the picture (only the picture, no metadata) to that service, and MetaPeek asks before the first time.

### ⇄ Compare two files
- Pick any two files: thumbnails side by side, distance and time between them, same or different device, same serial number, identical bytes.
- **Key facts** table (date, device, location, exposure, light check, size, risk, findings, hash) plus **every metadata tag**, with differences highlighted and an *Only differences* switch.
- Open it from the photo view (**Compare**) or from any journey in **Places**.

### 🧭 Places (location intelligence)
- **Place names** for every geotagged photo ("Gulshan, Dhaka"). Opt-in lookup through OpenStreetMap at 1 per second; only coordinates are sent. Results are cached in your browser, so each spot is looked up once. You can turn on auto-lookup for new photos.
- **Frequent places:** photos within ~150 m grouped and ranked by days visited, with photo count, first and last visit, and approximate time spent.
- **Your own places:** name a spot (Home, Office, Gym…) and it's remembered in this browser and shown everywhere.
- **Where you've been:** countries → cities → areas, with a one-click filter for each.
- **Directions** to any photo or place (Google Maps), plus a route between consecutive photos. **Street View** (facing the camera's direction when known) and **Apple Maps** links in the photo view.
- **Journeys:** every move between photos, with distance, time, speed and likely travel mode. Moves faster than an airliner are flagged as **impossible travel** in Forensics.
- **Sun position** (offline): elevation, direction and phase (daylight, golden hour, twilight, night). Also whether the camera faced into the sun.
- **Light check:** compares how bright the scene really was (exposure value from aperture, shutter and ISO) with the sun at that time and place. A photo exposed like daylight while the sun was well below the horizon is flagged in Forensics.
- **Camera view cones:** which way the camera faced and how wide, from the compass heading and focal length. Shown on the main map and in the photo view.

### 📍 Add a location (geotagging)
- Give any photo a location: click the map, drag the pin, search an address, or paste coordinates or a Google Maps / OSM link. Altitude is optional.
- Works for **one photo** (from its detail view) or **every photo shown** (toolbar → *Set location*, optionally only the ones without GPS) → ZIP.
- **JPEG**: GPS is added to the existing EXIF. Pixels and all other metadata stay exactly as they were.
- **PNG / WebP / HEIC**: converted to high-quality JPEG with the GPS, device and capture date carried over.
- The tag is honestly marked `GPSProcessingMethod = MANUAL`, and MetaPeek flags manually-set locations in Forensics.
- Each output is re-read to verify the coordinates landed.

### 🧪 Forensics
Each finding explains itself and is rated `ALERT`, `WARN` or `INFO`:

| Check | What it catches |
|---|---|
| Editing software | Photoshop, Lightroom, GIMP, Snapseed, Canva… in Software/CreatorTool |
| AI generation markers | Firefly, Midjourney, Stable Diffusion, IPTC *trainedAlgorithmicMedia*, C2PA |
| XMP edit history | History / DerivedFrom / DocumentAncestors left by editors |
| Modified after capture | ModifyDate ≠ DateTimeOriginal |
| GPS clock drift | Satellite UTC time doesn't match camera time + valid timezone |
| Thumbnail mismatch | Embedded EXIF preview has a different shape (classic crop tell), shown side by side |
| Null Island | GPS at 0°, 0° |
| Extension spoofing | `.jpg` that is really PNG (magic-byte check) |
| Duplicates | Byte-identical files under different names (SHA-256) |
| Manual location | GPS entered by hand (`GPSProcessingMethod = MANUAL`) |
| Impossible travel | Two photos too far apart for the time between them (faster than an airliner) |
| Lighting mismatch | Daylight-level exposure when the sun was down at that time and place |
| Location removed by phone | Photo came through a phone's gallery picker, which strips GPS |
| Identity leads | Body/lens serial numbers, artist, copyright, owner |

These are heuristics, not verdicts. Metadata can be forged.

### 🗺 Map, timeline, devices
- Clustered thumbnail markers, heatmap, and chronological routes, split into **trips** with distance.
- **Route replay:** plays geotagged photos in time order along their path, with distance, time and speed for each step. Pause, 0.5×–4× speed, and jump into any photo.
- Activity chart by day, month or year; **pattern-of-life** grid; shooting sessions.
- Device view with lenses, serial numbers and software per camera.

### 📦 Exports
`JSON` (every segment) · `CSV` (formula-injection safe) · `GeoJSON` · `KML` (Google Earth, with route) · **Case report** (HTML → Print → PDF, with case ID, analyst, notes, SHA-256 per file and all findings).

Exports cover whatever your current filters show.

---

## Getting started

No build, no install.

```bash
git clone https://github.com/Faisalhasan7/MetaPeek.git
cd MetaPeek
# open index.html in your browser, or serve it:
python3 -m http.server 8080   # → http://localhost:8080
```

Serving over `http://localhost` or HTTPS (e.g. GitHub Pages) enables offline mode / install-as-app. It also guarantees SHA-256 hashing, which needs a secure context.

---

## Project structure

```
MetaPeek/
├── index.html              # The app
├── MetaPeek_Osint.html     # Redirect to index.html (keeps old links working)
├── css/app.css             # Design tokens, light/dark themes
├── js/
│   ├── theme.js            # Applies saved theme before paint
│   ├── util.js             # Safe DOM builder, icons, pool, hashing, helpers
│   ├── parse.js            # Ingest: magic bytes, exifr, thumbnails, exposure value, picker-stripping detection
│   ├── video.js            # MP4/MOV/3GP metadata (moov box only), video thumbnails
│   ├── forensics.js        # Findings + privacy risk score
│   ├── strip.js            # Lossless JPEG/PNG cleaning, re-encode, verify, ZIP
│   ├── geotag.js           # Write GPS into photos, coordinate parsing
│   ├── places.js           # Place names, frequent places, journeys, sun position, view cones
│   ├── export.js           # JSON / CSV / GeoJSON / KML / case report
│   └── app.js              # State, filters, views, modal, replay, compare, share, reverse search
├── vendor/                 # Pinned: exifr 7.1.3, Leaflet 1.9.4, markercluster 1.5.3, leaflet.heat 0.2.0, JSZip 3.10.1
├── sw.js, manifest.webmanifest, icons/
└── .github/workflows/static.yml   # GitHub Pages deploy
```

## Privacy

Photos and videos are read from memory and never transmitted. The only network calls are OpenStreetMap map tiles, plus **opt-in** address lookup and place search: they send coordinates or your search text (never the image) to Nominatim, and only after you confirm. A strict Content-Security-Policy blocks everything else.

Two features hand a picture to someone else, and both only when you act: **reverse image search** (you paste a metadata-free copy on the search site) and **Clean & share** (you choose the app in your phone's share sheet). In both cases the metadata is removed first.

## Tech

[exifr](https://github.com/MikeKovarik/exifr) · [Leaflet](https://leafletjs.com/) + markercluster + heat · [JSZip](https://stuk.github.io/jszip/) · [piexifjs](https://github.com/hMatoba/piexifjs) · OpenStreetMap. Vanilla JS, no framework, no build.

## Contributing

PRs welcome. For a bigger change, open an issue first. Please keep the two rules: **no data leaves the device**, and **never put metadata into `innerHTML`** (use `MP.el`).

## License

MIT
