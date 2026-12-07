import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const backendPort = env.PORT || '5000';
  const backendTarget = `http://localhost:${backendPort}`;

  return {
    devtools: {
      // Remove this `apply` property to enable devtools for build as well
      apply: 'serve',
    },
    plugins: [react()],
    server: {
      proxy: {
        '/api': backendTarget,
      },
    },
    preview: {
      proxy: {
        '/api': backendTarget,
      },
    },
  };
});
