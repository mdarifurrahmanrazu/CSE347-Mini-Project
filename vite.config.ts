import { defineConfig, loadEnv, type Plugin } from 'vite'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig(async ({ mode }) => {
  const localApi: Plugin = {
    name: 'campus-sync-local-api',
    apply: 'serve',
    async configureServer(server) {
      const {createApp} = await import(pathToFileURL(resolve('server/app.js')).href);
      const api = createApp();
      server.middlewares.use((request, response, next) => request.url?.startsWith('/api/') ? api(request, response) : next());
    },
  };
  const plugins = [react(), tailwindcss(), localApi];
  try {
    // @ts-ignore
    const m = await import('./.vite-source-tags.js');
    plugins.push(m.sourceTags());
  } catch {}

  const env = loadEnv(mode, process.cwd(), ['VITE_', 'NEXT_PUBLIC_']);
  const processEnvDefines: Record<string, string> = {};
  for (const [key, value] of Object.entries(env)) {
    processEnvDefines[`process.env.${key}`] = JSON.stringify(value);
  }

  return {
    plugins,
    build: {rollupOptions: {output: {manualChunks: {'university-auth': ['@supabase/supabase-js'], 'react-vendor': ['react', 'react-dom', 'react-router-dom']}}}},
    envPrefix: ['VITE_', 'NEXT_PUBLIC_'],
    define: processEnvDefines,
  };
})
