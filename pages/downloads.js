// SPDX-License-Identifier: GPL-3.0-or-later
export const access = "admin";
export const methods = ["GET"];
export default async function (req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.send(`<!doctype html><html lang="en"><head><meta charset="utf-8">
 <meta name="viewport" content="width=device-width,initial-scale=1">
 <title>Downloads · Velvet Crumb</title><link rel="icon" href="/mark.svg"><link rel="stylesheet" href="/style.css">
 <style>main{max-width:740px;padding:6vh 20px;margin:auto}header{display:flex;align-items:center;justify-content:space-between;margin-bottom:36px}h2{margin:12px 0 20px}article{display:flex;align-items:center;justify-content:space-between;padding:24px 0;gap:20px;border-top:1px solid var(--hair)}article .btn{flex:none;min-width:160px}p{font-size:16px;margin:10px 0}small{color:var(--ribbon)}#status{min-height:28px;font-weight:700}@media(max-width:560px){article{display:block}.btn{width:100%}}</style>
 </head><body><main><header><a href="/" class="brand"><img src="/mark.svg" alt="">Velvet Crumb</a><a class="link" href="/admin">Manager</a></header>
 <small>Portfolio edition</small><h2>Take the bakery with you</h2>
 <p>These files contain the original 36-item menu and sample checkout. Private orders, subscribers, live edits and business contact settings stay on Hatchable.</p>
 <p id="status" role="status">Preparing downloads…</p>
 <article><div><h3>Client demo</h3><p>Open this single HTML file in a modern browser. All photos and 3D features work offline. WhatsApp needs an internet connection.</p></div><button id="offline" class="btn" disabled>Save HTML</button></article>
 <article><div><h3>GitHub Pages</h3><p>Static demo with a simulated checkout and a read-only admin preview. Ready for the root of the gh-pages branch.</p></div><button id="pages" class="btn outline" disabled>Pages ZIP</button></article>
 <article><div><h3>Full source</h3><p>Storefront, server functions, database schema, tests and build instructions. Includes the GPL license and third-party notices.</p></div><button id="source" class="btn outline" disabled>Source ZIP</button></article>
 </main><script type="module" src="/release/downloads.js"></script></body></html>`);
}
