// Replaced with an empty map in ordinary production builds; Vite fingerprints included files.
export default import.meta.glob<string>('./local-sfx/{click-jade,adjust-step,click-paper,click-wood,error-click,open-scroll,close-scroll,open-menu,close-menu,open-activity,open-map,unlock-map}.opus', {
  eager: true, query: '?url&no-inline', import: 'default',
});
