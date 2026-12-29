/* Standalone Scero SMTP Email Relay Server (run via: npm run smtp-server)
   Listens on http://localhost:3001 (or process.env.SMTP_RELAY_PORT) and delivers
   real emails over TLS/STARTTLS SMTP for HR Document Collection, BGV Dispatch & VRM. */

import http from 'http'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { sendSmtpEmail } from '../lib/scero/smtpMailer.js'

// Auto-load .env.local and .env (zero dependencies, keeps SMTP credentials private server-side)
const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '..')
for (const envFile of ['.env.local', '.env']) {
  const fullPath = path.join(rootDir, envFile)
  if (fs.existsSync(fullPath)) {
    const lines = fs.readFileSync(fullPath, 'utf8').split(/\r?\n/)
    for (const raw of lines) {
      const line = raw.trim()
      if (!line || line.startsWith('#')) continue
      const eq = line.indexOf('=')
      if (eq < 1) continue
      const k = line.slice(0, eq).trim()
      const v = line.slice(eq + 1).trim().replace(/^['"]|['"]$/g, '')
      if (process.env[k] === undefined) process.env[k] = v
    }
  }
}

const PORT = Number(process.env.SMTP_RELAY_PORT || 3001)

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': process.env.CORS_ORIGINS || '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  })
  res.end(JSON.stringify(data))
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = ''
    req.on('data', chunk => {
      raw += chunk
      if (raw.length > 5 * 1024 * 1024) { req.destroy(); reject(new Error('Payload too large')) }
    })
    req.on('end', () => {
      try { resolve(raw ? JSON.parse(raw) : {}) } catch { reject(new Error('Invalid JSON payload')) }
    })
    req.on('error', reject)
  })
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') return sendJson(res, 200, { ok: true })
  const url = (req.url || '/').split('?')[0].replace(/\/+$/, '') || '/'

  if (url === '/health' && req.method === 'GET') {
    return sendJson(res, 200, {
      ok: true,
      service: 'Scero SMTP Relay',
      envConfigured: Boolean(process.env.SMTP_HOST && process.env.SMTP_USER),
      port: PORT,
    })
  }

  if ((url === '/verify' || url === '/api/smtp/verify') && req.method === 'POST') {
    try {
      const b = await readBody(req)
      const cfg = b.smtp || {}
      const port = Number(cfg.port || b.smtpPort || b.port || process.env.SMTP_PORT || 587)
      const secureVal = cfg.secure !== undefined ? !!cfg.secure : (b.smtpSecure !== undefined ? !!b.smtpSecure : (b.secure !== undefined ? !!b.secure : port === 465))
      const result = await sendSmtpEmail({
        host: cfg.host || b.smtpHost || b.host || process.env.SMTP_HOST,
        port,
        secure: secureVal,
        user: cfg.user || b.smtpUser || b.user || process.env.SMTP_USER,
        pass: cfg.pass || b.smtpPass || b.pass || process.env.SMTP_PASS,
        from: cfg.from || b.from || process.env.SMTP_FROM || 'Scero Support <support@scero.in>',
        verifyOnly: true,
      })
      return sendJson(res, 200, result)
    } catch (e) {
      return sendJson(res, 400, { ok: false, error: e.message })
    }
  }

  if ((url === '/send' || url === '/api/smtp/send') && req.method === 'POST') {
    try {
      const b = await readBody(req)
      const cfg = b.smtp || {}
      const port = Number(cfg.port || b.smtpPort || b.port || process.env.SMTP_PORT || 587)
      const secureVal = cfg.secure !== undefined ? !!cfg.secure : (b.smtpSecure !== undefined ? !!b.smtpSecure : (b.secure !== undefined ? !!b.secure : port === 465))
      const result = await sendSmtpEmail({
        host: cfg.host || b.smtpHost || b.host || process.env.SMTP_HOST,
        port,
        secure: secureVal,
        user: cfg.user || b.smtpUser || b.user || process.env.SMTP_USER,
        pass: cfg.pass || b.smtpPass || b.pass || process.env.SMTP_PASS,
        from: b.from || cfg.from || process.env.SMTP_FROM || 'Scero Support <support@scero.in>',
        to: b.to,
        cc: b.cc || '',
        subject: b.subject || 'Scero Onboarding Notification',
        text: b.text || b.body || '',
        html: b.html || '',
      })
      return sendJson(res, 200, result)
    } catch (e) {
      return sendJson(res, 400, { ok: false, error: e.message })
    }
  }

  return sendJson(res, 404, { error: 'Not found' })
})

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Scero SMTP Relay running on http://localhost:${PORT} (POST /send, POST /verify, GET /health)`)
})
