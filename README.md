# Velvet Crumb

**[Visit the live demo ↗](https://claritisoftek.github.io/velvet-crumb/)** · [Admin preview](https://claritisoftek.github.io/velvet-crumb/admin/) · [3D box](docs/box.jpg) · [Mobile](docs/mobile.jpg)

Try building a box, checking out with sample details and tracking a demo order in the same tab. GitHub Pages runs this preview in your browser. The [Hatchable store](https://velvet-crumb.hatchable.site) and its [private manager](https://velvet-crumb.hatchable.site/admin) handle live orders and catalog changes.

A bakery for Pakistan with a layered cookie carousel, a six-cookie gift box that you can turn and open, and server-validated cash-on-delivery orders. Explore 36 bakes priced in PKR. Save a box as a printable SVG, build a WhatsApp message from the bag, or follow an order with its receipt number and checkout email.

![Velvet Crumb storefront](docs/preview.jpg)

## Local development

Use Node.js 24 and npm.

```sh
npm ci
npm run release
npm test
npm run dev
```

Open [the local shop](http://127.0.0.1:5173/), [the local manager](http://127.0.0.1:5173/admin) or [downloads](http://127.0.0.1:5173/downloads). The development server simulates the owner on loopback. Keep it private. Local PGlite data and uploaded files reset on restart.

## Portfolio demo

Run `npm run pages` to generate `dist/pages/` from the sample catalog. Publish the folder contents including `.nojekyll` at the root of a GitHub Pages branch. Paths support project subdirectories. Sample checkout uses preset details and stores the receipt in the current tab. The demo can open a WhatsApp draft with a recipient picker. The manager preview is a screenshot.

`npm run build` bundles the Three.js scene. `npm run release` rebuilds it, generates Pages, and prepares the owner's downloads page with the source ZIP, Pages ZIP and self-contained HTML demo. Regenerate after source changes. Exports use the initial seed and exclude private store records.

## Full store

Deploy the generated `public/` folder along with `api/`, `pages/`, `lib/`, `migrations/` and `seed.sql` to Hatchable. The runtime supplies PostgreSQL, file storage and role checks. The migrations run once, and the seed initializes the first install. Store owners sign in with Hatchable for `/admin` and `/downloads`. Only the owner can make the storefront public in the project settings.

- In **Store & delivery**, set a business WhatsApp number such as a country code followed by a national number without the leading zero or spaces. The number becomes visible to shoppers. Leave it empty for the WhatsApp recipient picker. Drafts require the shopper to press Send and the bakery to confirm manually. They do not reserve stock.
- Review the sample catalog, brand, allergy guidance, fees, policies, contact details and quantities before accepting customer orders. The starter promotion is VELVET10. The six-cookie discount applies before the code, and the delivery threshold uses the subtotal before both discounts.
- Choose a product photo by tile number or upload JPEG, PNG or WebP files up to 5 MB. Product numbers are one-based. Archive unavailable products to preserve historical order references.
- The backend recalculates totals and checks the catalog version before a conditional database update. A cancellation restores stock once. Order tracking requires the order number and matching email. Subscribers are stored for the owner. No payment or marketing service is connected.
- The public catalog includes promotion settings. Use it for public offers only. Test delivery and review personal-data retention and privacy requirements before launch.

## Credits and license

The code is released under [GPL-3.0-or-later](LICENSE). Velvet Crumb adapts the supplied Crumbly cookie imagery, carousel gestures, box state and keepsake card. Supplemental bakery photos are AI-generated illustrations. Replace sample imagery with approved product photography before trading.

Three.js and fflate use the MIT license. See [Three.js](public/three-license.txt) and [fflate](https://github.com/101arrowz/fflate/blob/master/LICENSE). Fraunces, DM Sans and Caveat are distributed with their SIL Open Font License files in [public/fonts](public/fonts).
