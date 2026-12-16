import { defineConfig } from 'vite';
import { packModels } from './scripts/pack-models.mjs';

export default defineConfig({
  base: './',
  plugins: [{
    name: 'pack-beach-models',
    apply: 'build',
    async writeBundle(output) { await packModels(output.dir); },
  }],
  build: {
    rolldownOptions: {
      input: ['index.html', 'launcher.html', 'coastal.html'],
    },
  },
});
