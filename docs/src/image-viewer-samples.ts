// Sample pictures for the ImageViewer examples, drawn as SVG data URIs so the
// docs ship no image files.

const HAND = `font-family="Bradley Hand, Segoe Script, cursive" fill="#1c2c6b"`;
const PRINT = `font-family="Helvetica, Arial, sans-serif" fill="#24382f"`;

/** A photo of a paper check on a desk, turned a little. */
export function check(
  number: string,
  day: string,
  words: string,
  amount: string,
  turn = -1.5,
) {
  const waves = Array.from({ length: 14 }, (_, i) => {
    const y = 40 + i * 40;
    return `<path d="M0 ${y}q150 -30 300 0t300 0t300 0t300 0" fill="none" stroke="#c0d6cb" stroke-width="3"/>`;
  }).join("");
  const line = (x: number, y: number, width: number) =>
    `<path d="M${x} ${y}h${width}" stroke="#4d6a5e" stroke-width="2"/>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="620" viewBox="0 0 1200 620">
<rect width="1200" height="620" fill="#70665a"/>
<g transform="rotate(${turn} 600 310) translate(60 60)">
<path d="M8 8h1080v500h-1080z" fill="#4c4339"/>
<path d="M0 0h1080v500h-1080z" fill="#dfe9e3"/>
<svg width="1080" height="500">${waves}</svg>
<text x="40" y="60" font-size="30" font-weight="bold" ${PRINT}>Crédit Lumière</text>
<text x="700" y="60" font-size="24" ${PRINT}>Check no. ${number}</text>
<text x="40" y="136" font-size="18" ${PRINT}>Pay</text>${line(90, 140, 560)}
<text x="100" y="130" font-size="34" ${HAND}>${words}</text>
<text x="700" y="136" font-size="34" font-weight="bold" ${PRINT}>€</text>
<path d="M740 90h280v66h-280z" fill="none" stroke="#4d6a5e" stroke-width="3"/>
<path d="M772 100l-12 46" stroke="#1c2c6b" stroke-width="5"/>
<text x="782" y="140" font-size="46" ${HAND}>${amount}</text>
<text x="40" y="216" font-size="18" ${PRINT}>To</text>${line(90, 220, 560)}
<text x="100" y="210" font-size="34" ${HAND}>Garage Morel</text>
<text x="700" y="250" font-size="18" ${PRINT}>Date</text>${line(760, 254, 260)}
<text x="770" y="246" font-size="30" ${HAND}>${day}</text>
<path d="M700 300h320v130h-320z" fill="none" stroke="#4d6a5e" stroke-width="2"/>
<path d="M740 390c40 -80 60 -80 50 -20s40 -40 60 -30s-10 50 30 20s50 -20 100 -30" fill="none" stroke="#1c2c6b" stroke-width="4"/>
<text x="40" y="470" font-size="26" letter-spacing="6" ${PRINT}>${number} 30004 00812 45</text>
</g></svg>`,
  )}`;
}
