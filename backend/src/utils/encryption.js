import crypto from 'node:crypto';
import 'dotenv/config';

if (!process.env.ENCRYPTION_KEY) throw Error('ENCRYPTION_KEY required');
const key = crypto.createHash('sha256').update(process.env.ENCRYPTION_KEY).digest();

export function encrypt(value) {
  if (!value) return null;
  const nonce = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, nonce);
  const data = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
  return ['v2', nonce.toString('hex'), cipher.getAuthTag().toString('hex'), data.toString('hex')].join(':');
}

export function decrypt(value) {
  if (!value) return null;
  try {
    const fields = value.split(':');
    // Existing CBC records remain readable until next authorized token rotation.
    const legacy = fields.length === 2;
    if (!legacy && (fields.length !== 4 || fields.shift() !== 'v2')) return null;
    const iv = Buffer.from(fields.shift(), 'hex');
    const decoder = crypto.createDecipheriv(legacy ? 'aes-256-cbc' : 'aes-256-gcm', key, iv);
    if (!legacy) {
      const tag = Buffer.from(fields.shift(), 'hex');
      if (tag.length !== 16) return null;
      decoder.setAuthTag(tag);
    }
    return Buffer.concat([decoder.update(Buffer.from(fields[0], 'hex')), decoder.final()]).toString('utf8');
  } catch { return null; }
}
