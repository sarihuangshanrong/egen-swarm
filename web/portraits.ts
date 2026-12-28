// One set of paint servers per document, including the standalone signing page.
// Reusing a template for multiple memberships must never duplicate SVG ids.
const paints = `<svg width="0" height="0" aria-hidden="true" class="paints"><defs>
  <linearGradient id="glass" x2=".15" y2="1">
    <stop stop-color="#35506c"/><stop offset=".42" stop-color="#0a142b"/>
    <stop offset=".84" stop-color="#02091b"/><stop offset="1" stop-color="#16374e"/>
  </linearGradient>
  <linearGradient id="feather" x2=".65" y2="1">
    <stop stop-color="white"/><stop offset=".43" stop-color="#dddfff"/><stop offset="1" stop-color="#7c71ff"/>
  </linearGradient>
  <linearGradient id="gold" x2=".25" y2="1">
    <stop stop-color="#fff7bf"/><stop offset=".5" stop-color="#ffcb68"/><stop offset="1" stop-color="#d58228"/>
  </linearGradient>
  <radialGradient id="coral" cx=".32" cy=".15" r=".86">
    <stop stop-color="#ffe1c4"/><stop offset=".28" stop-color="#ff806b"/><stop offset=".66" stop-color="#ed3541"/>
    <stop offset=".9" stop-color="#94102e"/><stop offset="1" stop-color="#ff7059"/>
  </radialGradient>
  <radialGradient id="violet" cx=".32" cy=".15" r=".88">
    <stop stop-color="#fff"/><stop offset=".25" stop-color="#dac7ff"/><stop offset=".7" stop-color="#8664ee"/>
    <stop offset=".91" stop-color="#422281"/><stop offset="1" stop-color="#a189ff"/>
  </radialGradient>
</defs></svg>`;

function face(kind: string) {
  const red = kind === "openclaw", wing = kind === "hermes";
  const shell = red ? "url(#coral)" : wing ? "url(#violet)" : "currentColor";
  const trim = red ? "#ffad92" : wing ? "#e3daff" : "#c4ffff";
  const pair = (part: string) => part + '<g transform="translate(120 0) scale(-1 1)">' + part + '</g>';
  const side = red
    ? `<path d="M47 26Q44 6 27 10" fill="none" stroke="#ff877b" stroke-width="3"/>
       <circle cx="26" cy="10" r="5" fill="${shell}"/>
       <path d="M28 72Q11 78 6 64Q-3 43 12 37L13 51L22 40Q31 47 23 60L34 65Z" fill="${shell}" stroke="#ff967a"/>
       <path d="M8 56Q4 49 10 44" stroke="#fff6dc" stroke-width="2" fill="none"/>`
    : wing ? `<path d="M33 69Q13 67 8 50L19 53Q6 44 4 33L17 41Q4 27 3 15Q14 29 32 32Z" fill="url(#feather)" stroke="#f5f3ff"/>
      <path d="M10 31Q22 42 31 40L30 46ZM15 46L29 51L29 55Z" fill="#8077de"/>`
    : `<path fill="${shell}" d="M28 53L23 9L49 30Z"/><circle cx="23" cy="55" r="12" fill="${shell}"/>`;
  return `<svg aria-hidden="true" viewBox="0 0 120 110">
    ${pair(side)}
    <path fill="${shell}" d="M36 85Q34 72 60 71T84 85Q82 104 60 105Q38 104 36 85Z"/>
    <path fill="#09162f" d="M39 80H81L69 94L60 97L51 94Z"/>
    <path fill="#90fffa" d="M50 87L60 91L70 87L60 95Z"/>
    ${pair(`<path fill="${shell}" d="M38 79Q20 70 22 92Q31 101 38 79Z"/>`)}
    <path fill="${shell}" stroke="${trim}" stroke-width="1.2" d="M20 54C20 29 36 17 60 17S100 29 100 54Q102 84 60 83Q18 84 20 54Z"/>
    <path d="M30 37Q39 19 66 21Q43 23 30 37Z" fill="white" opacity=".8"/>
    <path d="M27 56Q27 36 60 38Q93 36 93 56Q95 77 60 76Q25 77 27 56Z" fill="url(#glass)" stroke="#101831" stroke-width="2.5"/>
    <path d="M30 54Q31 38 73 41Q42 42 30 54Z" fill="white" opacity=".7"/>
    <g class="gaze">${pair(`<path d="M47 53V62" stroke="#25ebff" stroke-width="12" stroke-linecap="round" opacity=".18"/>
      <path d="M47 52V62" stroke="#91ffff" stroke-width="7.5" stroke-linecap="round"/>
      <path d="M46 52V57" stroke="white" stroke-width="3" stroke-linecap="round"/>`)}</g>
    ${wing ? '<path fill="url(#gold)" d="M60 4L72 24L60 42L48 24Z"/><path fill="#fff3b9" d="M60 4V29L48 24Z"/>' : ""}
  </svg>`;
}

export function portraits(html: string) {
  return html.replace("<!-- portraits -->", () => paints + ["openclaw", "hermes", "member"]
    .map(id => '<template id="face-' + id + '">' + face(id) + '</template>').join(""));
}
