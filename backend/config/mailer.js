/**
 * mailer.js — Nodemailer wrapper
 * Set MAIL_* env vars to enable. If not configured, emails are logged to console.
 */
const nodemailer = require('nodemailer');

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;

  if (!process.env.MAIL_HOST) {
    // No mail config — return a mock transporter
    return null;
  }

  transporter = nodemailer.createTransport({
    host: process.env.MAIL_HOST,
    port: parseInt(process.env.MAIL_PORT || '587'),
    secure: process.env.MAIL_PORT === '465',
    auth: {
      user: process.env.MAIL_USER,
      pass: process.env.MAIL_PASS,
    },
  });
  return transporter;
}

async function sendEmail({ to, subject, html }) {
  const t = getTransporter();
  if (!t) {
    console.log(`[MAIL - no config] To: ${to} | Subject: ${subject}`);
    return;
  }
  try {
    await t.sendMail({
      from: `"${process.env.MAIL_FROM_NAME || 'Conference Room'}" <${process.env.MAIL_USER}>`,
      to,
      subject,
      html,
    });
  } catch (err) {
    console.error('[MAIL ERROR]', err.message);
    // Don't throw — email failure should not block the main flow
  }
}

module.exports = { sendEmail };
