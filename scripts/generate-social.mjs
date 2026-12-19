import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const require = createRequire(import.meta.url);

export const WIDTH = 1200;
export const HEIGHT = 630;
export const FRAME_COUNT = 60;
export const FRAME_DELAY_MS = 100;
export const DURATION_MS = FRAME_COUNT * FRAME_DELAY_MS;
export const FONT_SHA256 = Object.freeze({
  'manrope-regular.ttf': 'd23d6eedf51dd495138aa1a83588027d4a63549cdfcc2fa5e0d8e84e09cf4cb1',
  'manrope-bold.ttf': '484d10f0683e9e9f588de978f70cd3ad17cb3522bc0ca6efc4491c83429d323c',
});
export const COLORS = Object.freeze({
  forest: '#173b3b', deep: '#0c292a', cream: '#f0e9d8',
  mint: '#b7d6a5', terracotta: '#bb6148', copper: '#d58b6f',
});

const here = dirname(fileURLToPath(import.meta.url));
const fontPaths = Object.keys(FONT_SHA256).map(name => resolve(here, 'social', name));
const logo = readFileSync(resolve(here, '../public/logo.svg'), 'utf8');
const logoShapes = logo.replace(/<svg\b[^>]*>/, '').replace(/<\/svg>\s*$/, '');
for (const [name, hash] of Object.entries(FONT_SHA256)) {
  assert.equal(createHash('sha256').update(readFileSync(resolve(here, 'social', name))).digest('hex'), hash,
    `Bundled ${name} differs from the pinned source`);
}

const fixed = value => Number(value.toFixed(4));
const smooth = value => {
  const clamped = Math.max(0, Math.min(1, value));
  return clamped * clamped * (3 - 2 * clamped);
};

