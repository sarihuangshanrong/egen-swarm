// Inline fixed shapes on both local services and the offline signing page.
function face(red: boolean, wing: boolean) {
  const ear = red
    ? '<path fill="#fa5d5a" d="M20 47Q0 57 8 69L2 80Q15 83 17 73L25 76Q29 69 20 47"/><path fill="#ffbd90" d="M14 55 6 67l6-1z"/><path d="M34 29Q29 10 19 14" stroke="#ff7564" fill="none" stroke-width="4"/><circle cx="18" cy="14" r="5" fill="#ffa787"/>'
    : wing ? '<path fill="#8673ea" d="M26 49 3 31Q6 61 25 64Z"/><path fill="#d7cdff" d="M25 49Q11 49 1 23Q15 33 25 33ZM25 55Q13 56 8 45L25 50Z"/>'
    : '<path fill="currentColor" d="M24 54V14L42 30Z"/><circle cx="18" cy="56" r="9" fill="currentColor"/>';
  return  '<svg aria-hidden="true" viewBox="0 0 100 100">' + ear + '<g transform="translate(100 0) scale(-1 1)">' + ear
    + '</g><path fill="currentColor" d="M28 87Q30 69 50 69Q70 69 72 87L51 94Z"/>'
    + '<path fill="#101729" opacity=".5" d="M36 80H64L50 91Z"/><path fill="currentColor" d="M17 54Q17 23 50 21Q83 23 83 54Q86 78 50 80Q14 78 17 54Z"/>'
    + '<path fill="white" opacity=".34" d="M22 45Q27 21 57 23Q40 26 33 41Z"/>'
    + '<path fill="#081321" stroke="#333751" stroke-width="2" d="M24 54Q24 39 50 40Q76 39 76 54Q78 70 50 71Q22 70 24 54"/>'
    + '<path fill="#345275" opacity=".55" d="M30 55Q30 42 59 44Z"/><path d="M39 52v8m22-8v8" stroke="#b5ffff" stroke-width="6" stroke-linecap="round"/>'
    + (wing ? '<path fill="#fff5cb" d="M50 10 58 26 50 38 42 26Z"/><path fill="#ffd286" d="M50 10v28l8-12Z"/>' : "") + '</svg>';
}

export function portraits(html: string) {
  return html.replace("<!-- portraits -->", () => [
    ["openclaw", face(true, false)], ["hermes", face(false, true)], ["member", face(false, false)],
  ].map(([id, svg]) => '<template id="face-' + id + '">' + svg + '</template>').join(""));
}
