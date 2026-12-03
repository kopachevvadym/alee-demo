/**
 * Original arcade illustrations. All objects are drawn here as layered SVG,
 * with metallic bevels, jewel gradients, highlights and contact shadows.
 * Each instance owns its paint-server IDs so duplicated lobby cards work.
 */
export interface ArtPalette { primary: string; accent: string }
const defaultPalette: ArtPalette = { primary: "#2ec4b6", accent: "#ffbc49" };
let serial = 0;

type Paint = (name: string) => string;
const star = (x: number, y: number, size: number, color = "#fff4c7") =>
  `<path d="M${x} ${y-size} Q${x+size*.15} ${y-size*.15} ${x+size} ${y} Q${x+size*.15} ${y+size*.15} ${x} ${y+size} Q${x-size*.15} ${y+size*.15} ${x-size} ${y} Q${x-size*.15} ${y-size*.15} ${x} ${y-size}Z" fill="${color}"/>`;

const shine = (x: number, y: number, r: number) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".72"/>`;

function illustration(body: (p: Paint) => string, size = 320, palette = defaultPalette, extra = ""): string {
  const id = `arcade-art-${++serial}`;
  const p: Paint = (name) => `url(#${id}-${name})`;
  const gradient = (name: string, stops: string[], x2 = "25%", y2 = "100%") => `<linearGradient id="${id}-${name}" x1="0%" y1="0%" x2="${x2}" y2="${y2}">${stops.map((c,i)=>`<stop offset="${i/(stops.length-1)}" stop-color="${c}"/>`).join("")}</linearGradient>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 260" width="${size}" height="${Math.round(size*260/320)}" aria-hidden="true" focusable="false">
    <defs>
      ${gradient("gold", ["#fffbd8","#ffde7e","#e99221","#8b4314"])}
      ${gradient("goldSide", ["#d77b23","#713216","#e29a38"])}
      ${gradient("silver", ["#ffffff","#dbe9ff","#7f9bb7","#30445d"])}
      ${gradient("dark", ["#42516f","#18253c","#080e20"])}
      ${gradient("glass", ["#5978a5","#1a3355","#0a132a"])}
      ${gradient("primary", ["#dafff7",palette.primary,"#13666e","#12374a"])}
      ${gradient("accent", ["#fff9c6",palette.accent,"#ad4e2b"])}
      ${gradient("red", ["#ffb1a2","#ff4f58","#a71f55","#581540"])}
      ${gradient("violet", ["#ecd1ff","#ac70fa","#5634bf","#251b62"])}
      ${gradient("blue", ["#c9fbff","#47d4ff","#3067ce","#1e286b"])}
      ${gradient("green", ["#d8ffaf","#5de2a4","#139273","#124f54"])}
      ${gradient("white", ["#ffffff","#f5e8d3","#acb6ca"])}
      <radialGradient id="${id}-aura"><stop stop-color="#fff4c4" stop-opacity=".42"/><stop offset=".48" stop-color="#ffdf9c" stop-opacity=".12"/><stop offset="1" stop-color="#fff4c4" stop-opacity="0"/></radialGradient>
      <radialGradient id="${id}-floor"><stop stop-color="#080a18" stop-opacity=".55"/><stop offset="1" stop-color="#080a18" stop-opacity="0"/></radialGradient>
    </defs>
    <ellipse cx="160" cy="132" rx="147" ry="119" fill="${p("aura")}"/>
    <ellipse cx="160" cy="231" rx="141" ry="22" fill="${p("floor")}"/>
    <g opacity=".16" stroke="#fff8d1" stroke-width="1.5" fill="none">
      <circle cx="160" cy="125" r="107" stroke-dasharray="5 16"/><circle cx="160" cy="125" r="93"/>
      ${Array.from({length:12},(_,i)=>`<path d="M160 18V3" transform="rotate(${i*30} 160 125)"/>`).join("")}
    </g>
    <g stroke-linejoin="round" stroke-linecap="round">${body(p)}</g>
    <g opacity=".92">${star(28,73,7)}${star(281,49,11)}${star(275,173,6)}${star(51,196,5)}${shine(44,38,2)}${shine(299,99,2.5)}</g>
    ${extra}
  </svg>`;
}

