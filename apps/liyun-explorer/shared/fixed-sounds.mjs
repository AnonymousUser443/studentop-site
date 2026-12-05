// Each recording comes from the supplied 音效.zip.
const click = number => `不同种的单击音效，可以根据需要设置在不同的场景中 (${number}).wav`;
export const recordings = {
  'click-jade': [click(1), .20],
  'adjust-step': [click(2), .28],
  'click-paper': [click(3), .28],
  'click-wood': [click(4), .30],
  'error-click': [click(5), .25],
  'open-scroll': ['通常打开.wav', .35],
  'close-scroll': ['通常关闭.wav', .39],
  'open-menu': ['打开菜单.wav', .90],
  'close-menu': ['关闭 菜单.wav', .77],
  'open-activity': ['打开活动详情.wav', 1.18],
  'open-map': ['地图打开.wav', 1.10],
  'unlock-map': ['地图解锁.wav', 1.45],
};

export const fixedSounds = {
  confirm: 'click-jade', open: 'open-scroll', cancel: 'close-scroll', tab: 'click-paper',
  toggle: 'click-wood', adjust: 'adjust-step', map: 'click-jade', error: 'error-click',
  'menu-open': 'open-menu', 'menu-close': 'close-menu', 'activity-open': 'open-activity',
  'map-open': 'open-map', reward: 'unlock-map', complete: 'unlock-map', 'title-hit': 'click-wood',
};
