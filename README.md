# InnerVRse

Guided breathing in calm 360° video landscapes. Runs in the browser on desktop, phones (move the phone to look around) and WebXR headsets such as Meta Quest.

- **11 360° video landscapes:** Sunlit Beach (from the 2022 original), Mossy Falls, Lavender Fields, Alpine Lake, Winter Creek, Valley Sunrise, Sparkling Bay, Crystal Lake, Forest Meadow, White Dunes and Arctic Shore.
- **In-world UI:** curved glass panels around you (navigation, content and sound mixer), as in the 2022 original. They work with the mouse, touch and VR laser pointers.
- **Noisli-style sound library:** 16 layerable sounds (rain, thunder, wind, waves, stream, birds, night, fire, café, train, boat, underwater, music and white, pink and brown noise), each with its own volume, plus presets. The recorded loops are CC0, CC BY or public domain (see `assets/sounds/CREDITS.md`). The noise, underwater and music sounds are synthesised live.
- **Breathing guide:** Calm (4·6), Box (4·4·4·4) and Relax (4·7·8) rhythms, with a glowing orb that grows and shrinks with your breath, plus optional chimes.
- **Sessions:** 3, 5 or 10 minutes, or open-ended. Your session stats are stored in `localStorage` only.
- **VR:** Enter VR from any WebXR browser and use the laser pointers to work every panel.

Built with A-Frame 1.8 (vendored), plain JS and CSS. There is no build step.

## Run locally

```
python -m http.server 8000
# open http://localhost:8000
```

WebXR needs HTTPS, or `localhost`.

## Adding 360° videos

Encode an equirectangular clip for the web, for example:

```
ffmpeg -i input.mp4 -t 90 -vf "scale=3840:1920" -c:v libx264 -preset slow -crf 23 -maxrate 6M -bufsize 12M -pix_fmt yuv420p -an -movflags +faststart assets/video/name.mp4
ffmpeg -i assets/video/name.mp4 -frames:v 1 -vf scale=2048:1024 assets/video/name.jpg
```

Then add a `type: 'video'` entry in `js/scenes.js` (the format is documented at the top of that file). Only use footage you have the rights to publish.

## Credits

360° footage: preview clips by [Atmosphaeres](https://www.atmosphaeres.com/), except Sunlit Beach.

Designed and built by Faizul Hassan · built in 2022; library upgrades, fixes and minor tweaks in 2026.