function token(p: Paint,x:number,y:number,s=1,rot=0) {
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">
    <ellipse cy="5" rx="25" ry="31" fill="${p("goldSide")}" stroke="#6d3518" stroke-width="2"/>
    <ellipse rx="25" ry="30" fill="${p("gold")}" stroke="#fff1a0" stroke-width="2"/>
    <ellipse rx="18" ry="23" fill="none" stroke="#a45b22" stroke-width="2" stroke-dasharray="3 4"/>
    <path d="M0 -14L12 0 0 14 -12 0Z" fill="#fff5b5" stroke="#b16b26" stroke-width="2"/>
    <path d="M-18 -17Q-8 -27 7 -25" stroke="#fff" stroke-width="3" fill="none" opacity=".76"/>
  </g>`;
}

function gem(p:Paint, x:number,y:number,s=1,paint="blue",rot=0) {
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" stroke="#142146" stroke-width="2.3">
    <path d="M-53 -22L-24 -55H25L53 -22 0 61Z" fill="${p(paint)}"/>
    <path d="M-53 -22L-24 -55 -13 -20Z" fill="#fff" opacity=".5"/>
    <path d="M-24 -55H25L14 -20H-13Z" fill="#fff" opacity=".34"/>
    <path d="M25 -55L53 -22 14 -20Z" fill="#fff" opacity=".13"/>
    <path d="M-53 -22L-13 -20 0 61Z" fill="#182e73" opacity=".32"/>
    <path d="M-13 -20H14L0 61Z" fill="#fff" opacity=".28"/>
    <path d="M14 -20L53 -22 0 61Z" fill="#142146" opacity=".22"/>
    <path d="M-45 -23L-22 -48 16 -48" stroke="#fff" stroke-width="3" fill="none" opacity=".75"/>
  </g>`;
}

