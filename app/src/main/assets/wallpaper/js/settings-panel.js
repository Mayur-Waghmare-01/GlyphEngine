/* Settings gear icon + panel mirroring project.json properties (same architecture
 * as Cosmo Media Player Pro settings-panel.js), hardened for FrameRust / WebView2 /
 * WorkerW desktop wallpaper hosts:
 *
 * - 100% custom in-DOM dropdowns and inline color picker (NO native <select> or
 *   <input type="color"> OS popups that detach or freeze inside WorkerW windows)
 * - Single source of truth: calls window.wallpaperPropertyListener.applyUserProperties()
 * - Debounced localStorage writes + no mid-drag DOM rewrites
 * - Remembers analyzed image polarity + zero-quota local Auto-Tune
 */
(function () {
  'use strict';

  var STORE_KEY = "glyphengine.settings.GlyphEngine_Image_Live.pzxl9f.v2";
  var DEFAULTS = {"language":"auto","colormood":"auto","accentcolor":"#38BDF8","bgdim":0,"bgblur":0,"rendermode":"normal","lensshape":"diamond","lensrim":"glow","lensradius":28,"lensinvert":false,"asciiblend":80,"cellsize":10,"parallax":45,"useorigcolors":true,"imgcontrast":130,"imgbrightness":5,"imgsaturate":124,"imghue":0,"imgsepia":0,"imginvert":false,"atmosphere":"rift","layerrain":true,"layerembers":true,"layerspectrum":false,"layerspeedlines":false,"cursortheme":"anime","clickeffect":"katana","impactforce":155,"debrisamount":100,"screenshake":true,"impactdecals":true,"chargeburst":true,"combocounter":true,"mouseinteract":true,"particles":true,"crosshairstyle":"dot","crosshairsize":18,"crosshairopacity":96,"crosshairoutline":true,"crosshairrecoil":true,"crosshairhit":true,"hudframe":"tactical","scanlines":false,"glassblur":true,"showclock":false,"clock24h":false,"clockx":4,"clocky":6,"clocksize":100,"clockfont":"default","clockglass":true,"showbanner":false,"bannertext":"INSTINCT","bannerstyle":"block","bannerpos":"center","bannerx":50,"bannery":50,"bannersize":100,"banneropacity":100,"bannerpulse":true,"audioreactive":true,"audiosensitivity":120,"fpslimit":"60","framesaver":false};
  var IN_WE = typeof window.wallpaperRegisterAudioListener === 'function';
  var SWATCHES = [
    '#fcee0a', '#ff2e97', '#f472b6', '#38bdf8',
    '#a855f7', '#84cc16', '#ff4655', '#eab308',
    '#2dd4bf', '#34d399', '#f0a548', '#ffffff'
  ];

  var QUICK_ACCENTS = ['#fcee0a', '#ff2e97', '#f472b6', '#38bdf8', '#a855f7', '#ff4655', '#84cc16', '#f0a548'];
  var CUSTOM_PRESETS = [{"id":"anime-my736ti4-xng9","cat":"anime","label":"Yuki Shonen","accent":"#38F8D9","values":{"accentcolor":"#38F8D9","cursortheme":"anime","rendermode":"hybrid","lensshape":"storm","lensrim":"storm","asciiblend":80,"atmosphere":"rift","layerrain":false,"layerembers":true,"layerspectrum":false,"layerspeedlines":true,"clickeffect":"katana","impactforce":125,"debrisamount":120,"scanlines":false,"hudframe":"tactical","crosshairstyle":"tactical"}},{"id":"anime-my736ti4-0sym","cat":"anime","label":"Shin Mecha","accent":"#84CC16","values":{"accentcolor":"#84CC16","cursortheme":"toxic","rendermode":"hybrid","lensshape":"hex","lensrim":"dashed","asciiblend":84,"atmosphere":"cyberrain","layerrain":true,"layerembers":false,"layerspectrum":true,"layerspeedlines":true,"clickeffect":"lightning","impactforce":137,"debrisamount":120,"scanlines":true,"hudframe":"cyber","crosshairstyle":"bracket"}},{"id":"anime-my736ti4-p0aj","cat":"anime","label":"Kuro Manga Noir","accent":"#BFD1E3","values":{"accentcolor":"#BFD1E3","cursortheme":"stealth","rendermode":"hybrid","lensshape":"split","lensrim":"dashed","asciiblend":86,"atmosphere":"none","layerrain":false,"layerembers":false,"layerspectrum":false,"layerspeedlines":true,"clickeffect":"katana","impactforce":149,"debrisamount":120,"scanlines":true,"hudframe":"minimal","crosshairstyle":"classic"}},{"id":"anime-my736ti4-jswr","cat":"anime","label":"Aoi Domain Void","accent":"#8255F7","values":{"accentcolor":"#8255F7","cursortheme":"storm","rendermode":"hybrid","lensshape":"circle","lensrim":"storm","asciiblend":78,"atmosphere":"rift","layerrain":false,"layerembers":false,"layerspectrum":true,"layerspeedlines":true,"clickeffect":"vortex","impactforce":115,"debrisamount":120,"scanlines":false,"hudframe":"off","crosshairstyle":"dot"}},{"id":"anime-my736raw-cgni","cat":"anime","label":"Shin Blade Arc","accent":"#FA4B59","values":{"accentcolor":"#FA4B59","cursortheme":"crimson","rendermode":"hybrid","lensshape":"hex","lensrim":"storm","asciiblend":78,"atmosphere":"sakura","layerrain":false,"layerembers":true,"layerspectrum":false,"layerspeedlines":true,"clickeffect":"katana","impactforce":125,"debrisamount":120,"scanlines":false,"hudframe":"tactical","crosshairstyle":"bracket"}},{"id":"anime-my736raw-2yhd","cat":"anime","label":"Kaze Sakura","accent":"#F472F3","values":{"accentcolor":"#F472F3","cursortheme":"sakura","rendermode":"hybrid","lensshape":"diamond","lensrim":"glow","asciiblend":72,"atmosphere":"sakura","layerrain":false,"layerembers":false,"layerspectrum":false,"layerspeedlines":false,"clickeffect":"katana","impactforce":137,"debrisamount":120,"scanlines":false,"hudframe":"minimal","crosshairstyle":"diamond"}},{"id":"anime-my736raw-y5ms","cat":"anime","label":"Kuro Shonen","accent":"#38EAF8","values":{"accentcolor":"#38EAF8","cursortheme":"anime","rendermode":"hybrid","lensshape":"storm","lensrim":"storm","asciiblend":80,"atmosphere":"rift","layerrain":false,"layerembers":true,"layerspectrum":false,"layerspeedlines":true,"clickeffect":"katana","impactforce":149,"debrisamount":120,"scanlines":false,"hudframe":"tactical","crosshairstyle":"tactical"}},{"id":"anime-my736raw-lyx0","cat":"anime","label":"Akari Mecha","accent":"#AECC16","values":{"accentcolor":"#AECC16","cursortheme":"toxic","rendermode":"hybrid","lensshape":"hex","lensrim":"dashed","asciiblend":84,"atmosphere":"cyberrain","layerrain":true,"layerembers":false,"layerspectrum":true,"layerspeedlines":true,"clickeffect":"lightning","impactforce":125,"debrisamount":120,"scanlines":true,"hudframe":"cyber","crosshairstyle":"bracket"}},{"id":"anime-my736qzw-5xgg","cat":"anime","label":"Ryu Manga Noir","accent":"#BFD1E3","values":{"accentcolor":"#BFD1E3","cursortheme":"stealth","rendermode":"hybrid","lensshape":"split","lensrim":"dashed","asciiblend":86,"atmosphere":"none","layerrain":false,"layerembers":false,"layerspectrum":false,"layerspeedlines":true,"clickeffect":"katana","impactforce":125,"debrisamount":120,"scanlines":true,"hudframe":"minimal","crosshairstyle":"classic"}},{"id":"anime-my736qzw-60r1","cat":"anime","label":"Aoi Domain Void","accent":"#8255F7","values":{"accentcolor":"#8255F7","cursortheme":"storm","rendermode":"hybrid","lensshape":"circle","lensrim":"storm","asciiblend":78,"atmosphere":"rift","layerrain":false,"layerembers":false,"layerspectrum":true,"layerspeedlines":true,"clickeffect":"vortex","impactforce":115,"debrisamount":120,"scanlines":false,"hudframe":"off","crosshairstyle":"dot"}},{"id":"anime-my736qzw-n8zf","cat":"anime","label":"Yuki Spirit Dusk","accent":"#FA923D","values":{"accentcolor":"#FA923D","cursortheme":"ember","rendermode":"hybrid","lensshape":"circle","lensrim":"glow","asciiblend":68,"atmosphere":"goldenash","layerrain":false,"layerembers":true,"layerspectrum":false,"layerspeedlines":false,"clickeffect":"portal","impactforce":115,"debrisamount":120,"scanlines":false,"hudframe":"minimal","crosshairstyle":"off"}},{"id":"anime-my736qzw-dhx8","cat":"anime","label":"Mizu Starlight","accent":"#6081FA","values":{"accentcolor":"#6081FA","cursortheme":"prisma","rendermode":"hybrid","lensshape":"diamond","lensrim":"glow","asciiblend":72,"atmosphere":"snow","layerrain":false,"layerembers":false,"layerspectrum":true,"layerspeedlines":false,"clickeffect":"plasma","impactforce":115,"debrisamount":120,"scanlines":false,"hudframe":"minimal","crosshairstyle":"diamond"}},{"id":"anime-my736qe4-ifrt","cat":"anime","label":"Hoshi Domain Void","accent":"#CE55F7","values":{"accentcolor":"#CE55F7","cursortheme":"storm","rendermode":"hybrid","lensshape":"circle","lensrim":"storm","asciiblend":78,"atmosphere":"rift","layerrain":false,"layerembers":false,"layerspectrum":true,"layerspeedlines":true,"clickeffect":"vortex","impactforce":115,"debrisamount":120,"scanlines":false,"hudframe":"off","crosshairstyle":"dot"}},{"id":"anime-my736qe4-ghdt","cat":"anime","label":"Hoshi Spirit Dusk","accent":"#FAEA3D","values":{"accentcolor":"#FAEA3D","cursortheme":"ember","rendermode":"hybrid","lensshape":"circle","lensrim":"glow","asciiblend":68,"atmosphere":"goldenash","layerrain":false,"layerembers":true,"layerspectrum":false,"layerspeedlines":false,"clickeffect":"portal","impactforce":115,"debrisamount":120,"scanlines":false,"hudframe":"minimal","crosshairstyle":"off"}},{"id":"anime-my736qe4-vtsy","cat":"anime","label":"Akari Starlight","accent":"#6081FA","values":{"accentcolor":"#6081FA","cursortheme":"prisma","rendermode":"hybrid","lensshape":"diamond","lensrim":"glow","asciiblend":72,"atmosphere":"snow","layerrain":false,"layerembers":false,"layerspectrum":true,"layerspeedlines":false,"clickeffect":"plasma","impactforce":115,"debrisamount":120,"scanlines":false,"hudframe":"minimal","crosshairstyle":"diamond"}},{"id":"anime-my736qe4-bbp4","cat":"anime","label":"Akari Blade Arc","accent":"#FA4B59","values":{"accentcolor":"#FA4B59","cursortheme":"crimson","rendermode":"hybrid","lensshape":"hex","lensrim":"storm","asciiblend":78,"atmosphere":"sakura","layerrain":false,"layerembers":true,"layerspectrum":false,"layerspeedlines":true,"clickeffect":"katana","impactforce":125,"debrisamount":120,"scanlines":false,"hudframe":"tactical","crosshairstyle":"bracket"}},{"id":"anime-my736phw-neyl","cat":"anime","label":"Hoshi Blade Arc","accent":"#FA654B","values":{"accentcolor":"#FA654B","cursortheme":"crimson","rendermode":"hybrid","lensshape":"hex","lensrim":"storm","asciiblend":78,"atmosphere":"sakura","layerrain":false,"layerembers":true,"layerspectrum":false,"layerspeedlines":true,"clickeffect":"katana","impactforce":125,"debrisamount":120,"scanlines":false,"hudframe":"tactical","crosshairstyle":"bracket"}},{"id":"anime-my736phw-haha","cat":"anime","label":"Shin Sakura","accent":"#F472B6","values":{"accentcolor":"#F472B6","cursortheme":"sakura","rendermode":"hybrid","lensshape":"diamond","lensrim":"glow","asciiblend":72,"atmosphere":"sakura","layerrain":false,"layerembers":false,"layerspectrum":false,"layerspeedlines":false,"clickeffect":"katana","impactforce":137,"debrisamount":120,"scanlines":false,"hudframe":"minimal","crosshairstyle":"diamond"}},{"id":"anime-my736phw-guy2","cat":"anime","label":"Shin Shonen","accent":"#3890F8","values":{"accentcolor":"#3890F8","cursortheme":"anime","rendermode":"hybrid","lensshape":"storm","lensrim":"storm","asciiblend":80,"atmosphere":"rift","layerrain":false,"layerembers":true,"layerspectrum":false,"layerspeedlines":true,"clickeffect":"katana","impactforce":149,"debrisamount":120,"scanlines":false,"hudframe":"tactical","crosshairstyle":"tactical"}},{"id":"anime-my736phw-3w7z","cat":"anime","label":"Sora Mecha","accent":"#CCBF16","values":{"accentcolor":"#CCBF16","cursortheme":"toxic","rendermode":"hybrid","lensshape":"hex","lensrim":"dashed","asciiblend":84,"atmosphere":"cyberrain","layerrain":true,"layerembers":false,"layerspectrum":true,"layerspeedlines":true,"clickeffect":"lightning","impactforce":125,"debrisamount":120,"scanlines":true,"hudframe":"cyber","crosshairstyle":"bracket"}}];
  var LIVE_PRESETS = CUSTOM_PRESETS.concat([
    { id: 'neo-tokyo', cat: 'cyberpunk', label: 'Neo Tokyo', accent: '#fcee0a', values: {
      accentcolor: '#fcee0a', cursortheme: 'cyberpunk', rendermode: 'hybrid', lensshape: 'hex', lensrim: 'storm', asciiblend: 84,
      atmosphere: 'cyberrain', layerrain: true, layerembers: false, layerspectrum: false, layerspeedlines: false,
      clickeffect: 'lightning', impactforce: 135, debrisamount: 140, scanlines: true, hudframe: 'cyber'
    } },
    { id: 'night-city', cat: 'cyberpunk', label: 'Night City', accent: '#ff2e97', values: {
      accentcolor: '#ff2e97', cursortheme: 'synthwave', rendermode: 'hybrid', lensshape: 'split', lensrim: 'dashed', asciiblend: 82,
      atmosphere: 'cyberrain', layerrain: true, layerembers: false, layerspectrum: true, layerspeedlines: false,
      clickeffect: 'vortex', impactforce: 130, debrisamount: 135, scanlines: true, hudframe: 'cyber'
    } },
    { id: 'sakura-blade', cat: 'anime', label: 'Sakura Blade', accent: '#f472b6', values: {
      accentcolor: '#f472b6', cursortheme: 'sakura', rendermode: 'hybrid', lensshape: 'diamond', lensrim: 'glow', asciiblend: 74,
      atmosphere: 'sakura', layerrain: false, layerembers: false, layerspectrum: false, layerspeedlines: false,
      clickeffect: 'katana', impactforce: 120, debrisamount: 125, scanlines: false, hudframe: 'minimal'
    } },
    { id: 'ultra-aura', cat: 'anime', label: 'Ultra Aura', accent: '#38bdf8', values: {
      accentcolor: '#38bdf8', cursortheme: 'anime', rendermode: 'hybrid', lensshape: 'storm', lensrim: 'storm', asciiblend: 80,
      atmosphere: 'rift', layerrain: false, layerembers: true, layerspectrum: false, layerspeedlines: true,
      clickeffect: 'katana', impactforce: 150, debrisamount: 145, scanlines: false, hudframe: 'tactical'
    } },
    { id: 'eva-unit', cat: 'anime', label: 'EVA-01 Sync', accent: '#84cc16', values: {
      accentcolor: '#84cc16', cursortheme: 'toxic', rendermode: 'hybrid', lensshape: 'hex', lensrim: 'dashed', asciiblend: 82,
      atmosphere: 'rift', layerrain: true, layerembers: false, layerspectrum: true, layerspeedlines: false,
      clickeffect: 'emp', impactforce: 140, debrisamount: 135, scanlines: true, hudframe: 'cyber'
    } },
    { id: 'storm-rift', cat: 'games', label: 'Storm Rift', accent: '#a855f7', values: {
      accentcolor: '#a855f7', cursortheme: 'storm', rendermode: 'hybrid', lensshape: 'hex', lensrim: 'storm', asciiblend: 78,
      atmosphere: 'storm', layerrain: false, layerembers: false, layerspectrum: false, layerspeedlines: false,
      clickeffect: 'vortex', impactforce: 125, debrisamount: 130, scanlines: true, hudframe: 'cyber'
    } },
    { id: 'crimson-fps', cat: 'games', label: 'Crimson FPS', accent: '#ff4655', values: {
      accentcolor: '#ff4655', cursortheme: 'crimson', rendermode: 'hybrid', lensshape: 'hex', lensrim: 'dashed', asciiblend: 76,
      atmosphere: 'embers', layerrain: false, layerembers: true, layerspectrum: false, layerspeedlines: false,
      clickeffect: 'shatter', impactforce: 145, debrisamount: 140, scanlines: false, hudframe: 'tactical'
    } },
    { id: 'elden-grace', cat: 'games', label: 'Elden Grace', accent: '#eab308', values: {
      accentcolor: '#eab308', cursortheme: 'arcane', rendermode: 'hybrid', lensshape: 'circle', lensrim: 'glow', asciiblend: 72,
      atmosphere: 'goldenash', layerrain: false, layerembers: true, layerspectrum: false, layerspeedlines: false,
      clickeffect: 'portal', impactforce: 120, debrisamount: 125, scanlines: false, hudframe: 'minimal'
    } },
    { id: 'slurp-pulse', cat: 'games', label: 'Slurp Pulse', accent: '#22d3ee', values: {
      accentcolor: '#22d3ee', cursortheme: 'storm', rendermode: 'hybrid', lensshape: 'circle', lensrim: 'glow', asciiblend: 72,
      atmosphere: 'rift', layerrain: true, layerembers: false, layerspectrum: false, layerspeedlines: false,
      clickeffect: 'plasma', impactforce: 115, debrisamount: 120, scanlines: false, hudframe: 'tactical'
    } },
    { id: 'victory-gold', cat: 'games', label: 'Victory Gold', accent: '#facc15', values: {
      accentcolor: '#facc15', cursortheme: 'arcane', rendermode: 'hybrid', lensshape: 'diamond', lensrim: 'dashed', asciiblend: 82,
      atmosphere: 'goldenash', layerrain: false, layerembers: true, layerspectrum: false, layerspeedlines: false,
      clickeffect: 'shatter', impactforce: 135, debrisamount: 145, scanlines: true, hudframe: 'tactical'
    } },
    { id: 'matrix-rain', cat: 'cyberpunk', label: 'Matrix Net', accent: '#34d399', values: {
      accentcolor: '#34d399', cursortheme: 'matrix', rendermode: 'normal', lensshape: 'full', lensrim: 'none', asciiblend: 70,
      atmosphere: 'none', layerrain: true, layerembers: false, layerspectrum: false, layerspeedlines: false,
      clickeffect: 'shockwave', impactforce: 105, debrisamount: 110, scanlines: true, hudframe: 'cyber'
    } },
    { id: 'vapor-dream', cat: 'retro', label: 'Vapor Dream', accent: '#2dd4bf', values: {
      accentcolor: '#2dd4bf', cursortheme: 'prisma', rendermode: 'hybrid', lensshape: 'split', lensrim: 'glow', asciiblend: 78,
      atmosphere: 'snow', layerrain: false, layerembers: false, layerspectrum: true, layerspeedlines: false,
      clickeffect: 'portal', impactforce: 110, debrisamount: 120, scanlines: true, hudframe: 'minimal'
    } }
  ]);

  var FIELDS = [
    { group: 'Layer Stack & Atmosphere', key: 'atmosphere', label: 'Atmosphere FX', type: 'combo', value: DEFAULTS.atmosphere, options: [
      ['none', 'None'], ['storm', 'Storm'], ['rift', 'Rift'], ['embers', 'Embers'], ['snow', 'Snow'],
      ['sakura', 'Sakura petals'], ['cyberrain', 'Cyber rain'], ['goldenash', 'Golden ash']
    ] },
    { group: 'Layer Stack & Atmosphere', key: 'layerrain', label: 'Layer: Digital rain', type: 'bool', value: DEFAULTS.layerrain },
    { group: 'Layer Stack & Atmosphere', key: 'layerembers', label: 'Layer: Rising embers', type: 'bool', value: DEFAULTS.layerembers },
    { group: 'Layer Stack & Atmosphere', key: 'layerspectrum', label: 'Layer: Spectrum bars', type: 'bool', value: DEFAULTS.layerspectrum },
    { group: 'Layer Stack & Atmosphere', key: 'layerspeedlines', label: 'Layer: Anime speed lines', type: 'bool', value: DEFAULTS.layerspeedlines },
    { group: 'Audio & Performance', key: 'audioreactive', label: 'Real audio reactivity', type: 'bool', value: DEFAULTS.audioreactive },
    { group: 'Audio & Performance', key: 'audiosensitivity', label: 'Audio sensitivity, %', type: 'slider', min: 30, max: 250, step: 5, value: DEFAULTS.audiosensitivity,
      showWhen: function (v) { return !!v.audioreactive; } },
    { group: 'Audio & Performance', key: 'fpslimit', label: 'FPS cap', type: 'combo', value: DEFAULTS.fpslimit, options: [
      ['0', 'Uncapped'], ['60', '60 FPS'], ['30', '30 FPS'], ['20', '20 FPS (eco)']
    ] },
    { group: 'Audio & Performance', key: 'framesaver', label: 'GPU frame-saver', type: 'bool', value: DEFAULTS.framesaver },

    { group: 'Accent & Theme', key: 'accentcolor', label: 'Accent & crosshair color', type: 'color', value: DEFAULTS.accentcolor },
    { group: 'Accent & Theme', key: 'colormood', label: 'Color mood', type: 'combo', value: DEFAULTS.colormood, options: [
      ['auto', 'Image colors (auto)'], ['light', 'Soft light'], ['dark', 'Deep dark']
    ] },
    { group: 'Accent & Theme', key: 'language', label: 'Language of on-screen text', type: 'combo', value: DEFAULTS.language, options: [
      ['auto', 'Auto (system)'], ['en', 'English'], ['ko', '한국어'], ['zh', '中文']
    ] },

    { group: 'Background', key: 'bgimage', label: 'Custom background image', type: 'image', value: '' },
    { group: 'Background', key: 'bgdim', label: 'Background dimming, %', type: 'slider', min: 0, max: 90, step: 5, value: DEFAULTS.bgdim },
    { group: 'Background', key: 'bgblur', label: 'Background blur, px', type: 'slider', min: 0, max: 40, step: 2, value: DEFAULTS.bgblur },
    { group: 'Background', key: 'rendermode', label: 'Render mode', type: 'combo', value: DEFAULTS.rendermode, options: [
      ['hybrid', 'Hybrid (photo + ASCII)'], ['ascii', 'Full ASCII'], ['normal', 'Photo only']
    ] },
    { group: 'Background', key: 'lensshape', label: 'ASCII lens shape', type: 'combo', value: DEFAULTS.lensshape, options: [
      ['circle', 'Circle'], ['hex', 'Hex'], ['diamond', 'Diamond'], ['storm', 'Storm'], ['split', 'Split compare'], ['full', 'Full frame']
    ], showWhen: function (v) { return v.rendermode === 'hybrid'; } },
    { group: 'Background', key: 'lensrim', label: 'Lens rim style', type: 'combo', value: DEFAULTS.lensrim, options: [
      ['glow', 'Glow'], ['storm', 'Storm arc'], ['dashed', 'Dashed'], ['none', 'None']
    ], showWhen: function (v) { return v.rendermode === 'hybrid'; } },
    { group: 'Background', key: 'lensradius', label: 'Lens radius', type: 'slider', min: 10, max: 60, step: 1, value: DEFAULTS.lensradius,
      showWhen: function (v) { return v.rendermode === 'hybrid' && v.lensshape !== 'full' && v.lensshape !== 'split'; } },
    { group: 'Background', key: 'lensinvert', label: 'Invert lens mask', type: 'bool', value: DEFAULTS.lensinvert,
      showWhen: function (v) { return v.rendermode === 'hybrid' && v.lensshape !== 'full'; } },
    { group: 'Background', key: 'asciiblend', label: 'ASCII blend, %', type: 'slider', min: 0, max: 100, step: 2, value: DEFAULTS.asciiblend,
      showWhen: function (v) { return v.rendermode !== 'normal'; } },
    { group: 'Background', key: 'cellsize', label: 'ASCII cell size', type: 'slider', min: 7, max: 18, step: 1, value: DEFAULTS.cellsize,
      showWhen: function (v) { return v.rendermode !== 'normal'; } },
    { group: 'Background', key: 'parallax', label: 'Mouse parallax, %', type: 'slider', min: 0, max: 150, step: 5, value: DEFAULTS.parallax },
    { group: 'Background', key: 'useorigcolors', label: 'Original ASCII colors', type: 'bool', value: DEFAULTS.useorigcolors,
      showWhen: function (v) { return v.rendermode !== 'normal'; } },
    { group: 'Background', key: 'imgcontrast', label: 'Image contrast, %', type: 'slider', min: 50, max: 200, step: 2, value: DEFAULTS.imgcontrast },
    { group: 'Background', key: 'imgbrightness', label: 'Image brightness', type: 'slider', min: -50, max: 50, step: 2, value: DEFAULTS.imgbrightness },
    { group: 'Background', key: 'imgsaturate', label: 'Saturation, %', type: 'slider', min: 0, max: 250, step: 5, value: DEFAULTS.imgsaturate },
    { group: 'Background', key: 'imghue', label: 'Hue shift, °', type: 'slider', min: 0, max: 360, step: 5, value: DEFAULTS.imghue },
    { group: 'Background', key: 'imgsepia', label: 'Sepia, %', type: 'slider', min: 0, max: 100, step: 2, value: DEFAULTS.imgsepia },
    { group: 'Background', key: 'imginvert', label: 'Invert image colors', type: 'bool', value: DEFAULTS.imginvert },

    { group: 'Click Physics', key: 'cursortheme', label: 'Cursor & burst theme', type: 'combo', value: DEFAULTS.cursortheme, options: [
      ['ember', 'Ember'], ['storm', 'Storm'], ['matrix', 'Matrix'], ['prisma', 'Prisma'], ['stealth', 'Stealth'],
      ['anime', 'Anime'], ['cyberpunk', 'Cyberpunk'], ['synthwave', 'Synthwave'], ['crimson', 'Crimson'],
      ['sakura', 'Sakura'], ['arcane', 'Arcane'], ['toxic', 'Biohazard']
    ] },
    { group: 'Click Physics', key: 'clickeffect', label: 'Click physics style', type: 'combo', value: DEFAULTS.clickeffect, options: [
      ['shockwave', 'Shockwave'], ['shatter', 'Shatter'], ['plasma', 'Plasma'],
      ['vortex', 'Vortex'], ['emp', 'EMP'], ['portal', 'Portal'],
      ['katana', 'Katana slash'], ['lightning', 'Lightning']
    ] },
    { group: 'Click Physics', key: 'impactforce', label: 'Impact force, %', type: 'slider', min: 30, max: 200, step: 5, value: DEFAULTS.impactforce },
    { group: 'Click Physics', key: 'debrisamount', label: 'Debris & sparks, %', type: 'slider', min: 0, max: 200, step: 5, value: DEFAULTS.debrisamount },
    { group: 'Click Physics', key: 'screenshake', label: 'Inertial screen shake', type: 'bool', value: DEFAULTS.screenshake },
    { group: 'Click Physics', key: 'impactdecals', label: 'Impact cracks & decals', type: 'bool', value: DEFAULTS.impactdecals },
    { group: 'Click Physics', key: 'chargeburst', label: 'Hold-to-charge burst', type: 'bool', value: DEFAULTS.chargeburst },
    { group: 'Click Physics', key: 'combocounter', label: 'Combo counter badge', type: 'bool', value: DEFAULTS.combocounter },
    { group: 'Click Physics', key: 'mouseinteract', label: 'Mouse interaction', type: 'bool', value: DEFAULTS.mouseinteract },
    { group: 'Click Physics', key: 'particles', label: 'Floating particles', type: 'bool', value: DEFAULTS.particles },

    { group: 'Pointer & Display', key: 'crosshairstyle', label: 'Crosshair pointer', type: 'combo', value: DEFAULTS.crosshairstyle, options: [
      ['off', 'Off'], ['classic', 'Classic'], ['tactical', 'Tactical'], ['dot', 'Dot'], ['diamond', 'Diamond'], ['bracket', 'Bracket']
    ] },
    { group: 'Pointer & Display', key: 'crosshairsize', label: 'Crosshair size', type: 'slider', min: 10, max: 36, step: 1, value: DEFAULTS.crosshairsize,
      showWhen: function (v) { return v.crosshairstyle !== 'off'; } },
    { group: 'Pointer & Display', key: 'crosshairopacity', label: 'Crosshair opacity, %', type: 'slider', min: 20, max: 100, step: 5, value: DEFAULTS.crosshairopacity,
      showWhen: function (v) { return v.crosshairstyle !== 'off'; } },
    { group: 'Pointer & Display', key: 'crosshairoutline', label: 'Crosshair outline', type: 'bool', value: DEFAULTS.crosshairoutline,
      showWhen: function (v) { return v.crosshairstyle !== 'off'; } },
    { group: 'Pointer & Display', key: 'crosshairrecoil', label: 'Crosshair recoil & vibration', type: 'bool', value: DEFAULTS.crosshairrecoil,
      showWhen: function (v) { return v.crosshairstyle !== 'off'; } },
    { group: 'Pointer & Display', key: 'crosshairhit', label: 'Hit-marker flash', type: 'bool', value: DEFAULTS.crosshairhit,
      showWhen: function (v) { return v.crosshairstyle !== 'off'; } },
    { group: 'Pointer & Display', key: 'hudframe', label: 'Gaming HUD frame', type: 'combo', value: DEFAULTS.hudframe, options: [
      ['off', 'Off'], ['tactical', 'Tactical'], ['cyber', 'Cyber'], ['minimal', 'Minimal']
    ] },
    { group: 'Pointer & Display', key: 'scanlines', label: 'CRT scanlines', type: 'bool', value: DEFAULTS.scanlines },
    { group: 'Pointer & Display', key: 'glassblur', label: 'Glass blur', type: 'bool', value: DEFAULTS.glassblur },

    { group: 'Clock & Banner', key: 'showclock', label: 'Show clock', type: 'bool', value: DEFAULTS.showclock },
    { group: 'Clock & Banner', key: 'clock24h', label: '24-hour clock', type: 'bool', value: DEFAULTS.clock24h, showWhen: function (v) { return !!v.showclock; } },
    { group: 'Clock & Banner', key: 'clockx', label: 'Clock position X, %', type: 'slider', min: 0, max: 100, step: 1, value: DEFAULTS.clockx, showWhen: function (v) { return !!v.showclock; } },
    { group: 'Clock & Banner', key: 'clocky', label: 'Clock position Y, %', type: 'slider', min: 0, max: 100, step: 1, value: DEFAULTS.clocky, showWhen: function (v) { return !!v.showclock; } },
    { group: 'Clock & Banner', key: 'clocksize', label: 'Clock size, %', type: 'slider', min: 50, max: 200, step: 5, value: DEFAULTS.clocksize, showWhen: function (v) { return !!v.showclock; } },
    { group: 'Clock & Banner', key: 'clockfont', label: 'Clock font', type: 'combo', value: DEFAULTS.clockfont, showWhen: function (v) { return !!v.showclock; }, options: [
      ['default', 'Default (thin)'], ['rounded', 'Bold'], ['condensed', 'Condensed'], ['mono', 'Monospace'], ['serif', 'Serif']
    ] },
    { group: 'Clock & Banner', key: 'clockglass', label: 'Clock glass box', type: 'bool', value: DEFAULTS.clockglass, showWhen: function (v) { return !!v.showclock; } },
    { group: 'Clock & Banner', key: 'showbanner', label: 'Show ASCII banner', type: 'bool', value: DEFAULTS.showbanner },
    { group: 'Clock & Banner', key: 'bannertext', label: 'Banner text', type: 'text', maxLength: 24, placeholder: 'GLYPH', value: DEFAULTS.bannertext, showWhen: function (v) { return !!v.showbanner; } },
    { group: 'Clock & Banner', key: 'bannerstyle', label: 'Banner style', type: 'combo', value: DEFAULTS.bannerstyle, showWhen: function (v) { return !!v.showbanner; }, options: [
      ['block', 'Block'], ['shadow', 'Shadow'], ['outline', 'Outline']
    ] },
    { group: 'Clock & Banner', key: 'bannerpos', label: 'Banner position', type: 'combo', value: DEFAULTS.bannerpos, showWhen: function (v) { return !!v.showbanner; }, options: [
      ['top', 'Top'], ['center', 'Center'], ['bottom', 'Bottom'], ['custom', 'Custom']
    ] },
    { group: 'Clock & Banner', key: 'bannerx', label: 'Banner position X, %', type: 'slider', min: 0, max: 100, step: 1, value: DEFAULTS.bannerx, showWhen: function (v) { return !!v.showbanner; } },
    { group: 'Clock & Banner', key: 'bannery', label: 'Banner position Y, %', type: 'slider', min: 0, max: 100, step: 1, value: DEFAULTS.bannery, showWhen: function (v) { return !!v.showbanner; } },
    { group: 'Clock & Banner', key: 'bannersize', label: 'Banner size, %', type: 'slider', min: 40, max: 220, step: 5, value: DEFAULTS.bannersize, showWhen: function (v) { return !!v.showbanner; } },
    { group: 'Clock & Banner', key: 'banneropacity', label: 'Banner opacity, %', type: 'slider', min: 10, max: 100, step: 5, value: DEFAULTS.banneropacity, showWhen: function (v) { return !!v.showbanner; } },
    { group: 'Clock & Banner', key: 'bannerpulse', label: 'Banner pulse & glow', type: 'bool', value: DEFAULTS.bannerpulse, showWhen: function (v) { return !!v.showbanner; } }
  ];

  // ---- state & debounced persistence ----
  var saved = {};
  var hadSaved = false;
  var lastAutoLight = false;
  var fromPanel = false;
  var saveTimer = 0;
  try {
    var raw = localStorage.getItem(STORE_KEY);
    if (raw) { saved = JSON.parse(raw) || {}; hadSaved = true; }
  } catch (e) {}

  FIELDS.forEach(function (f) {
    if (saved[f.key] !== undefined && f.type !== 'image') f.value = saved[f.key];
  });

  function currentValues() {
    var v = {};
    FIELDS.forEach(function (f) { v[f.key] = f.value; });
    return v;
  }

  function saveAll() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      try {
        var v = currentValues();
        delete v.bgimage;
        localStorage.setItem(STORE_KEY, JSON.stringify(v));
      } catch (e) {}
    }, 180);
  }

  function hexFromAny(val) {
    if (typeof val !== 'string') return null;
    if (/^#[0-9a-f]{6}$/i.test(val)) return val.toLowerCase();
    var parts = val.trim().split(/\s+/);
    if (parts.length === 3 && parts.every(function (p) { return !isNaN(Number(p)); })) {
      return '#' + parts.map(function (c) {
        return Math.max(0, Math.min(255, Math.round(Number(c) * 255))).toString(16).padStart(2, '0');
      }).join('');
    }
    return null;
  }

  function rgbToHex(r, g, b) {
    return '#' + [r, g, b].map(function (v) {
      return Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
    }).join('');
  }
  function hslToHex(h, s, l) {
    h = ((h % 360) + 360) % 360;
    var c = (1 - Math.abs(2 * l - 1)) * s;
    var x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    var m = l - c / 2, r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; }
    else if (h < 180) { g = c; b = x; } else if (h < 240) { g = x; b = c; }
    else if (h < 300) { r = x; b = c; } else { r = c; b = x; }
    return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
  }
  function hexToHsl(hex) {
    var clean = (hexFromAny(hex) || '#f0a548').slice(1);
    var r = parseInt(clean.slice(0, 2), 16) / 255;
    var g = parseInt(clean.slice(2, 4), 16) / 255;
    var b = parseInt(clean.slice(4, 6), 16) / 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    var l = (max + min) / 2, h = 0, s = 0;
    if (d > 0) {
      s = d / (1 - Math.abs(2 * l - 1));
      if (max === r) h = ((g - b) / d) % 6;
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h = Math.round((h * 60 + 360) % 360);
    }
    return { h: h, s: Math.round(s * 100), l: Math.round(l * 100) };
  }

  function analyzeImage(img) {
    try {
      var S = 48, c = document.createElement('canvas'); c.width = c.height = S;
      var x = c.getContext('2d'); x.drawImage(img, 0, 0, S, S);
      var d = x.getImageData(0, 0, S, S).data;
      var sumL = 0, sumSat = 0, sumR = 0, sumB = 0, greenHits = 0, bestH = 0, bestScore = 0;
      var hueBins = new Float32Array(24);
      for (var i = 0; i < S * S; i++) {
        var r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2];
        var lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
        var mx = Math.max(r, g, b), mn = Math.min(r, g, b);
        var sat = mx > 0 ? (mx - mn) / mx : 0;
        sumL += lum; sumSat += sat; sumR += r; sumB += b;
        if (g > r * 1.12 && g > b * 1.08 && sat > 0.16) greenHits++;
        if (sat > 0.28 && lum > 0.18 && lum < 0.88) {
          var h = 0, df = mx - mn || 1;
          if (mx === r) h = ((g - b) / df) % 6;
          else if (mx === g) h = (b - r) / df + 2;
          else h = (r - g) / df + 4;
          h = (h * 60 + 360) % 360;
          var bi = Math.floor(h / 15) % 24;
          hueBins[bi] += sat * (0.4 + lum);
          if (hueBins[bi] > bestScore) { bestScore = hueBins[bi]; bestH = bi * 15 + 7.5; }
        }
      }
      var N = S * S, avgL = sumL / N, avgSat = sumSat / N, warmth = (sumR - sumB) / (N * 255), greenRatio = greenHits / N;
      var mood = 'CYBER', accent = bestScore > 2 ? hslToHex(bestH, Math.min(0.92, Math.max(0.65, avgSat + 0.25)), avgL > 0.58 ? 0.44 : 0.64) : '#7aa7e0';
      var fx = 'shockwave', ch = 'tactical', imp = 100, deb = 100, shake = true;
      if (avgSat < 0.14) { mood = 'NOIR'; accent = avgL > 0.58 ? '#334155' : '#e2e8f0'; fx = 'shockwave'; ch = 'classic'; imp = 95; deb = 85; }
      else if (greenRatio > 0.22 && warmth < 0.08) { mood = 'VERDANT'; fx = 'vortex'; ch = 'bracket'; imp = 80; deb = 75; shake = false; }
      else if (avgL < 0.44 && avgSat >= 0.24 && warmth < 0.04) { mood = 'CYBER'; fx = 'plasma'; ch = 'tactical'; imp = 120; deb = 125; }
      else if (avgL >= 0.54 && avgSat >= 0.28) { mood = 'PRISM'; fx = 'portal'; ch = 'tactical'; imp = 115; deb = 115; }
      else if (avgL >= 0.5 && warmth <= 0.04) { mood = 'ARCTIC'; fx = 'emp'; ch = 'dot'; imp = 85; deb = 75; shake = false; }
      else { mood = 'EMBER'; fx = 'shatter'; ch = 'diamond'; imp = 125; deb = 135; }
      return { mood: mood, accentcolor: accent, clickeffect: fx, crosshairstyle: ch, impactforce: imp, debrisamount: deb, screenshake: shake, light: avgL > 0.57 };
    } catch (e) { return null; }
  }

  function applyFieldPayload(payload, markFromPanel) {
    if (!window.wallpaperPropertyListener || !window.wallpaperPropertyListener.applyUserProperties) return;
    if (markFromPanel) fromPanel = true;
    try {
      window.wallpaperPropertyListener.applyUserProperties(payload);
    } finally {
      fromPanel = false;
    }
  }

  function applySingleField(f) {
    var payload = {};
    payload[f.key] = { value: f.value };
    applyFieldPayload(payload, true);
  }

  // ---- CSS: GPU-stable frosted glass, ZERO native OS popups ----
  var style = document.createElement('style');
  style.textContent =
    '#ge-gear,#ge-panel,#ge-panel *{box-sizing:border-box;cursor:default !important;}' +
    '#ge-gear{position:fixed;top:18px;right:18px;width:40px;height:40px;border-radius:50%;' +
    'background:rgba(16,18,24,.82);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);' +
    'border:1px solid rgba(255,255,255,.26);box-shadow:0 6px 20px rgba(0,0,0,.45);' +
    'display:flex;align-items:center;justify-content:center;cursor:pointer !important;z-index:2147483647;' +
    'pointer-events:auto;transition:transform .2s ease,border-color .25s ease,opacity .2s ease;}' +
    '#ge-gear:hover{transform:rotate(30deg) scale(1.05);}' +
    '#ge-gear.ge-hidden{opacity:0;pointer-events:none;transform:scale(.9);}' +
    '#ge-gear svg{width:19px;height:19px;display:block;pointer-events:none;}' +
    '#ge-gear-dot{position:absolute;top:5px;right:5px;width:7px;height:7px;border-radius:50%;' +
    'background:var(--ge-acc,#f0a548);box-shadow:0 0 8px var(--ge-acc,#f0a548);pointer-events:none;}' +
    '#ge-panel{position:fixed;top:66px;right:18px;width:312px;max-height:calc(100vh - 96px);overflow-y:auto;overflow-x:hidden;' +
    'background:rgba(14,16,22,.9);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);' +
    'border:1px solid rgba(255,255,255,.18);border-radius:16px;' +
    'box-shadow:0 20px 50px rgba(0,0,0,.62);padding:14px;z-index:2147483646;' +
    'font:13px/1.4 "Segoe UI Variable Display","Segoe UI",system-ui,sans-serif;' +
    'color:#f2f4f8;display:none;pointer-events:auto;user-select:none;}' +
    '#ge-panel.open{display:block;}' +
    '#ge-panel::-webkit-scrollbar{width:6px;}' +
    '#ge-panel::-webkit-scrollbar-thumb{background:rgba(255,255,255,.22);border-radius:99px;}' +
    '#ge-panel button,#ge-panel label,#ge-panel input[type=range]{cursor:pointer !important;}' +
    '#ge-panel .ge-tinput{width:142px;background:rgba(255,255,255,.09);color:#f2f4f8;border:1px solid rgba(255,255,255,.22);border-radius:7px;padding:4px 8px;font-size:12px;font-family:ui-monospace,Menlo,monospace;text-transform:uppercase;outline:none;cursor:text !important;user-select:text;-webkit-user-select:text;}' +
    '#ge-panel .ge-tinput:focus{border-color:var(--ge-acc,#f0a548);background:rgba(255,255,255,.14);}' +
    '#ge-panel h4{margin:14px 0 7px;font-size:10.5px;font-weight:700;letter-spacing:.09em;text-transform:uppercase;' +
    'color:rgba(255,255,255,.52);border-bottom:1px solid rgba(255,255,255,.12);padding-bottom:5px;}' +
    '#ge-panel h4:first-of-type{margin-top:8px;}' +
    '#ge-panel .ge-row{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:7px 0;flex-wrap:wrap;}' +
    '#ge-panel .ge-row.ge-hidden{display:none;}' +
    '#ge-panel .ge-row > label{flex:1;min-width:110px;opacity:.92;font-size:12.5px;}' +
    '#ge-panel input[type=range]{width:110px;height:18px;accent-color:var(--ge-acc,#f0a548);background:transparent;}' +
    '#ge-panel .ge-val{width:38px;text-align:right;font-variant-numeric:tabular-nums;opacity:.75;font-size:11px;font-family:ui-monospace,Menlo,monospace;}' +
    '#ge-panel .ge-switch{position:relative;width:36px;height:20px;border-radius:999px;border:1px solid rgba(255,255,255,.22);' +
    'background:rgba(255,255,255,.12);padding:0;transition:background .15s,border-color .15s;flex-shrink:0;}' +
    '#ge-panel .ge-switch i{position:absolute;top:2px;left:2px;width:14px;height:14px;border-radius:50%;' +
    'background:#f8fafc;transition:transform .16s ease;display:block;pointer-events:none;}' +
    '#ge-panel .ge-switch.on{background:var(--ge-acc,#f0a548);border-color:var(--ge-acc,#f0a548);}' +
    '#ge-panel .ge-switch.on i{transform:translateX(16px);background:#0b0d10;}' +
    '#ge-panel .ge-dd{position:relative;flex-shrink:0;}' +
    '#ge-panel .ge-dd-btn{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:138px;max-width:162px;' +
    'background:rgba(255,255,255,.09);color:#f2f4f8;border:1px solid rgba(255,255,255,.2);border-radius:8px;' +
    'padding:5px 8px;font-size:12px;text-align:left;transition:border-color .15s,background .15s;}' +
    '#ge-panel .ge-dd-btn:hover,#ge-panel .ge-dd.open .ge-dd-btn{border-color:var(--ge-acc,#f0a548);background:rgba(255,255,255,.14);}' +
    '#ge-panel .ge-dd-btn span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}' +
    '#ge-panel .ge-dd-menu{display:none;width:100%;margin-top:4px;padding:4px;border-radius:9px;' +
    'background:rgba(8,10,14,.92);border:1px solid rgba(255,255,255,.16);grid-template-columns:1fr 1fr;gap:3px;}' +
    '#ge-panel .ge-dd.open + .ge-dd-menu{display:grid;}' +
    '#ge-panel .ge-dd-opt{background:transparent;border:1px solid transparent;border-radius:6px;padding:5px 6px;' +
    'color:#d5dce6;font-size:11.5px;text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
    '#ge-panel .ge-dd-opt:hover{background:rgba(255,255,255,.1);color:#fff;}' +
    '#ge-panel .ge-dd-opt.active{background:rgba(255,255,255,.14);border-color:var(--ge-acc,#f0a548);color:var(--ge-acc,#f0a548);font-weight:600;}' +
    '#ge-panel .ge-cbtn{display:inline-flex;align-items:center;gap:7px;padding:4px 8px;border-radius:8px;' +
    'border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.09);color:#f2f4f8;font-size:11px;font-family:ui-monospace,Menlo,monospace;}' +
    '#ge-panel .ge-cdot{width:14px;height:14px;border-radius:4px;border:1px solid rgba(255,255,255,.35);display:inline-block;}' +
    '#ge-panel .ge-cpick{display:none;width:100%;margin-top:6px;padding:8px;border-radius:10px;' +
    'background:rgba(8,10,14,.9);border:1px solid rgba(255,255,255,.14);}' +
    '#ge-panel .ge-cpick.open{display:block;}' +
    '#ge-panel .ge-swatches{display:grid;grid-template-columns:repeat(6,1fr);gap:5px;margin-bottom:8px;}' +
    '#ge-panel .ge-sw{height:20px;border-radius:5px;border:1px solid rgba(255,255,255,.25);padding:0;}' +
    '#ge-panel .ge-sw.active{outline:2px solid #fff;outline-offset:1px;}' +
    '#ge-panel .ge-hrow{display:flex;align-items:center;gap:8px;font-size:10.5px;color:rgba(255,255,255,.68);margin-top:4px;}' +
    '#ge-panel .ge-hrow input[type=range]{flex:1;width:auto;}' +
    '#ge-panel .ge-hue{background:linear-gradient(90deg,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00) !important;height:8px !important;border-radius:99px;-webkit-appearance:none;appearance:none;}' +
    '#ge-panel .ge-btn{background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.22);color:#f2f4f8;' +
    'border-radius:7px;padding:5px 10px;font-size:11.5px;white-space:nowrap;transition:background .15s,border-color .15s;}' +
    '#ge-panel .ge-btn:hover{background:rgba(255,255,255,.2);border-color:var(--ge-acc,#f0a548);}' +
    '#ge-panel .ge-note{font-size:10.5px;opacity:.62;margin:0 0 8px;line-height:1.38;}' +
    '#ge-panel .ge-bar{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:14px;padding-top:10px;border-top:1px solid rgba(255,255,255,.12);}' +
    '#ge-panel .ge-badge{display:inline-flex;align-items:center;gap:5px;padding:2px 8px;border-radius:999px;font-size:10px;font-weight:700;letter-spacing:.06em;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.08);color:var(--ge-acc,#f0a548);}' +
    '#ge-panel .ge-qlabel{margin:10px 0 5px;font-size:10px;font-weight:700;letter-spacing:.09em;text-transform:uppercase;color:rgba(255,255,255,.5);}' +
    '#ge-panel .ge-catbar{display:grid;grid-template-columns:repeat(4,1fr);gap:3px;margin:0 0 6px;}' +
    '#ge-panel .ge-cat{padding:3px 2px;border-radius:6px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.04);color:rgba(255,255,255,.65);font-size:10px;font-weight:600;text-align:center;}' +
    '#ge-panel .ge-cat.on{background:rgba(255,255,255,.16);border-color:var(--ge-acc,#f0a548);color:#fff;}' +
    '#ge-panel .ge-presets{display:grid;grid-template-columns:1fr 1fr;gap:5px;margin-bottom:4px;}' +
    '#ge-panel .ge-pchip{display:flex;align-items:center;gap:7px;padding:5px 8px;border-radius:8px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.06);color:#e6edf3;font-size:11px;font-weight:500;text-align:left;transition:border-color .15s,background .15s;}' +
    '#ge-panel .ge-pchip.ge-hidden{display:none;}' +
    '#ge-panel .ge-pchip:hover{background:rgba(255,255,255,.12);border-color:var(--ge-acc,#f0a548);}' +
    '#ge-panel .ge-pchip.active{background:rgba(255,255,255,.14);border-color:var(--ge-acc,#f0a548);color:#fff;font-weight:600;}' +
    '#ge-panel .ge-pdot{width:8px;height:8px;border-radius:50%;flex-shrink:0;}' +
    '#ge-panel .ge-qswatches{display:grid;grid-template-columns:repeat(8,1fr);gap:4px;margin:4px 0 6px;}' +
    '#ge-panel .ge-qsw{height:18px;border-radius:5px;border:1px solid rgba(255,255,255,.26);padding:0;transition:transform .12s;}' +
    '#ge-panel .ge-qsw:hover{transform:scale(1.1);}' +
    '#ge-panel .ge-qsw.active{outline:2px solid #fff;outline-offset:1px;}' +
    '#ge-panel .ge-lchips{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin:4px 0 6px;}' +
    '#ge-panel .ge-lchip{padding:5px 2px;border-radius:7px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.06);color:#cbd5e1;font-size:10px;font-weight:500;text-align:center;transition:border-color .15s,background .15s,color .15s;}' +
    '#ge-panel .ge-lchip:hover{background:rgba(255,255,255,.12);color:#fff;}' +
    '#ge-panel .ge-lchip.on{border-color:var(--ge-acc,#f0a548);background:rgba(255,255,255,.14);color:var(--ge-acc,#f0a548);font-weight:600;}' +
    '#ge-panel .ge-fps{font-size:10px;font-weight:700;font-family:ui-monospace,Menlo,monospace;padding:2px 6px;border-radius:6px;background:rgba(255,255,255,.08);color:#93e5b8;border:1px solid rgba(255,255,255,.14);}' +
    '#ge-panel .ge-tabs{display:grid;grid-template-columns:repeat(5,1fr);gap:3px;margin:8px 0 4px;padding:3px;border-radius:9px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);}' +
    '#ge-panel .ge-tab{padding:4px 2px;border-radius:6px;border:none;background:transparent;color:rgba(255,255,255,.65);font-size:10px;font-weight:600;text-align:center;}' +
    '#ge-panel .ge-tab.on{background:rgba(255,255,255,.16);color:#fff;}' +
    '#ge-panel .ge-ghide{display:none !important;}' +
    '#ge-panel .ge-jsonrow{display:flex;gap:5px;margin:6px 0 2px;}' +
    '#ge-panel .ge-jsonrow .ge-btn{flex:1;text-align:center;font-size:10.5px;padding:4px 6px;}' +
    '#ge-panel.ge-light{background:rgba(244,247,252,.92);color:#14171c;border-color:rgba(15,23,42,.18);}' +
    '#ge-panel.ge-light h4,#ge-panel.ge-light .ge-qlabel{color:rgba(15,23,42,.55);border-bottom-color:rgba(15,23,42,.12);}' +
    '#ge-panel.ge-light .ge-dd-btn,#ge-panel.ge-light .ge-cbtn,#ge-panel.ge-light .ge-btn,#ge-panel.ge-light .ge-pchip,#ge-panel.ge-light .ge-lchip,#ge-panel.ge-light .ge-tinput,#ge-panel.ge-light .ge-cat{background:rgba(15,23,42,.07);color:#14171c;border-color:rgba(15,23,42,.2);}' +
    '#ge-panel.ge-light .ge-fps{background:rgba(15,23,42,.08);color:#0f766e;border-color:rgba(15,23,42,.18);}' +
    '#ge-panel.ge-light .ge-tabs{background:rgba(15,23,42,.06);border-color:rgba(15,23,42,.14);}' +
    '#ge-panel.ge-light .ge-tab{color:rgba(15,23,42,.6);}' +
    '#ge-panel.ge-light .ge-tab.on{background:rgba(15,23,42,.14);color:#0f172a;}' +
    '#ge-panel.ge-light .ge-cat.on{background:rgba(15,23,42,.15);border-color:var(--ge-acc,#f0a548);}' +
    '#ge-panel.ge-light .ge-dd-menu,#ge-panel.ge-light .ge-cpick{background:rgba(236,240,247,.98);border-color:rgba(15,23,42,.16);}' +
    '#ge-panel.ge-light .ge-dd-opt{color:#1e293b;}' +
    '#ge-panel.ge-light .ge-bar{border-top-color:rgba(15,23,42,.12);}' +
    '#ge-gear.ge-light{background:rgba(246,248,252,.86);border-color:rgba(15,23,42,.22);}' +
    '#ge-gear.ge-light svg{stroke:#14171c;}' +
    'body.no-blur #ge-gear,body.no-blur #ge-panel{-webkit-backdrop-filter:none;backdrop-filter:none;}';
  document.head.appendChild(style);

  // ---- DOM ----
  var gear = document.createElement('button');
  gear.type = 'button';
  gear.id = 'ge-gear';
  gear.title = 'Settings (S to hide/show)';
  gear.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="#f2f4f8" stroke-width="1.8">' +
    '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v2.4M12 19.1v2.4M4.9 4.9l1.7 1.7M17.4 17.4l1.7 1.7' +
    'M2.5 12h2.4M19.1 12h2.4M4.9 19.1l1.7-1.7M17.4 6.6l1.7-1.7"/></svg>' +
    '<span id="ge-gear-dot"></span>';
  document.body.appendChild(gear);

  var panel = document.createElement('div');
  panel.id = 'ge-panel';
  document.body.appendChild(panel);

  function setHoverUi(flag) {
    window.__GE_OVER_UI = flag;
  }
  gear.addEventListener('pointerenter', function () { setHoverUi(true); });
  gear.addEventListener('pointerleave', function () { setHoverUi(false); });
  panel.addEventListener('pointerenter', function () { setHoverUi(true); });
  panel.addEventListener('pointerleave', function () { setHoverUi(false); });

  var headBar = document.createElement('div');
  headBar.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:6px;';
  var leftHead = document.createElement('div');
  leftHead.style.cssText = 'display:flex;align-items:center;gap:6px;';
  var badge = document.createElement('span');
  badge.className = 'ge-badge';
  badge.textContent = 'AUTO';
  var autoBtn = document.createElement('button');
  autoBtn.type = 'button';
  autoBtn.className = 'ge-btn';
  autoBtn.textContent = 'Auto-Tune';
  leftHead.appendChild(badge);
  leftHead.appendChild(autoBtn);
  var fpsEl = document.createElement('span');
  fpsEl.className = 'ge-fps';
  fpsEl.textContent = '-- FPS';
  leftHead.appendChild(fpsEl);
  window.__GE_REPORT_FPS = function (val) {
    fpsEl.textContent = Math.max(0, Math.round(val)) + ' FPS';
  };
  var closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'ge-btn';
  closeBtn.textContent = '×';
  closeBtn.title = 'Close settings';
  closeBtn.style.cssText = 'padding:3px 9px;font-size:14px;line-height:1.1;';
  headBar.appendChild(leftHead);
  headBar.appendChild(closeBtn);
  panel.appendChild(headBar);

  if (!IN_WE) {
    var note = document.createElement('div');
    note.className = 'ge-note';
    note.textContent = 'Live in-wallpaper controls. Press S to hide or show the gear icon.';
    panel.appendChild(note);
  }

  // ---- Top Quick Access: Live Styles, Quick Layer Stack & Quick Accent ----
  var activePresetId = '';
  var activeCat = 'all';
  var qPresetLbl = document.createElement('div');
  qPresetLbl.className = 'ge-qlabel';
  qPresetLbl.textContent = 'Quick Live Styles';
  panel.appendChild(qPresetLbl);

  var catBar = document.createElement('div');
  catBar.className = 'ge-catbar';
  var catBtns = [];
  [['all', 'All'], ['anime', 'Anime'], ['games', 'Games'], ['cyberpunk', 'Cyber'], ['retro', 'Retro'], ['ascii', 'ASCII'], ['minimal', 'Min']].forEach(function (pair) {
    var cb = document.createElement('button');
    cb.type = 'button';
    cb.className = 'ge-cat' + (pair[0] === activeCat ? ' on' : '');
    cb.dataset.cat = pair[0];
    cb.textContent = pair[1];
    cb.addEventListener('click', function () {
      activeCat = pair[0];
      catBtns.forEach(function (x) { x.classList.toggle('on', x.dataset.cat === activeCat); });
      presetBtns.forEach(function (pb) {
        pb.classList.toggle('ge-hidden', activeCat !== 'all' && pb.dataset.cat !== activeCat);
      });
    });
    catBar.appendChild(cb);
    catBtns.push(cb);
  });
  panel.appendChild(catBar);

  var presetGrid = document.createElement('div');
  presetGrid.className = 'ge-presets';
  var presetBtns = [];
  LIVE_PRESETS.forEach(function (pr) {
    var pb = document.createElement('button');
    pb.type = 'button';
    pb.className = 'ge-pchip';
    pb.dataset.pid = pr.id;
    pb.dataset.cat = pr.cat || 'games';
    var pd = document.createElement('span');
    pd.className = 'ge-pdot';
    pd.style.background = pr.accent;
    pd.style.boxShadow = '0 0 6px ' + pr.accent;
    var pt = document.createElement('span');
    pt.textContent = pr.label;
    pt.style.cssText = 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';
    pb.appendChild(pd); pb.appendChild(pt);
    pb.addEventListener('click', function () {
      activePresetId = pr.id;
      var payload = {};
      Object.keys(pr.values).forEach(function (k) {
        var val = pr.values[k];
        payload[k] = { value: val };
        FIELDS.forEach(function (f) { if (f.key === k) f.value = val; });
      });
      applyFieldPayload(payload, true);
      syncControlsFromFields();
      syncQuickBars();
      saveAll();
      if (window.__GE_PULSE) window.__GE_PULSE();
    });
    presetGrid.appendChild(pb);
    presetBtns.push(pb);
  });
  panel.appendChild(presetGrid);

  var qLayerLbl = document.createElement('div');
  qLayerLbl.className = 'ge-qlabel';
  qLayerLbl.textContent = 'Quick Layer Stack';
  panel.appendChild(qLayerLbl);
  var lChipRow = document.createElement('div');
  lChipRow.className = 'ge-lchips';
  var lChips = {};
  [['layerrain', 'Rain'], ['layerembers', 'Embers'], ['layerspectrum', 'Spectrum'], ['layerspeedlines', 'Lines']].forEach(function (pair) {
    var key = pair[0], label = pair[1];
    var cb = document.createElement('button');
    cb.type = 'button';
    cb.className = 'ge-lchip';
    cb.textContent = label;
    cb.addEventListener('click', function () {
      var fld = null;
      FIELDS.forEach(function (f) { if (f.key === key) fld = f; });
      if (!fld) return;
      fld.value = !fld.value;
      applySingleField(fld);
      syncControlsFromFields();
      syncQuickBars();
      saveAll();
    });
    lChipRow.appendChild(cb);
    lChips[key] = cb;
  });
  panel.appendChild(lChipRow);

  var qAccLbl = document.createElement('div');
  qAccLbl.className = 'ge-qlabel';
  qAccLbl.textContent = 'Quick Accent';
  panel.appendChild(qAccLbl);
  var qAccRow = document.createElement('div');
  qAccRow.className = 'ge-qswatches';
  var qAccBtns = [];
  QUICK_ACCENTS.forEach(function (col) {
    var qb = document.createElement('button');
    qb.type = 'button';
    qb.className = 'ge-qsw';
    qb.dataset.hex = col;
    qb.title = col.toUpperCase();
    qb.style.background = col;
    qb.addEventListener('click', function () {
      FIELDS.forEach(function (f) { if (f.key === 'accentcolor') f.value = col; });
      applyFieldPayload({ accentcolor: { value: col } }, true);
      syncControlsFromFields();
      syncQuickBars();
      saveAll();
    });
    qAccRow.appendChild(qb);
    qAccBtns.push(qb);
  });
  panel.appendChild(qAccRow);

  // ---- Live Mic/System Audio & Preset JSON actions ----
  var utilRow = document.createElement('div');
  utilRow.className = 'ge-jsonrow';
  var micBtn = document.createElement('button');
  micBtn.type = 'button';
  micBtn.className = 'ge-btn';
  micBtn.textContent = IN_WE ? 'WE Audio Sync' : 'Live Mic Audio';
  micBtn.title = IN_WE ? 'Synced to Wallpaper Engine system audio automatically' : 'Capture live microphone/loopback audio for spectrum bars';
  micBtn.addEventListener('click', function () {
    if (!window.__GE_TOGGLE_MIC_AUDIO) return;
    window.__GE_TOGGLE_MIC_AUDIO(function (active, msg) {
      micBtn.textContent = active ? 'Stop Audio' : (msg || 'Live Mic Audio');
      micBtn.style.borderColor = active ? 'var(--ge-acc,#f0a548)' : '';
    });
  });
  var expBtn = document.createElement('button');
  expBtn.type = 'button';
  expBtn.className = 'ge-btn';
  expBtn.textContent = 'Export JSON';
  expBtn.addEventListener('click', function () {
    var data = currentValues();
    delete data.bgimage;
    try {
      var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'glyphengine-preset.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    } catch (e) {}
  });
  var impBtn = document.createElement('button');
  impBtn.type = 'button';
  impBtn.className = 'ge-btn';
  impBtn.textContent = 'Import JSON';
  var impIn = document.createElement('input');
  impIn.type = 'file';
  impIn.accept = 'application/json,.json';
  impIn.style.display = 'none';
  impBtn.addEventListener('click', function () { impIn.click(); });
  impIn.addEventListener('change', function () {
    var file = impIn.files && impIn.files[0];
    if (!file) return;
    var rd = new FileReader();
    rd.onload = function () {
      try {
        var parsed = JSON.parse(String(rd.result || '{}'));
        if (!parsed || typeof parsed !== 'object') return;
        var payload = {};
        FIELDS.forEach(function (f) {
          if (f.type === 'image' || parsed[f.key] === undefined) return;
          var nv = parsed[f.key];
          if (f.type === 'bool') nv = !!nv;
          else if (f.type === 'slider') nv = isFinite(Number(nv)) ? Number(nv) : f.value;
          else if (f.type === 'color') nv = hexFromAny(String(nv)) || f.value;
          else nv = String(nv);
          f.value = nv;
          payload[f.key] = { value: nv };
        });
        activePresetId = '';
        applyFieldPayload(payload, false);
        syncControlsFromFields();
        syncQuickBars();
        syncThemePolarity();
        saveAll();
        impBtn.textContent = 'Loaded!';
        setTimeout(function () { impBtn.textContent = 'Import JSON'; }, 1400);
      } catch (e) {
        impBtn.textContent = 'Bad JSON';
        setTimeout(function () { impBtn.textContent = 'Import JSON'; }, 1400);
      }
      impIn.value = '';
    };
    rd.readAsText(file);
  });
  utilRow.appendChild(micBtn);
  utilRow.appendChild(expBtn);
  utilRow.appendChild(impBtn);
  utilRow.appendChild(impIn);
  panel.appendChild(utilRow);

  // ---- Collapsible Section Quick-Tabs ----
  var GROUP_TAB = {
    'Layer Stack & Atmosphere': 'fx',
    'Audio & Performance': 'fx',
    'Accent & Theme': 'fx',
    'Background': 'img',
    'Click Physics': 'click',
    'Pointer & Display': 'hud',
    'Clock & Banner': 'hud'
  };
  var activeTab = 'all';
  var tabBar = document.createElement('div');
  tabBar.className = 'ge-tabs';
  var tabBtns = [];
  var sectionEls = {};
  function applyTabFilter() {
    Object.keys(sectionEls).forEach(function (gn) {
      var tab = GROUP_TAB[gn] || 'fx';
      var show = activeTab === 'all' || tab === activeTab;
      sectionEls[gn].h.classList.toggle('ge-ghide', !show);
      sectionEls[gn].rows.forEach(function (r) { r.classList.toggle('ge-ghide', !show); });
    });
  }
  [['all', 'All'], ['fx', 'FX'], ['img', 'Img'], ['click', 'Click'], ['hud', 'HUD']].forEach(function (pair) {
    var tb = document.createElement('button');
    tb.type = 'button';
    tb.className = 'ge-tab' + (pair[0] === activeTab ? ' on' : '');
    tb.dataset.tab = pair[0];
    tb.textContent = pair[1];
    tb.addEventListener('click', function () {
      activeTab = pair[0];
      tabBtns.forEach(function (x) { x.classList.toggle('on', x.dataset.tab === activeTab); });
      applyTabFilter();
    });
    tabBar.appendChild(tb);
    tabBtns.push(tb);
  });
  panel.appendChild(tabBar);

  var groups = {}, order = [];
  FIELDS.forEach(function (f) {
    if (!groups[f.group]) { groups[f.group] = []; order.push(f.group); }
    groups[f.group].push(f);
  });

  var rowEls = {};
  function optionLabel(f, val) {
    for (var i = 0; i < f.options.length; i++) {
      if (f.options[i][0] === String(val)) return f.options[i][1];
    }
    return String(val);
  }

  order.forEach(function (gName) {
    var h = document.createElement('h4');
    h.textContent = gName;
    panel.appendChild(h);
    sectionEls[gName] = { h: h, rows: [] };
    groups[gName].forEach(function (f) {
      var row = document.createElement('div');
      row.className = 'ge-row';
      sectionEls[gName].rows.push(row);
      var lbl = document.createElement('label');
      lbl.textContent = f.label;
      row.appendChild(lbl);

      var ctrl = {};
      if (f.type === 'bool') {
        var sw = document.createElement('button');
        sw.type = 'button';
        sw.className = 'ge-switch' + (f.value ? ' on' : '');
        sw.setAttribute('role', 'switch');
        sw.setAttribute('aria-checked', String(!!f.value));
        sw.innerHTML = '<i></i>';
        sw.addEventListener('click', function () {
          f.value = !f.value;
          sw.classList.toggle('on', !!f.value);
          sw.setAttribute('aria-checked', String(!!f.value));
          applySingleField(f);
          saveAll();
          refreshVisibility();
          syncQuickBars();
        });
        row.appendChild(sw);
        ctrl.sw = sw;
      } else if (f.type === 'color') {
        var curHex = hexFromAny(f.value) || '#f0a548';
        var cbtn = document.createElement('button');
        cbtn.type = 'button';
        cbtn.className = 'ge-cbtn';
        var cdot = document.createElement('span');
        cdot.className = 'ge-cdot';
        cdot.style.background = curHex;
        var chex = document.createElement('span');
        chex.textContent = curHex.toUpperCase();
        cbtn.appendChild(cdot); cbtn.appendChild(chex);

        var tray = document.createElement('div');
        tray.className = 'ge-cpick';
        var swGrid = document.createElement('div');
        swGrid.className = 'ge-swatches';
        var swBtns = [];
        SWATCHES.forEach(function (col) {
          var b = document.createElement('button');
          b.type = 'button';
          b.className = 'ge-sw' + (col === curHex ? ' active' : '');
          b.dataset.hex = col;
          b.style.background = col;
          b.addEventListener('click', function () {
            setColorValue(col, true);
          });
          swGrid.appendChild(b);
          swBtns.push(b);
        });
        tray.appendChild(swGrid);

        var hslInit = hexToHsl(curHex);
        var hRow = document.createElement('div');
        hRow.className = 'ge-hrow';
        hRow.innerHTML = '<span style="width:24px">Hue</span>';
        var hueIn = document.createElement('input');
        hueIn.type = 'range'; hueIn.min = '0'; hueIn.max = '360'; hueIn.step = '1'; hueIn.value = String(hslInit.h);
        hueIn.className = 'ge-hue';
        hRow.appendChild(hueIn);
        tray.appendChild(hRow);

        var lRow = document.createElement('div');
        lRow.className = 'ge-hrow';
        lRow.innerHTML = '<span style="width:24px">Lit</span>';
        var litIn = document.createElement('input');
        litIn.type = 'range'; litIn.min = '25'; litIn.max = '95'; litIn.step = '1'; litIn.value = String(Math.max(25, Math.min(95, hslInit.l)));
        lRow.appendChild(litIn);
        tray.appendChild(lRow);

        function setColorValue(hex, updateSliders) {
          var clean = hexFromAny(hex) || '#f0a548';
          f.value = clean;
          cdot.style.background = clean;
          chex.textContent = clean.toUpperCase();
          swBtns.forEach(function (b) { b.classList.toggle('active', b.dataset.hex === clean); });
          if (updateSliders) {
            var hh = hexToHsl(clean);
            hueIn.value = String(hh.h);
            litIn.value = String(Math.max(25, Math.min(95, hh.l)));
          }
          syncAccentUi(clean);
          syncQuickBars();
          applySingleField(f);
          saveAll();
        }
        hueIn.addEventListener('input', function () {
          setColorValue(hslToHex(Number(hueIn.value), 0.88, Number(litIn.value) / 100), false);
        });
        litIn.addEventListener('input', function () {
          setColorValue(hslToHex(Number(hueIn.value), 0.88, Number(litIn.value) / 100), false);
        });
        cbtn.addEventListener('click', function () {
          tray.classList.toggle('open');
        });
        row.appendChild(cbtn);
        row.appendChild(tray);
        ctrl.cdot = cdot; ctrl.chex = chex; ctrl.hueIn = hueIn; ctrl.litIn = litIn; ctrl.swBtns = swBtns;
      } else if (f.type === 'combo') {
        var dd = document.createElement('div');
        dd.className = 'ge-dd';
        var ddBtn = document.createElement('button');
        ddBtn.type = 'button';
        ddBtn.className = 'ge-dd-btn';
        var ddTxt = document.createElement('span');
        ddTxt.textContent = optionLabel(f, f.value);
        var ddArr = document.createElement('span');
        ddArr.textContent = '▾';
        ddArr.style.opacity = '0.7';
        ddBtn.appendChild(ddTxt); ddBtn.appendChild(ddArr);
        dd.appendChild(ddBtn);

        var menu = document.createElement('div');
        menu.className = 'ge-dd-menu';
        var optBtns = [];
        f.options.forEach(function (opt) {
          var ob = document.createElement('button');
          ob.type = 'button';
          ob.className = 'ge-dd-opt' + (opt[0] === String(f.value) ? ' active' : '');
          ob.textContent = opt[1];
          ob.dataset.val = opt[0];
          ob.addEventListener('click', function () {
            f.value = opt[0];
            ddTxt.textContent = opt[1];
            optBtns.forEach(function (x) { x.classList.toggle('active', x.dataset.val === opt[0]); });
            dd.classList.remove('open');
            if (f.key === 'bannerpos' && (opt[0] === 'top' || opt[0] === 'center' || opt[0] === 'bottom')) {
              var snapY = opt[0] === 'top' ? 15 : opt[0] === 'bottom' ? 86 : 50;
              var snapPayload = { bannerpos: { value: opt[0] }, bannerx: { value: 50 }, bannery: { value: snapY } };
              FIELDS.forEach(function (x) {
                if (x.key === 'bannerx') x.value = 50;
                if (x.key === 'bannery') x.value = snapY;
              });
              applyFieldPayload(snapPayload, true);
              syncControlsFromFields();
            } else {
              applySingleField(f);
            }
            saveAll();
            refreshVisibility();
            syncThemePolarity();
          });
          menu.appendChild(ob);
          optBtns.push(ob);
        });
        ddBtn.addEventListener('click', function () {
          var wasOpen = dd.classList.contains('open');
          panel.querySelectorAll('.ge-dd.open').forEach(function (el) { el.classList.remove('open'); });
          if (!wasOpen) dd.classList.add('open');
        });
        row.appendChild(dd);
        row.appendChild(menu);
        ctrl.dd = dd; ctrl.ddTxt = ddTxt; ctrl.optBtns = optBtns; ctrl.menu = menu;
      } else if (f.type === 'image') {
        var wrap = document.createElement('div');
        wrap.style.cssText = 'display:flex;gap:6px;';
        var pick = document.createElement('button');
        pick.type = 'button'; pick.className = 'ge-btn'; pick.textContent = f.value ? 'Change…' : 'Choose…';
        var clear = document.createElement('button');
        clear.type = 'button'; clear.className = 'ge-btn'; clear.textContent = 'Clear';
        clear.style.display = f.value ? '' : 'none';
        var fileInput = document.createElement('input');
        fileInput.type = 'file'; fileInput.accept = 'image/*'; fileInput.style.display = 'none';
        pick.addEventListener('click', function () { fileInput.click(); });
        fileInput.addEventListener('change', function () {
          var file = fileInput.files && fileInput.files[0];
          if (!file) return;
          var reader = new FileReader();
          reader.onload = function () {
            f.value = String(reader.result || '');
            applySingleField(f);
            pick.textContent = 'Change…';
            clear.style.display = '';
          };
          reader.readAsDataURL(file);
        });
        clear.addEventListener('click', function () {
          f.value = '';
          applySingleField(f);
          pick.textContent = 'Choose…';
          clear.style.display = 'none';
          fileInput.value = '';
        });
        wrap.appendChild(pick); wrap.appendChild(clear); wrap.appendChild(fileInput);
        row.appendChild(wrap);
        ctrl.pick = pick; ctrl.clear = clear;
      } else if (f.type === 'text') {
        var tIn = document.createElement('input');
        tIn.type = 'text';
        tIn.className = 'ge-tinput';
        tIn.maxLength = f.maxLength || 24;
        tIn.placeholder = f.placeholder || '';
        tIn.value = String(f.value || '');
        tIn.addEventListener('input', function () {
          f.value = tIn.value;
          applySingleField(f);
          saveAll();
        });
        ['keydown', 'keyup', 'keypress'].forEach(function (ev) {
          tIn.addEventListener(ev, function (e) { e.stopPropagation(); });
        });
        row.appendChild(tIn);
        ctrl.textIn = tIn;
      } else {
        var rIn = document.createElement('input');
        rIn.type = 'range';
        rIn.min = f.min; rIn.max = f.max; rIn.step = f.step;
        rIn.value = f.value;
        var val = document.createElement('span');
        val.className = 'ge-val';
        val.textContent = f.step < 1 ? Number(f.value).toFixed(1) : String(f.value);
        rIn.addEventListener('input', function () {
          f.value = Number(rIn.value);
          val.textContent = f.step < 1 ? f.value.toFixed(1) : String(f.value);
          if (f.key === 'bannerx' || f.key === 'bannery') {
            var bpPayload = { bannerpos: { value: 'custom' } };
            bpPayload[f.key] = { value: f.value };
            FIELDS.forEach(function (x) { if (x.key === 'bannerpos') x.value = 'custom'; });
            applyFieldPayload(bpPayload, true);
            var bpEl = rowEls.bannerpos;
            if (bpEl && bpEl.ctrl && bpEl.ctrl.ddTxt) {
              bpEl.ctrl.ddTxt.textContent = 'Custom';
              bpEl.ctrl.optBtns.forEach(function (x) { x.classList.toggle('active', x.dataset.val === 'custom'); });
            }
          } else {
            applySingleField(f);
          }
          saveAll();
        });
        row.appendChild(rIn);
        row.appendChild(val);
        ctrl.range = rIn; ctrl.val = val;
      }
      rowEls[f.key] = { row: row, ctrl: ctrl, field: f };
      panel.appendChild(row);
    });
  });

  var footer = document.createElement('div');
  footer.className = 'ge-bar';
  var rstBtn = document.createElement('button');
  rstBtn.type = 'button'; rstBtn.className = 'ge-btn'; rstBtn.textContent = 'Reset Defaults';
  var hideBtn = document.createElement('button');
  hideBtn.type = 'button'; hideBtn.className = 'ge-btn'; hideBtn.textContent = 'Hide (S)';
  footer.appendChild(rstBtn);
  footer.appendChild(hideBtn);
  panel.appendChild(footer);

  function syncAccentUi(hex) {
    var col = hexFromAny(hex) || '#f0a548';
    gear.style.setProperty('--ge-acc', col);
    panel.style.setProperty('--ge-acc', col);
    gear.style.borderColor = col + 'aa';
  }
  function syncThemePolarity(forceLight) {
    if (typeof forceLight === 'boolean') lastAutoLight = forceLight;
    var mood = currentValues().colormood || 'auto';
    var isLight = mood === 'light' || (mood === 'auto' && lastAutoLight);
    gear.classList.toggle('ge-light', isLight);
    panel.classList.toggle('ge-light', isLight);
  }
  function refreshVisibility() {
    var v = currentValues();
    FIELDS.forEach(function (f) {
      if (!f.showWhen) return;
      rowEls[f.key].row.classList.toggle('ge-hidden', !f.showWhen(v));
    });
  }
  function syncControlsFromFields() {
    FIELDS.forEach(function (f) {
      var e = rowEls[f.key];
      if (!e) return;
      var c = e.ctrl;
      if (f.type === 'bool' && c.sw) {
        c.sw.classList.toggle('on', !!f.value);
        c.sw.setAttribute('aria-checked', String(!!f.value));
      } else if (f.type === 'combo' && c.ddTxt) {
        c.ddTxt.textContent = optionLabel(f, f.value);
        c.optBtns.forEach(function (x) { x.classList.toggle('active', x.dataset.val === String(f.value)); });
      } else if (f.type === 'color' && c.cdot) {
        var hx = hexFromAny(f.value) || '#f0a548';
        c.cdot.style.background = hx;
        c.chex.textContent = hx.toUpperCase();
        if (c.swBtns) c.swBtns.forEach(function (b) { b.classList.toggle('active', b.dataset.hex === hx); });
        var hh = hexToHsl(hx);
        c.hueIn.value = String(hh.h);
        c.litIn.value = String(Math.max(25, Math.min(95, hh.l)));
      } else if (f.type === 'text' && c.textIn) {
        if (document.activeElement !== c.textIn) c.textIn.value = String(f.value || '');
      } else if (f.type === 'slider' && c.range) {
        c.range.value = f.value;
        c.val.textContent = f.step < 1 ? Number(f.value).toFixed(1) : String(f.value);
      }
    });
    syncAccentUi(currentValues().accentcolor);
    refreshVisibility();
    syncQuickBars();
  }
  function syncQuickBars() {
    var v = currentValues();
    var acc = (hexFromAny(v.accentcolor) || '#f0a548').toLowerCase();
    qAccBtns.forEach(function (b) { b.classList.toggle('active', b.dataset.hex === acc); });
    Object.keys(lChips).forEach(function (k) { lChips[k].classList.toggle('on', !!v[k]); });
    presetBtns.forEach(function (b) { b.classList.toggle('active', b.dataset.pid === activePresetId); });
  }

  function applyAutoFromImage(img, forcePreset) {
    var res = analyzeImage(img);
    if (!res) return;
    badge.textContent = res.mood;
    if (forcePreset) {
      syncThemePolarity(res.light);
      var payload = {};
      ['accentcolor', 'clickeffect', 'crosshairstyle', 'impactforce', 'debrisamount', 'screenshake'].forEach(function (k) {
        payload[k] = { value: res[k] };
      });
      applyFieldPayload(payload, false);
    }
  }
  window.__GE_ON_IMAGE_LOADED = function (img, isUserUpload) {
    // Only auto-override exported scene settings when the user uploads a brand new image
    applyAutoFromImage(img, Boolean(isUserUpload));
  };

  autoBtn.addEventListener('click', function () {
    if (window.__GE_GET_IMAGE && window.__GE_GET_IMAGE()) {
      applyAutoFromImage(window.__GE_GET_IMAGE(), true);
    }
  });
  function setPanelOpen(open) {
    panel.classList.toggle('open', open);
    document.body.classList.toggle('ge-panel-open', open);
    if (!open) setHoverUi(false);
  }
  window.__GE_SET_BANNER_XY = function (x, y) {
    var nx = Math.max(0, Math.min(100, Math.round(x)));
    var ny = Math.max(0, Math.min(100, Math.round(y)));
    FIELDS.forEach(function (f) {
      if (f.key === 'bannerx') f.value = nx;
      if (f.key === 'bannery') f.value = ny;
      if (f.key === 'bannerpos') f.value = 'custom';
    });
    applyFieldPayload({ bannerpos: { value: 'custom' }, bannerx: { value: nx }, bannery: { value: ny } }, true);
    syncControlsFromFields();
    saveAll();
  };
  window.__GE_SET_CLOCK_XY = function (x, y) {
    var nx = Math.max(0, Math.min(100, Math.round(x)));
    var ny = Math.max(0, Math.min(100, Math.round(y)));
    FIELDS.forEach(function (f) {
      if (f.key === 'clockx') f.value = nx;
      if (f.key === 'clocky') f.value = ny;
    });
    applyFieldPayload({ clockx: { value: nx }, clocky: { value: ny } }, true);
    syncControlsFromFields();
    saveAll();
  };
  closeBtn.addEventListener('click', function () {
    setPanelOpen(false);
  });
  rstBtn.addEventListener('click', function () {
    try { localStorage.removeItem(STORE_KEY); } catch (e) {}
    hadSaved = false;
    activePresetId = '';
    var payload = {};
    FIELDS.forEach(function (f) {
      if (f.type === 'image') return;
      f.value = DEFAULTS[f.key] !== undefined ? DEFAULTS[f.key] : f.value;
      payload[f.key] = { value: f.value };
    });
    applyFieldPayload(payload, false);
    if (window.__GE_GET_IMAGE && window.__GE_GET_IMAGE()) {
      applyAutoFromImage(window.__GE_GET_IMAGE(), false);
    }
  });
  hideBtn.addEventListener('click', function () {
    setPanelOpen(false);
    gear.classList.add('ge-hidden');
  });

  ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'wheel'].forEach(function (ev) {
    gear.addEventListener(ev, function (e) { e.stopPropagation(); });
    panel.addEventListener(ev, function (e) { e.stopPropagation(); });
  });
  gear.addEventListener('click', function () {
    setPanelOpen(!panel.classList.contains('open'));
  });
  window.addEventListener('keydown', function (e) {
    var tag = e.target && e.target.tagName;
    var typing = tag === 'INPUT' || tag === 'TEXTAREA';
    if (e.key === 'Escape') { setPanelOpen(false); }
    if (!typing && (e.key === 's' || e.key === 'S')) {
      var h = gear.classList.toggle('ge-hidden');
      if (h) setPanelOpen(false);
    }
  });
  window.addEventListener('dragover', function (e) { e.preventDefault(); });
  window.addEventListener('drop', function (e) {
    e.preventDefault();
    var file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (!file || !file.type.startsWith('image/')) return;
    var reader = new FileReader();
    reader.onload = function () {
      applyFieldPayload({ bgimage: { value: String(reader.result || '') } }, false);
    };
    reader.readAsDataURL(file);
  });

  // Two-way sync without overwriting controls mid-drag when driven from the panel itself
  if (window.wallpaperPropertyListener && window.wallpaperPropertyListener.applyUserProperties) {
    var hostApply = window.wallpaperPropertyListener.applyUserProperties;
    window.wallpaperPropertyListener.applyUserProperties = function (p) {
      hostApply(p);
      if (fromPanel) return;
      FIELDS.forEach(function (f) {
        if (!p[f.key] || f.type === 'image') return;
        if (f.type === 'color') f.value = hexFromAny(p[f.key].value) || f.value;
        else if (f.type === 'bool') f.value = p[f.key].value === true || p[f.key].value === 'true' || p[f.key].value === 1;
        else if (f.type === 'slider') f.value = Number(p[f.key].value);
        else f.value = p[f.key].value;
      });
      syncControlsFromFields();
      syncThemePolarity();
      saveAll();
    };
  }

  // Apply initial state (saved or defaults) through the unified bridge
  var initPayload = {};
  FIELDS.forEach(function (f) {
    if (f.type === 'image') return;
    initPayload[f.key] = { value: f.value };
  });
  applyFieldPayload(initPayload, false);
  syncQuickBars();
})();
