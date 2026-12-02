# Branding

The app icon, favicon and link preview image are drawn from code, so they
can be regenerated if the design changes. Both use a local Chrome install.

```bash
# App icons, splash and favicon -> assets/
node scripts/branding/make-icons.mjs "C:/Program Files/Google/Chrome/Application/chrome.exe" assets

# Link preview image (1200x630) -> public/og-image.png
chrome --headless=new --hide-scrollbars --virtual-time-budget=8000 --window-size=1200,630 --screenshot=public/og-image.png scripts/branding/og-image.html
```

`make-icons.mjs` also writes `apple-touch-icon.png`; move that one to `public/`.
