/* Production Vercel Serverless Function: POST /api/smtp/send
   Delivers real emails via Google Workspace SMTP (support@scero.in) using encrypted Vercel env vars. */
import { sendSmtpEmail } from './_mailer.mjs'

function setCors(res) {
  res.setHeader('Access-Control-Allow-Origin', process.env.CORS_ORIGINS || '*')
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
}

export default async function handler(req, res) {
  setCors(res)
  if (req.method === 'OPTIONS') return res.status(200).json({ ok: true })
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' })

  try {
    const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {})
    const cfg = b.smtp || {}
    const port = Number(cfg.port || b.smtpPort || b.port || process.env.SMTP_PORT || 587)
    const secureVal = cfg.secure !== undefined
      ? !!cfg.secure
      : (b.smtpSecure !== undefined ? !!b.smtpSecure : (b.secure !== undefined ? !!b.secure : port === 465))

    const result = await sendSmtpEmail({
      host: cfg.host || b.smtpHost || b.host || process.env.SMTP_HOST || 'smtp.gmail.com',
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
    return res.status(200).json(result)
  } catch (e) {
    return res.status(400).json({ ok: false, error: e?.message || 'SMTP send failed' })
  }
}
