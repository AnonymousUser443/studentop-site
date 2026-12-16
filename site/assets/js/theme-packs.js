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
    favicon: 'assets/img/jade-start.svg',
    desktop: { wallpaper: { image: 'assets/img/themes/zhiye/desktop.webp', name: '知野 · 文萃楼前', mobilePosition: 72 }, align: 'left',
      signature: 'hidden', icons: { style: 'color', size: 48, labels: 'plain' } },
    surfaces: { material: 'glass', icons: 'color', font: 'sans' },
    typography: { ui: { families: ['HarmonyOS Sans SC'], preset: 'sans' }, display: 'sans', mono: 'mono' },
    lock: { image: 'assets/img/themes/zhiye/boot.webp', clock: 'left', ink: '#fff5e7', shade: '#17281d', mobilePosition: 88 },
    boot: { player: 'horizon', image: 'assets/img/themes/zhiye/boot.webp', caption: '今天，也在良乡见。', tint: '#f7d2a5', duration: 3200, revision: 1, mobilePosition: 85 },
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
  },
  {
    schemaVersion: 1, id: 'aiden-standard', name: 'AidenOS 标准', author: 'AidenOS',
    description: '清透的蓝色桌面，搭配系统原色图标。',
    cover: 'assets/img/wall-bloom.jpg',
    favicon: 'assets/img/system/start.svg',
    desktop: { wallpaper: 'bloom', align: 'left', signature: 'hidden', icons: { style: 'color', size: 48, labels: 'plain' } },
    surfaces: { material: 'glass', icons: 'color', appIcons: {
      'start': 'assets/img/system/start.svg',
      'thispc': 'assets/img/system/thispc.svg',
      'projects': 'assets/img/system/projects.svg',
      'about': 'assets/img/system/about.svg',
      'skills': 'assets/img/system/skills.svg',
      'contact': 'assets/img/system/contact.svg',
      'cv': 'assets/img/system/cv.svg',
      'notepad': 'assets/img/system/notepad.svg',
      'pdf': 'assets/img/system/pdf.svg',
      'photos': 'assets/img/system/photos.svg',
      'terminal': 'assets/img/system/terminal.svg',
      'settings': 'assets/img/system/settings.svg',
      'recycle': 'assets/img/system/recycle.svg',
      'tingchao': 'assets/img/system/tingchao.svg',
      'frost-atlas': 'assets/img/system/frost-atlas.svg',
      'liyun-explorer': 'assets/img/system/liyun-explorer.svg',
      'genshin-start': 'assets/img/system/genshin-start.svg',
      'genshin-original': 'assets/img/system/genshin-original.svg',
      'voxel-campus': 'assets/img/system/voxel-campus.svg',
      'liyun-moyuan': 'assets/img/system/liyun-moyuan.svg',
      'zhuiguang-memory': 'assets/img/system/zhuiguang-memory.svg',
      'dongzhi': 'assets/img/system/dongzhi.svg',
      'dongzhi-show': 'assets/img/system/dongzhi-show.svg',
      'riyun-defense': 'assets/img/system/riyun-defense.svg',
      'rpi-task-manager': 'assets/img/system/rpi-task-manager.svg',
      'theme-manager': 'assets/img/system/theme-manager.svg',
      'wallpaper-driver': 'assets/img/system/wallpaper-driver.svg',
      'win11-home': 'assets/img/system/win11-home.svg',
      'pi-stress': 'assets/img/system/pi-stress.svg',
      'midi-player': 'assets/img/system/midi-player.svg',
      'globe': 'assets/img/system/globe.svg',
      'info': 'assets/img/system/info.svg'
    }, glyphIcons: { 'wallpaper-driver': 'assets/img/system/wallpaper-driver.svg' } },
    typography: { ui: { families: ['HarmonyOS Sans SC'], preset: 'sans' }, display: 'sans', mono: 'mono' },
    lock: { image: 'assets/img/wall-bloom.jpg', clock: 'center', ink: '#ffffff', shade: '#162858' },
    boot: { player: 'horizon', image: 'assets/img/wall-bloom.jpg', caption: 'AidenOS', tint: '#d5ecff', duration: 2100 },
    motion: { windows: 'lift', reveal: 'fade' },
    variants: {
      light: {
        'bg-window': '#e7effa', 'bg-content': '#f1f5fb', 'bg-card': '#ffffff', 'bg-card-alt': '#edf4ff', 'bg-input': '#ffffff', 'bg-solid': '#f8faff',
        'text-primary': '#172942', 'text-secondary': '#405770', 'text-tertiary': '#586b84', 'text-disabled': '#758297',
        'stroke-1': '#25395422', 'stroke-2': '#25395442', 'stroke-3': '#25395466', 'hover': '#1160ac12', 'pressed': '#1160ac28', 'selected': '#1160ac23',
        'accent': '#1262c2', 'accent-fg': '#ffffff', 'accent-ink': '#1559a6', 'accent-hover': '#0a53ac', 'focus-ring': '#1259ac',
        'mica': '#ebf4ffed', 'mica-strong': '#f4f8fffa', 'acrylic': '#f2f7ffde', 'taskbar-bg': '#ebf4ffed', 'theme-color': '#e7effa',
        'wall-veil': '#10225d15', 'radius-window': 16, 'radius-control': 10, 'radius-card': 12, 'radius-menu': 16
      },
      dark: {
        'bg-window': '#1e293b', 'bg-content': '#111d30', 'bg-card': '#25364c', 'bg-card-alt': '#30435e', 'bg-input': '#172338', 'bg-solid': '#17253a',
        'text-primary': '#f3f7ff', 'text-secondary': '#c6d8ee', 'text-tertiary': '#a4bad6', 'text-disabled': '#8c9eb8',
        'stroke-1': '#e0edff27', 'stroke-2': '#e0edff45', 'stroke-3': '#e0edff65', 'hover': '#c4dfff15', 'pressed': '#c4dfff28', 'selected': '#c4dfff26',
        'accent': '#91c7ff', 'accent-fg': '#11253c', 'accent-ink': '#c4dfff', 'accent-hover': '#b6d8ff', 'focus-ring': '#b6d8ff',
        'mica': '#1e293bee', 'mica-strong': '#1e293bfa', 'acrylic': '#1e293bde', 'taskbar-bg': '#1e293bee', 'theme-color': '#1e293b',
        'wall-veil': '#0516325a', 'radius-window': 16, 'radius-control': 10, 'radius-card': 12, 'radius-menu': 16
      }
    }
  }
];
