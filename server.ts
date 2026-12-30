import express, { type Request, type Response } from 'express';
import crypto from 'crypto';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import nodemailer from 'nodemailer';
import { z } from 'zod';
import { initializeApp, getApps, getApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import firebaseConfig from './firebase-applet-config.json' with { type: 'json' };

dotenv.config();

const OWNER_EMAIL = '2022cschandni12507@poornima.edu.in';

const adminApp = getApps().length
  ? getApp()
  : initializeApp({ projectId: firebaseConfig.projectId });
const adminAuth = getAuth(adminApp);

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.disable('x-powered-by');
app.use(express.json({ limit: '256kb' }));

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getBaseUrl(req: Request): string {
  const configured = process.env.APP_URL?.trim();
  if (configured && configured !== 'MY_APP_URL' && /^https?:\/\//.test(configured)) {
    return configured.replace(/\/+$/, '');
  }
  const host = req.get('x-forwarded-host') || req.get('host') || `localhost:${PORT}`;
  const proto = req.get('x-forwarded-proto') || req.protocol || 'http';
  return `${proto}://${host}`;
}

function getEmailProviderConfig() {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const smtpHost = process.env.SMTP_HOST?.trim();
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  if (resendKey) {
    return { configured: true, provider: 'Resend' as const };
  }
  if (smtpHost && smtpUser && smtpPass) {
    return { configured: true, provider: 'SMTP' as const };
  }
  return { configured: false, provider: 'none' as const };
}

function getWhatsAppConfig() {
  const token = process.env.WHATSAPP_CLOUD_TOKEN?.trim();
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  const ownerNumber = process.env.WHATSAPP_OWNER_NUMBER?.trim();
  return {
    configured: Boolean(token && phoneNumberId && ownerNumber),
    hasToken: Boolean(token),
    hasPhoneNumberId: Boolean(phoneNumberId),
    hasOwnerNumber: Boolean(ownerNumber),
    templateName: process.env.WHATSAPP_TEMPLATE_NAME?.trim() || '',
    apiVersion: process.env.WHATSAPP_API_VERSION?.trim() || 'v21.0',
  };
}

// In-memory signing secret (overridden by SESSION_SECRET env var if provided)
const SESSION_SECRET = process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
// One-time claimed fallback scrypt hash when ADMIN_PASSCODE env var is unset
let claimedPasscodeSalt = '';
let claimedPasscodeHash = '';
const revokedSessionIds = new Set<string>();
const passcodeAttempts = new Map<string, { count: number; resetAt: number }>();

function hashPasscode(passcode: string, saltHex?: string): { salt: string; hash: string } {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, Buffer.from(salt, 'hex'), 64).toString('hex');
  return { salt, hash: derived };
}

function verifyPasscodeValue(candidate: string): boolean {
  const envPasscode = process.env.ADMIN_PASSCODE?.trim();
  if (envPasscode) {
    // Timing-safe comparison via scrypt digests of equal length
    const fixedSalt = 'city-computer-env-salt';
    const expected = crypto.scryptSync(envPasscode, fixedSalt, 64);
    const actual = crypto.scryptSync(candidate, fixedSalt, 64);
    return crypto.timingSafeEqual(expected, actual);
  }
  if (!claimedPasscodeHash || !claimedPasscodeSalt) return false;
  const derived = crypto.scryptSync(candidate, Buffer.from(claimedPasscodeSalt, 'hex'), 64);
  const stored = Buffer.from(claimedPasscodeHash, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

function issueAdminSessionToken(uid: string): string {
  const payload = {
    uid,
    jti: crypto.randomBytes(16).toString('hex'),
    exp: Date.now() + 4 * 60 * 60 * 1000, // 4 hours
  };
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function verifyAdminSessionToken(token: string, expectedUid: string): { valid: boolean; jti?: string } {
  const parts = token.split('.');
  if (parts.length !== 2) return { valid: false };
  const [data, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { valid: false };
  }
  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8')) as {
      uid?: string;
      jti?: string;
      exp?: number;
    };
    if (
      !parsed.jti ||
      !parsed.exp ||
      parsed.exp < Date.now() ||
      parsed.uid !== expectedUid ||
      revokedSessionIds.has(parsed.jti)
    ) {
      return { valid: false };
    }
    return { valid: true, jti: parsed.jti };
  } catch {
    return { valid: false };
  }
}

function checkPasscodeRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = passcodeAttempts.get(key);
  if (!entry || entry.resetAt < now) {
    passcodeAttempts.set(key, { count: 1, resetAt: now + 5 * 60_000 });
    return true;
  }
  if (entry.count >= 8) return false;
  entry.count += 1;
  return true;
}

