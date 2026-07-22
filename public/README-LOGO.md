# Brand logo files

Drop your logo image(s) here and the site will use them automatically —
no code changes needed.

| File | Used where | Notes |
| --- | --- | --- |
| `public/logo.png` | Navbar (light background) | **Transparent background** PNG/SVG recommended |
| `public/logo-white.png` | Footer & dark sections | White/inverted version, transparent background |

- Recommended height: at least **96px tall** (it's displayed ~48px, so 2× for retina).
- Transparent background is important — a white-boxed logo looks bad on the dark footer.
- SVG also works: name it `logo.png` anyway, or ask to switch the extension.
- Until `logo.png` exists, the site shows a temporary SVG monogram fallback.

To change the displayed size, pass a Tailwind height class:
`<Logo height="h-14" />`.