/** The same mascot used for both the cover and promotional hero. */
export function robotSvg(size = 320, palette = defaultPalette): string {
  return illustration(p=>`
    <g transform="translate(15 3)">
      <path d="M30 197L283 197 310 226 3 226Z" fill="#162a38" stroke="#577b88" stroke-width="2"/>
      <path d="M12 220H301" stroke="#89d9d4" stroke-width="2" opacity=".55" stroke-dasharray="12 10"/>
      <g transform="translate(223 61) rotate(12)">${token(p,0,0,.65)}${token(p,36,43,.44,38)}</g>
      <g transform="translate(23 38) rotate(-15)">${token(p,0,0,.43)}</g>
      <ellipse cx="142" cy="214" rx="103" ry="15" fill="#060b1d" opacity=".55"/>
      <g stroke="#0a2435" stroke-width="5">
        <path d="M199 49V16" stroke="${p("silver")}" stroke-width="7"/><circle cx="199" cy="14" r="7" fill="${p("accent")}"/>
        <path d="M204 19L237 25 206 40Z" fill="${p("accent")}" stroke-width="2"/>
        <path d="M91 108L119 69 226 75 263 108V179L234 205 91 188Z" fill="${p("primary")}"/>
        <path d="M216 103L263 108V179L232 205V131Z" fill="#165763"/>
        ${[98,151,211].map(x=>`<circle cx="${x}" cy="192" r="24" fill="${p("dark")}"/><circle cx="${x}" cy="192" r="12" fill="${p("silver")}" stroke-width="3"/><circle cx="${x}" cy="192" r="6" fill="#354c66" stroke-width="2"/>`).join("")}
        <path d="M52 100Q53 89 68 89L208 89Q227 89 231 111V178Q225 191 209 195H72Q51 192 48 175Z" fill="${p("primary")}"/>
        <path d="M51 166H230V177Q224 193 209 195H71Q51 191 48 175Z" fill="${p("dark")}"/>
        <path d="M54 159H228V169H54Z" fill="${p("accent")}" stroke-width="2"/>
        <rect x="65" y="104" width="138" height="57" rx="18" fill="${p("dark")}"/>
        <rect x="71" y="110" width="126" height="45" rx="13" fill="${p("glass")}" stroke-width="2"/>
        <path d="M78 119Q100 111 179 114" fill="none" stroke="#bbf7ff" stroke-width="2" opacity=".58"/>
        <rect x="95" y="122" width="16" height="23" rx="8" fill="#ccfff0" stroke="#8affda" stroke-width="2"/>
        <rect x="151" y="122" width="16" height="23" rx="8" fill="#ccfff0" stroke="#8affda" stroke-width="2"/>
        <path d="M122 137Q132 147 142 137" fill="none" stroke="#afffe5" stroke-width="3"/>
        <rect x="213" y="115" width="12" height="31" rx="4" fill="${p("accent")}" stroke-width="2"/>
        <path d="M53 103Q57 91 69 91H136" fill="none" stroke="#fff" opacity=".65" stroke-width="3"/>
        <path d="M77 180H103M177 180H201" stroke="#fbf2ba" stroke-width="6"/>
        <path d="M91 53L120 33 188 47 208 71 176 93 91 75Z" fill="${p("gold")}" stroke-width="3"/>
        <path d="M91 75L176 93V61L91 53Z" fill="${p("accent")}" stroke-width="3"/>
        <path d="M176 61L208 47V71L176 93Z" fill="${p("goldSide")}" stroke-width="3"/>
        <path d="M137 40L162 45 135 67V83L120 80V63Z" fill="#fff3c0" stroke-width="2"/>
        <path d="M100 59L109 57M100 67L111 65" stroke="#8b4314" stroke-width="2"/>
      </g>
    </g>
    ${star(70,84,10)}${star(252,112,8)}
  `,size,palette);
}

/** Bronze-and-gold reward chest; decorative virtual tokens only. */
export function bonusSvg(size=320, palette=defaultPalette): string {
  return illustration(p=>`
    ${token(p,40,146,.75,-22)}${token(p,274,133,.64,22)}${token(p,244,51,.57,-15)}
    ${token(p,71,51,.43,25)}${token(p,110,47,.39,-30)}
    <g stroke="#542846" stroke-width="4">
      <path d="M59 122L91 86 249 93 274 129 245 204 75 199Z" fill="${p("goldSide")}"/>
      <rect x="62" y="119" width="193" height="90" rx="16" fill="${p("red")}"/>
      <rect x="62" y="119" width="193" height="90" rx="16" fill="none" stroke="${p("gold")}" stroke-width="12"/>
      <path d="M61 128V92Q61 51 102 49L223 49Q259 53 260 92V125Z" fill="${p("gold")}"/>
      <path d="M70 112V91Q70 63 103 61H218Q248 65 249 92V112Z" fill="${p("red")}"/>
      <path d="M95 59V119M223 59V119" stroke="${p("gold")}" stroke-width="15"/>
      <path d="M95 133V201M221 133V201" stroke="${p("gold")}" stroke-width="13"/>
      <path d="M63 127H254" stroke="#61284b" stroke-width="8"/>
      <path d="M68 122H251" stroke="#ffe6a2" stroke-width="3"/>
      <rect x="132" y="109" width="54" height="66" rx="11" fill="${p("gold")}" stroke-width="3"/>
      <path d="M159 128L172 141 159 154 146 141Z" fill="#fff0a8" stroke="#9a5b2d" stroke-width="3"/>
      <path d="M75 138H83M102 73H123M190 73H209" stroke="#fff2b5" stroke-width="4"/>
    </g>
    ${token(p,65,214,.73,63)}${token(p,228,220,.8,-49)}${token(p,269,201,.52,20)}
    ${star(93,62,12)}${star(182,113,13)}${star(253,164,7)}
  `,size,palette);
}

