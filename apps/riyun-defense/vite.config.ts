import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { deckAssets } from './deck-assets.mjs';

export default defineConfig({
  base: './',
  plugins: [react(), deckAssets()],
});
