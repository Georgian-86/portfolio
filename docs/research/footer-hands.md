# Footer hands: source and licence

- **Artwork:** Michelangelo, *The Creation of Adam* (c. 1512), Sistine Chapel. Public domain.
- **Photo used:** `assets/showcase/originals/creation-of-adam.jpg` from
  github.com/vulca-org/vulca-visual-control-sdk (Apache-2.0 repository). It is a faithful 1280×580
  reproduction of the 2D public-domain fresco.
- **What ships:** `public/footer/hands.png`, a 420×80 mask cropped to the two hands (orig. x 196–616,
  y 222–302). Channels: R = light (unsharp-masked luminance; brighter skin → denser light pixels on the
  night footer, so the shadows between fingers stay empty), G = which hand (0 = Adam / left,
  255 = God / right, split at x 289), A = mask (skin-colour threshold + small blobs removed).
- **Rebuild:** `python3 -I scripts/footer-hands-mask.py <creation-of-adam.jpg> public/footer/hands.png`
  (needs Pillow and numpy). `src/hands.js` reads the mask and dithers it into pixels at runtime.
- **Reference:** owner-supplied reel (pixelated "Agents do the work, you keep the touch" hero), used
  as inspiration only; colours, type and composition are this site's own.
