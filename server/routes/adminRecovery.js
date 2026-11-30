const express = require('express');
const crypto = require('node:crypto');
const nodemailer = require('nodemailer');
const mongoose = require('mongoose');
const router = express.Router();
const TTL_MS = 15 * 60 * 1000;
const attempts = new Map();

function limited(ip) {
  const now = Date.now();
  let item = attempts.get(ip);
  if (!item || item.until < now) item = { count: 0, until: now + 60 * 60 * 1000 };
  if (item.count >= 3) return Math.ceil((item.until - now) / 1000);
  item.count += 1;
  attempts.set(ip, item);
  return 0;
}
function digest(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}
function validPassword(value) {
  return typeof value === 'string' && value.length >= 12 && value.length <= 128 &&
    /[a-z]/.test(value) && /[A-Z]/.test(value) && /[0-9]/.test(value) && /[^A-Za-z0-9]/.test(value);
}

router.post('/admin/forgot-password', async (req, res) => {
  const retry = limited(req.ip || req.socket.remoteAddress || 'unknown');
  if (retry) {
    res.set('Retry-After', String(retry));
    return res.status(429).json({ success: false, error: 'Too many reset requests. Try again later.' });
  }
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const recoveryEmail = (process.env.ADMIN_RECOVERY_EMAIL || '').trim().toLowerCase();
  const generic = { success: true, message: 'If the recovery details are valid, a reset link will be sent.' };
  const mailReady = process.env.SMTP_HOST && process.env.SMTP_PORT && process.env.SMTP_USER &&
    process.env.SMTP_PASS && process.env.MAIL_FROM && process.env.FRONTEND_URL;
  if (!email || email !== recoveryEmail || !recoveryEmail || !mailReady) return res.json(generic);
  try {
    const rawToken = crypto.randomBytes(32).toString('hex');
    const resets = mongoose.connection.db.collection('adminpasswordresets');
    await resets.deleteMany({ purpose: 'admin-password-reset' });
    await resets.insertOne({
      purpose: 'admin-password-reset',
      tokenHash: digest(rawToken),
      expiresAt: new Date(Date.now() + TTL_MS),
    });
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT),
      secure: String(process.env.SMTP_SECURE).toLowerCase() === 'true',
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
    const base = process.env.FRONTEND_URL.replace(/\/$/, '');
    if (!base.startsWith('https://')) throw new Error('FRONTEND_URL must use HTTPS');
    const link = base + '/#/admin/reset?token=' + rawToken;
    await transporter.sendMail({
      from: process.env.MAIL_FROM,
      to: recoveryEmail,
      subject: 'Portfolio admin password reset',
      text: 'A reset was requested for your admin account. This single-use link expires in 15 minutes: ' + link + '\n\nIgnore this email if you did not request it.',
    });
    return res.json(generic);
  } catch (error) {
    console.error('Admin recovery email failed:', error.message);
    return res.status(503).json({ success: false, error: 'Recovery email is temporarily unavailable.' });
  }
});

router.post('/admin/reset-password', async (req, res) => {
  const token = typeof req.body?.token === 'string' ? req.body.token : '';
  const password = req.body?.password;
  if (!/^[a-f0-9]{64}$/.test(token)) return res.status(400).json({ success: false, error: 'Invalid or expired reset link.' });
  if (!validPassword(password)) return res.status(400).json({ success: false, error: 'Use 12–128 characters with uppercase, lowercase, a number and a symbol.' });
  try {
    const resets = mongoose.connection.db.collection('adminpasswordresets');
    const tokenHash = digest(token);
    const reset = await resets.findOneAndDelete({ purpose: 'admin-password-reset', tokenHash, expiresAt: { $gt: new Date() } });
    if (!reset) return res.status(400).json({ success: false, error: 'Invalid or expired reset link.' });
    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = crypto.scryptSync(password, salt, 64).toString('hex');
    await mongoose.connection.db.collection('admincredentials').updateOne(
      { _id: 'primary' },
      { $set: { passwordHash, salt, updatedAt: new Date() }, $inc: { version: 1 } },
      { upsert: true },
    );
    await resets.deleteMany({ purpose: 'admin-password-reset' });
    res.set('Cache-Control', 'no-store');
    return res.json({ success: true, message: 'Password updated. Please sign in with your new password.' });
  } catch (error) {
    console.error('Admin password reset failed:', error.message);
    return res.status(500).json({ success: false, error: 'Unable to reset the admin password.' });
  }
});
module.exports = router;
