# Changelog

## 2.4.0
### Changed
- **New design.** Rebuilt landing page (copy beside a live "what one photo reveals" readout), flat accent colours instead of purple gradients, vendored fonts (no external requests, CSP unchanged).
- Three design directions in one stylesheet (`css/skins.css`), chosen with `data-skin` on `<html>`: `carbon` (IBM Carbon), `linear` (Linear-style), `geist` (Vercel Geist). Light and dark for each.
- **Phone layout:** bottom tab bar, swipeable stats and filter rows, full-screen photo view, bottom-sheet dialogs, 44 px touch targets, 16 px inputs (no iOS zoom), safe-area padding.
- Theme toggle on the landing page.

### Added
- **Try sample photos:** 12 synthetic demo photos (`demo/`) with GPS, devices, serials and editing traces, so the app can be explored without your own files.

## 2.3.0
### Fixed
- **No map / no GPS for photos uploaded from phones.** Android's photo picker and the iPhone Photos picker remove location before the browser gets the file. New **Upload original (keeps location)** button opens the phone's file browser instead, which passes the untouched file. Picker copies are detected, flagged (*Location probably removed by your phone*), explained in a banner, and replaced automatically when the originals are uploaded.

### Added
- **Video metadata (MP4 / MOV / 3GP):** GPS (iPhone ISO 6709 keys, Android ©xyz, 3GPP loci), device, creation date and timezone, duration, resolution, codec, thumbnail and in-app playback. Reads only the `moov` box, so large videos stay fast.
- **Route replay** on the Map tab: plays geotagged photos in time order with distance, time and speed for each leg.
- **Light check:** compares the camera's exposure value (EV) with the sun's position at that time and place; flags photos exposed like daylight when the sun was down.
- **Reverse image search:** Google Lens, Bing, Yandex, TinEye. A metadata-free copy is placed on the clipboard; on phones, share it to the Lens app.
- **Clean & share:** strip metadata and send straight to WhatsApp, Messenger, email, etc. (Web Share API), from the photo view or for all shown photos.
- **Compare two files:** side-by-side key facts and every metadata tag, with differences highlighted.
- Street View and Apple Maps links in the photo view.

### Fixed (minor)
- Stray "null" text next to the pills in the photo view.

## 2.2.0
### Added
- **Places tab:** place names (opt-in, cached), frequent places with your own names (Home, Office…), countries → cities → areas, map of places, and directions to any place.
- **Journeys:** distance, time, speed and likely travel mode between consecutive photos, with a route link.
- **Impossible travel** forensic finding.
- **Sun position** and lighting for each photo (offline). **Camera view cones** on the main map and in the photo view.
- Place names in photo cards, search, CSV/JSON/GeoJSON and KML exports.

## 2.1.0
### Added
- **Set location (geotagging):** write GPS into one photo or every photo shown. Pick it on a map, by place search, or by pasting coordinates / a Google Maps link. JPEG is edited without touching pixels or other metadata; other formats convert to JPEG. Tagged `GPSProcessingMethod = MANUAL` and verified after writing.
- Forensics: new *Location set manually* finding.

### Fixed
- Map tiles blocked ("Access blocked" / 403) on GitHub Pages: OpenStreetMap requires a Referer. Now sends origin only, with automatic fallback to CARTO tiles.

## 2.0.0

### Breaking
- `index.html` and `MetaPeek_Osint.html` merged into one app at `index.html`. The old OSINT URL redirects.

### Security
- Fixed stored XSS: camera make/model, filenames and raw EXIF values were written into `innerHTML`. A crafted photo could run script. All rendering now goes through a text-only DOM builder.
- Added a strict Content-Security-Policy and `no-referrer`.
- CSV export neutralises spreadsheet formula injection.
- Dependencies pinned and vendored (previously unpinned CDN `exifr` and Tailwind Play CDN).

### Performance
- Photos stored as small canvas thumbnails + object URLs instead of full base64 data URLs (large batches no longer exhaust memory).
- Parsing runs 4 files at a time with a progress bar. Object URLs are revoked on clear.
- Fixed route-arrow markers leaking onto the map on every mode switch.

### Added
- Privacy risk score, single and batch metadata cleaning (lossless JPEG/PNG, verified, ZIP + log).
- Forensic findings engine (16 checks), SHA-256 hashing, duplicate detection.
- XMP, ICC, PNG text and embedded-thumbnail parsing. HEIC/AVIF/TIFF/RAW intake, folder drop/select, clipboard paste.
- Search, flagged/high-risk filters, device filter, date range, more sort orders.
- Trips coloured on map with distances, heading indicator, opt-in reverse geocoding.
- Pattern-of-life heatmap, devices view.
- Exports: JSON, CSV, GeoJSON, KML, printable case report (these were advertised in v1 but not implemented).
- Dark mode, keyboard navigation, mobile layout, offline PWA.
