// The bundled sounds are original synthesized assets, safe for the public build.
export default import.meta.glob<string>('./builtin-sfx/*.opus', { eager: true, query: '?url&no-inline', import: 'default' });
