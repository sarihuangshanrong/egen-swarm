// A self-contained illustration. No map tiles or real locations.
export function nightMarket() {
  const repeat = (n: number, draw: (i: number) => string) => Array.from({ length: n }, (_, i) => draw(i)).join("");
  const skyline = (count: number, color: string, offset: number) => repeat(count, i => {
    const w = 1160 / count, h = 26 + (i * 59 + offset) % 97, y = 200 - h;
    return `<g transform="translate(${Math.floor(w*i)} ${y})">
      <rect width="${w+1}" height="${h}" fill="${color}"/>
      <path d="M4 0v-9h${w/3}v9" fill="${color}"/>
      ${repeat(Math.floor(h/10)*3,j=> (i+j*11)%7<3 ? "" : `<rect x="${4+j%3*(w/3)}" y="${5+Math.floor(j/3)*10}" width="4" height="3" fill="${j%4?"#99cefc":"#ffda92"}" opacity=".${(i+j)%5+2}"/>`)}
    </g>`;
  });
  const bloom = (x:number,y:number,r:number,color:string) =>
    `<g transform="translate(${x} ${y})">${repeat(5,i=>`<circle cy="-${r}" r="${r*.83}" transform="rotate(${i*72})" fill="${color}"/>`)}<circle r="${r*.65}" fill="#ffe2a5"/></g>`;
  const pot = (x:number,y:number) => `<g transform="translate(${x} ${y})">
    <path d="M-4 0l-7-23M4 0l9-18M0 0v-28" stroke="#82ddbd" stroke-width="3"/>
    ${bloom(-12,-24,4,"#ff81b4")}${bloom(11,-18,4,"#ffbc84")}${bloom(1,-30,5,"#ffe0cb")}
    <path d="M-13-9h26L9 8H-9Z" fill="#a6577e" stroke="#ff95a7"/></g>`;
  return `<svg viewBox="0 0 1140 290" class="scene" role="img" aria-labelledby="artTitle" xmlns="http://www.w3.org/2000/svg">
  <title id="artTitle"></title>
  <defs>
    <linearGradient id="night" x2="0" y2="1"><stop stop-color="#111832"/><stop offset=".42" stop-color="#423b7d"/><stop offset=".75" stop-color="#eb869e"/><stop offset="1" stop-color="#655384"/></linearGradient>
    <linearGradient id="road" x2="0" y2="1"><stop stop-color="#262753"/><stop offset="1" stop-color="#10182c"/></linearGradient>
    <linearGradient id="pane" x2="0" y2="1"><stop stop-color="#a8547a"/><stop offset="1" stop-color="#ffbe93"/></linearGradient>
    <radialGradient id="halo"><stop stop-color="#8e7dff" stop-opacity=".6"/><stop offset="1" stop-color="#7d65ec" stop-opacity="0"/></radialGradient>
    <filter id="light" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="4" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  </defs>
  <rect width="1140" height="240" fill="url(#night)"/>
  <circle cx="738" cy="62" r="155" fill="url(#halo)"/>
  ${repeat(80,i=>`<circle cx="${i*173%1140}" cy="${i*43%116}" r="${i%8===0?1.6:.67}" fill="#fff" opacity=".${i%6+3}"/>`)}
  <path d="M747 25a24 24 0 1 0 16 37 26 26 0 0 1-16-37" fill="#fff6c9" filter="url(#light)"/>
  <path d="m384 42-46 17m508 8-34 14M90 50l-40 15" stroke="#e9ebff" opacity=".45"/>
  ${skyline(34,"#474979",3)}
  ${skyline(23,"#292d5b",21)}
  <path d="M0 201h1140v89H0z" fill="url(#road)"/>
  <path d="M0 199h1140M0 206h1140M0 249h1140" stroke="#868ee7" opacity=".36"/>
  ${repeat(36,i=>`<path d="M${i*34} 208h${13+i%18}m-12 5h16" stroke="${i%4?"#c2acff":"#ffafaa"}" opacity=".38"/>`)}
  <g fill="#151b3c" stroke="#5c669c" stroke-width="2"><path d="M0 222h1140v15H0z"/>
  ${repeat(42,i=>`<path d="M${i*28} 222v15"/>`)}</g>
  ${[60,355,777,1076].map(x=>`<path d="M${x} 236V145q0-10 10-10h10" fill="none" stroke="#1b2241" stroke-width="5"/>
    <rect x="${x+6}" y="133" width="18" height="5" rx="2" fill="#ffdea3" filter="url(#light)"/>`).join("")}
  <g transform="translate(194 0)">
    <path d="M-97 239V129L0 71l97 58v110Z" fill="#271f43" stroke="#ef86b3" stroke-width="3"/>
    <path d="M-106 130L0 67l106 63" stroke="#ff9dba" stroke-width="4" fill="none" filter="url(#light)"/>
    ${bloom(0,99,10,"#ff9fbe")}
    <rect x="-84" y="140" width="168" height="87" rx="4" fill="url(#pane)"/>
    <path d="M-70 140v89m32-89v86m80-86v86m28-86v86M-84 183H84" stroke="#663960" stroke-width="4"/>
    <path d="M-22 240v-86h44v86" fill="#54375d" stroke="#241c3f" stroke-width="4"/>
    <path d="M-14 166h28v37h-28Z" fill="#ffbb89"/>
    ${repeat(12,i=>`<path transform="translate(${i*17-102} 126)" d="M5 0h16l-4 22a8.6 8.6 0 0 1-17 0Z" fill="${i%2?"#bf558a":"#ffb4b8"}"/>`)}
    ${[-93,-60,-34,35,67,95].map((x,i)=>pot(x,i%2?230:223)).join("")}
  </g>
  <g transform="translate(946 0)">
    <path d="M-101 239V108h27V84h30V63h88v21h30v24h27v131Z" fill="#332656" stroke="#b899ff" stroke-width="3"/>
    <path d="M-87 115v112m23-123v122m129-122v122m21-111v112" stroke="#ca97ff" stroke-width="5" filter="url(#light)"/>
    <path d="M-46 232V102h92v130Z" fill="#a35e9c"/>
    <path d="M-38 236v-64h76v64" fill="url(#pane)" stroke="#48285d" stroke-width="6"/>
    <path d="M0 173v64M-40 193h80" stroke="#48285d" stroke-width="5"/>
    <rect x="-110" y="116" width="220" height="48" rx="9" fill="#342253" stroke="#ffc792" stroke-width="3"/>
    ${repeat(14,i=>`<circle cx="${-96+i*15}" cy="123" r="2" fill="#ffe7c5"/><circle cx="${-96+i*15}" cy="157" r="2" fill="#ffe7c5"/>`)}
    <text x="0" y="148" id="show" font-size="24" text-anchor="middle" font-weight="700" letter-spacing="3" fill="#ffe8ce"></text>
    <path d="m0 67 7 14 16 2-12 11 4 16-15-8-15 8 4-16-12-11 16-2Z" fill="#ffe3b1" filter="url(#light)"/>
    <path d="M-112 237h224" stroke="#d390f1" stroke-width="5"/>
  </g>
  <g id="tripRoute" fill="none" stroke-linecap="round">
    <path id="path" d="M194 257H946" stroke="#71f5dd" stroke-width="3"/>
    <path id="pulse" d="M194 257H946" stroke="#edfffe" stroke-width="5" stroke-dasharray="40 1060"/>
    ${[194,570,946].map(x=>`<circle cx="${x}" cy="257" r="6" fill="#0e203b" stroke="#7dfbdd" stroke-width="4"/>`).join("")}
  </g>
  <g transform="translate(565 185)" stroke-linejoin="round" stroke-linecap="round">
    <circle r="112" fill="url(#halo)"/>
    <g fill="#111c33" stroke="#87ffe2" stroke-width="4" filter="url(#light)">
      <circle cx="-44" cy="27" r="28"/><circle cx="50" cy="27" r="28"/></g>
    <path d="M-44 27h47L-16-17zm47 0 29-40h-46m64 40L25-32h17" fill="none" stroke="#79ead0" stroke-width="5"/>
    <path d="M-28-16h20" stroke="#131b34" stroke-width="8"/>
    <path d="m-18-15 22 12-13 30m-4-42L13-5l9 27" stroke="#121c36" fill="none" stroke-width="13"/>
    <path d="m-17-21 12-32 10-6 12 8-12 37Z" fill="#80f6cf" stroke="#174352" stroke-width="5"/>
    <path d="m7-48 11 15 19 2" fill="none" stroke-width="9" stroke="#59bfc1"/>
    <rect x="-31" y="-60" width="21" height="32" rx="6" transform="rotate(15 -31 -60)" fill="#273658" stroke="#a1b5ff" stroke-width="3"/>
    <circle cx="13" cy="-70" r="14" fill="#ffbf9e"/><path d="M-3-64q-6-27 17-24 13 0 18 15H14L5-62Z" fill="#17213d" stroke="#8bffdb" stroke-width="3"/>
    <path d="M46-26h32l-7 19H50Z" fill="#243956" stroke="#97d5de" stroke-width="3"/>
  </g>
</svg>`;
}
