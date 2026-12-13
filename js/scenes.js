/*
 * InnerVRse scene catalogue.
 *
 * Two kinds of scene:
 *  - "video": a 360° equirectangular video. Put the compressed file in assets/video/ and add an entry:
 *      { id: 'falls', type: 'video', name: 'Rainforest Falls', blurb: '...', accent: '#8fe3c0',
 *        swatch: ['#1d3b2f', '#4f7d5c', '#0d1a14'], src: 'assets/video/falls.mp4',
 *        poster: 'assets/video/falls.jpg', credit: 'Footage: ...', audio: { mix: { waves: .7, music: .5 }, chord: [...] } }
 *
 * Colours are sRGB hex. Sun/moon direction is [azimuth°, elevation°], azimuth 0 = straight ahead.
 */
(function () {
  // The original 2022 splash background: a starry 360° night sky that slowly turns.
  window.IV_SPLASH_SKY = { id: 'splashsky', type: 'image', name: 'Night sky', src: 'assets/ui/sky.jpg', spin: 100 };

  window.IV_SCENES = [
    {
      id: 'beach', type: 'video', name: 'Sunlit Beach',
      blurb: 'The original InnerVRse 360° beach.',
      thumb: 'assets/thumbs/beach.webp', src: 'assets/video/beach.mp4', poster: 'assets/video/beach.jpg', spin: 500,
      accent: '#d8f3ff', swatch: ['#3d7fd0', '#9fd8e8', '#e8e4da'],
      audio: { mix: { waves: 0.7, wind: 0.2, birds: 0.35, music: 0.4 }, chord: [110, 164.81, 220, 277.18, 329.63] }
    },
    {
      id: 'mossfalls', type: 'video', name: 'Mossy Falls',
      blurb: 'Water glistening over a moss-covered waterfall.',
      thumb: 'assets/thumbs/mossfalls.webp', src: 'assets/video/mossfalls.mp4', poster: 'assets/video/mossfalls.jpg',
      accent: '#c6f0c0', swatch: ['#1f3a22', '#5f8f4e', '#cfe3c4'], credit: 'Footage: Atmosphaeres (preview)',
      audio: { mix: { stream: 0.8, birds: 0.35, music: 0.35 }, chord: [110, 130.81, 164.81, 196, 246.94] }
    },
    {
      id: 'lavender', type: 'video', name: 'Lavender Fields',
      blurb: 'Warm summer air over rows of lavender.',
      thumb: 'assets/thumbs/lavender.webp', src: 'assets/video/lavender.mp4', poster: 'assets/video/lavender.jpg',
      accent: '#e5d4ff', swatch: ['#4b3a6b', '#9b7fd0', '#f0e6d8'], credit: 'Footage: Atmosphaeres (preview)',
      audio: { mix: { birds: 0.45, wind: 0.3, night: 0.15, music: 0.45 }, chord: [146.83, 220, 293.66, 369.99, 440] }
    },
    {
      id: 'alpine', type: 'video', name: 'Alpine Lake',
      blurb: 'A still turquoise lake high in the mountains.',
      thumb: 'assets/thumbs/alpine.webp', src: 'assets/video/alpine.mp4', poster: 'assets/video/alpine.jpg',
      accent: '#c9e9ff', swatch: ['#24506b', '#62a8c4', '#e6f0f4'], credit: 'Footage: Atmosphaeres (preview)',
      audio: { mix: { wind: 0.35, birds: 0.25, stream: 0.2, music: 0.45 }, chord: [146.83, 220, 293.66, 369.99, 440] }
    },
    {
      id: 'winter', type: 'video', name: 'Winter Creek',
      blurb: 'Snow-covered trees beside a quiet creek.',
      thumb: 'assets/thumbs/winter.webp', src: 'assets/video/winter.mp4', poster: 'assets/video/winter.jpg',
      accent: '#e6f2ff', swatch: ['#4a5566', '#b9c6d4', '#f4f7fa'], credit: 'Footage: Atmosphaeres (preview)',
      audio: { mix: { stream: 0.45, wind: 0.3, music: 0.5 }, chord: [110, 130.81, 164.81, 196, 246.94] }
    },
    {
      id: 'sunrise', type: 'video', name: 'Valley Sunrise',
      blurb: 'Golden light rising over a misty sandstone valley.',
      thumb: 'assets/thumbs/sunrise.webp', src: 'assets/video/sunrise.mp4', poster: 'assets/video/sunrise.jpg',
      accent: '#ffd9a8', swatch: ['#3a3350', '#e8a065', '#f6e2c4'], credit: 'Footage: Atmosphaeres (preview)',
      audio: { mix: { wind: 0.35, birds: 0.35, music: 0.5 }, chord: [110, 164.81, 220, 277.18, 329.63] }
    },
    {
      id: 'ocean', type: 'video', name: 'Sparkling Bay',
      blurb: 'Sunlight dancing on turquoise water by a white beach.',
      thumb: 'assets/thumbs/ocean.webp', src: 'assets/video/ocean.mp4', poster: 'assets/video/ocean.jpg',
      accent: '#bff3e4', swatch: ['#0e3b36', '#3f8f7f', '#d9efe6'], credit: 'Footage: Atmosphaeres (preview)',
      audio: { mix: { waves: 0.8, wind: 0.25, music: 0.4 }, chord: [110, 164.81, 220, 277.18, 329.63] }
    },
    {
      id: 'clearlake', type: 'video', name: 'Crystal Lake',
      blurb: 'A boardwalk over clear water towards a waterfall.',
      thumb: 'assets/thumbs/clearlake.webp', src: 'assets/video/clearlake.mp4', poster: 'assets/video/clearlake.jpg',
      accent: '#bfeef0', swatch: ['#1b4b52', '#5fb3b8', '#e3f2ee'], credit: 'Footage: Atmosphaeres (preview)',
      audio: { mix: { stream: 0.55, birds: 0.4, wind: 0.15, music: 0.4 }, chord: [110, 164.81, 220, 277.18, 329.63] }
    },
    {
      id: 'fogmeadow', type: 'video', name: 'Forest Meadow',
      blurb: 'A hushed forest meadow in the early morning haze.',
      thumb: 'assets/thumbs/fogmeadow.webp', src: 'assets/video/fogmeadow.mp4', poster: 'assets/video/fogmeadow.jpg',
      accent: '#dfe8e0', swatch: ['#3c4a42', '#9fb3a5', '#e8ece6'], credit: 'Footage: Atmosphaeres (preview)',
      audio: { mix: { birds: 0.5, wind: 0.2, music: 0.45 }, chord: [110, 130.81, 164.81, 196, 246.94] }
    },
    {
      id: 'dunes', type: 'video', name: 'White Dunes',
      blurb: 'Grass swaying on a windswept white dune.',
      thumb: 'assets/thumbs/dunes.webp', src: 'assets/video/dunes.mp4', poster: 'assets/video/dunes.jpg',
      accent: '#f3ead8', swatch: ['#6f8aa6', '#d9cdb3', '#f4f0e6'], credit: 'Footage: Atmosphaeres (preview)',
      audio: { mix: { wind: 0.6, waves: 0.3, music: 0.45 }, chord: [82.41, 123.47, 164.81, 207.65, 246.94] }
    },
    {
      id: 'arctic', type: 'video', name: 'Arctic Shore',
      blurb: 'Turquoise waves rolling onto a quiet northern beach.',
      thumb: 'assets/thumbs/arctic.webp', src: 'assets/video/arctic.mp4', poster: 'assets/video/arctic.jpg',
      accent: '#c8f4ff', swatch: ['#1d5f74', '#6cc6cf', '#e8eef0'], credit: 'Footage: Atmosphaeres (preview)',
      audio: { mix: { waves: 0.75, wind: 0.3, birds: 0.15, music: 0.4 }, chord: [146.83, 220, 293.66, 369.99, 440] }
    }
  ];

  window.IV_PATTERNS = {
    calm: { name: 'Calm', label: '4 · 6', hint: 'Long exhale to settle', steps: [['Breathe in', 4, 1], ['Breathe out', 6, 0]] },
    box: { name: 'Box', label: '4 · 4 · 4 · 4', hint: 'Steady, even focus', steps: [['Breathe in', 4, 1], ['Hold', 4, 1], ['Breathe out', 4, 0], ['Hold', 4, 0]] },
    relax: { name: 'Relax', label: '4 · 7 · 8', hint: 'Deep unwind for sleep', steps: [['Breathe in', 4, 1], ['Hold', 7, 1], ['Breathe out', 8, 0]] }
  };

  window.IV_DURATIONS = [
    { min: 3, label: '3 min' },
    { min: 5, label: '5 min' },
    { min: 10, label: '10 min' },
    { min: 0, label: 'Open' }
  ];
})();
