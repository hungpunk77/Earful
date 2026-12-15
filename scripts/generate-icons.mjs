import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const PUBLIC_DIR = path.resolve(process.cwd(), 'public');
const SOURCE_ICON = path.join(
  PUBLIC_DIR,
  'assets',
  'aistudio',
  'Gemini_Generated_Image_uzvc92uzvc92uzvc_0102b7ff.jfif'
);

fs.mkdirSync(PUBLIC_DIR, { recursive: true });

if (!fs.existsSync(SOURCE_ICON)) {
  console.log('Forrás ikon nem található, meglévő PNG ikonok megőrizve.');
  process.exit(0);
}

try {
  execFileSync('convert', [
    SOURCE_ICON,
    '-gravity',
    'center',
    '-crop',
    '88%x88%+0+0',
    '+repage',
    '-resize',
    '512x512',
    '-background',
    '#020408',
    '-extent',
    '512x512',
    path.join(PUBLIC_DIR, 'pwa-512x512.png'),
  ]);
  execFileSync('convert', [
    path.join(PUBLIC_DIR, 'pwa-512x512.png'),
    '-resize',
    '192x192',
    path.join(PUBLIC_DIR, 'pwa-192x192.png'),
  ]);
  execFileSync('convert', [
    path.join(PUBLIC_DIR, 'pwa-512x512.png'),
    '-resize',
    '180x180',
    path.join(PUBLIC_DIR, 'apple-touch-icon.png'),
  ]);
  execFileSync('convert', [
    path.join(PUBLIC_DIR, 'pwa-512x512.png'),
    '-resize',
    '400x400',
    '-background',
    '#020408',
    '-vignette',
    '0x22-10-10',
    '-gravity',
    'center',
    '-background',
    '#020408',
    '-extent',
    '512x512',
    path.join(PUBLIC_DIR, 'pwa-maskable-512x512.png'),
  ]);
  execFileSync('convert', [
    path.join(PUBLIC_DIR, 'pwa-512x512.png'),
    '-resize',
    '364x364',
    '-background',
    '#020408',
    '-vignette',
    '0x22-10-10',
    '-gravity',
    'center',
    '-background',
    '#020408',
    '-extent',
    '512x512',
    path.join(PUBLIC_DIR, 'android-foreground-512x512.png'),
  ]);
  execFileSync('convert', [
    path.join(PUBLIC_DIR, 'pwa-512x512.png'),
    '-resize',
    '1024x1024',
    '-background',
    '#020408',
    '-alpha',
    'remove',
    '-alpha',
    'off',
    path.join(PUBLIC_DIR, 'ios-icon-1024.png'),
  ]);
  console.log('Earful ikonok legenerálva az új forrásképből.');
} catch {
  console.log('ImageMagick nem érhető el — az előre legenerált Earful PNG ikonok aktívak.');
}
