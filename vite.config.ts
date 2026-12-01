import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { createHash } from 'node:crypto'
import type { Plugin } from 'vite'

// Content-Security-Policy als <meta> (GitHub Pages setzt keine Header). Nur im Produktions-Build, weil der Dev-Server
// Inline-Skripte für HMR einfügt. Der Hash des Inline-Skripts aus index.html wird beim Build berechnet.
// Google Identity Services (Notfallmodus Drive) nur mit den von Google dokumentierten Pfaden.
function cspPlugin(): Plugin {
  return {
    name: 'kaffeapp-csp',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        const hashes = Array.from(html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g))
          .map(m => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`)
        const csp = [
          "default-src 'self'",
          ["script-src 'self'", ...hashes, 'https://accounts.google.com/gsi/client'].join(' '),
          "style-src 'self' https://accounts.google.com/gsi/style",
          "img-src 'self' data:",
          "font-src 'self'",
          // TESS-Server (Tailscale-Name, zur Laufzeit eingegeben), localhost nur für die Entwicklung, Google Drive API
          "connect-src 'self' https://*.ts.net http://localhost:* https://www.googleapis.com https://accounts.google.com/gsi/",
          "frame-src https://accounts.google.com/gsi/",
          "worker-src 'self'",
          "manifest-src 'self'",
          "object-src 'none'",
          "base-uri 'none'",
          "form-action 'self'",
        ].join('; ')
        return html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${csp}" />`)
      },
    },
  }
}

export default defineConfig({
  plugins: [react(), cspPlugin()],
  // GitHub Pages: https://baschek.github.io/kaffeapp/ (die Pages-Action setzt VITE_BASE_PATH aus dem Repo-Namen).
  base: process.env.VITE_BASE_PATH || '/kaffeapp/',
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
