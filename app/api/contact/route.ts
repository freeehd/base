import nodemailer from 'nodemailer'
import { NextRequest, NextResponse } from 'next/server'

export const runtime = 'nodejs'

const quoteCategories = [
  'Earth-moving machinery',
  'Industrial machines',
  'Commercial generators',
  'Test and measurement equipment',
  'Spare parts and attachments',
  'Household items',
  'Dry pet food',
  'Brand partnership',
  'Other',
]

const allowedOrigins = new Set([
  'https://www.thebasetrading.com',
  'https://thebasetrading.com',
  ...(process.env.NODE_ENV === 'development' ? ['http://localhost:3000', 'http://127.0.0.1:3000'] : []),
])

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isAllowedOrigin(origin: string | null): boolean {
  if (!origin) return false
  try {
    return allowedOrigins.has(new URL(origin).origin)
  } catch {
    return false
  }
}

function readText(value: unknown, maxLength: number, required = false): string | null {
  if (typeof value !== 'string') return required ? null : ''
  const text = value.trim()
  if (text.length > maxLength || (required && text.length === 0)) return null
  return text
}

export async function POST(request: NextRequest) {
  if (!isAllowedOrigin(request.headers.get('origin'))) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 })
  }

  const body = await request.text()
  if (new TextEncoder().encode(body).byteLength > 12_000) {
    return NextResponse.json({ error: 'Request is too large.' }, { status: 413 })
  }

  let payload: unknown
  try {
    payload = JSON.parse(body)
  } catch {
    return NextResponse.json({ error: 'Invalid form submission.' }, { status: 400 })
  }
  if (!isRecord(payload)) {
    return NextResponse.json({ error: 'Invalid form submission.' }, { status: 400 })
  }

  const honeypot = readText(payload.website, 200)
  if (honeypot === null || honeypot !== '') {
    return NextResponse.json({ error: 'Invalid form submission.' }, { status: 400 })
  }

  const name = readText(payload.name, 120, true)
  const company = readText(payload.company, 160)
  const email = readText(payload.email, 254, true)
  const phone = readText(payload.phone, 40)
  const category = readText(payload.category, 80, true)
  const message = readText(payload.message, 4_000)

  if (
    name === null ||
    company === null ||
    email === null ||
    phone === null ||
    category === null ||
    message === null ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    !quoteCategories.includes(category)
  ) {
    return NextResponse.json({ error: 'Check the form fields and try again.' }, { status: 400 })
  }

  const host = process.env.SMTP_HOST
  const port = Number(process.env.SMTP_PORT)
  const user = process.env.SMTP_USER
  const password = process.env.SMTP_PASSWORD
  const recipient = process.env.SMTP_TO
  const from = process.env.SMTP_FROM || user

  if (!host || !Number.isInteger(port) || port < 1 || !user || !password || !recipient || !from) {
    console.error('Contact email is not configured: required SMTP settings are missing or invalid.')
    return NextResponse.json({ error: 'The request could not be sent right now.' }, { status: 503 })
  }

  const details = [
    `Name: ${name}`,
    `Company: ${company}`,
    `Email: ${email}`,
    `Phone: ${phone}`,
    `Category: ${category}`,
    '',
    message,
  ].join('\n')

  try {
    const transport = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass: password },
    })
    const result = await transport.sendMail({
      from: { name: 'Base Trading', address: from },
      to: recipient,
      replyTo: email,
      subject: `Quote request: ${category}`,
      text: details,
    })

    if (result.accepted.length === 0) {
      throw new Error('SMTP server did not accept the contact message.')
    }
  } catch (error) {
    console.error('Contact email delivery failed.', error)
    return NextResponse.json({ error: 'The request could not be sent right now.' }, { status: 502 })
  }

  return NextResponse.json({ ok: true })
}
