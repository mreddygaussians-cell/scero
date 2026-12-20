/* Zero-dependency RFC 5321 / STARTTLS / SMTPS client for Node.js.
   Works out of the box with Gmail / Google Workspace, Microsoft 365, AWS SES,
   SendGrid, Postmark, Zoho Mail, Mailgun, or any standard SMTP server. */

import net from 'net'
import tls from 'tls'
import crypto from 'crypto'

function createLineReader(socket) {
  let buffer = ''
  const queue = []
  let waiting = null

  const onData = (chunk) => {
    buffer += chunk.toString('utf8')
    while (true) {
      const idx = buffer.indexOf('\r\n')
      if (idx === -1) break
      const line = buffer.slice(0, idx)
      buffer = buffer.slice(idx + 2)
      if (waiting) {
        const res = waiting
        waiting = null
        res(line)
      } else {
        queue.push(line)
      }
    }
  }
  socket.on('data', onData)

  const readLine = () => {
    if (queue.length > 0) return Promise.resolve(queue.shift())
    return new Promise((resolve, reject) => {
      const cleanup = () => {
        socket.off('error', onErr)
        socket.off('close', onClose)
      }
      const onErr = (err) => { waiting = null; cleanup(); reject(err) }
      const onClose = () => { waiting = null; cleanup(); reject(new Error('SMTP connection closed unexpectedly')) }
      waiting = (line) => { cleanup(); resolve(line) }
      socket.once('error', onErr)
      socket.once('close', onClose)
    })
  }

  const readResponse = async () => {
    const lines = []
    while (true) {
      const line = await readLine()
      lines.push(line)
      if (/^\d{3} /.test(line)) {
        const code = Number(line.slice(0, 3))
        return { code, text: lines.join('\n') }
      }
    }
  }

  return { readResponse, detach: () => socket.off('data', onData) }
}

async function sendCmd(socket, reader, cmd, expectCodes) {
  if (cmd !== null) socket.write(`${cmd}\r\n`)
  const res = await reader.readResponse()
  if (expectCodes && !expectCodes.includes(res.code)) {
    throw new Error(`SMTP error (${res.code}): ${res.text}`)
  }
  return res
}

function escapeDotStuffing(str) {
  return String(str || '').replace(/\r?\n/g, '\r\n').replace(/^\./gm, '..')
}

function buildMimeMessage({ from, to, cc, subject, text, html, messageId }) {
  const boundary = `----SceroBoundary_${crypto.randomBytes(8).toString('hex')}`
  const headers = [
    `Message-ID: ${messageId}`,
    `Date: ${new Date().toUTCString()}`,
    `From: ${from}`,
    `To: ${to}`,
    ...(cc ? [`Cc: ${cc}`] : []),
    `Subject: ${subject}`,
    `MIME-Version: 1.0`,
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
  ]
  const safeHtml = html || `<div style="font-family:Inter,Arial,sans-serif;color:#1d1d1f;line-height:1.6;max-width:600px">${String(text || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\n/g, '<br/>')}</div>`
  return [
    ...headers,
    '',
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: 8bit',
    '',
    text || '',
    '',
    `--${boundary}`,
    'Content-Type: text/html; charset="UTF-8"',
    'Content-Transfer-Encoding: 8bit',
    '',
    safeHtml,
    '',
    `--${boundary}--`,
  ].join('\r\n')
}

export async function sendSmtpEmail({
  host = process.env.SMTP_HOST,
  port = Number(process.env.SMTP_PORT || 587),
  secure = String(process.env.SMTP_SECURE || '').toLowerCase() === 'true' || Number(process.env.SMTP_PORT) === 465,
  user = process.env.SMTP_USER,
  pass = process.env.SMTP_PASS,
  from = process.env.SMTP_FROM || 'Scero Support <support@scero.com>',
  to,
  cc = '',
  subject = 'Scero Notification',
  text = '',
  html = '',
  verifyOnly = false,
}) {
  if (!host) throw new Error('SMTP host is not configured (set SMTP_HOST or configure in HR Onboarding → SMTP Settings)')
  if (!verifyOnly && !to) throw new Error('Recipient email (to) is required')

  const connectPort = Number(port || (secure ? 465 : 587))
  let socket = await new Promise((resolve, reject) => {
    const s = secure
      ? tls.connect({ host, port: connectPort, servername: host, rejectUnauthorized: true }, () => resolve(s))
      : net.connect({ host, port: connectPort }, () => resolve(s))
    s.setTimeout(15000, () => {
      s.destroy()
      reject(new Error(`SMTP connection timed out (${host}:${connectPort})`))
    })
    s.once('error', reject)
  })

  let reader = createLineReader(socket)
  try {
    // Greeting
    await sendCmd(socket, reader, null, [220])
    const ehlo = await sendCmd(socket, reader, 'EHLO scero.in', [250])

    // Upgrade via STARTTLS if not already implicit TLS
    if (!secure && ehlo.text.toUpperCase().includes('STARTTLS')) {
      await sendCmd(socket, reader, 'STARTTLS', [220])
      reader.detach()
      socket = await new Promise((resolve, reject) => {
        const tlsSock = tls.connect({ socket, servername: host, rejectUnauthorized: true }, () => resolve(tlsSock))
        tlsSock.once('error', reject)
      })
      reader = createLineReader(socket)
      await sendCmd(socket, reader, 'EHLO scero.in', [250])
    }

    // Authenticate
    if (user && pass) {
      await sendCmd(socket, reader, 'AUTH LOGIN', [334])
      await sendCmd(socket, reader, Buffer.from(String(user)).toString('base64'), [334])
      await sendCmd(socket, reader, Buffer.from(String(pass)).toString('base64'), [235])
    }

    if (verifyOnly) {
      await sendCmd(socket, reader, 'QUIT', [221]).catch(() => {})
      socket.end()
      return { ok: true, verified: true, host, port: connectPort }
    }

    const extractAddr = (s) => {
      const m = String(s || '').match(/<([^>]+)>/)
      return (m ? m[1] : String(s || '')).trim()
    }
    const envelopeFrom = extractAddr(from)
    const recipients = [
      ...String(to).split(',').map(extractAddr).filter(Boolean),
      ...String(cc || '').split(',').map(extractAddr).filter(Boolean),
    ]
    const messageId = `<${crypto.randomUUID()}@scero.in>`

    await sendCmd(socket, reader, `MAIL FROM:<${envelopeFrom}>`, [250])
    for (const rcpt of recipients) {
      await sendCmd(socket, reader, `RCPT TO:<${rcpt}>`, [250, 251])
    }
    await sendCmd(socket, reader, 'DATA', [354])

    const mime = buildMimeMessage({ from, to, cc, subject, text, html, messageId })
    socket.write(`${escapeDotStuffing(mime)}\r\n.\r\n`)
    const dataRes = await reader.readResponse()
    if (dataRes.code !== 250) {
      throw new Error(`SMTP DATA rejected (${dataRes.code}): ${dataRes.text}`)
    }

    await sendCmd(socket, reader, 'QUIT', [221]).catch(() => {})
    socket.end()
    return { ok: true, messageId, host, port: connectPort, accepted: recipients }
  } catch (err) {
    try { socket.destroy() } catch { }
    throw err
  }
}