interface AdminAuthedRequest extends Request {
  adminUid?: string;
  adminEmail?: string;
}

// Verify Firebase ID token for protected admin endpoints (no IAM required for verifyIdToken)
async function requireAdminToken(req: AdminAuthedRequest, res: Response, next: express.NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Missing sign-in token.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const email = (decoded.email || '').trim().toLowerCase();
    const provider = decoded.firebase?.sign_in_provider;
    if (!decoded.email_verified || provider !== 'google.com' || email !== OWNER_EMAIL.toLowerCase()) {
      res.status(403).json({ error: 'Forbidden: Unauthorized account.' });
      return;
    }
    req.adminUid = decoded.uid;
    req.adminEmail = email;
    next();
  } catch {
    res.status(401).json({ error: 'Unauthorized: Invalid or expired token.' });
  }
}

// Admin second-step passcode status
app.get('/api/admin/passcode-status', requireAdminToken, (req: AdminAuthedRequest, res: Response) => {
  const envConfigured = Boolean(process.env.ADMIN_PASSCODE?.trim());
  const sessionHeader = String(req.headers['x-admin-session'] || '').trim();
  const sessionCheck =
    sessionHeader && req.adminUid
      ? verifyAdminSessionToken(sessionHeader, req.adminUid)
      : { valid: false };

  res.json({
    envConfigured,
    isClaimed: Boolean(claimedPasscodeHash),
    needsSetup: !envConfigured && !claimedPasscodeHash,
    unlocked: sessionCheck.valid,
  });
});

const passcodeBodySchema = z.object({
  passcode: z.string().min(6).max(128),
});

// One-time inline setup (locks immediately once claimed or when ADMIN_PASSCODE env var is set)
app.post('/api/admin/passcode-setup', requireAdminToken, (req: AdminAuthedRequest, res: Response) => {
  if (process.env.ADMIN_PASSCODE?.trim() || claimedPasscodeHash) {
    res.status(409).json({ error: 'Admin passcode is already configured.' });
    return;
  }
  const parsed = passcodeBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Passcode must be at least 6 characters.' });
    return;
  }
  const { salt, hash } = hashPasscode(parsed.data.passcode.trim());
  claimedPasscodeSalt = salt;
  claimedPasscodeHash = hash;
  const sessionToken = issueAdminSessionToken(req.adminUid!);
  res.json({ unlocked: true, sessionToken });
});

app.post('/api/admin/passcode-verify', requireAdminToken, (req: AdminAuthedRequest, res: Response) => {
  const ipKey = `${req.ip || 'unknown'}:${req.adminUid || ''}`;
  if (!checkPasscodeRateLimit(ipKey)) {
    res.status(429).json({ error: 'Too many incorrect attempts. Please wait 5 minutes.' });
    return;
  }
  if (!process.env.ADMIN_PASSCODE?.trim() && !claimedPasscodeHash) {
    res.status(409).json({ error: 'Admin passcode has not been set up yet.' });
    return;
  }
  const parsed = passcodeBodySchema.safeParse(req.body);
  if (!parsed.success || !verifyPasscodeValue(parsed.data.passcode.trim())) {
    res.status(403).json({ error: 'Incorrect owner passcode.' });
    return;
  }
  passcodeAttempts.delete(ipKey);
  const sessionToken = issueAdminSessionToken(req.adminUid!);
  res.json({ unlocked: true, sessionToken });
});

app.post('/api/admin/passcode-lock', requireAdminToken, (req: AdminAuthedRequest, res: Response) => {
  const sessionHeader = String(req.headers['x-admin-session'] || '').trim();
  if (sessionHeader && req.adminUid) {
    const check = verifyAdminSessionToken(sessionHeader, req.adminUid);
    if (check.jti) revokedSessionIds.add(check.jti);
  }
  res.json({ unlocked: false });
});

// Temporary admin logins (in-memory scrypt-hashed accounts for preview/staff workspace;
// never grants direct Firestore access, which stays strictly locked to the verified Google owner).
type TempRole = 'temp-owner' | 'temp-staff';

