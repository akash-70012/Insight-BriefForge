import sharp from "sharp";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();
const faviconSvg = readFileSync(resolve(root, "public/favicon.svg"));

await sharp(faviconSvg).resize(180, 180).png().toFile(resolve(root, "public/apple-touch-icon.png"));

const ogSvg = Buffer.from(`
<svg width="1200" height="630" viewBox="0 0 1200 630" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1200" y2="630" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#0B1030"/>
      <stop offset="55%" stop-color="#1B1F6B"/>
      <stop offset="100%" stop-color="#3B1D8E"/>
    </linearGradient>
    <linearGradient id="badge" x1="0" y1="0" x2="120" y2="120" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#1B1F6B"/>
      <stop offset="52%" stop-color="#8B5CF6"/>
      <stop offset="100%" stop-color="#22D3EE"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <circle cx="980" cy="140" r="240" fill="#22D3EE" fill-opacity="0.12"/>
  <circle cx="200" cy="520" r="260" fill="#8B5CF6" fill-opacity="0.16"/>
  <g transform="translate(100, 190)">
    <rect width="96" height="96" rx="24" fill="url(#badge)"/>
    <circle cx="45" cy="45" r="22" stroke="#FFFFFF" stroke-width="6"/>
    <path d="M62 62L74 74" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round"/>
    <path d="M36 46L42.5 52.5L55 39" stroke="#FFFFFF" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
  <text x="100" y="365" fill="#FFFFFF" font-family="Georgia, serif" font-size="64" font-weight="600">Insight · BriefForge</text>
  <text x="100" y="430" fill="#CBD5E1" font-family="Arial, sans-serif" font-size="30">Build from what the client said, not what you guessed.</text>
</svg>
`);

await sharp(ogSvg).png().toFile(resolve(root, "public/og-image.png"));

console.log("Generated public/apple-touch-icon.png and public/og-image.png");
