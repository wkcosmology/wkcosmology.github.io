// Works out the cosmic web on the Collaboration page for common window shapes, so that the page opens at once.
// Run it from the website folder after you add papers:   node scripts/collaboration_layout.mjs
// It reads about/publication.toml and js/collaboration.js and writes about/collaboration_layout.txt.
// It needs nothing installed. If you forget it, the page still works, only a little slower.
import { readFileSync, writeFileSync } from "node:fs";
const root = new URL("../", import.meta.url), read = (p) => readFileSync(new URL(p, root), "utf8");

// width of each letter in Patrick Hand, for a font size of 1
const LETTER = {" ":0.23,"!":0.247,"\"":0.303,"#":0.457,"$":0.507,"%":0.643,"&":0.53,"'":0.164,"(":0.334,")":0.364,"*":0.404,"+":0.48,",":0.202,"-":0.404,".":0.214,"/":0.423,"0":0.448,"1":0.363,"2":0.468,"3":0.448,"4":0.375,"5":0.423,"6":0.399,"7":0.495,"8":0.433,"9":0.367,":":0.232,";":0.232,"<":0.396,"=":0.572,">":0.4,"?":0.368,"@":0.55,"A":0.488,"B":0.507,"C":0.548,"D":0.475,"E":0.442,"F":0.375,"G":0.48,"H":0.468,"I":0.235,"J":0.37,"K":0.523,"L":0.372,"M":0.595,"N":0.532,"O":0.556,"P":0.481,"Q":0.655,"R":0.454,"S":0.459,"T":0.468,"U":0.55,"V":0.562,"W":0.616,"X":0.601,"Y":0.442,"Z":0.507,"[":0.303,"\\":0.42,"]":0.296,"^":0.37,"_":0.571,"`":0.22,"a":0.392,"b":0.412,"c":0.388,"d":0.39,"e":0.398,"f":0.359,"g":0.445,"h":0.42,"i":0.224,"j":0.235,"k":0.415,"l":0.266,"m":0.68,"n":0.452,"o":0.403,"p":0.428,"q":0.463,"r":0.385,"s":0.385,"t":0.344,"u":0.4,"v":0.4,"w":0.463,"x":0.448,"y":0.423,"z":0.428,"{":0.339,"|":0.176,"}":0.328,"~":0.529," ":0.23,"¡":0.214,"¢":0.424,"£":0.55,"¤":0.692,"¥":0.464,"¦":0.17,"§":0.384,"¨":0.404,"©":0.759,"ª":0.289,"«":0.478,"¬":0.484,"­":0.404,"®":0.76,"¯":0.4,"°":0.232,"±":0.475,"²":0.23,"³":0.22,"´":0.247,"¶":0.5,"·":0.2,"¸":0.4,"¹":0.2,"º":0.299,"»":0.508,"¼":0.535,"½":0.586,"¾":0.536,"¿":0.375,"À":0.488,"Á":0.488,"Â":0.488,"Ã":0.488,"Ä":0.488,"Å":0.488,"Æ":0.661,"Ç":0.548,"È":0.442,"É":0.442,"Ê":0.442,"Ë":0.442,"Ì":0.235,"Í":0.235,"Î":0.235,"Ï":0.235,"Ð":0.589,"Ñ":0.532,"Ò":0.556,"Ó":0.556,"Ô":0.556,"Õ":0.556,"Ö":0.556,"×":0.49,"Ø":0.568,"Ù":0.55,"Ú":0.55,"Û":0.55,"Ü":0.55,"Ý":0.442,"Þ":0.492,"ß":0.529,"à":0.392,"á":0.392,"â":0.392,"ã":0.392,"ä":0.392,"å":0.392,"æ":0.682,"ç":0.388,"è":0.398,"é":0.398,"ê":0.398,"ë":0.398,"ì":0.224,"í":0.224,"î":0.224,"ï":0.224,"ð":0.463,"ñ":0.452,"ò":0.403,"ó":0.403,"ô":0.403,"õ":0.403,"ö":0.403,"÷":0.519,"ø":0.42,"ù":0.4,"ú":0.4,"û":0.4,"ü":0.4,"ý":0.423,"þ":0.454,"ÿ":0.423,"Ā":0.488,"ā":0.392,"Ă":0.488,"ă":0.392,"Ą":0.488,"ą":0.392,"Ć":0.548,"ć":0.388,"Ĉ":0.548,"ĉ":0.388,"Ċ":0.548,"ċ":0.388,"Č":0.548,"č":0.388,"Ď":0.475,"ď":0.55,"Đ":0.55,"đ":0.45,"Ē":0.442,"ē":0.398,"Ĕ":0.442,"ĕ":0.398,"Ė":0.442,"ė":0.398,"Ę":0.442,"ę":0.398,"Ě":0.442,"ě":0.398,"Ĝ":0.48,"ĝ":0.445,"Ğ":0.48,"ğ":0.445,"Ġ":0.48,"ġ":0.445,"Ģ":0.48,"ģ":0.445,"Ĥ":0.468,"ĥ":0.42,"Ħ":0.5,"ħ":0.45,"Ĩ":0.235,"ĩ":0.224,"Ī":0.235,"ī":0.224,"Ĭ":0.235,"ĭ":0.224,"Į":0.235,"į":0.224,"İ":0.235,"ı":0.224,"Ĳ":0.605,"ĳ":0.459,"Ĵ":0.37,"ĵ":0.235,"Ķ":0.523,"ķ":0.415,"ĸ":0.506,"Ĺ":0.372,"ĺ":0.266,"Ļ":0.372,"ļ":0.266,"Ľ":0.372,"ľ":0.35,"Ŀ":0.372,"ŀ":0.35,"Ł":0.45,"ł":0.38,"Ń":0.532,"ń":0.452,"Ņ":0.532,"ņ":0.452,"Ň":0.532,"ň":0.452,"ŉ":0.452,"Ŋ":0.532,"ŋ":0.451,"Ō":0.556,"ō":0.403,"Ŏ":0.556,"ŏ":0.403,"Ő":0.556,"ő":0.403,"Œ":0.775,"œ":0.687,"Ŕ":0.454,"ŕ":0.385,"Ŗ":0.454,"ŗ":0.385,"Ř":0.454,"ř":0.385,"Ś":0.459,"ś":0.385,"Ŝ":0.459,"ŝ":0.385,"Ş":0.459,"ş":0.385,"Š":0.459,"š":0.385,"Ţ":0.468,"ţ":0.344,"Ť":0.468,"ť":0.344,"Ŧ":0.468,"ŧ":0.344,"Ũ":0.55,"ũ":0.4,"Ū":0.55,"ū":0.4,"Ŭ":0.55,"ŭ":0.4,"Ů":0.55,"ů":0.4,"Ű":0.55,"ű":0.4,"Ų":0.55,"ų":0.4,"Ŵ":0.616,"ŵ":0.463,"Ŷ":0.442,"ŷ":0.423,"Ÿ":0.442,"Ź":0.507,"ź":0.428,"Ż":0.507,"ż":0.428,"Ž":0.507,"ž":0.428};
const width = (t, size) => [...t].reduce((a, c) => a + (LETTER[c] ?? .5), 0) * size;