interface TempAccountRecord {
  id: string;
  username: string;
  displayName: string;
  role: TempRole;
  salt: string;
  hash: string;
  source: 'env' | 'temporary';
  createdAt: number;
  expiresAt: number | null;
}

interface TempSessionPayload {
  kind: 'temp';
  accountId: string;
  username: string;
  displayName: string;
  role: TempRole;
  jti: string;
  exp: number;
}

const tempAccounts = new Map<string, TempAccountRecord>();
const revokedTempSessionIds = new Set<string>();
const tempLoginAttempts = new Map<string, { count: number; resetAt: number }>();

function getEnvTempAccount(): TempAccountRecord | null {
  const rawUser = process.env.TEMP_ADMIN_USERNAME?.trim().toLowerCase();
  const rawPass = process.env.TEMP_ADMIN_PASSWORD?.trim();
  if (!rawUser || !rawPass) return null;
  const fixedSalt = 'city-computer-temp-env-salt';
  const hash = crypto.scryptSync(rawPass, fixedSalt, 64).toString('hex');
  return {
    id: 'env-temp-owner',
    username: rawUser,
    displayName: 'Temporary Owner',
    role: 'temp-owner',
    salt: '',
    hash,
    source: 'env',
    createdAt: 0,
    expiresAt: null,
  };
}

function pruneExpiredTempAccounts() {
  const now = Date.now();
  for (const [id, acct] of tempAccounts.entries()) {
    if (acct.expiresAt !== null && acct.expiresAt <= now) {
      tempAccounts.delete(id);
    }
  }
}

function listAllTempAccounts(): TempAccountRecord[] {
  pruneExpiredTempAccounts();
  const envAcct = getEnvTempAccount();
  const list = Array.from(tempAccounts.values());
  return envAcct ? [envAcct, ...list] : list;
}

function serializeTempAccount(acct: TempAccountRecord) {
  return {
    id: acct.id,
    username: acct.username,
    displayName: acct.displayName,
    role: acct.role,
    source: acct.source,
    createdAt: acct.createdAt,
    expiresAt: acct.expiresAt,
  };
}

function verifyTempAccountPassword(acct: TempAccountRecord, candidate: string): boolean {
  if (acct.source === 'env') {
    const fixedSalt = 'city-computer-temp-env-salt';
    const derived = crypto.scryptSync(candidate, fixedSalt, 64);
    const stored = Buffer.from(acct.hash, 'hex');
    if (derived.length !== stored.length) return false;
    return crypto.timingSafeEqual(derived, stored);
  }
  const derived = crypto.scryptSync(candidate, Buffer.from(acct.salt, 'hex'), 64);
  const stored = Buffer.from(acct.hash, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

function issueTempSessionToken(acct: TempAccountRecord): { token: string; session: Omit<TempSessionPayload, 'kind' | 'jti'> } {
  const maxLifetime = 4 * 60 * 60 * 1000; // 4 hours max per session token
  const exp = acct.expiresAt ? Math.min(acct.expiresAt, Date.now() + maxLifetime) : Date.now() + maxLifetime;
  const payload: TempSessionPayload = {
    kind: 'temp',
    accountId: acct.id,
    username: acct.username,
    displayName: acct.displayName,
    role: acct.role,
    jti: crypto.randomBytes(16).toString('hex'),
    exp,
  };
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
  return {
    token: `${data}.${sig}`,
    session: {
      accountId: payload.accountId,
      username: payload.username,
      displayName: payload.displayName,
      role: payload.role,
      exp: payload.exp,
    },
  };
}

function verifyTempSessionToken(token: string): { valid: boolean; payload?: TempSessionPayload } {
  const parts = token.split('.');
  if (parts.length !== 2) return { valid: false };
  const [data, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { valid: false };
  }
  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8')) as TempSessionPayload;
    if (
      parsed.kind !== 'temp' ||
      !parsed.jti ||
      !parsed.exp ||
      parsed.exp < Date.now() ||
      revokedTempSessionIds.has(parsed.jti)
    ) {
      return { valid: false };
    }
    pruneExpiredTempAccounts();
    const envAcct = getEnvTempAccount();
    const stillExists =
      (envAcct && parsed.accountId === envAcct.id) || tempAccounts.has(parsed.accountId);
    if (!stillExists) return { valid: false };
    return { valid: true, payload: parsed };
  } catch {
    return { valid: false };
  }
}

function checkTempRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = tempLoginAttempts.get(key);
  if (!entry || entry.resetAt < now) {
    tempLoginAttempts.set(key, { count: 1, resetAt: now + 5 * 60_000 });
    return true;
  }
  if (entry.count >= 8) return false;
  entry.count += 1;
  return true;
}

