/* =====================================================================
   图标库：单色 UI 图标（glyph）+ 彩色应用图标（app）
   用法：ICONS.glyph('search') / ICONS.app('terminal')
   ===================================================================== */
(function () {
  'use strict';

  /* ---------------- 单色 UI 图标（24 × 24，stroke = currentColor） ---------------- */
  var G = {
    sidebar: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M10 4v16M6 9h1m-1 4h1"/>',
    undo: '<path d="M9 5 4 10l5 5M4 10h10a5 5 0 0 1 0 10h-3"/>',
    redo: '<path d="m15 5 5 5-5 5m5-5H10a5 5 0 0 0 0 10h3"/>',
    marker: '<path d="m3 20 4-5 3 3-2 2H3ZM6 13l10-10 5 5-10 10-5-5Zm9 7h6"/>',
    text: '<path d="M4 8V5h16v3M12 5v14M8 19h8"/>',
    minus: '<path d="M5 12h14"/>',
    fit: '<path d="M3 5v14m18-14v14M6 12h12m-9-3-3 3 3 3m6-6 3 3-3 3"/>',
    pan: '<path d="M7 13V6a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-6a1.5 1.5 0 0 1 3 0v6-3a1.5 1.5 0 0 1 3 0v7c0 4-2 6-6 6h-1c-4 0-5-2-9-8-1-2 1-3 2-2l2 2Z"/>',
    music: '<path d="M9 18V6l11-2v12M9 9l11-2"/><ellipse cx="6" cy="18" rx="3" ry="2"/><ellipse cx="17" cy="16" rx="3" ry="2"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.6"/><path d="M15.3 15.3 20.5 20.5"/>',
    taskview: '<rect x="3" y="5" width="12.5" height="15" rx="2.2"/><path d="M18 8.5v9.8a2.2 2.2 0 0 1-2.2 2.2H7.5"/>',
    wifi: '<path d="M3 9.4a13.4 13.4 0 0 1 18 0"/><path d="M6 12.6a9 9 0 0 1 12 0"/><path d="M8.9 15.8a4.7 4.7 0 0 1 6.2 0"/><circle cx="12" cy="19" r="1.25" fill="currentColor" stroke="none"/>',
    volume: '<path d="M4 9.6h3.1L12 5.4v13.2L7.1 14.4H4z"/><path d="M15.4 9.2a4.3 4.3 0 0 1 0 5.6"/><path d="M18.2 6.6a8.2 8.2 0 0 1 0 10.8"/>',
    battery: '<rect x="2.5" y="7.4" width="16.4" height="9.2" rx="2.4"/><path d="M21 10.3v3.4" stroke-width="2.2" stroke-linecap="round"/><rect x="4.6" y="9.5" width="9.6" height="5" rx="1.2" fill="currentColor" stroke="none"/>',
    bell: '<path d="M6.2 9.6a5.8 5.8 0 0 1 11.6 0c0 3.9 1.2 5.4 2 6.4H4.2c.8-1 2-2.5 2-6.4z"/><path d="M10 19.2a2.2 2.2 0 0 0 4 0"/>',
    calendar: '<rect x="3.4" y="5" width="17.2" height="15.6" rx="2.6"/><path d="M3.4 9.6h17.2M8.2 2.8v3.4M15.8 2.8v3.4"/>',
    copy: '<rect x="8.4" y="8.4" width="12.2" height="12.2" rx="2.2"/><path d="M5.6 15.6H5a2.2 2.2 0 0 1-2.2-2.2V5A2.2 2.2 0 0 1 5 2.8h8.4A2.2 2.2 0 0 1 15.6 5v.6"/>',
    check: '<path d="m4.2 12.6 5.4 5.4L19.8 6.6"/>',
    mail: '<rect x="2.6" y="5" width="18.8" height="14" rx="2.6"/><path d="m3.8 7.2 8.2 5.7 8.2-5.7"/>',
    github: '<path fill="currentColor" stroke="none" d="M12 2C6.5 2 2 6.6 2 12.2c0 4.5 2.9 8.3 6.8 9.7.5.1.7-.2.7-.5v-1.8c-2.8.6-3.4-1.4-3.4-1.4-.4-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.3 1.1 2.9.8.1-.7.3-1.1.6-1.4-2.2-.3-4.6-1.1-4.6-5.1 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.7 1a9.4 9.4 0 0 1 5 0c1.9-1.3 2.7-1 2.7-1 .5 1.4.2 2.4.1 2.7.6.7 1 1.6 1 2.7 0 4-2.4 4.8-4.6 5.1.3.4.6.9.6 1.9v2.7c0 .3.2.6.7.5A10 10 0 0 0 22 12.2C22 6.6 17.5 2 12 2z"/>',
    external: '<path d="M14 3.8h6.2V10"/><path d="M20.2 3.8 11 13"/><path d="M18.4 13.6v4.6a2.2 2.2 0 0 1-2.2 2.2H5.6a2.2 2.2 0 0 1-2.2-2.2V7.6a2.2 2.2 0 0 1 2.2-2.2h4.6"/>',
    'chevron-down': '<path d="m6 9.3 6 6 6-6"/>',
    'chevron-up': '<path d="m6 14.7 6-6 6 6"/>',
    'chevron-right': '<path d="m9.3 6 6 6-6 6"/>',
    'chevron-left': '<path d="m14.7 6-6 6 6 6"/>',
    close: '<path d="m5.4 5.4 13.2 13.2M18.6 5.4 5.4 18.6"/>',
    minimize: '<path d="M5 12h14"/>',
    maximize: '<rect x="5" y="5" width="14" height="14" rx="1.6"/>',
    restore: '<rect x="4.6" y="8.6" width="10.8" height="10.8" rx="1.6"/><path d="M8.2 8.6V5.8a1.6 1.6 0 0 1 1.6-1.6h7.4a1.6 1.6 0 0 1 1.6 1.6v7.4a1.6 1.6 0 0 1-1.6 1.6h-2.8"/>',
    power: '<path d="M12 2.8v8.4"/><path d="M7.2 6a7.2 7.2 0 1 0 9.6 0"/>',
    user: '<circle cx="12" cy="8.4" r="3.9"/><path d="M4.4 20.6c.7-3.7 3.9-6 7.6-6s6.9 2.3 7.6 6"/>',
    gear: '<circle cx="12" cy="12" r="3.1"/><path d="M12 2.6v2.6M12 18.8v2.6M2.6 12h2.6M18.8 12h2.6M5.4 5.4l1.9 1.9M16.7 16.7l1.9 1.9M18.6 5.4l-1.9 1.9M7.3 16.7l-1.9 1.9"/>',
    palette: '<path d="M12 2.8a9.2 9.2 0 1 0 0 18.4c1.5 0 2.1-1 2.1-1.9 0-1.8-1.7-2.2-1.7-3.8 0-1 .8-1.9 1.9-1.9h2.3A4.7 4.7 0 0 0 21.2 9C20.6 5.4 16.7 2.8 12 2.8z"/><circle cx="7.6" cy="9.4" r="1" fill="currentColor" stroke="none"/><circle cx="11" cy="6.8" r="1" fill="currentColor" stroke="none"/><circle cx="15.4" cy="8" r="1" fill="currentColor" stroke="none"/>',
    sun: '<circle cx="12" cy="12" r="4.1"/><path d="M12 2.4v2.2M12 19.4v2.2M2.4 12h2.2M19.4 12h2.2M5.2 5.2l1.6 1.6M17.2 17.2l1.6 1.6M18.8 5.2l-1.6 1.6M6.8 17.2l-1.6 1.6"/>',
    moon: '<path d="M20.2 14.6A8.6 8.6 0 0 1 9.4 3.8a8.6 8.6 0 1 0 10.8 10.8z"/>',
    monitor: '<rect x="3" y="4.8" width="18" height="12.4" rx="2.2"/><path d="M9 21h6M12 17.2V21"/>',
    refresh: '<path d="M20.2 11a8.2 8.2 0 1 0-2.4 6.4"/><path d="M20.2 5.2V11h-5.8"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    sort: '<path d="M7 4.6v14.8M7 19.4l-3-3M7 19.4l3-3M17 19.4V4.6M17 4.6l-3 3M17 4.6l3 3"/>',
    'grid-view': '<rect x="4" y="4" width="6.6" height="6.6" rx="1.3"/><rect x="13.4" y="4" width="6.6" height="6.6" rx="1.3"/><rect x="4" y="13.4" width="6.6" height="6.6" rx="1.3"/><rect x="13.4" y="13.4" width="6.6" height="6.6" rx="1.3"/>',
    'list-view': '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.6" cy="6" r="1.05" fill="currentColor" stroke="none"/><circle cx="4.6" cy="12" r="1.05" fill="currentColor" stroke="none"/><circle cx="4.6" cy="18" r="1.05" fill="currentColor" stroke="none"/>',
    folder: '<path d="M3 7.6A2.6 2.6 0 0 1 5.6 5h3.2l2.1 2.4h7.5A2.6 2.6 0 0 1 21 10v7.4a2.6 2.6 0 0 1-2.6 2.6H5.6A2.6 2.6 0 0 1 3 17.4z"/>',
    file: '<path d="M6.2 3.8h7.4L19 9.2v11a1.8 1.8 0 0 1-1.8 1.8H6.2a1.8 1.8 0 0 1-1.8-1.8V5.6a1.8 1.8 0 0 1 1.8-1.8z"/><path d="M13.2 4v5.2h5.2"/>',
    image: '<rect x="3.4" y="4.4" width="17.2" height="15.2" rx="2.2"/><circle cx="9" cy="9.4" r="1.7"/><path d="m4.4 17.4 5-4.6 3.6 3 3.1-2.6 4.5 4.2"/>',
    code: '<path d="m8.4 8-4.6 4 4.6 4M15.6 8l4.6 4-4.6 4"/>',
    cpu: '<rect x="6.4" y="6.4" width="11.2" height="11.2" rx="2.2"/><rect x="9.6" y="9.6" width="4.8" height="4.8" rx="1"/><path d="M9.6 2.8v2.4M14.4 2.8v2.4M9.6 18.8v2.4M14.4 18.8v2.4M2.8 9.6h2.4M2.8 14.4h2.4M18.8 9.6h2.4M18.8 14.4h2.4"/>',
    globe: '<circle cx="12" cy="12" r="8.6"/><path d="M3.5 12h17M12 3.4c2.5 2.6 3.9 5.5 3.9 8.6s-1.4 6-3.9 8.6c-2.5-2.6-3.9-5.5-3.9-8.6S9.5 6 12 3.4z"/>',
    info: '<circle cx="12" cy="12" r="8.6"/><path d="M12 11v5.6"/><circle cx="12" cy="7.9" r="1.05" fill="currentColor" stroke="none"/>',
    trash: '<path d="M4.4 6.4h15.2M9.2 6.4V4.7A1.3 1.3 0 0 1 10.5 3.4h3a1.3 1.3 0 0 1 1.3 1.3v1.7"/><path d="M6.5 6.4l.9 13.1a1.6 1.6 0 0 0 1.6 1.5h6a1.6 1.6 0 0 0 1.6-1.5l.9-13.1"/>',
    lock: '<rect x="4.8" y="10.3" width="14.4" height="10.3" rx="2.3"/><path d="M8.2 10.3V7.6a3.8 3.8 0 0 1 7.6 0v2.7"/>',
    download: '<path d="M12 3.8v11"/><path d="m7.4 10.6 4.6 4.6 4.6-4.6"/><path d="M4.4 20h15.2"/>',
    'arrow-right': '<path d="M4.4 12h15.2M13.6 6l6 6-6 6"/>',
    dots: '<circle cx="5" cy="12" r="1.35" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.35" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.35" fill="currentColor" stroke="none"/>',
    clock: '<circle cx="12" cy="12" r="8.6"/><path d="M12 7v5.5l3.5 2"/>',
    keyboard: '<rect x="2.4" y="6.4" width="19.2" height="11.2" rx="2.2"/><path d="M6 10h.02M9.2 10h.02M12.4 10h.02M15.6 10h.02M18.8 10h.02M7 13.6h10"/>',
    display: '<rect x="3" y="4.4" width="18" height="15.2" rx="2.2"/><path d="m4 16.2 4.8-4.4 3.9 3.4 3.1-2.6 5.2 4.4"/>',
    'wallpaper-driver': '<rect x="3" y="4.5" width="18" height="14" rx="2.5"/><path d="m4 16 5-5 3.5 3.5M9 22h6m-3-3.5V22"/><path d="m14 8 4.5 3L14 14z" fill="currentColor" stroke="none"/>',
    play: '<path d="m8 5 11 7-11 7z" fill="currentColor" stroke="none"/>',
    pause: '<path d="M9 6v12m6-12v12" stroke-width="2.7"/>',
    sparkle: '<path d="M12 3.2l1.9 5 5 1.9-5 1.9-1.9 5-1.9-5-5-1.9 5-1.9z"/><path d="M18.6 16.2l.8 2.1 2.1.8-2.1.8-.8 2.1-.8-2.1-2.1-.8 2.1-.8z"/>',
    pencil: '<path d="M15.4 4.6 19.4 8.6 8.6 19.4l-4.8 1 1-4.8z"/><path d="m13.6 6.4 4 4"/>',
    link: '<path d="M10 14a4.2 4.2 0 0 0 5.9 0l2.4-2.4a4.2 4.2 0 0 0-5.9-5.9L11 7.1"/><path d="M14 10a4.2 4.2 0 0 0-5.9 0l-2.4 2.4a4.2 4.2 0 0 0 5.9 5.9l1.4-1.4"/>',
    send: '<path d="M21 3.6 3.8 10.4l6.8 2.9 2.9 6.8z"/><path d="M21 3.6 10.6 13.3"/>',
    'arrow-left': '<path d="M19.6 12H4.4M10.4 6l-6 6 6 6"/>',
    home: '<path d="M4 10.4 12 3.6l8 6.8v8.6a1.6 1.6 0 0 1-1.6 1.6H5.6A1.6 1.6 0 0 1 4 19z"/><path d="M9.4 20.6v-5.8h5.2v5.8"/>',
    star: '<path d="m12 3.4 2.7 5.5 6.1.9-4.4 4.3 1 6-5.4-2.8-5.4 2.8 1-6L3.2 9.8l6.1-.9z"/>',
    windows: '<rect x="3" y="3" width="8.2" height="8.2" rx="1.1" fill="currentColor" stroke="none"/><rect x="12.8" y="3" width="8.2" height="8.2" rx="1.1" fill="currentColor" stroke="none"/><rect x="3" y="12.8" width="8.2" height="8.2" rx="1.1" fill="currentColor" stroke="none"/><rect x="12.8" y="12.8" width="8.2" height="8.2" rx="1.1" fill="currentColor" stroke="none"/>'
  };

  /* Paper-cut application icons (48 × 48). Flat cut layers, no duplicate SVG ids. */
  var A = {};
  A.tingchao = '<rect x="3" y="3" width="42" height="42" rx="12" fill="#183f48"/><circle cx="33" cy="15" r="6" fill="#e6d19b"/><path d="M7 28c7-9 12 9 20 0s12-5 15-2M7 35c7-9 12 8 20 0s12-5 15-2" fill="none" stroke="#73d3bf" stroke-width="3" stroke-linecap="round"/><path d="M8 39c10-6 14 3 23-2" fill="none" stroke="#d8c38e" stroke-width="1.4"/>';
  A['wallpaper-driver'] = '<rect x="3" y="5" width="42" height="32" rx="7" fill="#183e31" stroke="#8bac92"/><rect x="7" y="9" width="34" height="23" rx="3" fill="#e2e8cc"/><path d="M7 29 17 17l10 10 6-7 8 9v3H7Z" fill="#72a58b"/><path d="M12 32c5-4 14-7 21-6" fill="none" stroke="#346c57" stroke-width="1.5"/><path d="m28 12 9 5-9 5z" fill="#9a661d"/><path d="M24 37v5m-8 0h16" stroke="#ae925a" stroke-width="2.5" stroke-linecap="round"/>';
  A['task-manager'] = '<rect x="5" y="5" width="38" height="38" rx="7" fill="#204a5c" stroke="#bbd5d8"/><rect x="9" y="10" width="30" height="27" rx="2" fill="#d9edf0"/><path d="M10 25h6l4-12 7 20 5-13 3 5h3" fill="none" stroke="#307d9b" stroke-width="2.7" stroke-linejoin="round"/><path d="M11 39h26" stroke="#9baea8" stroke-width="2"/>';
  A.start = "<g fill=\"#173e31\" opacity=\".2\" transform=\"translate(1.5 2)\"><rect x=\"5\" y=\"5\" width=\"17\" height=\"17\" rx=\"1.5\"/><rect x=\"26\" y=\"5\" width=\"17\" height=\"17\" rx=\"1.5\"/><rect x=\"5\" y=\"26\" width=\"17\" height=\"17\" rx=\"1.5\"/><rect x=\"26\" y=\"26\" width=\"17\" height=\"17\" rx=\"1.5\"/></g><g stroke=\"#d9d8b3\" stroke-width=\".8\"><rect x=\"4\" y=\"4\" width=\"17\" height=\"17\" rx=\"1.5\" fill=\"#3d8974\"/><rect x=\"25\" y=\"4\" width=\"17\" height=\"17\" rx=\"1.5\" fill=\"#72aa8d\"/><rect x=\"4\" y=\"25\" width=\"17\" height=\"17\" rx=\"1.5\" fill=\"#246653\"/><rect x=\"25\" y=\"25\" width=\"17\" height=\"17\" rx=\"1.5\" fill=\"#43816b\"/></g>";
  A.thispc = "<path d=\"M20 32h8v8h-8z\" fill=\"#8f9b7e\"/><rect x=\"12\" y=\"40\" width=\"24\" height=\"3\" rx=\"1.5\" fill=\"#c9b77e\"/><rect x=\"3\" y=\"6\" width=\"42\" height=\"29\" rx=\"4\" fill=\"#244d3d\" stroke=\"#b6c9a8\"/><rect x=\"6\" y=\"9\" width=\"36\" height=\"21\" rx=\"1\" fill=\"#dfe7c9\"/><circle cx=\"33\" cy=\"15\" r=\"4\" fill=\"#d7b667\"/><path d=\"M6 28l12-13 10 10 7-6 7 9v2H6z\" fill=\"#9cbea2\"/><path d=\"M6 30l9-7 9 5 7-7 11 9z\" fill=\"#47826b\"/><path d=\"M8 10h32\" stroke=\"#fffbea\" opacity=\".7\"/>";
  A.explorer = "<path d=\"M4 12V8h14l4 5h18v25H4z\" fill=\"#987c48\"/><path d=\"M7 12h34v25H7z\" fill=\"#c5b785\"/><path d=\"M10 9h23v26H10z\" fill=\"#fff9e9\" stroke=\"#c0b58c\"/><path d=\"M14 15h15m-15 5h10\" stroke=\"#9bb4a0\" stroke-width=\"2\"/><path d=\"M3 22h42l-4 19H5z\" fill=\"#d7b66d\" stroke=\"#ad9056\"/><path d=\"M4 23h40\" stroke=\"#f5df9d\" stroke-width=\"2\"/>";
  A.projects = "<path d=\"M4 10h13l5 5h19v25H4z\" fill=\"#255644\"/><path d=\"M9 10h26v26H9z\" fill=\"#f9f1d9\" stroke=\"#b7ad86\"/><path d=\"M14 14h16m-16 4h10\" stroke=\"#b3b894\"/><path d=\"M3 21h42l-4 20H5z\" fill=\"#5c9b7e\" stroke=\"#356d55\"/><path d=\"M4 22h40\" stroke=\"#c7d8b0\"/><path d=\"m17 27-4 4 4 4m14-8 4 4-4 4m-6-9-3 10\" fill=\"none\" stroke=\"#fff6db\" stroke-width=\"2\" stroke-linecap=\"round\"/>";
  A.about = "<circle cx=\"25\" cy=\"26\" r=\"20\" fill=\"#173e30\" opacity=\".2\"/><circle cx=\"23\" cy=\"23\" r=\"20\" fill=\"#faf5e4\" stroke=\"#bba874\"/><circle cx=\"23\" cy=\"23\" r=\"16.5\" fill=\"#82ad8e\"/><circle cx=\"23\" cy=\"18\" r=\"6\" fill=\"#fff8e6\"/><path d=\"M11 35c1-7 6-11 12-11s11 4 12 11c-7 6-17 6-24 0z\" fill=\"#fff8e6\"/><path d=\"M9 11c5-7 16-9 24-3\" fill=\"none\" stroke=\"#dbbf7a\" stroke-width=\"1.3\"/>";
  A.skills = "<rect x=\"5\" y=\"6\" width=\"38\" height=\"39\" rx=\"6\" fill=\"#183e30\" opacity=\".18\"/><rect x=\"3\" y=\"3\" width=\"40\" height=\"40\" rx=\"6\" fill=\"#faf5e4\" stroke=\"#b9ad86\"/><path d=\"M10 35h27\" stroke=\"#b9ad86\"/><path d=\"M12 35V25h5v10z\" fill=\"#8fb69c\"/><path d=\"M21 35V18h5v17z\" fill=\"#4c8e74\"/><path d=\"M30 35V11h5v24z\" fill=\"#285f4d\"/><path d=\"m12 20 10-8 8 3 6-7\" fill=\"none\" stroke=\"#ad8950\" stroke-width=\"1.8\" stroke-linecap=\"round\"/>";
  A.contact = "<rect x=\"5\" y=\"12\" width=\"39\" height=\"28\" rx=\"3\" fill=\"#214b39\" opacity=\".2\"/><rect x=\"3\" y=\"9\" width=\"40\" height=\"28\" rx=\"3\" fill=\"#a8c4a7\" stroke=\"#678b6e\"/><path d=\"m4 35 15-12h9l14 12\" fill=\"#6f9c7b\"/><path d=\"M4 10h38L23 27z\" fill=\"#fff6de\" stroke=\"#c4b488\"/><circle cx=\"23\" cy=\"26\" r=\"4.5\" fill=\"#ae674e\"/><path d=\"M21 26h4m-2-2v4\" stroke=\"#f0d3a0\" stroke-width=\"1\"/>";
  A.settings = "<path d=\"M20 3h8l2 6 5-1 5 5-2 6 6 2v8l-6 2 2 5-5 5-6-2-2 6h-8l-2-6-5 2-5-5 2-6-6-2v-8l6-2-2-5 5-5 6 2z\" fill=\"#71987e\" stroke=\"#ced5b3\"/><circle cx=\"24\" cy=\"24\" r=\"12\" fill=\"#254f3c\"/><circle cx=\"24\" cy=\"24\" r=\"9\" fill=\"#eadab0\"/><circle cx=\"24\" cy=\"24\" r=\"5\" fill=\"#426f55\"/><path d=\"M21 5h5\" stroke=\"#f1e7bd\" stroke-width=\"1.5\"/>";
  A.terminal = "<rect x=\"5\" y=\"8\" width=\"40\" height=\"35\" rx=\"4\" fill=\"#153b29\" opacity=\".25\"/><rect x=\"3\" y=\"5\" width=\"40\" height=\"35\" rx=\"4\" fill=\"#183e2e\" stroke=\"#98af8c\"/><path d=\"M4 14h38\" stroke=\"#69866d\"/><rect x=\"8\" y=\"8\" width=\"12\" height=\"3\" rx=\"1\" fill=\"#a7ba91\"/><path d=\"M32 10h4m3 0h1\" stroke=\"#c0ba8e\"/><path d=\"m11 21 6 6-6 6\" fill=\"none\" stroke=\"#bee2ba\" stroke-width=\"2.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M23 33h10\" stroke=\"#e3c68a\" stroke-width=\"2.4\" stroke-linecap=\"round\"/>";
  A.pdf = '<path d="M9 5h20l11 11v29H9Z" fill="#193e2c" opacity=".18"/><path d="M7 3h21l11 11v29H7Z" fill="#fff9e9" stroke="#c2b38c"/><path d="M28 3v11h11" fill="#dce4c6" stroke="#b1b994"/><path d="M12 12h10m-10 5h17" stroke="#9aa98b" stroke-width="1.6"/><rect x="4" y="22" width="36" height="16" rx="2" fill="#b95347"/><path d="M11 34v-8h3a2.3 2.3 0 0 1 0 4.6h-3m10-4.6v8h1a4 4 0 0 0 0-8h-1Zm10 8v-8h5m-5 4h4" fill="none" stroke="#fff9e9" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>';
  A.notepad = "<path d=\"M10 6h20l10 10v29H10z\" fill=\"#193e2c\" opacity=\".18\"/><path d=\"M7 3h22l10 10v29l-4-1-4 1-4-1-4 1-4-1-4 1-4-1-4 1z\" fill=\"#fff9e9\" stroke=\"#c2b38c\"/><path d=\"M29 3v10h10\" fill=\"#dce4c6\" stroke=\"#b1b994\"/><path d=\"M12 9v27\" stroke=\"#bf8970\" opacity=\".5\"/><path d=\"M16 19h17M16 25h17M16 31h12\" stroke=\"#91aa8d\" stroke-width=\"1.5\"/><path d=\"M12 5h10\" stroke=\"#fffdf5\"/>";
  A.photos = "<rect x=\"5\" y=\"6\" width=\"38\" height=\"39\" rx=\"6\" fill=\"#183e30\" opacity=\".18\"/><rect x=\"3\" y=\"3\" width=\"40\" height=\"40\" rx=\"6\" fill=\"#faf5e4\" stroke=\"#b9ad86\"/><path d=\"M8 8h30v25H8z\" fill=\"#d9e5c4\"/><circle cx=\"30\" cy=\"15\" r=\"4\" fill=\"#d6b66b\"/><path d=\"m8 30 9-13 10 10 6-6 5 6v6H8z\" fill=\"#a3bb98\"/><path d=\"m8 31 8-6 8 5 8-7 6 8v2H8z\" fill=\"#508166\"/><path d=\"M10 38h16\" stroke=\"#b9a36c\" stroke-width=\"1.5\"/>";
  A.recycle = "<path d=\"M13 12h24l-3 28-5 4H20l-5-4z\" fill=\"#193e2c\" opacity=\".18\"/><path d=\"M11 10h24l-3 28-5 4H18l-5-4z\" fill=\"#bdcfad\" stroke=\"#7b9d79\"/><path d=\"M12 13h22\" stroke=\"#e8edce\"/><rect x=\"8\" y=\"5\" width=\"30\" height=\"6\" rx=\"2\" fill=\"#7fa784\" stroke=\"#bfd0ad\"/><path d=\"M18 5V3h10v2\" stroke=\"#5e896a\" fill=\"none\" stroke-width=\"2\"/><path d=\"m20 20 4-2 5 6m0-4v4h-4m1 9-4 2-5-6m0 4v-4h4\" fill=\"none\" stroke=\"#3d7957\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>";
  A.frost = "<rect x=\"5\" y=\"6\" width=\"38\" height=\"39\" rx=\"6\" fill=\"#183e30\" opacity=\".18\"/><rect x=\"3\" y=\"3\" width=\"40\" height=\"40\" rx=\"6\" fill=\"#faf5e4\" stroke=\"#b9ad86\"/><circle cx=\"33\" cy=\"13\" r=\"4\" fill=\"#af6047\"/><path d=\"M7 33 18 16l9 12 5-6 8 11z\" fill=\"#a7b99a\"/><path d=\"M7 34 17 25l9 7 7-5 7 7z\" fill=\"#4e7158\"/><path d=\"m15 21 3-5 4 6\" fill=\"none\" stroke=\"#fff6e1\" stroke-width=\"1.5\"/><path d=\"M8 37h29\" stroke=\"#a98a50\"/>";
  A.liyun = "<rect x=\"5\" y=\"6\" width=\"38\" height=\"39\" rx=\"6\" fill=\"#183e30\" opacity=\".18\"/><rect x=\"3\" y=\"3\" width=\"40\" height=\"40\" rx=\"6\" fill=\"#faf5e4\" stroke=\"#b9ad86\"/><path d=\"m9 11 9-3 12 4 9-2v26l-9 3-12-4-9 2z\" fill=\"#c1d0ad\" stroke=\"#809970\"/><path d=\"M18 8v27m12-23v27\" stroke=\"#f5edcf\"/><path d=\"m13 30 6-5 6 3 9-13\" fill=\"none\" stroke=\"#4c8562\" stroke-width=\"1.5\" stroke-dasharray=\"2 2\"/><circle cx=\"26\" cy=\"22\" r=\"9\" fill=\"#faf3dc\" stroke=\"#ac8d50\"/><path d=\"m26 15 4 9-4-2-4 2z\" fill=\"#2f7155\"/><path d=\"m26 29-4-5 4-2 4 2z\" fill=\"#c2ac6d\"/>";
  A.genshin = "<rect x=\"5\" y=\"6\" width=\"38\" height=\"39\" rx=\"6\" fill=\"#183e30\" opacity=\".18\"/><rect x=\"3\" y=\"3\" width=\"40\" height=\"40\" rx=\"6\" fill=\"#faf5e4\" stroke=\"#b9ad86\"/><path d=\"M8 34V20h30v14\" fill=\"#e8d7a9\" stroke=\"#b79a60\"/><path d=\"M6 21 10 15h10l4-5 4 5h10l4 6z\" fill=\"#4c7a57\"/><path d=\"M8 22h32\" stroke=\"#fff6d9\"/><path d=\"M14 23v11m20-11v11\" stroke=\"#ae6e51\" stroke-width=\"3\"/><path d=\"M20 34v-9h8v9\" fill=\"#38684c\"/><path d=\"M6 36h36M9 39h30\" stroke=\"#ad965d\" stroke-width=\"1.5\"/><circle cx=\"34\" cy=\"9\" r=\"3\" fill=\"#d6b66b\"/>";
  A.cv = "<rect x=\"11\" y=\"6\" width=\"29\" height=\"39\" rx=\"2\" fill=\"#173e2b\" opacity=\".18\"/><rect x=\"8\" y=\"3\" width=\"29\" height=\"39\" rx=\"2\" fill=\"#fff8e6\" stroke=\"#baa77c\"/><rect x=\"12\" y=\"8\" width=\"10\" height=\"12\" rx=\"1\" fill=\"#adc6a6\"/><circle cx=\"17\" cy=\"12\" r=\"2\" fill=\"#fff7e0\"/><path d=\"M13 18c0-4 8-4 8 0\" fill=\"#fff7e0\"/><path d=\"M26 10h7m-7 5h5M12 26h21m-21 5h21m-21 5h13\" stroke=\"#96a787\" stroke-width=\"1.5\"/><path d=\"M31 32h9v10h-9z\" fill=\"#ad684f\"/><path d=\"M33 35h5m-5 3h5\" stroke=\"#efdab3\"/>";
  A['genshin-original'] = '<rect x="5" y="5" width="38" height="39" rx="6" fill="#26384c" opacity=".18"/><rect x="3" y="3" width="40" height="40" rx="6" fill="#eef1ee" stroke="#9ba7ad"/><path d="M13 36V12h22v24" fill="#fffdf1" stroke="#7c8992" stroke-width="2"/><path d="m17 14 12-4v30l-12-5z" fill="#bbc9ce" stroke="#596b78" stroke-width="1.4"/><path d="m29 10 6 3v23l-6 4z" fill="#f9f5df"/><circle cx="25" cy="25" r="1.3" fill="#596b78"/><path d="M8 39h32" stroke="#89979c" stroke-width="1.4"/>';
  // An independent isometric voxel building and block trees; no external assets.
  A['voxel-campus'] = '<rect x="5" y="6" width="38" height="39" rx="6" fill="#183e30" opacity=".18"/><rect x="3" y="3" width="40" height="40" rx="6" fill="#faf5e4" stroke="#b9ad86"/><polygon points="5,32 24,22 43,32 24,42" fill="#a9c3a0"/><path d="m5 32 19 10 19-10v3L24 45 5 35z" fill="#527d60"/><polygon points="12,15 24,9 36,15 24,21" fill="#f2e6c7" stroke="#b49b68" stroke-width=".8"/><polygon points="12,15 24,21 24,37 12,31" fill="#d8c49a"/><polygon points="24,21 36,15 36,31 24,37" fill="#769781"/><path d="m15 20 3 1.5v3L15 23zm5 2.5 2 1v3l-2-1zm7 2 3-1.5v3L27 27zm5-2.5 2-1v3l-2 1z" fill="#355b4c"/><path d="m28 30 4-2v5l-4 2z" fill="#294f40"/><path d="M24 9V4h8l-3 3h-5" fill="#b36449" stroke="#a6774c" stroke-width=".8"/><path d="M13 31v6m25-4v5" stroke="#8d7350" stroke-width="2"/><polygon points="8,25 13,22 18,25 13,28" fill="#9ab88b"/><path d="m8 25 5 3v6l-5-3z" fill="#3d765d"/><path d="m13 28 5-3v6l-5 3z" fill="#659b70"/><polygon points="34,31 38,29 42,31 38,33" fill="#a9c390"/><path d="m34 31 4 2v5l-4-2z" fill="#427b5e"/><path d="m38 33 4-2v5l-4 2z" fill="#77a77a"/>';
  // Cutaway studio, writing table and hanging scroll: a separate room shortcut.
  A['zhuiguang-memory'] = '<rect x="4" y="4" width="40" height="40" rx="9" fill="#153a30"/><path d="M24 35c-3-3-8-4-14-3V15c6-1 11 0 14 3 3-3 8-4 14-3v17c-6-1-11 0-14 3Z" fill="#f0d7a2"/><path d="M24 19v15m-10-13c2 0 4 0 6 1m-6 4c2 0 4 0 6 1m8-5c2-1 4-1 6-1m-6 6c2-1 4-1 6-1" fill="none" stroke="#86633b" stroke-linecap="round"/><path d="M24 7v6m-7-4 2 3m12-3-2 3" stroke="#f0d7a2" stroke-linecap="round"/>';
  A['liyun-moyuan'] = '<rect x="5" y="6" width="38" height="39" rx="6" fill="#183e30" opacity=".18"/><rect x="3" y="3" width="40" height="40" rx="6" fill="#faf5e4" stroke="#b9ad86"/><path d="m9 30 14-8 16 8-14 9z" fill="#c4b28a"/><path d="M9 30V13l14-6v15z" fill="#e5ddc3"/><path d="m23 7 16 7v16l-16-8z" fill="#ccd1bb"/><path d="M11 14v11m4-13v12m4-14v12" stroke="#ae9c76" stroke-width=".7"/><path d="m27 12 8 3v12l-8-4z" fill="#f5eedb" stroke="#9a7a52"/><path d="m29 16 4 1m-3 1 2 4m-3-1 5 2" stroke="#414c3c" stroke-width="1.2"/><path d="m27 24 8 3" stroke="#9a7a52" stroke-width="1.4"/><path d="m14 26 10-5 11 5-10 6z" fill="#765b40"/><path d="m14 26 11 6 10-6v2l-10 6-11-6z" fill="#4f4736"/><path d="M16 28v7m16-7v7m-8-3v7" stroke="#5d4b38" stroke-width="1.5"/><path d="m19 25 5-2 6 3-5 3z" fill="#f3e9d0"/><path d="m23 25 3 1m-2 0 2 1" stroke="#303e35" stroke-width=".8"/><path d="m30 24 2-6" stroke="#263c31" stroke-width="1.3"/><path d="m30.5 22.5 2-6" stroke="#c3a15d" stroke-width="1"/>';
  A['dongzhi-show'] = '<rect x="2" y="5" width="44" height="33" rx="6" fill="#104748"/><rect x="4.5" y="7.5" width="39" height="28" rx="4" fill="none" stroke="#f6ca79"/><circle cx="24" cy="21" r="11.5" fill="#ffe9ab"/><path d="M6 29Q15 20 23 29T42 26V33H6Z" fill="#398584"/><path d="M20 14L32 21L20 28Z" fill="#ba3926"/><path d="M17 42H31M24 38V42" stroke="#bd8645" stroke-width="3.5" stroke-linecap="round"/>';
  A['dongzhi'] = '<rect x="4" y="5" width="40" height="38" rx="10" fill="#a72d23"/><rect x="6" y="7" width="36" height="34" rx="8" fill="none" stroke="#efba70"/><circle cx="24" cy="24" r="13" fill="#ffedba"/><path d="M8 35L26 21L29 12M17 28L32 27" fill="none" stroke="#23453e" stroke-width="2"/><ellipse cx="27" cy="15" rx="3" ry="4" fill="#dc4434" transform="rotate(0 27 20)"/><ellipse cx="27" cy="15" rx="3" ry="4" fill="#dc4434" transform="rotate(72 27 20)"/><ellipse cx="27" cy="15" rx="3" ry="4" fill="#dc4434" transform="rotate(144 27 20)"/><ellipse cx="27" cy="15" rx="3" ry="4" fill="#dc4434" transform="rotate(216 27 20)"/><ellipse cx="27" cy="15" rx="3" ry="4" fill="#dc4434" transform="rotate(288 27 20)"/><circle cx="27" cy="20" r="2" fill="#ffcf64"/>';
  A['riyun-defense'] = '<path d="M6 9h36v26H6z" fill="#193e2c" opacity=".22" transform="translate(2 2)"/><rect x="4" y="8" width="40" height="26" rx="3" fill="#f4e4ba" stroke="#a5854f"/><path d="M8 12h32v18H8z" fill="#1e4536"/><circle cx="20" cy="18" r="3.5" fill="#e4c577"/><path d="M8 27l7-7 7 5 4-3 6 8H8z" fill="#61816a"/><path d="M29 17l8 4-8 4z" fill="#fff2cc"/><path d="M24 35v6m-6 1h12" stroke="#b5985f" stroke-width="2" stroke-linecap="round"/>';
  A.code = A.projects;
  A.cpu = A.skills;
  A.globe = A.liyun;
  A['theme-manager'] = '<rect x="3" y="6" width="42" height="36" rx="8" fill="#2f5c4d"/><rect x="7" y="10" width="34" height="23" rx="4" fill="#f5efde"/><circle cx="32" cy="16" r="3.5" fill="#c99665"/><path d="M8 30l8-9 7 5 6-4 10 8z" fill="#80a392"/><circle cx="18" cy="37" r="1.4" fill="#a8ccad"/><circle cx="24" cy="37" r="1.4" fill="#e9d4a9"/><circle cx="30" cy="37" r="1.4" fill="#ebaa8b"/>';

  var outlines = { start: 'monitor', terminal: 'code', settings: 'settings', 'theme-manager': 'palette',
    thispc: 'monitor', projects: 'folder', notepad: 'file', pdf: 'file', photos: 'image', 'wallpaper-driver': 'image',
    about: 'info', contact: 'mail', tingchao: 'music', recycle: 'trash' };

  var GLYPH_ATTRS = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"';
  var APP_ATTRS = 'viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"';

  function glyph(name) {
    var key = Object.hasOwn(G, name) ? name : 'info';
    return '<svg class="theme-glyph" style="--glyph-image:var(--theme-glyph-icon-' + key + ',none);--glyph-base:var(--theme-glyph-default-' + key + ',1)" ' + GLYPH_ATTRS + '><g class="theme-glyph-base">' + G[key] + '</g></svg>';
  }
  function app(name, appId) {
    var key = Object.hasOwn(A, name) ? name : 'notepad';
    var id = typeof appId === 'string' && /^[a-z][a-z0-9-]{0,63}$/.test(appId) ? appId : key;
    var outline = G[outlines[key]];
    var appImage = 'var(--theme-app-icon-' + id + ',var(--theme-app-icon-' + key + ',none))';
    var appBase = 'var(--theme-app-default-' + id + ',var(--theme-app-default-' + key + ',1))';
    var desktopImage = 'var(--theme-desktop-icon-' + id + ',var(--theme-desktop-icon-' + key + ',var(--app-icon-image)))';
    var desktopBase = 'var(--theme-desktop-default-' + id + ',var(--theme-desktop-default-' + key + ',var(--app-icon-base)))';
    return '<svg class="theme-app-icon' + (outline ? ' has-outline' : '') + '" style="--app-icon-image:' + appImage + ';--app-icon-base:' + appBase +
      ';--desktop-icon-image:' + desktopImage + ';--desktop-icon-base:' + desktopBase + '" ' + APP_ATTRS + '>' +
      '<g class="theme-icon-base"><g class="theme-icon-color">' + A[key] + '</g>' +
      (outline ? '<g class="theme-icon-outline" transform="translate(5 5) scale(1.58)" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + outline + '</g>' : '') + '</g></svg>';
  }

  window.ICONS = {
    glyph: glyph,
    app: app,
    names: Object.keys(G),
    appNames: Object.keys(A)
  };
})();
