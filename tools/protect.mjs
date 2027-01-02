// Encrypts private/<slug>/ into protected/<slug>/ so it can sit in a public repo.
// Usage: node tools/protect.mjs [slug]   (default ask-service-victoria; change private/<slug>/password.txt first to set a new password)
import { createCipheriv, pbkdf2Sync, randomBytes } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';

const slug = process.argv[2] || 'ask-service-victoria';
const root = new URL('../', import.meta.url);
const src = new URL(`private/${slug}/`, root);
const out = new URL(`protected/${slug}/`, root);
const ITERATIONS = 600000;
const TYPES = { webp: 'image/webp', svg: 'image/svg+xml', mp4: 'video/mp4', webm: 'video/webm', png: 'image/png', jpg: 'image/jpeg', otf: 'font/otf', mp3: 'audio/mpeg', wav: 'audio/wav' };

const password = readFileSync(new URL('password.txt', src), 'utf8').trim().normalize('NFKC');
if (password.length < 12) throw new Error('Use a password of at least 12 characters: anyone can download the encrypted files and guess offline.');

const salt = randomBytes(16);
const key = pbkdf2Sync(password, salt, ITERATIONS, 32, 'sha256');
const encrypt = (data) => {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  return Buffer.concat([iv, cipher.update(data), cipher.final(), cipher.getAuthTag()]); // layout WebCrypto expects
};

mkdirSync(out, { recursive: true });
readdirSync(out).filter(f => f.endsWith('.bin')).forEach(f => unlinkSync(new URL(f, out)));

const files = [];
const html = readFileSync(new URL('content.html', src), 'utf8')
  .replace(/(src|data-video|data-font)="((?:images|videos|fonts|audio)\/[^"]+)"/g, (_, attr, path) => {
    let i = files.findIndex(f => f.path === path);
    if (i < 0) i = files.push({ path, type: TYPES[path.split('.').pop()] }) - 1;
    return `${attr === 'src' ? 'data-src' : attr}="${i}"`;
  });

files.forEach((f, i) => writeFileSync(new URL(`${i}.bin`, out), encrypt(readFileSync(new URL(f.path, src)))));
writeFileSync(new URL('page.bin', out), encrypt(JSON.stringify({ html, types: files.map(f => f.type) })));
writeFileSync(new URL('meta.json', out), JSON.stringify({ salt: salt.toString('base64'), iterations: ITERATIONS }) + '\n');
console.log(`Encrypted the page and ${files.length} files into protected/${slug}/`);
