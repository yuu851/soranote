import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';
import { createApp } from './app.js';
import { isSupabaseEnabled } from './store.js';

// ローカル開発時に .env があれば読み込む（Node.js 20.12+ 標準機能）
try {
  process.loadEnvFile?.();
} catch {
  // .env がない環境（Render本番など）では環境変数をそのまま使う
}

const app = new Hono();
app.use('/samples/*', serveStatic({ root: './public' }));
app.use('/sounds/*', serveStatic({ root: './public' }));
app.route('/', createApp());

const port = Number(process.env.PORT) || 3000;

serve(
  {
    fetch: app.fetch,
    port,
  },
  (info) => {
    console.log(
      `Server is running on http://localhost:${info.port} (storage: ${
        isSupabaseEnabled() ? 'supabase' : 'memory'
      })`
    );
  }
);
