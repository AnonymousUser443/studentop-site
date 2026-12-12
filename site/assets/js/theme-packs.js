/* Bundled theme manifests. The manager and desktop consume the same format. */
window.AIDEN_THEME_PACKS = [
  {
    schemaVersion: 1, id: 'jade-paper', name: '青玉纸境', author: 'AidenOS',
    description: '山水、纸张与青玉色的系统外观。',
    cover: 'assets/img/aidenos-landscape.webp',
    favicon: 'assets/img/favicon.svg',
    desktop: { wallpaper: 'chenyu-live', align: 'center' },
    surfaces: { material: 'paper', icons: 'color', font: 'serif' },
    boot: { player: 'jade', image: 'assets/img/aidenos-landscape.webp', caption: '山水在侧，想法在手。' }
  },
  {
    schemaVersion: 1, id: 'zhiye-bit', name: '知野的北理生活', author: 'AidenOS',
    description: '跟着知野走过良乡校门，从文萃楼前的一点日光开始。',
    cover: 'assets/img/themes/zhiye/desktop.webp',
    favicon: 'assets/img/themes/zhiye/icons/theme-manager.webp',
    desktop: { wallpaper: { image: 'assets/img/themes/zhiye/desktop.webp', name: '知野 · 文萃楼前', mobilePosition: 72 }, align: 'left',
      signature: 'hidden', icons: { style: 'color', size: 48, labels: 'plain' } },
    surfaces: { material: 'glass', icons: 'color', appIcons: {
      'start': 'assets/img/themes/zhiye/icons/start.webp',
      'thispc': 'assets/img/themes/zhiye/icons/thispc.webp',
      'projects': 'assets/img/themes/zhiye/icons/projects.webp',
      'about': 'assets/img/themes/zhiye/icons/about.webp',
      'skills': 'assets/img/themes/zhiye/icons/skills.webp',
      'contact': 'assets/img/themes/zhiye/icons/contact.webp',
      'cv': 'assets/img/themes/zhiye/icons/cv.webp',
      'notepad': 'assets/img/themes/zhiye/icons/notepad.webp',
      'photos': 'assets/img/themes/zhiye/icons/photos.webp',
      'terminal': 'assets/img/themes/zhiye/icons/terminal.webp',
      'settings': 'assets/img/themes/zhiye/icons/settings.webp',
      'recycle': 'assets/img/themes/zhiye/icons/recycle.webp',
      'tingchao': 'assets/img/themes/zhiye/icons/tingchao.webp',
      'frost-atlas': 'assets/img/themes/zhiye/icons/frost-atlas.webp',
      'liyun-explorer': 'assets/img/themes/zhiye/icons/liyun-explorer.webp',
      'genshin-start': 'assets/img/themes/zhiye/icons/genshin-start.webp',
      'genshin-original': 'assets/img/themes/zhiye/icons/genshin-original.webp',
      'voxel-campus': 'assets/img/themes/zhiye/icons/voxel-campus.webp',
      'liyun-moyuan': 'assets/img/themes/zhiye/icons/liyun-moyuan.webp',
      'zhuiguang-memory': 'assets/img/themes/zhiye/icons/zhuiguang-memory.webp',
      'riyun-defense': 'assets/img/themes/zhiye/icons/riyun-defense.webp',
      'rpi-task-manager': 'assets/img/themes/zhiye/icons/rpi-task-manager.webp',
      'theme-manager': 'assets/img/themes/zhiye/icons/theme-manager.webp',
      'wallpaper-driver': 'assets/img/themes/zhiye/icons/wallpaper-driver.webp',
      'win11-home': 'assets/img/themes/zhiye/icons/win11-home.webp',
      'pi-stress': 'assets/img/themes/zhiye/icons/pi-stress.webp',
      'midi-player': 'assets/img/themes/zhiye/icons/midi-player.webp',
      'globe': 'assets/img/themes/zhiye/icons/globe.webp',
      'info': 'assets/img/themes/zhiye/icons/info.webp'
    }, glyphIcons: { 'wallpaper-driver': 'assets/img/themes/zhiye/icons/wallpaper-driver.webp' } },
    typography: { ui: { families: ['HarmonyOS Sans SC'], preset: 'sans' }, display: 'sans', mono: 'mono' },
    lock: { image: 'assets/img/themes/zhiye/boot.webp', clock: 'left', ink: '#fff5e7', shade: '#17281d', mobilePosition: 88 },
    boot: { player: 'zhiye-sticker', image: 'assets/img/themes/zhiye/boot.webp', caption: '早呀，今天也在良乡见。', tint: '#f7d2a5', duration: 4400, revision: 1, mobilePosition: 85 },
    motion: { windows: 'lift', reveal: 'fade' },
    variants: {
      light: {
        'bg-window': '#e4e9dd', 'bg-content': '#f3eee3', 'bg-card': '#faf7ef', 'bg-card-alt': '#e8eee0', 'bg-input': '#fffcf6', 'bg-solid': '#faf7ee',
        'text-primary': '#273b30', 'text-secondary': '#3e5849', 'text-tertiary': '#4e6457', 'text-disabled': '#65766a',
        'stroke-1': '#243f3025', 'stroke-2': '#243f3042', 'stroke-3': '#243f3064', 'hover': '#50775a15', 'pressed': '#50775a28', 'selected': '#50775a23',
        'accent': '#3f654f', 'accent-fg': '#ffffff', 'accent-ink': '#365441', 'gold': '#795331', 'gold-line': '#987c5c72', 'gold-soft': '#ebdfcb', 'cinnabar': '#874136',
        'paper-edge': '#c2cabd', 'paper-highlight': '#fffdf4be', 'paper-fiber': '#00000000', 'mica': '#f1eee4eb', 'mica-strong': '#f3eee3fa', 'acrylic': '#f1eee4df',
        'taskbar-bg': '#e4e9dbe5', 'wall-veil': '#353c1a1a', 'theme-color': '#e4e9db', 'radius-window': 18, 'radius-control': 12, 'radius-card': 14, 'radius-menu': 17,
        'desktop-bg': '#354e3d', 'desktop-icon-bg': '#315043bf', 'desktop-selection-border': '#fff0ce', 'focus-ring': '#355746', 'accent-hover': '#355843'
      },
      dark: {
        'bg-window': '#26372e', 'bg-content': '#203229', 'bg-card': '#304338', 'bg-card-alt': '#385045', 'bg-input': '#1a2a22', 'bg-solid': '#27382d',
        'text-primary': '#f4eee0', 'text-secondary': '#d2decf', 'text-tertiary': '#bbccbf', 'text-disabled': '#9aad9f',
        'stroke-1': '#dce9d327', 'stroke-2': '#dce9d345', 'stroke-3': '#dce9d368', 'hover': '#d5ead015', 'pressed': '#d5ead028', 'selected': '#d5ead026',
        'accent': '#a7c5b1', 'accent-fg': '#203229', 'accent-ink': '#c2dbc6', 'gold': '#e4bf90', 'gold-line': '#bd9f796d', 'gold-soft': '#4d4334', 'cinnabar': '#f0a697',
        'paper-edge': '#14241c', 'paper-highlight': '#d1d9bd40', 'paper-fiber': '#00000000', 'mica': '#25382de8', 'mica-strong': '#293a2ffa', 'acrylic': '#2b4033de',
        'taskbar-bg': '#23362ae9', 'wall-veil': '#102b2052', 'theme-color': '#26372e', 'radius-window': 18, 'radius-control': 12, 'radius-card': 14, 'radius-menu': 17,
        'desktop-bg': '#203229', 'desktop-icon-bg': '#233b32c7', 'desktop-selection-border': '#f3d6a9', 'focus-ring': '#c2dbc6', 'accent-hover': '#b6ceb9'
      }
    }
  }
];
