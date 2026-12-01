// Replaced with an empty map in ordinary production builds; Vite fingerprints included files.
export default import.meta.glob<string>('./local-sfx/*.opus', { eager: true, query: '?url&no-inline', import: 'default' });