async function isAuthorizedTempAccountManager(req: Request): Promise<boolean> {
  // Option A: Valid temporary owner session
  const tempHeader = String(req.headers['x-temp-session'] || '').trim();
  if (tempHeader) {
    const check = verifyTempSessionToken(tempHeader);
    if (check.valid && check.payload?.role === 'temp-owner') {
      return true;
    }
  }
  // Option B: Verified Google Owner ID token + unlocked admin passcode session
  const authHeader = req.headers.authorization;
  const adminSessionHeader = String(req.headers['x-admin-session'] || '').trim();
  if (authHeader && authHeader.startsWith('Bearer ') && adminSessionHeader) {
    try {
      const idToken = authHeader.slice('Bearer '.length).trim();
      const decoded = await adminAuth.verifyIdToken(idToken);
      const email = (decoded.email || '').trim().toLowerCase();
      const provider = decoded.firebase?.sign_in_provider;
      if (
        decoded.email_verified &&
        provider === 'google.com' &&
        email === OWNER_EMAIL.toLowerCase() &&
        verifyAdminSessionToken(adminSessionHeader, decoded.uid).valid
      ) {
        return true;
      }
    } catch {
      return false;
    }
  }
  return false;
}

const tempAccountCreateSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3)
    .max(40)
    .regex(/^[a-zA-Z0-9._-]+$/, 'Username may only contain letters, numbers, dots, underscores, or hyphens.'),
  displayName: z.string().trim().min(1).max(60).optional(),
  password: z.string().min(6).max(128),
  role: z.enum(['temp-owner', 'temp-staff']).optional(),
  expiryHours: z.number().int().min(1).max(72).optional(),
});

const tempLoginSchema = z.object({
  username: z.string().trim().min(1).max(60),
  password: z.string().min(1).max(128),
});

app.get('/api/admin/temp-status', (_req: Request, res: Response) => {
  const accounts = listAllTempAccounts();
  res.json({
    configured: accounts.length > 0,
    needsSetup: accounts.length === 0,
    count: accounts.length,
  });
});

// One-time bootstrap setup when no temporary logins exist yet
app.post('/api/admin/temp-setup', (req: Request, res: Response) => {
  if (listAllTempAccounts().length > 0) {
    res.status(409).json({ error: 'Temporary logins are already configured. Please sign in.' });
    return;
  }
  const parsed = tempAccountCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid temporary login details.' });
    return;
  }
  const username = parsed.data.username.toLowerCase();
  const { salt, hash } = hashPasscode(parsed.data.password);
  const now = Date.now();
  const hours = parsed.data.expiryHours ?? 24;
  const acct: TempAccountRecord = {
    id: crypto.randomBytes(12).toString('hex'),
    username,
    displayName: parsed.data.displayName || username,
    role: 'temp-owner',
    salt,
    hash,
    source: 'temporary',
    createdAt: now,
    expiresAt: now + hours * 60 * 60 * 1000,
  };
  tempAccounts.set(acct.id, acct);
  const { token, session } = issueTempSessionToken(acct);
  res.status(201).json({ tempSessionToken: token, session });
});

app.post('/api/admin/temp-login', (req: Request, res: Response) => {
  const ipKey = `temp:${req.ip || 'unknown'}`;
  if (!checkTempRateLimit(ipKey)) {
    res.status(429).json({ error: 'Too many failed attempts. Please wait 5 minutes.' });
    return;
  }
  const parsed = tempLoginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Enter both username and password.' });
    return;
  }
  const username = parsed.data.username.toLowerCase();
  const accounts = listAllTempAccounts();
  const acct = accounts.find((a) => a.username === username);
  if (!acct || !verifyTempAccountPassword(acct, parsed.data.password)) {
    res.status(401).json({ error: 'Invalid temporary username or password.' });
    return;
  }
  tempLoginAttempts.delete(ipKey);
  const { token, session } = issueTempSessionToken(acct);
  res.json({ tempSessionToken: token, session });
});

