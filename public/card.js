const escapeText = (s) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

// An offline, printable keepsake. Draw the cookies directly so the file has no dependencies.
export function mixCard(mix, brand) {
  const flavors = [...new Set(mix)];
  const rows = flavors.filter((flavor) => mix.includes(flavor));
  const cookies = mix
    .map(
      ({ color }, i) => `
    <g transform="translate(${100 + 104 * i} 241) rotate(${i * 37})">
      <circle r="42" fill="${color}" stroke="#391b12" stroke-width="4"/>
      <circle cx="-20" cy="-14" r="7"/><circle cx="10" cy="-25" r="5"/>
      <circle cx="4" cy="4" r="9"/><circle cx="26" cy="10" r="5"/>
      <circle cx="-16" cy="20" r="6"/>
    </g>`,
    )
    .join("");
  const lines = rows
    .map(
      (flavor, i) => `
    <g transform="translate(0 ${370 + i * 77})">
      <text x="65">${escapeText(flavor.name)}</text>
      <text x="655" text-anchor="end">× ${mix.filter((item) => item === flavor).length}</text>
      <path d="M65 23H655" stroke="#391b12" stroke-dasharray="5 7" stroke-width="2"/>
    </g>`,
    )
    .join("");
  const height = 417 + rows.length * 77;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="${height}" viewBox="0 0 720 ${height}" fill="#391b12">
    <title>My cookie box</title>
    <rect width="100%" height="100%" fill="#f5a6b6"/>
    <rect x="20" y="20" width="680" height="${height - 40}" rx="34" stroke="#391b12" stroke-width="4" fill="#fff5df"/>
    <text x="360" y="109" text-anchor="middle" font-family="Georgia,serif" font-size="64" font-weight="bold">${escapeText(brand)}</text>
    <text x="360" y="157" text-anchor="middle" font-family="Arial,sans-serif" font-weight="bold" font-size="19" letter-spacing="4">MY BOX OF SIX</text>
    ${cookies}
    <g font-family="Arial,sans-serif" font-weight="bold" font-size="32">${lines}</g>
  </svg>`;
}
