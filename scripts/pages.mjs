// SPDX-License-Identifier: GPL-3.0-or-later
// Build the portfolio demo from the seed, never the live database.
import {
  readFileSync as read,
  writeFileSync as write,
  mkdirSync,
  readdirSync,
  cpSync,
  rmSync,
} from "node:fs";
const out = "dist/pages/";
rmSync(out, { recursive: true, force: true });
mkdirSync(out + "admin", { recursive: true });
const data = JSON.parse(
  read("seed.sql", "utf8")
    .split("SELECT 1,1,'")[1]
    .split("' WHERE NOT EXISTS")[0]
    .replaceAll("''", "'"),
);
data.shop.whatsapp = "";
for (const file of readdirSync("public")) {
  if (["index.html", "manager.js", "release"].includes(file)) continue;
  cpSync("public/" + file, out + file, { recursive: true });
}
write(out + ".nojekyll", "");
write(
  out + "index.html",
  read("public/index.html", "utf8")
    .replace(
      "<head>",
      `<head>
<meta http-equiv="Content-Security-Policy" content="connect-src 'self'; form-action 'none'; base-uri 'self'">`,
    )
    .replace(
      '<script type="module" src="./app.js">',
      '<script type="module" src="./demo.js">',
    ),
);
write(
  out + "demo.js",
  `// SPDX-License-Identifier: GPL-3.0-or-later
import {quote} from './pricing.js'
const data=${JSON.stringify(data)}
const orders=new Map()
window.bakeryDemo=async function(path,b){
 if(path==='content')return {version:1,data}
 if(path==='subscribe')return {ok:true}
 if(path==='orders'){
   const q=quote(data,b.cart,b.boxes,b.code)
   if(!q.lines.length||b.total!==q.total)throw Error('Please review your bag.')
   let id='VC-DEMO-'+Date.now().toString(36).toUpperCase()
   let order={id,total:q.total,lines:q.lines,status:'Received · demo',version:1}
   orders.set(id,order)
   try{sessionStorage.setItem('velvet.demo.'+id,JSON.stringify(order))}catch{}
   return order
 }
 if(path==='track'){
   let id=b.id.trim().toUpperCase(),record=orders.get(id)
   try{record=record||JSON.parse(sessionStorage.getItem('velvet.demo.'+id))}catch{}
   if(record)return record
   throw Error('Place a sample order in this tab to preview tracking.')
 }
 throw Error('Unavailable in demo mode.')
}
import('./app.js')
`,
);
cpSync("docs/admin.jpg", out + "admin/preview.jpg");
write(
  out + "admin/index.html",
  `<!doctype html><html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="shortcut icon" href="../mark.svg"><title>Manager preview · Velvet Crumb</title><link rel="stylesheet" href="../style.css">
<style>main{padding-block:32px}h2,p{margin-block:24px}img{width:100%;border-radius:22px;border:1px solid var(--hair)}</style></head>
<body><main class="wrap"><a href="../" class="link">← Return to the bakery</a>
<h2>Inside the bakery</h2><p>Here’s a preview of the private store manager. The owner can edit prices, stock, photos, delivery terms and homepage content, and manage orders. Only the full Hatchable site accepts changes.</p>
<img alt="Velvet Crumb manager showing product settings" src="./preview.jpg"></main></body></html>`,
);
console.log("Generated " + data.products.length + " sample products in " + out);
