# Social Artwork Sources

The artwork is an original vector composition in `../generate-social.mjs`, not an
application screenshot. The original, unchanged mark is embedded directly from
`../../public/logo.svg`. The wordmark follows the site's split-weight lettering
and terracotta full stop. No external images or network services are used during
generation.

## Bundled Font

- Family: Manrope, static TrueType, Regular (400) and Bold (700).
- Files: `manrope-regular.ttf` and `manrope-bold.ttf` (unmodified upstream binaries).
- Regular SHA-256: `d23d6eedf51dd495138aa1a83588027d4a63549cdfcc2fa5e0d8e84e09cf4cb1`.
- Bold SHA-256: `484d10f0683e9e9f588de978f70cd3ad17cb3522bc0ca6efc4491c83429d323c`.
- Source repository: https://github.com/googlefonts/manrope
- Pinned commit: `468c0dbe38efa331b80bfe9448256abe27be44c3`.
- Regular URL: https://raw.githubusercontent.com/googlefonts/manrope/468c0dbe38efa331b80bfe9448256abe27be44c3/fonts/ttf/manrope-regular.ttf
- Bold URL: https://raw.githubusercontent.com/googlefonts/manrope/468c0dbe38efa331b80bfe9448256abe27be44c3/fonts/ttf/manrope-bold.ttf
- License URL: https://raw.githubusercontent.com/googlefonts/manrope/468c0dbe38efa331b80bfe9448256abe27be44c3/OFL.txt
- Copyright 2018 The Manrope Project Authors (https://github.com/googlefonts/manrope).
- License: SIL Open Font License 1.1, reproduced in `OFL.txt`.

The fonts are bundled to make rendering independent of installed system fonts.
Static faces avoid reliance on variable-font axis support in the SVG renderer.
Its license permits bundling and creating artwork; generated images do not need
to be licensed under the OFL. No font modifications or reserved-name changes are
made.

## Reproduction

Run `node scripts/generate-social.mjs` from any working directory, with the
project's pinned `@resvg/resvg-js` 2.6.2 and `gifenc` 1.0.3 installed. The generator
uses only the bundled font, local logo, deterministic vector geometry, and a
single shared GIF palette. It does not use system fonts, randomness, timestamps,
ffmpeg, or network access. Importing the module does not write output files.

Outputs are `public/social/screen-estate-v1.png` and
`public/social/screen-estate-v1.gif`. The PNG is the full-color first frame;
the GIF uses 60 frames at 100 ms each, looping indefinitely. The first and last
frames share a readable hold. Subsequent GIF frames retain unchanged pixels
through transparent deltas with disposal mode 1, using the same palette for the
whole animation to avoid color flicker.

GIF color reduction applies a seedless 4x4 Bayer ordered dither (less than four
8-bit levels in either direction) before palette sampling and RGB565 mapping.
The pattern is anchored to image coordinates and is identical in every frame,
so static pixels remain eligible for transparent-delta compression. Palette
sampling uses a stride of 17 to cover every dither phase. This softens the dark
gradient's quantization bands without modifying the full-color PNG poster.