// window widths, and heights of the drawing (window height minus the menu, buttons and margin), 12% apart
const steps = (a, b) => { const o = []; for (let v = a; v <= b; v *= 1.12) o.push(Math.floor(v)); return o; };
const SHAPES = [];
for (const w of steps(700, 2600)) for (const h of steps(440, 1250)) if (w / h > (w < 1000 ? .65 : 1.35) && w / h < 2.8) SHAPES.push([w, h]);
for (const w of [355, 390, 428]) for (const h of steps(440, 760)) SHAPES.push([w, h]);

const pen = { font: "", measureText(t) { return { width: width(t, parseFloat(this.font)) }; } };
const element = { getContext: () => pen, querySelector: () => element, querySelectorAll: () => [], dataset: {} };
let error = null;
const world = {}, doc = { querySelector: () => element, createElement: () => element }, log = { ...console, error: (...a) => { error = a; } };
const get = async (u) => ({ ok: u.includes("publication.toml"), text: async () => (u.includes("publication.toml") ? read("about/publication.toml") : "") });
world.KW_LAYOUT = ({ P, plan, stamp, C64 }) => {
    const code = (v) => { const n = Math.max(0, Math.min(4095, Math.round(v * 4095))); return C64[n >> 6] + C64[n & 63]; };
    const lines = SHAPES.map(([w, h]) => { world.kwReset(); plan(w, h); return `${w} ${h} ` + P.map((p) => code(p.x / w) + code(p.y / h)).join(""); });
    writeFileSync(new URL("about/collaboration_layout.txt", root), [stamp(), ...lines].join("\n") + "\n");
    console.log(`about/collaboration_layout.txt: ${lines.length} window shapes, ${P.length} people`);
};
let page = read("js/collaboration.js"); const seed = "let seed = 7;";
if (!page.includes(seed) || !page.includes("window.KW_LAYOUT")) { console.error("js/collaboration.js is not the version this script expects."); process.exit(1); }
page = page.replace(seed, seed + " window.kwReset = () => { seed = 7; };").replace("(async function", "return (async function");
await new Function("window", "document", "fetch", "console", read("js/publication.js") + "\n" + page)(world, doc, get, log);
if (error) { console.error(...error); process.exit(1); }
