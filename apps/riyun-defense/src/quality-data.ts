export const performanceChecks = [
  { label: '拖图 p95 帧间隔', before: 33.4, after: 16.8, digits: 1, unit: 'ms' },
  { label: '热缓存到入场', before: 1.58, after: 1.10, digits: 2, unit: 's' },
  { label: '拖图布局计算', before: 250, after: 22, digits: 0, unit: '次' },
] as const;

export const acceptanceChecks = [
  { label: '前端', count: 195, color: '#82dcaf' },
  { label: '服务端', count: 35, color: '#f3ce85' },
  { label: '发布与缓存', count: 7, color: '#e99972' },
] as const;
