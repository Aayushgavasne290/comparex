import fs from 'fs';
import path from 'path';
import { defineConfig, loadEnv, Plugin } from 'vite';
import react from '@vitejs/plugin-react';

function readAdminBasePathFromBackendEnv(): string | undefined {
  try {
    const envPath = path.resolve(__dirname, '../backend/.env');
    if (!fs.existsSync(envPath)) return undefined;
    const raw = fs.readFileSync(envPath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      if (key === 'ADMIN_BASE_PATH') {
        return trimmed.slice(eqIdx + 1).trim();
      }
    }
  } catch {
    return undefined;
  }
  return undefined;
}

function normalizeAdminPath(raw?: string): string {
  const value = (raw || '/secure-admin-portal').trim();
  const withSlash = value.startsWith('/') ? value : `/${value}`;
  return withSlash.length > 1 ? withSlash.replace(/\/+$/, '') : '/secure-admin-portal';
}

function adminNoIndexPlugin(adminBasePath: string): Plugin {
  const addHeaders = (reqUrl: string | undefined, setHeader: (k: string, v: string) => void) => {
    if (reqUrl && reqUrl.startsWith(adminBasePath)) {
      setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
      setHeader('Cache-Control', 'no-store, private');
    }
  };

  return {
    name: 'comparex-admin-noindex-headers',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        addHeaders(req.url, (k, v) => res.setHeader(k, v));
        next();
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        addHeaders(req.url, (k, v) => res.setHeader(k, v));
        next();
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const adminBasePath = normalizeAdminPath(
    env.ADMIN_BASE_PATH ||
      env.VITE_ADMIN_BASE_PATH ||
      process.env.ADMIN_BASE_PATH ||
      readAdminBasePathFromBackendEnv(),
  );

  return {
    plugins: [react(), adminNoIndexPlugin(adminBasePath)],
    define: {
      __COMPAREX_ADMIN_BASE_PATH__: JSON.stringify(adminBasePath),
    },
    server: {
      port: 5173,
    },
  };
});
