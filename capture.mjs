import puppeteer from 'puppeteer';
import { createServer } from './server.mjs';
import { mkdirSync, writeFileSync } from 'fs';
import { execSync } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = 3737;
const FRAMES_DIR = path.join(__dirname, 'frames');
const OUTPUT = path.join(__dirname, 'human-motion-demo.mp4');

mkdirSync(FRAMES_DIR, { recursive: true });

console.log('Starting HTTP server...');
const server = createServer(PORT);

console.log('Launching browser...');
const browser = await puppeteer.launch({
  headless: true,
  args: [
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--disable-dev-shm-usage',
    '--disable-web-security',
    '--enable-webgl',
    '--use-gl=angle',
    '--use-angle=swiftshader-webgl',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
    '--disable-gpu-driver-bug-workarounds',
    '--enable-unsafe-webgpu',
  ],
});

const page = await browser.newPage();
page.on('console', msg => console.log('[browser]', msg.text()));
page.on('pageerror', err => console.error('[page error]', err.message));

await page.setViewport({ width: 1280, height: 720 });
await page.goto(`http://localhost:${PORT}/scene.html`, { waitUntil: 'load', timeout: 30000 });

// Wait for model to load
console.log('Waiting for model...');
await page.waitForFunction('window.isReady === true', { timeout: 20000 });
console.log('Model ready. Capturing frames...');

// Give it one extra second to fully initialize
await page.evaluate(() => new Promise(r => setTimeout(r, 500)));

// Disable rAF loop and reset state to frame 0 for clean capture
await page.evaluate('window.prepareCapture && window.prepareCapture()');

// Capture frames
let frameNum = 0;
let done = false;

while (!done) {
  const result = await page.evaluate('window.advanceFrame()');
  if (!result) break;

  const padded = String(frameNum).padStart(5, '0');
  const screenshot = await page.screenshot({ type: 'png' });
  writeFileSync(path.join(FRAMES_DIR, `frame_${padded}.png`), screenshot);

  if (frameNum % 30 === 0) {
    process.stdout.write(`\rFrame ${frameNum}/${result.totalFrames} [${result.phase}]`);
  }

  done = result.done;
  frameNum++;
}

process.stdout.write('\n');
console.log(`Captured ${frameNum} frames.`);

await browser.close();
server.close();

// Encode video with FFmpeg
console.log('Encoding video...');
const ffmpegCmd = `ffmpeg -y -framerate 60 -i "${FRAMES_DIR}/frame_%05d.png" -c:v libx264 -pix_fmt yuv420p -crf 20 "${OUTPUT}"`;
execSync(ffmpegCmd, { stdio: 'inherit' });

console.log(`\nVideo saved to: ${OUTPUT}`);