function dice(p:Paint,x:number,y:number,s=1,rot=0,paint="green") {
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" stroke="#172b3d" stroke-width="3">
    <path d="M-49 -42L-10 -62 51 -43 65 -11 26 7 -49 -10Z" fill="${p("white")}"/>
    <path d="M26 7L65 -11V48L26 67Z" fill="${p("dark")}"/>
    <rect x="-50" y="-37" width="83" height="100" rx="12" fill="${p(paint)}"/>
    <rect x="-44" y="-31" width="71" height="88" rx="10" fill="none" stroke="#fff" opacity=".4"/>
    ${([[-31,-17],[13,-17],[-9,11],[-31,39],[13,39]] as const).map(([cx,cy])=>`<circle cx="${cx}" cy="${cy}" r="7.4" fill="#153348"/><circle cx="${cx-1}" cy="${cy-2}" r="4.5" fill="#0b1624" stroke="none"/>`).join("")}
    <ellipse cx="44" cy="28" rx="5" ry="7" fill="#ffe3a4" stroke="none"/>
    <ellipse cx="2" cy="-46" rx="8" ry="5" fill="#516b76" stroke="none"/>
  </g>`;
}

function wheel(p:Paint,roulette=false) {
  const colors = roulette?["#ec4c69","#193d39","#262f45","#c62f5c","#262f45","#c62f5c","#262f45","#c62f5c"]:["#e05d8c","#6643ca","#43c7e6","#dca842","#8554d1","#35c59b","#df5270","#4a7acd"];
  const arcs=colors.map((color,i)=>{const a=(i*45-90)*Math.PI/180,b=((i+1)*45-90)*Math.PI/180;return `<path d="M160 121L${160+80*Math.cos(a)} ${121+80*Math.sin(a)}A80 80 0 0 1 ${160+80*Math.cos(b)} ${121+80*Math.sin(b)}Z" fill="${color}" stroke="#ffe3a0" stroke-width="2"/>`;}).join("");
  return `<path d="M105 222L118 179H202L220 222Z" fill="${p("goldSide")}" stroke="#3b2842" stroke-width="4"/>
    <circle cx="160" cy="130" r="105" fill="${p("goldSide")}" stroke="#572a30" stroke-width="4"/>
    <circle cx="160" cy="121" r="100" fill="${p("gold")}" stroke="#fff0ad" stroke-width="3"/>
    <circle cx="160" cy="121" r="87" fill="#1b1c3f" stroke="#9e5e29" stroke-width="4"/>
    ${arcs}
    ${Array.from({length:16},(_,i)=>{const a=i*Math.PI/8;return `<circle cx="${160+94*Math.cos(a)}" cy="${121+94*Math.sin(a)}" r="3.5" fill="#fff4bc"/>`;}).join("")}
    <circle cx="160" cy="121" r="38" fill="${p("goldSide")}"/><circle cx="160" cy="117" r="31" fill="${p("gold")}" stroke="#fff1b9" stroke-width="2"/>
    <circle cx="160" cy="117" r="17" fill="${p("dark")}"/>${star(160,117,12)}
    <path d="M144 13L176 13 160 43Z" fill="${p("gold")}" stroke="#763e1d" stroke-width="3"/>
    ${token(p,64,212,.49,-20)}${token(p,255,215,.58,33)}`;
}

function playingCard(p:Paint,x:number,y:number,rotate:number,value:string,suit:string,red=false) {
  const color=red?"#c93659":"#222c4e";
  return `<g transform="translate(${x} ${y}) rotate(${rotate})">
    <rect x="-47" y="-78" width="95" height="151" rx="11" fill="#493657" stroke="#172139" stroke-width="3" transform="translate(5 6)"/>
    <rect x="-47" y="-78" width="95" height="151" rx="11" fill="${p("white")}" stroke="#f9d476" stroke-width="3"/>
    <rect x="-39" y="-70" width="79" height="135" rx="5" fill="none" stroke="#bd9a59" stroke-width="1.5"/>
    <text x="-32" y="-43" font-family="Georgia,serif" font-size="24" font-weight="bold" fill="${color}">${value}</text>
    <text x="0" y="18" text-anchor="middle" font-size="60" fill="${color}">${suit}</text>
    <text transform="rotate(180)" x="-32" y="-43" font-family="Georgia,serif" font-size="24" font-weight="bold" fill="${color}">${value}</text>
  </g>`;
}

function vault(p:Paint) {
  return `<g stroke="#181c38" stroke-width="4">
  <path d="M48 72L86 38 238 41 276 73 276 194 239 222H48Z" fill="${p("dark")}"/>
  <rect x="48" y="66" width="193" height="151" rx="16" fill="${p("violet")}"/>
  <rect x="60" y="79" width="169" height="125" rx="12" fill="${p("dark")}" stroke="${p("gold")}" stroke-width="5"/>
  <circle cx="145" cy="141" r="53" fill="${p("silver")}"/><circle cx="145" cy="141" r="43" fill="${p("glass")}"/>
  <path d="M145 111V172M115 141H175M124 120L166 162M166 120L124 162" stroke="${p("gold")}" stroke-width="7"/>
  <circle cx="145" cy="141" r="17" fill="${p("gold")}"/>
  <rect x="202" y="106" width="10" height="57" rx="4" fill="${p("gold")}"/>
  ${[78,212].map(x=>[91,191].map(y=>`<circle cx="${x}" cy="${y}" r="4" fill="#dbc5ff" stroke-width="1"/>`).join("")).join("")}
  <path d="M60 71H217" stroke="#f9e1ff" stroke-width="3" opacity=".6"/>
  </g>${gem(p,240,205,.53,"blue",15)}${token(p,56,214,.5,-22)}`;
}

function rocket(p:Paint) {
  return `<g transform="rotate(27 160 127)" stroke="#182448" stroke-width="3">
    <path d="M126 178L116 208 138 196 160 248 182 196 204 208 194 178Z" fill="${p("red")}"/>
    <path d="M144 180L160 224 176 180Z" fill="${p("gold")}"/>
    <path d="M119 114L84 170 120 168 137 148Z" fill="${p("blue")}"/>
    <path d="M201 114L236 170 200 168 183 148Z" fill="${p("blue")}"/>
    <path d="M160 18Q208 55 205 112L192 181H128L115 112Q112 55 160 18Z" fill="${p("white")}"/>
    <path d="M160 18Q181 35 193 63Q160 80 127 63Q138 36 160 18Z" fill="${p("red")}"/>
    <path d="M129 178H191V192H129Z" fill="${p("gold")}"/>
    <circle cx="160" cy="103" r="30" fill="${p("gold")}"/><circle cx="160" cy="103" r="22" fill="${p("glass")}"/>
    <path d="M145 101Q150 86 169 88" stroke="#f8ffff" stroke-width="4" opacity=".8" fill="none"/>
    <path d="M128 79L128 123" stroke="#fff" stroke-width="5" opacity=".8"/>
    <path d="M191 79L190 144" stroke="#62769f" stroke-width="4" opacity=".7"/>
  </g>${star(63,81,12)}${gem(p,242,188,.36,"violet",21)}${token(p,71,184,.48,-30)}`;
}

function fruit(p:Paint) {
  return `<g stroke="#64383a" stroke-width="3">
    <path d="M86 137Q76 67 123 54Q146 91 108 117" fill="${p("green")}"/>
    <path d="M219 125Q224 64 183 49Q163 78 186 105" fill="${p("green")}"/>
    <circle cx="99" cy="147" r="56" fill="${p("accent")}"/>
    <circle cx="99" cy="147" r="48" fill="none" stroke="#ffd891" stroke-width="3"/>
    ${Array.from({length:16},(_,i)=>`<circle cx="${99+37*Math.cos(i*2.4)}" cy="${147+37*Math.sin(i*2.4)}" r="1.7" fill="#a95c20" stroke="none" opacity=".6"/>`).join("")}
    <circle cx="200" cy="143" r="60" fill="${p("gold")}"/>
    <circle cx="200" cy="143" r="50" fill="#fff1bb" stroke-width="2"/>
    ${Array.from({length:8},(_,i)=>`<path d="M200 143L184 102Q197 96 213 100Z" fill="${p("accent")}" stroke="#ffe5a1" transform="rotate(${i*45} 200 143)" stroke-width="2"/>`).join("")}
    <path d="M106 107Q85 108 72 127" stroke="#fff4bd" stroke-width="5" fill="none" opacity=".8"/>
  </g>
  ${gem(p,151,198,.45,"red",-12)}${token(p,260,205,.46,35)}${star(237,93,10)}`;
}

function lantern(p:Paint) {
  return `<g stroke="#301c3d" stroke-width="4">
    <path d="M104 56Q106 20 160 22Q214 20 216 56" fill="none" stroke="${p("gold")}" stroke-width="12"/>
    <path d="M101 59H219L235 89 213 190 193 214H127L107 190 85 89Z" fill="${p("gold")}"/>
    <path d="M105 92H215L198 181H122Z" fill="${p("violet")}" stroke-width="8"/>
    <path d="M128 98H192L185 173H135Z" fill="${p("blue")}" stroke-width="2"/>
    <path d="M160 104L184 138 160 176 136 138Z" fill="#d9faff" opacity=".88" stroke="#fbefba" stroke-width="3"/>
    <path d="M88 88H232M112 184H208M125 205H195" stroke="#ffe4a4" stroke-width="6"/>
    <path d="M105 91L120 185M215 91L200 185" stroke="${p("goldSide")}" stroke-width="7"/>
    <path d="M118 97L129 151" stroke="#fff" opacity=".7" stroke-width="3"/>
  </g>${gem(p,55,208,.48,"violet",-15)}${gem(p,264,203,.53,"blue",18)}${star(204,95,12)}`;
}

function plinko(p:Paint) {
  return `<g stroke="#53264c" stroke-width="4"><path d="M160 19L280 211H40Z" fill="${p("goldSide")}" transform="translate(3 9)"/>
    <path d="M160 19L280 211H40Z" fill="${p("gold")}"/>
    <path d="M160 41L258 198H62Z" fill="${p("dark")}" stroke-width="3"/>
    ${Array.from({length:5},(_,r)=>Array.from({length:r+1},(_,c)=>`<circle cx="${160+(c-r/2)*33}" cy="${64+r*27}" r="5.5" fill="${p("gold")}" stroke="#fff0b2" stroke-width="1.5"/>`).join("")).join("")}
    ${Array.from({length:7},(_,i)=>`<rect x="${76+i*24}" y="180" width="20" height="21" rx="4" fill="${p(i%2?"red":"violet")}" stroke-width="1.2"/>`).join("")}
    <circle cx="181" cy="114" r="15" fill="${p("red")}" stroke="#ffb292" stroke-width="2"/>
    <circle cx="176" cy="109" r="4" fill="#fff" stroke="none"/>
    </g>${token(p,61,218,.52,-16)}${token(p,260,219,.63,23)}`;
}

function starfall(p:Paint) {
  return `<g transform="translate(160 125)" stroke="#5c3177" stroke-width="3.5">
    <path d="M0 -113L29 -36 112 -36 46 16 72 98 0 52 -72 98 -46 16 -112 -36 -29 -36Z" fill="${p("goldSide")}" transform="translate(5 9)"/>
    <path d="M0 -113L29 -36 112 -36 46 16 72 98 0 52 -72 98 -46 16 -112 -36 -29 -36Z" fill="${p("gold")}"/>
    <path d="M0 -113V0L29 -36M112 -36L0 0 46 16M72 98L0 0 0 52M-72 98L0 0 -46 16M-112 -36L0 0 -29 -36" fill="#fff2be" opacity=".63" stroke="none"/>
    <path d="M0 -90L23 -25 89 -25 35 12 55 76 0 38 -55 76 -35 12 -89 -25 -23 -25Z" fill="none" stroke="#fff6bf" stroke-width="3"/>
    <circle r="19" fill="${p("violet")}" stroke="#ffecb6"/>${star(0,0,13)}
    </g>${gem(p,53,205,.47,"violet",-18)}${gem(p,271,206,.42,"red",20)}${star(240,38,11)}`;
}

/** Full-color object illustration for each fictional game in the catalogue. */
export function motifSvg(kind:string, palette=defaultPalette): string {
  const bodies: Record<string,(p:Paint)=>string> = {
    mines:lantern, plinko, rocket, fruit, vault, star:starfall,
    gem:p=>`${gem(p,74,158,.69,"green",-21)}${gem(p,248,162,.75,"violet",18)}${gem(p,160,125,1.5,"blue",-5)}${token(p,96,215,.5,-24)}${token(p,237,222,.57,36)}${star(131,55,13)}`,
    dice:p=>`${dice(p,98,140,.95,-17,"violet")}${dice(p,215,140,1.12,16,"green")}${token(p,156,224,.53,-20)}${star(240,89,12)}`,
    cards:p=>`${playingCard(p,112,118,-28,"A","♠")}${playingCard(p,201,125,20,"K","♥",true)}${token(p,68,203,.68,-22)}${token(p,247,206,.77,38)}${star(203,49,9)}`,
    wheel:p=>wheel(p), roulette:p=>wheel(p,true)
  };
  return illustration(bodies[kind]??starfall,320,palette);
}

/** Two original theme cards with different metals for the white-label hero. */
export function brandKitSvg(palette=defaultPalette): string {
  return illustration(p=>`
    <g transform="translate(110 123) rotate(-14)">
      <rect x="-69" y="-88" width="138" height="176" rx="18" fill="${p("goldSide")}" transform="translate(5 8)"/>
      <rect x="-69" y="-88" width="138" height="176" rx="18" fill="${p("dark")}" stroke="${p("gold")}" stroke-width="4"/>
      <rect x="-56" y="-72" width="112" height="79" rx="12" fill="${p("primary")}"/>
      <path d="M0 -54L22 -31 0 -8 -22 -31Z" fill="#e1fff7" stroke="#27908b" stroke-width="3"/>
      <rect x="-56" y="23" width="70" height="6" rx="3" fill="#a1d3df"/><rect x="-56" y="36" width="98" height="6" rx="3" fill="#567386"/>
      <rect x="-56" y="56" width="112" height="17" rx="6" fill="${p("primary")}"/>
    </g>
    <g transform="translate(218 138) rotate(14)">
      <rect x="-63" y="-88" width="126" height="176" rx="18" fill="${p("goldSide")}" transform="translate(5 8)"/>
      <rect x="-63" y="-88" width="126" height="176" rx="18" fill="${p("dark")}" stroke="${p("gold")}" stroke-width="4"/>
      <rect x="-51" y="-72" width="102" height="79" rx="12" fill="${p("violet")}"/>
      <path d="M5 -57L-18 -26 1 -26 -6 -6 22 -38 4 -38Z" fill="#fff1ba" stroke="#907039" stroke-width="2"/>
      <rect x="-51" y="23" width="62" height="6" rx="3" fill="#cbb7e7"/><rect x="-51" y="36" width="88" height="6" rx="3" fill="#77658f"/>
      <rect x="-51" y="56" width="102" height="17" rx="6" fill="${p("accent")}"/>
    </g>
    ${star(158,26,12)}${star(265,65,12)}
  `,320,palette);
}
