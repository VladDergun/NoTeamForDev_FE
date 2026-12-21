import { execFileSync } from 'node:child_process'
import { mkdtempDisposableSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

function loadDevCertificate() {
  // Keep the exported key outside Vite's root and delete it once loaded.
  using dir = mkdtempDisposableSync(join(tmpdir(), 'noteamfordev-'))
  const certPath = join(dir.path, 'localhost.pem')
  execFileSync('dotnet', [
    'dev-certs',
    'https',
    '--export-path',
    certPath,
    '--format',
    'PEM',
    '--no-password',
  ])

  return {
    cert: readFileSync(certPath, 'utf8'),
    key: readFileSync(join(dir.path, 'localhost.key')),
  }
}

export default defineConfig(({ command, mode, isPreview }) => {
  const { API_ORIGIN, DEV_HTTPS } = loadEnv(mode, process.cwd(), ['API_ORIGIN', 'DEV_HTTPS'])
  const https =
    command === 'serve' && !isPreview && DEV_HTTPS === 'true' ? loadDevCertificate() : undefined
  const target = API_ORIGIN ?? (https ? 'https://localhost:7159' : 'http://localhost:5063')
  const ca = https && new URL(target).hostname === 'localhost' ? https.cert : undefined

  return {
    plugins: [react(), tailwindcss()],
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    server: { port: 5173, strictPort: true, https, proxy: { '/api': { target, ca } } },
  }
})
