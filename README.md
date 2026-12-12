# Merry Shipmas — AI Christmas Card Studio

A single-page, mobile-first festive web application built for the **Merry Shipmas** hackathon.

## Features
- **Offline Greeting Engine**: Generates personalized 2–4 sentence greetings based on recipient relationship detection (`family`, `partner`, `colleague`, `friend`, `general`) and mood (`Warm`, `Funny`, `Formal`, `Romantic`), seamlessly weaving in optional custom notes. Works 100% offline with zero paid APIs, login, database, or payment.
- **3 Live-Switching SVG Card Templates**:
  1. **Classic Red-Green** — Evergreen layered tree, glowing string lights, wrapped gifts, holly corners & cream vellum medallion.
  2. **Snowy Night Blue** — Moonlit winter sky, intricate crystalline snowflakes, snowy pines & cozy glowing cottage.
  3. **Minimal Gold** — Cotton paper, metallic foil hairline frame, minimalist geometric pine & North Star monogram seal.
- **High-Res PNG Export**: Renders the pure-SVG artwork to a `1200×1560` PNG file client-side with zero canvas tainting.
- **Copy Greeting & Instant Share Link**: Copy the formatted greeting text or generate a self-contained `#card=...` URL that restores the exact card artwork, recipient, mood, and greeting for anyone who opens it.
- **Mobile-First & Accessible**: Responsive layout, keyboard focus indicators, reduced-motion support, and inline greeting editing.

## Quick Start

### Option 1: Open Directly (Zero Setup)
Double-click `index.html` in your file explorer (works offline over `file://`).

### Option 2: Run Local Server
```bash
cd merry-shipmas-card
node server.js
```
Then open `http://localhost:4173` in your browser.

## Free 1-Minute Public Deployment (for Hackathon Submission)
- **Netlify Drop**: Drag the `merry-shipmas-card` folder onto [https://app.netlify.com/drop](https://app.netlify.com/drop) for an instant live HTTPS URL.
- **GitHub Pages / Vercel**: Push the `merry-shipmas-card` folder to a static site repo and deploy with zero build step required.

---
*Made for Merry Shipmas*