app.get('/api/admin/temp-session', (req: Request, res: Response) => {
  const header = String(req.headers['x-temp-session'] || '').trim();
  if (!header) {
    res.status(401).json({ valid: false });
    return;
  }
  const check = verifyTempSessionToken(header);
  if (!check.valid || !check.payload) {
    res.status(401).json({ valid: false });
    return;
  }
  res.json({
    valid: true,
    session: {
      accountId: check.payload.accountId,
      username: check.payload.username,
      displayName: check.payload.displayName,
      role: check.payload.role,
      exp: check.payload.exp,
    },
  });
});

app.post('/api/admin/temp-logout', (req: Request, res: Response) => {
  const header = String(req.headers['x-temp-session'] || '').trim();
  if (header) {
    const check = verifyTempSessionToken(header);
    if (check.payload?.jti) revokedTempSessionIds.add(check.payload.jti);
  }
  res.json({ ok: true });
});

app.get('/api/admin/temp-accounts', async (req: Request, res: Response) => {
  if (!(await isAuthorizedTempAccountManager(req))) {
    res.status(401).json({ error: 'Unauthorized.' });
    return;
  }
  res.json({ accounts: listAllTempAccounts().map(serializeTempAccount) });
});

app.post('/api/admin/temp-accounts', async (req: Request, res: Response) => {
  if (!(await isAuthorizedTempAccountManager(req))) {
    res.status(401).json({ error: 'Unauthorized.' });
    return;
  }
  const parsed = tempAccountCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid temporary login details.' });
    return;
  }
  const username = parsed.data.username.toLowerCase();
  const existing = listAllTempAccounts().find((a) => a.username === username);
  if (existing) {
    res.status(409).json({ error: 'That temporary username is already in use.' });
    return;
  }
  if (tempAccounts.size >= 25) {
    res.status(400).json({ error: 'Maximum of 25 active temporary logins reached.' });
    return;
  }
  const { salt, hash } = hashPasscode(parsed.data.password);
  const now = Date.now();
  const hours = parsed.data.expiryHours ?? 24;
  const acct: TempAccountRecord = {
    id: crypto.randomBytes(12).toString('hex'),
    username,
    displayName: parsed.data.displayName || username,
    role: parsed.data.role || 'temp-staff',
    salt,
    hash,
    source: 'temporary',
    createdAt: now,
    expiresAt: now + hours * 60 * 60 * 1000,
  };
  tempAccounts.set(acct.id, acct);
  res.status(201).json({ account: serializeTempAccount(acct) });
});

app.delete('/api/admin/temp-accounts/:id', async (req: Request, res: Response) => {
  if (!(await isAuthorizedTempAccountManager(req))) {
    res.status(401).json({ error: 'Unauthorized.' });
    return;
  }
  const id = String(req.params.id || '').trim();
  if (id === 'env-temp-owner') {
    res.status(400).json({ error: 'Environment-configured temporary logins must be removed from Secrets.' });
    return;
  }
  const deleted = tempAccounts.delete(id);
  if (!deleted) {
    res.status(404).json({ error: 'Temporary login not found.' });
    return;
  }
  res.json({ deleted: true });
});

// SEO: robots.txt
app.get('/robots.txt', (req: Request, res: Response) => {
  const baseUrl = getBaseUrl(req);
  const robots = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /cart',
    'Disallow: /checkout',
    'Disallow: /order-confirmation/',
    `Sitemap: ${baseUrl}/sitemap.xml`,
    '',
  ].join('\n');
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.send(robots);
});

