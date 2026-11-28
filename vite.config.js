import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import adviceHandler from './api/advice.js';
import chatHandler from './api/chat.js';
import { MAX_BODY_BYTES } from './api/_lib/http.js';

function adaptNodeHandler(handler) {
  return async (request, response, next) => {
    try {
      if (request.method === 'POST') {
        const chunks = [];
        let size = 0;
        for await (const chunk of request) {
          size += chunk.length;
          if (size > MAX_BODY_BYTES) {
            response.statusCode = 413;
            response.setHeader('Content-Type', 'application/json; charset=utf-8');
            response.end(
              JSON.stringify({ error: 'Request body is too large.', code: 'BODY_TOO_LARGE' }),
            );
            return;
          }
          chunks.push(chunk);
        }
        request.body = Buffer.concat(chunks).toString('utf8');
      }
      await handler(request, response);
    } catch (error) {
      next(error);
    }
  };
}

function localApiPlugin() {
  return {
    name: 'breatheeasy-local-api',
    configureServer(server) {
      server.middlewares.use('/api/advice', adaptNodeHandler(adviceHandler));
      server.middlewares.use('/api/chat', adaptNodeHandler(chatHandler));
    },
    configurePreviewServer(server) {
      server.middlewares.use('/api/advice', adaptNodeHandler(adviceHandler));
      server.middlewares.use('/api/chat', adaptNodeHandler(chatHandler));
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  if (env.GEMINI_API_KEY) process.env.GEMINI_API_KEY = env.GEMINI_API_KEY;
  if (env.GEMINI_MODEL) process.env.GEMINI_MODEL = env.GEMINI_MODEL;
  if (env.APP_ORIGIN) process.env.APP_ORIGIN = env.APP_ORIGIN;

  return {
    plugins: [react(), localApiPlugin()],
    build: {
      target: 'es2020',
      sourcemap: true,
      chunkSizeWarningLimit: 180,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/react')) return 'react';
            if (id.includes('/src/data/translations.js')) return 'i18n';
            return undefined;
          },
        },
      },
    },
    server: {
      port: 5173,
    },
  };
});