/** Complete poster at frame 0; a quiet hold spans the loop seam. No external SVG assets. */
export function scene(frame = 0) {
  if (!Number.isInteger(frame) || frame < 0 || frame >= FRAME_COUNT) {
    throw new RangeError(`frame must be an integer from 0 to ${FRAME_COUNT - 1}`);
  }
  const t = frame < 8 || frame >= 54 ? 0 : (frame - 7) / 47;
  const motion = fixed(Math.sin(Math.PI * t) ** 2);
  const scanY = fixed(218 + 202 * smooth(t));
  const draw = smooth((t - 0.19) / 0.46);
  const nodes = [[646, 166], [1063, 92], [1121, 268], [1088, 519], [879, 548], [621, 461]];
  const network = nodes.map(([x, y], i) => {
    const pulse = motion * (0.5 + 0.5 * Math.sin(t * Math.PI * 4 - i * 0.9));
    return `<g transform="translate(${x} ${y})">
      <circle r="${fixed(11 + pulse * 4)}" fill="${COLORS.mint}" fill-opacity="${fixed(0.035 + pulse * 0.055)}"/>
      <circle r="6.5" fill="${COLORS.deep}" stroke="${i % 3 === 0 ? COLORS.copper : COLORS.mint}" stroke-opacity="${fixed(0.55 + pulse * 0.4)}"/>
      <circle r="2" fill="${i % 3 === 0 ? COLORS.copper : COLORS.mint}"/>
    </g>`;
  }).join('');
  const sealRim = Array.from({ length: 48 }, (_, i) => {
    const a = i * Math.PI / 24;
    return `<path d="M${fixed(Math.cos(a) * 44)} ${fixed(Math.sin(a) * 44)}L${fixed(Math.cos(a) * 47)} ${fixed(Math.sin(a) * 47)}"/>`;
  }).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
  <defs>
    <radialGradient id="background" cx="82%" cy="40%" r="91%">
      <stop stop-color="#234b43"/><stop offset="0.57" stop-color="#123535"/><stop offset="1" stop-color="#0a2427"/>
    </radialGradient>
    <linearGradient id="glass" x1="0" y1="0" x2="1" y2="1">
      <stop stop-color="#365d51"/><stop offset="1" stop-color="#163d39"/>
    </linearGradient>
    <linearGradient id="paper" x2="0.9" y2="1">
      <stop stop-color="#f0e9d8"/><stop offset="1" stop-color="#d9dfc7"/>
    </linearGradient>
    <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1">
      <stop stop-color="#b7d6a5" stop-opacity="0"/><stop offset="0.94" stop-color="#b7d6a5" stop-opacity="0.38"/>
      <stop offset="1" stop-color="#f0e9d8" stop-opacity="0.9"/>
    </linearGradient>
    <pattern id="grid" width="36" height="36" patternUnits="userSpaceOnUse">
      <path d="M36 0H0V36" fill="none" stroke="#b7d6a5" stroke-opacity="0.07" stroke-width="0.7"/>
    </pattern>
    <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse">
      <path d="M-1 1 1-1M0 6 6 0M5 7 7 5" stroke="#173b3b" stroke-width="0.6" stroke-opacity="0.16"/>
    </pattern>
    <filter id="shadow" x="-30%" y="-30%" width="160%" height="175%">
      <feGaussianBlur stdDeviation="11"/>
    </filter>
    <clipPath id="screen"><rect x="737" y="208" width="314" height="219" rx="5"/></clipPath>
  </defs>

  <rect width="1200" height="630" fill="url(#background)"/>
  <rect x="592" y="28" width="580" height="574" fill="url(#grid)"/>
  <g fill="none" stroke="#b7d6a5">
    <circle cx="907" cy="315" r="292" stroke-opacity="0.075"/>
    <circle cx="907" cy="315" r="249" stroke-opacity="0.1"/>
    <path d="M907 44V586M618 315H1198" stroke-opacity="0.07"/>
    <path d="M28 115V28H115M1085 28H1172V115M1172 515V602H1085M115 602H28V515" stroke-opacity="0.22"/>
    <path d="M72 187H602M72 385H584" stroke-opacity="0.13"/>
  </g>

  <!-- The original mark, with no redrawing or substitutions. -->
  <rect x="70" y="68" width="88" height="88" rx="22" fill="#b7d6a5" fill-opacity="0.18" stroke="#b7d6a5" stroke-opacity="0.24"/>
  <svg x="71" y="69" width="86" height="86" viewBox="0 0 1024 1024">${logoShapes}</svg>
  <g fill="none" stroke="#b7d6a5" stroke-width="1">
    <path d="M183 112H391" stroke-opacity="0.28"/>
    <circle cx="400" cy="112" r="4" stroke-opacity="0.55"/>
    <path d="M420 108V116M416 112H424" stroke-opacity="0.45"/>
  </g>

  <text x="68" y="309" font-family="Manrope" font-size="89" letter-spacing="-4.8" fill="#f0e9d8"><tspan font-weight="700">screen</tspan><tspan font-weight="400">estate</tspan><tspan fill="#d58b6f" font-weight="500">.</tspan></text>
  <path d="M74 351H125" stroke="#d58b6f" stroke-width="3"/>

  <!-- A small site-plan motif connects the editorial left half to the network. -->
  <g transform="translate(74 426)" fill="none" stroke="#b7d6a5" stroke-width="1">
    <path d="M0 44V0H74V44H0ZM8 36V8H38V36ZM46 8H66V23H46ZM46 30H66V36" stroke-opacity="0.43"/>
    <path d="M-5 50H79M-5-6H79M-11 0V44" stroke-opacity="0.2"/>
    <path d="M-14 0H-8M-14 44H-8M0 47V53M74 47V53" stroke-opacity="0.42"/>
    <path d="M84 22H125L150 35H291L323 14H389L415 35H534" stroke-opacity="0.25"/>
    <circle cx="150" cy="35" r="3" fill="#173b3b" stroke-opacity="0.6"/>
    <circle cx="323" cy="14" r="3" fill="#173b3b" stroke-opacity="0.6"/>
    <path d="M323 14V-24H362" stroke-opacity="0.2"/>
    <path d="M389 14V63H458" stroke-opacity="0.2"/>
  </g>
  <text x="72" y="549" font-family="Manrope" font-size="22" font-weight="500" letter-spacing="0.3" fill="#dce4cb">screenestate.com</text>
  <path d="M293 537H332M325 530 332 537 325 544" fill="none" stroke="#d58b6f" stroke-width="1.5"/>

  <!-- Open, unbounded constellation rather than a closed platform diagram. -->
  <g fill="none" stroke="#b7d6a5" stroke-width="1">
    <path d="M646 166 755 185 1063 92 1121 268 1088 519 879 548 621 461 646 166" stroke-opacity="0.23"/>
    <path d="M646 166 879 548M1063 92 1031 438 1121 268M621 461 1031 438 1088 519" stroke-opacity="${fixed(0.16 + motion * 0.06)}"/>
    <path d="M646 166 620 120M1063 92 1102 65M1121 268 1142 284M1088 519 1125 555M879 548 865 573" stroke-opacity="0.22" stroke-dasharray="3 6"/>
  </g>
  ${network}

  <g transform="rotate(7 911 291)">
    <rect x="762" y="145" width="310" height="298" rx="13" fill="#0a2427" fill-opacity="0.4"/>
    <rect x="755" y="134" width="310" height="298" rx="13" fill="url(#glass)" stroke="#b7d6a5" stroke-opacity="0.38"/>
    <rect x="767" y="147" width="286" height="272" rx="7" fill="none" stroke="#b7d6a5" stroke-opacity="0.13"/>
    <path d="M783 175H1037M784 390H1032" stroke="#b7d6a5" stroke-opacity="0.25"/>
    <circle cx="1028" cy="160" r="3" fill="#d58b6f"/>
  </g>

  <g transform="rotate(-4 894 306)">
    <rect x="726" y="176" width="348" height="289" rx="13" fill="#031a1d" fill-opacity="0.5" filter="url(#shadow)"/>
    <rect x="720" y="162" width="348" height="289" rx="13" fill="url(#glass)" stroke="#b7d6a5" stroke-opacity="0.67"/>
    <path d="M733 199H1055" stroke="#b7d6a5" stroke-opacity="0.26"/>
    <g fill="#b7d6a5"><circle cx="740" cy="181" r="2.5"/><circle cx="751" cy="181" r="2.5" fill-opacity="0.48"/><circle cx="762" cy="181" r="2.5" fill-opacity="0.24"/></g>
    <rect x="926" y="177" width="111" height="8" rx="4" fill="#b7d6a5" fill-opacity="0.12"/>
    <path d="M1044 178 1048 182 1044 186" fill="none" stroke="#b7d6a5" stroke-opacity="0.5"/>
    <rect x="737" y="208" width="314" height="219" rx="5" fill="url(#paper)"/>

    <g clip-path="url(#screen)">
      <g fill="none" stroke="#173b3b" stroke-width="0.7" stroke-opacity="0.16">
        <path d="M749 251H1042M749 395H1042M772 223V414M917 223V414M1013 223V414"/>
        <path d="M758 407H1024M758 403V411M1024 403V411M760 230V391M756 230H764M756 391H764"/>
        <path d="M805 237H976M805 233V241M976 233V241"/>
        <circle cx="891" cy="319" r="87" stroke-dasharray="2 5"/>
      </g>
      <path d="M779 379 916 401 1024 374 892 353Z" fill="#173b3b" fill-opacity="0.08"/>
      <path d="M794 296 891 241 974 282 882 338Z" fill="#bb6148"/>
      <path d="M794 296 882 338V388L794 347Z" fill="#f0e9d8" stroke="#173b3b" stroke-width="1.5"/>
      <path d="M882 338 974 282V340L882 388Z" fill="#b7cba8" stroke="#173b3b" stroke-width="1.5"/>
      <path d="M782 298 890 231 990 280 882 347Z" fill="#bb6148" stroke="#173b3b" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M782 298 882 347V353L782 304ZM882 347 990 280V287L882 353Z" fill="#8c493b" stroke="#173b3b" stroke-width="1"/>
      <path d="M890 231 882 347" fill="none" stroke="#edb49a" stroke-width="1.2"/>
      <path d="M800 294 889 240 970 280M819 291 886 251M843 303 885 275M867 315 883 303" fill="none" stroke="#e1a184" stroke-opacity="0.6" stroke-width="0.8"/>
      <path d="M805 319 829 330V358L805 347ZM842 336 867 348V376L842 364Z" fill="#173b3b" stroke="#173b3b" stroke-width="2"/>
      <path d="M809 325 825 333V352L809 344ZM846 342 863 350V370L846 362Z" fill="#b7d6a5"/>
      <path d="M817 329V348M854 346V366" stroke="#173b3b" stroke-width="1.2"/>
      <path d="M899 339 922 325V363L899 377ZM937 315 960 301V329L937 343Z" fill="#173b3b" stroke="#173b3b" stroke-width="2"/>
      <path d="M941 317 956 308V326L941 335Z" fill="#cfe2b9"/>
      <path d="M948 313V331M906 339V370" stroke="#b7d6a5" stroke-width="1"/>
      <path d="M895 380 925 362 932 366 900 385Z" fill="#173b3b" fill-opacity="0.4"/>
      <path d="M955 253V229L967 223 979 229V265L967 272Z" fill="#d9dfc7" stroke="#173b3b" stroke-width="1.2"/>
      <path d="M967 235 979 229M955 229 967 235V272" fill="none" stroke="#173b3b" stroke-width="1"/>
      <path d="M780 389 882 409 1014 365M787 391V395M882 406V412M1012 362V368" fill="none" stroke="#173b3b" stroke-width="0.75" stroke-opacity="0.4"/>
      <rect x="737" y="208" width="314" height="219" fill="url(#hatch)" opacity="0.18"/>
      <g opacity="${fixed(motion * 0.85)}">
        <rect x="737" y="${fixed(scanY - 43)}" width="314" height="43" fill="url(#beam)"/>
        <path d="M737 ${scanY}H1051" stroke="#f7ffdf" stroke-width="1.7"/>
        <path d="M737 ${scanY}H745M1043 ${scanY}H1051" stroke="#173b3b" stroke-width="3"/>
      </g>
    </g>
    <path d="M883 439H905" stroke="#b7d6a5" stroke-width="2" stroke-linecap="round" stroke-opacity="0.5"/>
  </g>

  <!-- A floating floor-plan pane, not a screenshot or invented listing data. -->
  <g transform="translate(0 ${fixed(-motion * 2)}) rotate(4 765 461)">
    <rect x="677" y="421" width="180" height="103" rx="9" fill="#041f22" fill-opacity="0.5" filter="url(#shadow)"/>
    <rect x="670" y="413" width="180" height="103" rx="9" fill="#173b3b" stroke="#b7d6a5" stroke-opacity="0.6"/>
    <rect x="679" y="422" width="162" height="85" rx="4" fill="#b7d6a5" fill-opacity="0.07"/>
    <g fill="none" stroke="#cbdcb4" stroke-width="1.3">
      <path d="M693 437H760V491H693ZM733 437V467H760M693 468H718M733 481V491"/>
      <path d="M718 468V451M733 467A15 15 0 0 1 748 482" stroke-width="0.65" stroke-opacity="0.6"/>
      <path d="M686 432H767M686 497H767M689 429V500M764 429V500" stroke-width="0.5" stroke-opacity="0.35"/>
    </g>
    <path d="M778 438H825M778 448H814M778 483H825M778 491H803" stroke="#b7d6a5" stroke-width="2" stroke-opacity="0.36"/>
    <path d="M779 464H796" stroke="#d58b6f" stroke-width="2"/>
    <circle cx="820" cy="464" r="5" fill="none" stroke="#b7d6a5" stroke-opacity="0.65"/>
  </g>

  <g transform="translate(1031 438) rotate(-8)">
    <circle cy="6" r="52" fill="#051f22" fill-opacity="0.45" filter="url(#shadow)"/>
    <circle r="51" fill="#bb6148" stroke="#d58b6f" stroke-width="1.4"/>
    <g stroke="#f0e9d8" stroke-width="0.8" stroke-opacity="0.5">${sealRim}</g>
    <circle r="38" fill="none" stroke="#f0e9d8" stroke-opacity="0.56"/>
    <circle r="32" fill="none" stroke="#f0e9d8" stroke-opacity="0.18"/>
    <path d="M-17 0-4 13 20-13" fill="none" stroke="#f0e9d8" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" opacity="${fixed(1 - motion * 0.6)}"/>
    <path d="M-17 0-4 13 20-13" fill="none" stroke="#fff8e6" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="54 54" stroke-dashoffset="${fixed(54 * (1 - draw))}" opacity="${motion}"/>
  </g>

  <g fill="none" stroke="#b7d6a5" stroke-width="1" stroke-opacity="0.45">
    <path d="M1108 385H1120M1114 379V391M570 94H580M575 89V99M936 559H946M941 554V564"/>
    <path d="M1121 561H1133M1127 555V567" stroke="#d58b6f"/>
  </g>
  </svg>`;
}

/** Returns resvg's rendered image: width, height, RGBA pixels, and asPng(). */
export function renderFrame(frame = 0) {
  const { Resvg } = require('@resvg/resvg-js');
  return new Resvg(scene(frame), {
    font: { fontFiles: fontPaths, loadSystemFonts: false, defaultFontFamily: 'Manrope' },
  }).render();
}

/** Fixed spatial dither for GIF only; leave the full-color poster pixels untouched. */
export function ditherGifPixels(pixels) {
  const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const dithered = new Uint8ClampedArray(pixels);
  for (let pixel = 0; pixel < WIDTH * HEIGHT; pixel++) {
    const x = pixel % WIDTH;
    const y = Math.floor(pixel / WIDTH);
    const offset = ((bayer[(y & 3) * 4 + (x & 3)] + 0.5) / 16 - 0.5) * 8;
    const channel = pixel * 4;
    dithered[channel] += offset;
    dithered[channel + 1] += offset;
    dithered[channel + 2] += offset;
  }
  return dithered;
}

/** Check GIF container structure, frame dimensions, delays, and infinite loop. */
export function inspectGif(bytes) {
  const data = Buffer.from(bytes);
  assert.equal(data.subarray(0, 6).toString('ascii'), 'GIF89a');
  const width = data.readUInt16LE(6);
  const height = data.readUInt16LE(8);
  let offset = 13 + ((data[10] & 0x80) ? 3 * (2 ** ((data[10] & 7) + 1)) : 0);
  let frames = 0;
  let delay = 0;
  let durationMs = 0;
  let repeat;
  const skipBlocks = () => {
    while (true) {
      assert.ok(offset < data.length, 'Truncated GIF sub-block');
      const length = data[offset++];
      if (!length) break;
      offset += length;
      assert.ok(offset <= data.length, 'Truncated GIF payload');
    }
  };
  while (offset < data.length) {
    const marker = data[offset++];
    if (marker === 0x3b) break;
    if (marker === 0x21) {
      const extension = data[offset++];
      if (extension === 0xf9) {
        assert.equal(data[offset], 4);
        delay = data.readUInt16LE(offset + 2) * 10;
      }
      if (extension === 0xff && data.subarray(offset + 1, offset + 12).toString('ascii') === 'NETSCAPE2.0') {
        repeat = data.readUInt16LE(offset + 14);
      }
      skipBlocks();
    } else if (marker === 0x2c) {
      assert.equal(data.readUInt16LE(offset + 4), width);
      assert.equal(data.readUInt16LE(offset + 6), height);
      const packed = data[offset + 8];
      offset += 9 + ((packed & 0x80) ? 3 * (2 ** ((packed & 7) + 1)) : 0);
      offset++; // LZW minimum code size.
      skipBlocks();
      frames++;
      durationMs += delay;
    } else {
      throw new Error(`Unexpected GIF marker ${marker} at ${offset - 1}`);
    }
  }
  assert.equal(data[data.length - 1], 0x3b, 'Missing GIF trailer');
  return { width, height, frames, durationMs, repeat };
}

export async function generate() {
  const { GIFEncoder, quantize, applyPalette } = require('gifenc');
  const poster = renderFrame(0);
  assert.equal(poster.width, WIDTH);
  assert.equal(poster.height, HEIGHT);
  const png = poster.asPng();
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.equal(png.readUInt32BE(16), WIDTH);
  assert.equal(png.readUInt32BE(20), HEIGHT);

  // Sample the whole motion cycle once. Every frame uses this one color table.
  // An odd stride visits every Bayer phase instead of sampling one matrix column.
  const sampleStride = 17;
  const samples = new Uint8Array(Math.ceil(WIDTH * HEIGHT / sampleStride) * 4 * 5);
  let sampleOffset = 0;
  for (const index of [0, 15, 27, 39, 51]) {
    const pixels = ditherGifPixels(index === 0 ? poster.pixels : renderFrame(index).pixels);
    for (let pixel = 0; pixel < WIDTH * HEIGHT; pixel += sampleStride) {
      samples.set(pixels.subarray(pixel * 4, pixel * 4 + 4), sampleOffset);
      sampleOffset += 4;
    }
  }
  const colors = quantize(samples, 255, { format: 'rgb565' });
  // Index zero is reserved for transparent unchanged pixels, never real artwork.
  const palette = [[0, 0, 0], ...colors];
  const gif = GIFEncoder();
  let previous;
  for (let frame = 0; frame < FRAME_COUNT; frame++) {
    const pixels = ditherGifPixels(frame === 0 ? poster.pixels : renderFrame(frame).pixels);
    const indexed = applyPalette(pixels, colors, 'rgb565');
    const delta = new Uint8Array(indexed.length);
    for (let pixel = 0; pixel < indexed.length; pixel++) {
      const index = ++indexed[pixel];
      delta[pixel] = previous && index === previous[pixel] ? 0 : index;
    }
    gif.writeFrame(delta, WIDTH, HEIGHT, {
      palette: frame === 0 ? palette : undefined,
      delay: FRAME_DELAY_MS, repeat: 0, dispose: 1,
      transparent: frame !== 0, transparentIndex: 0,
    });
    previous = indexed;
  }
  gif.finish();
  const animation = gif.bytes();
  const details = inspectGif(animation);
  assert.deepEqual(details, { width: WIDTH, height: HEIGHT, frames: FRAME_COUNT, durationMs: DURATION_MS, repeat: 0 });
  assert.ok(animation.length < 5_000_000, 'GIF exceeds the hard 5 MB limit');
  const output = resolve(here, '../public/social');
  await mkdir(output, { recursive: true });
  await writeFile(resolve(output, 'screen-estate-v1.png'), png);
  await writeFile(resolve(output, 'screen-estate-v1.gif'), animation);
  console.log(`PNG: ${png.length.toLocaleString('en-US')} bytes; GIF: ${animation.length.toLocaleString('en-US')} bytes`);
  console.log(`${WIDTH}x${HEIGHT}; ${FRAME_COUNT} frames; ${1000 / FRAME_DELAY_MS} fps; ${DURATION_MS / 1000}s; infinite loop`);
  return { pngBytes: png.length, gifBytes: animation.length, ...details };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  generate().catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
}