// SEO: sitemap.xml
app.get('/sitemap.xml', (req: Request, res: Response) => {
  const baseUrl = getBaseUrl(req);
  const today = new Date().toISOString().split('T')[0];
  const routes = [
    '/',
    '/shop',
    '/custom-pc',
    '/category/laptops',
    '/category/desktop-computers',
    '/category/gaming-pcs',
    '/category/custom-pc-builds',
    '/category/processors',
    '/category/graphics-cards',
    '/category/motherboards',
    '/category/ram',
    '/category/ssds-and-hdds',
    '/category/monitors',
    '/category/keyboards-and-mice',
    '/category/computer-accessories',
    '/category/networking-products',
    '/category/printers',
    '/category/refurbished-products',
    '/contact',
    '/policies/shipping',
    '/policies/warranty',
    '/policies/returns',
    '/policies/privacy',
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routes
  .map(
    (route) => `  <url>
    <loc>${escapeHtml(baseUrl + route)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${route === '/' || route === '/shop' ? 'daily' : 'weekly'}</changefreq>
    <priority>${route === '/' ? '1.0' : route === '/shop' ? '0.9' : '0.8'}</priority>
  </url>`
  )
  .join('\n')}
</urlset>`;
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.send(xml);
});

// Protected notification channel configuration status for admin settings
app.get('/api/notifications/status', requireAdminToken, (req: AdminAuthedRequest, res: Response) => {
  const sessionHeader = String(req.headers['x-admin-session'] || '').trim();
  if (!sessionHeader || !req.adminUid || !verifyAdminSessionToken(sessionHeader, req.adminUid).valid) {
    res.status(403).json({ error: 'Owner passcode verification required.' });
    return;
  }
  const email = getEmailProviderConfig();
  const whatsapp = getWhatsAppConfig();
  res.json({
    email: {
      configured: email.configured,
      provider: email.provider,
      recipientConfigured: Boolean(process.env.OWNER_NOTIFICATION_EMAIL?.trim()),
    },
    whatsapp: {
      configured: whatsapp.configured,
      templateConfigured: Boolean(whatsapp.templateName),
      apiVersion: whatsapp.apiVersion,
    },
    cloudinary: {
      configured: Boolean(
        process.env.VITE_CLOUDINARY_CLOUD_NAME?.trim() &&
          process.env.VITE_CLOUDINARY_UPLOAD_PRESET?.trim()
      ),
    },
  });
});

// Simple per-IP in-memory rate limit for order notification dispatch
const notificationHits = new Map<string, { count: number; resetAt: number }>();
function checkRateLimit(key: string): boolean {
  const now = Date.now();
  const current = notificationHits.get(key);
  if (!current || current.resetAt < now) {
    notificationHits.set(key, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (current.count >= 15) return false;
  current.count += 1;
  return true;
}

const orderNotificationSchema = z.object({
  orderNumber: z.string().regex(/^CC-\d{4}-[0-9A-Z]{4,8}$/),
  orderId: z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/),
  customerName: z.string().min(2).max(100),
  customerPhone: z.string().min(10).max(20),
  customerEmail: z.string().email().max(160),
  address: z.string().min(5).max(300),
  city: z.string().min(2).max(80),
  state: z.string().min(2).max(80),
  pinCode: z.string().regex(/^[1-9]\d{5}$/),
  notes: z.string().max(600).optional().default(''),
  subtotal: z.number().positive(),
  shippingFee: z.number().min(0),
  total: z.number().positive(),
  items: z
    .array(
      z.object({
        name: z.string().max(140),
        sku: z.string().max(50),
        quantity: z.number().int().min(1).max(20),
        price: z.number().positive().max(5000000),
        lineTotal: z.number().positive().max(50000000),
      }).refine((item) => Math.abs(item.lineTotal - item.price * item.quantity) < 0.01, {
        message: 'Line item total mismatch.',
      })
    )
    .min(1)
    .max(25),
}).refine((order) => Math.abs(order.total - (order.subtotal + order.shippingFee)) < 0.01, {
  message: 'Order total mismatch.',
});

function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

app.post('/api/notifications/order', async (req: Request, res: Response) => {
  const clientIp = req.ip || 'unknown';
  if (!checkRateLimit(clientIp)) {
    res.status(429).json({ error: 'Too many notification requests. Please wait a minute.' });
    return;
  }

  const parsed = orderNotificationSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid order notification payload.' });
    return;
  }

  const order = parsed.data;
  const adminLink = `${getBaseUrl(req)}/admin?order=${encodeURIComponent(order.orderNumber)}`;
  const ownerEmail = process.env.OWNER_NOTIFICATION_EMAIL?.trim() || OWNER_EMAIL;

  const emailRows = order.items
    .map(
      (item) =>
        `<tr>
          <td style="padding:10px 8px;border-bottom:1px solid #e2e8f0;font-size:14px;color:#0f172a;">${escapeHtml(item.name)}<br/><span style="color:#64748b;font-size:12px;">SKU: ${escapeHtml(item.sku)}</span></td>
          <td style="padding:10px 8px;border-bottom:1px solid #e2e8f0;font-size:14px;text-align:center;">${item.quantity}</td>
          <td style="padding:10px 8px;border-bottom:1px solid #e2e8f0;font-size:14px;text-align:right;">${formatInr(item.price)}</td>
          <td style="padding:10px 8px;border-bottom:1px solid #e2e8f0;font-size:14px;text-align:right;font-weight:600;">${formatInr(item.lineTotal)}</td>
        </tr>`
    )
    .join('');

  const htmlBody = `
    <div style="font-family:'Segoe UI',Arial,sans-serif;max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;">
      <div style="background:#0f172a;padding:24px 28px;color:#ffffff;">
        <p style="margin:0;font-size:12px;letter-spacing:0.06em;color:#93c5fd;">NEW ORDER RECEIVED</p>
        <h1 style="margin:6px 0 0;font-size:22px;">City Computer — ${escapeHtml(order.orderNumber)}</h1>
      </div>
      <div style="padding:24px 28px;color:#334155;">
        <p style="margin:0 0 16px;font-size:15px;">A new customer order has been placed on the storefront. Payment status is <strong>Pending</strong>.</p>
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:16px;margin-bottom:20px;">
          <p style="margin:0 0 6px;font-size:14px;"><strong>Customer:</strong> ${escapeHtml(order.customerName)}</p>
          <p style="margin:0 0 6px;font-size:14px;"><strong>Phone:</strong> ${escapeHtml(order.customerPhone)}</p>
          <p style="margin:0 0 6px;font-size:14px;"><strong>Email:</strong> ${escapeHtml(order.customerEmail)}</p>
          <p style="margin:0;font-size:14px;"><strong>Delivery Address:</strong> ${escapeHtml(order.address)}, ${escapeHtml(order.city)}, ${escapeHtml(order.state)} - ${escapeHtml(order.pinCode)}</p>
          ${order.notes ? `<p style="margin:8px 0 0;font-size:13px;color:#475569;"><strong>Order Notes:</strong> ${escapeHtml(order.notes)}</p>` : ''}
        </div>
        <table style="width:100%;border-collapse:collapse;margin-bottom:16px;">
          <thead>
            <tr style="background:#f1f5f9;">
              <th style="padding:8px;text-align:left;font-size:12px;color:#475569;">Product</th>
              <th style="padding:8px;text-align:center;font-size:12px;color:#475569;">Qty</th>
              <th style="padding:8px;text-align:right;font-size:12px;color:#475569;">Price</th>
              <th style="padding:8px;text-align:right;font-size:12px;color:#475569;">Total</th>
            </tr>
          </thead>
          <tbody>${emailRows}</tbody>
        </table>
        <div style="text-align:right;font-size:14px;line-height:1.7;">
          <div>Subtotal: ${formatInr(order.subtotal)}</div>
          <div>Shipping: ${order.shippingFee === 0 ? 'Free' : formatInr(order.shippingFee)}</div>
          <div style="font-size:18px;font-weight:700;color:#0f172a;margin-top:4px;">Order Total: ${formatInr(order.total)}</div>
        </div>
        <div style="margin-top:24px;">
          <a href="${escapeHtml(adminLink)}" style="display:inline-block;background:#1d4ed8;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:6px;font-weight:600;font-size:14px;">Open Order in Admin Dashboard</a>
        </div>
      </div>
      <div style="padding:16px 28px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;">
        City Computer · Jaipur, Rajasthan · Automated Order Dispatch
      </div>
    </div>
  `;

  // Email dispatch
  const emailResult: { sent: boolean; configured: boolean; provider: string; message: string } = {
    sent: false,
    configured: false,
    provider: 'none',
    message: 'No email provider configured. Add RESEND_API_KEY or SMTP_* variables in .env to enable automated emails.',
  };

  try {
    const resendKey = process.env.RESEND_API_KEY?.trim();
    const smtpHost = process.env.SMTP_HOST?.trim();
    const smtpUser = process.env.SMTP_USER?.trim();
    const smtpPass = process.env.SMTP_PASS?.trim();

    if (resendKey) {
      emailResult.configured = true;
      emailResult.provider = 'Resend';
      const fromEmail = process.env.RESEND_FROM_EMAIL?.trim() || 'City Computer <orders@resend.dev>';
      const resendResp = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [ownerEmail],
          subject: `New Order ${order.orderNumber} (${formatInr(order.total)}) — City Computer`,
          html: htmlBody,
        }),
      });
      if (resendResp.ok) {
        emailResult.sent = true;
        emailResult.message = 'Owner notification email dispatched via Resend.';
      } else {
        emailResult.message = `Resend API rejected the request (${resendResp.status}). Verify RESEND_FROM_EMAIL and API key.`;
      }
    } else if (smtpHost && smtpUser && smtpPass) {
      emailResult.configured = true;
      emailResult.provider = 'SMTP';
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: Number(process.env.SMTP_PORT || 587),
        secure: process.env.SMTP_SECURE === 'true',
        auth: { user: smtpUser, pass: smtpPass },
      });
      await transporter.sendMail({
        from: process.env.SMTP_FROM_EMAIL?.trim() || smtpUser,
        to: ownerEmail,
        subject: `New Order ${order.orderNumber} (${formatInr(order.total)}) — City Computer`,
        html: htmlBody,
      });
      emailResult.sent = true;
      emailResult.message = 'Owner notification email dispatched via SMTP.';
    }
  } catch (err) {
    console.error('Email dispatch error:', err);
    emailResult.message = 'Failed to send email notification. Check server mail credentials.';
  }

  // WhatsApp Business Cloud API dispatch
  const waResult: { sent: boolean; configured: boolean; message: string } = {
    sent: false,
    configured: false,
    message:
      'WhatsApp Business Cloud API not configured. Set WHATSAPP_CLOUD_TOKEN, WHATSAPP_PHONE_NUMBER_ID, and WHATSAPP_OWNER_NUMBER to enable automated alerts.',
  };

  try {
    const waToken = process.env.WHATSAPP_CLOUD_TOKEN?.trim();
    const waPhoneId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
    const waOwner = process.env.WHATSAPP_OWNER_NUMBER?.trim().replace(/[^\d]/g, '');
    const waVersion = process.env.WHATSAPP_API_VERSION?.trim() || 'v21.0';
    const waTemplate = process.env.WHATSAPP_TEMPLATE_NAME?.trim();
    const waLang = process.env.WHATSAPP_TEMPLATE_LANG?.trim() || 'en_US';

    if (waToken && waPhoneId && waOwner) {
      waResult.configured = true;
      const itemSummary = order.items
        .map((i) => `${i.name} x${i.quantity}`)
        .join(', ')
        .slice(0, 300);

      const payload = waTemplate
        ? {
            messaging_product: 'whatsapp',
            to: waOwner,
            type: 'template',
            template: {
              name: waTemplate,
              language: { code: waLang },
              components: [
                {
                  type: 'body',
                  parameters: [
                    { type: 'text', text: order.orderNumber },
                    { type: 'text', text: order.customerName },
                    { type: 'text', text: order.customerPhone },
                    { type: 'text', text: formatInr(order.total) },
                    { type: 'text', text: itemSummary },
                  ],
                },
              ],
            },
          }
        : {
            messaging_product: 'whatsapp',
            to: waOwner,
            type: 'text',
            text: {
              body: `New Order: ${order.orderNumber}\nCustomer: ${order.customerName} (${order.customerPhone})\nTotal: ${formatInr(order.total)}\nItems: ${itemSummary}\nStatus: New (Payment Pending)\nAdmin Link: ${adminLink}`,
            },
          };

      const waResp = await fetch(
        `https://graph.facebook.com/${encodeURIComponent(waVersion)}/${encodeURIComponent(waPhoneId)}/messages`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${waToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        }
      );

      if (waResp.ok) {
        waResult.sent = true;
        waResult.message = 'WhatsApp notification sent via Meta Cloud API.';
      } else {
        waResult.message = `WhatsApp Cloud API returned status ${waResp.status}. Verify access token, phone number ID, and approved template.`;
      }
    }
  } catch (err) {
    console.error('WhatsApp dispatch error:', err);
    waResult.message = 'Failed to reach WhatsApp Cloud API. Check server configuration.';
  }

  res.json({
    orderNumber: order.orderNumber,
    email: emailResult,
    whatsapp: waResult,
  });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.use((req: Request, res: Response, next: express.NextFunction) => {
      if (req.path.startsWith('/api/')) return next();
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('App build not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`City Computer server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
