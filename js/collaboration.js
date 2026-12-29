// Collaboration page: draws the network from /about/publication.toml, so a new paper there updates it.
// Needs parse_pub_toml() from /js/publication.js.
//
// Same person, two spellings? Add  "Other spelling": "Name to show"  to SAME below.
// My references are listed in REFERENCES below: they get a star in the graph and their role in the panel.
// How close somebody is: see "strength s" below. [[first_author]] papers count 1, [[coauthor]] papers 1/4, new ones more.
(async function () {
if (!document.querySelector("#kwnet")) return;
const ME = "Kai Wang";
const SAME = { "K. Wang": ME, "H.J. Mo": "Houjun Mo", "H. J. Mo": "Houjun Mo", "Y. P. Jing": "Yipeng Jing", "V. Wild": "Vivienne Wild", "A. Saintonge": "Amélie Saintonge", "Carlton M. Baugh": "Carlton Baugh", "S. Cole": "Shaun Cole" };
const REFERENCES = [
    { name: "Houjun Mo", role: "PhD supervisor", at: "UMass Amherst" },
    { name: "Cheng Li", role: "PhD supervisor", at: "Tsinghua" },
    { name: "Yingjie Peng", role: "Postdoc supervisor", at: "KIAA" },
    { name: "Peder Norberg", role: "Postdoc supervisor", at: "Durham" },
    { name: "Shaun Cole", role: "Collaborator", at: "Durham" },
    { name: "Carlton Baugh", role: "Collaborator", at: "Durham" },
    { name: "Joop Schaye", role: "Collaborator", at: "Leiden" },
];
const COLORS = ["#70a3eb", "#e3a857", "#70ebe7", "#eb8f70", "#c79be8", "#9fd68a"], PLAIN = "#a9b4c4";
const NS = "http://www.w3.org/2000/svg", page = document.querySelector("#kwnet"), $ = (s) => page.querySelector(s);
const get = (u) => fetch(u).then((r) => (r.ok ? r.text() : ""), () => "");
const [text, ready] = await Promise.all([get("/about/publication.toml"), get("/about/collaboration_layout.txt")]);
const data = parse_pub_toml(text);
const papers = [...(data.first_author || []).map((p) => ({ ...p, lead: 1 })), ...(data.coauthor || [])].map((p, i) => ({ ...p, i, names: p.authors.replace(/[*†]/g, "").split(",").map((s) => s.trim()).map((s) => ({ text: s, id: SAME[s] || s })) }));
// date as yymm: from the arXiv number, or else the year in "journal"
const when = (p) => { const x = /^(\d{4})\./.exec(p.arxiv || ""), y = /\b20(\d\d)\b/.exec(p.journal || ""); return x ? +x[1] : y ? y[1] * 100 + 6 : 0; };
// order of the list: my first and corresponding-author papers, then the others; by year in each, newest first
const shown = (p) => +(/^20\d\d/.exec(p.journal || "") || 0) || 2000 + Math.floor(when(p) / 100);
papers.sort((a, b) => (b.lead || 0) - (a.lead || 0) || shown(b) - shown(a) || when(b) - when(a) || a.i - b.i);
const year = (p) => { const w = when(p); return w ? 2000 + Math.floor(w / 100) + (w % 100 - 1) / 12 : 0; }, newest = Math.max(...papers.map(year));
const fresh = (p) => .7 + .6 * Math.exp((year(p) - newest) / 3);
const people = new Map();
papers.forEach((p) => p.names.forEach(({ id }) => { if (id !== ME) { if (!people.has(id)) people.set(id, { id, papers: new Set(), w: new Map(), co: new Map(), led: new Map() }); people.get(id).papers.add(p); } }));
papers.forEach((p) => { const a = [...new Set(p.names.map((n) => n.id))].filter((n) => n !== ME).map((n) => people.get(n)); a.forEach((x) => a.forEach((y) => { if (x !== y) { x.w.set(y, (x.w.get(y) || 0) + 1 / (a.length - 1)); x.co.set(y, (x.co.get(y) || 0) + 1); if (p.lead) x.led.set(y, (x.led.get(y) || 0) + 1); } })); });
const P = [...people.values()].map((p) => Object.assign(p, { n: p.papers.size, L: [...p.papers].filter((q) => q.lead).length }))
    // strength s: a first or corresponding-author paper counts 1, any other paper together counts 1/4,
    // times 1.3 for a new paper, falling to 0.7 for old ones (by a factor e every 3 years)
    .map((p) => Object.assign(p, { s: [...p.papers].reduce((a, q) => a + (q.lead ? 1 : .25) * fresh(q), 0) })).map((p) => Object.assign(p, { big: p.L > 0 || p.s > 1.2 }))
    .sort((a, b) => b.s - a.s || b.n - a.n || a.id.localeCompare(b.id));

// orbit: 0 = the closest five, then about 9 and 14 more (people with equal strength stay together), 3 = other names, 4 = dots
{ const upTo = [5, 14, 28], top = P[0].s; let k = 0; P.forEach((p, i) => { while (k < 3 && i >= upTo[k] && p.s < P[i - 1].s - .01) k++; p.orbit = p.big ? k : 4; }); P.forEach((p) => { p.s *= 8 / top; }); } // sizes are relative to the strongest

// groups of people who publish together: merge while modularity grows
let groups = P.map((p) => new Set([p]));
{
    const deg = (p) => [...p.w.values()].reduce((a, b) => a + b, 0), m2 = P.reduce((a, p) => a + deg(p), 0) || 1;
    const n = P.length, k = Float64Array.from(P, deg), W = new Float64Array(n * n), here = P.map((p, i) => i), at = new Map(P.map((p, i) => [p, i]));
    P.forEach((a, i) => a.w.forEach((v, b) => { W[i * n + at.get(b)] = v; }));
    for (;;) {
        let best = 1e-9, x = -1, y = -1;
        for (let u = 0; u < here.length; u++) { const i = here[u], row = i * n, ki = k[i]; for (let v = u + 1; v < here.length; v++) { const j = here[v], w = W[row + j]; if (w === 0) continue; const q = w / m2 - ki * k[j] / m2 / m2; if (q > best) { best = q; x = i; y = j; } } }
        if (x < 0) break;
        groups[y].forEach((p) => groups[x].add(p)); k[x] += k[y]; here.splice(here.indexOf(y), 1);
        for (const c of here) { const w = c === x ? 0 : W[x * n + c] + W[y * n + c]; W[x * n + c] = w; W[c * n + x] = w; }
    }
    groups = here.map((i) => groups[i]);
    groups = groups.map((g) => [...g].sort((a, b) => b.s - a.s || b.n - a.n)).sort((a, b) => b.reduce((s, p) => s + p.n, 0) - a.reduce((s, p) => s + p.n, 0));
    groups.forEach((g, i) => g.forEach((p) => { p.g = i; p.color = g.length > 3 && COLORS[i] || PLAIN; }));
}

REFERENCES.forEach((q) => { if (people.has(q.name)) people.get(q.name).ref = q; });

// ---- drawing helpers -----------------------------------------------------------------------------
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), jit = (a) => (rnd() - .5) * 2 * a;
const S = (tag, at, text) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); if (text) e.textContent = text; return e; };
const pen = document.createElement("canvas").getContext("2d");
const wide = (t, s) => { pen.font = s + 'px "Patrick Hand"'; return pen.measureText(t).width; };
function blob(r, w) { // a circle drawn by hand
    const n = 9, a0 = rnd() * 6, q = Array.from({ length: n }, (_, i) => { const a = a0 + i / n * 6.283, d = r + jit(w); return [Math.cos(a) * d, Math.sin(a) * d]; });
    let d = ""; for (let i = 0; i < n; i++) { const a = q[i], b = q[(i + 1) % n], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; d += (i ? "" : `M${((q[n - 1][0] + a[0]) / 2).toFixed(1)} ${((q[n - 1][1] + a[1]) / 2).toFixed(1)}`) + `Q${a[0].toFixed(1)} ${a[1].toFixed(1)} ${m[0].toFixed(1)} ${m[1].toFixed(1)}`; }
    return d + "Z";
}
function star(r) { // a star drawn by hand
    return Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 - Math.PI / 2, d = (i % 2 ? r * .5 : r) * (1 + jit(.05)); return `${i ? "L" : "M"}${(Math.cos(a) * d).toFixed(1)} ${(Math.sin(a) * d).toFixed(1)}`; }).join("") + "Z";
}
function strand(a, b, bend) { // a line drawn by hand
    const dx = b.x - a.x, dy = b.y - a.y, k = bend ?? jit(.13), c = [a.x + dx * .33 - dy * k + jit(3), a.y + dy * .33 + dx * k + jit(3), a.x + dx * .67 - dy * k * .8 + jit(3), a.y + dy * .67 + dx * k * .8 + jit(3)];
    return `M${a.x.toFixed(1)} ${a.y.toFixed(1)}C${c.map((v) => v.toFixed(1)).join(" ")} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
}
const size = (p) => p.big ? 3 + p.s * 1.5 : 1.9 + Math.min(p.n, 6) * .3, font = (p) => p.big ? 12 + p.s * .7 : 13;
const along = (v, s) => { const x = Math.min(s, v.length - 1.001), i = Math.floor(x); return v[i] + (v[i + 1] - v[i]) * (x - i); };
const strong = (s) => along([.3, .62, .82, .94, 1, 1], s); // opacity
function node(p, r, label) {
    const g = S("g", { class: "nd" + (p.big ? "" : " dot quiet") + (p.ref ? " ref" : ""), style: `--o:${p.ref ? Math.max(.92, strong(p.s)) : strong(p.s)}`, transform: `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`, role: "button", tabindex: p.big ? 0 : -1, "aria-label": `${p.id}, ${p.n} ${p.n > 1 ? "papers" : "paper"}${p.ref ? ", reference" : ""}` });
    if (p.ref) { const R = Math.max(r * 1.45, 7.5), d = star(R); g.append(S("circle", { r: R, class: "hit" }), S("path", { d, fill: "#0d1117" }), S("path", { d, class: "c", fill: p.color }), S("text", { "font-size": font(p), ...label }, p.id)); }
    else g.append(S("circle", { r: Math.max(r + 3, view === "arcs" ? 6 : 8), class: "hit" }), S("circle", { r, fill: "#0d1117" }), S("path", { d: blob(r, r * .07), class: "c", fill: p.color, stroke: p.color }), S("path", { d: blob(r + 1.2, r * .1), class: "c2", stroke: p.color }), S("text", { "font-size": font(p), ...label }, p.id));
    g.onclick = () => show(p === chosen ? null : p); g.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); g.onclick(); } };
    p.el = g; return g;
}
function me(svg, x, y, r) { const g = S("g", { class: "me", transform: `translate(${x} ${y})` }); g.append(S("path", { d: blob(r, 1.4), fill: "#574623", stroke: "#e3a857", "stroke-width": 2.4 }), S("path", { d: blob(r + 2, 2), fill: "none", stroke: "#e3a857", opacity: .6 }), S("text", { "text-anchor": "middle", y: 5.5 }, "Kai")); svg.append(g); }
const under = (p, r, W) => { const h = wide(p.id, font(p)) / 2 + 4, dx = Math.max(h - p.x, 0) || Math.min(W - h - p.x, 0); return { "text-anchor": "middle", x: dx, y: r + font(p) * .86 }; };
function hideClashes(list, r) { // keep the names of the people with most papers where space is short
    const few = map.clientWidth < 700, c = { x: map.clientWidth / 2, y: room / 2 }, kept = [[c.x - 20, c.y - 22, c.x + 20, c.y + 18]], first = (p) => (p.orbit ? (p.ref ? 1 : 2) : 0); [...list].sort((a, b) => first(a) - first(b)).forEach((p) => { if (few && p.orbit > 2 && !p.ref) return p.el.classList.add("quiet"); const w = wide(p.id, font(p)) / 2, b = [p.x - w, p.y + r(p), p.x + w, p.y + r(p) + font(p) * .9]; if (p.orbit && kept.some((k) => b[0] < k[2] && b[2] > k[0] && b[1] < k[3] && b[3] > k[1])) p.el.classList.add("quiet"); else kept.push(b); });
}

// a line from Kai to everyone on his first or corresponding-author papers, stronger with more of them
function toKai(svg, kai, k) {
    P.filter((p) => p.big).reverse().forEach((p) => { const w = .8 + p.s * k, d = strand(kai, p, jit(.07)); [[w * 2.6, .02 + Math.min(p.s, 4) * .025], [w, along([.1, .28, .46, .62, .74, .8, .84], p.s)]].forEach(([sw, o]) => { const e = S("path", { d, class: o < .2 ? "ed glow" : "ed kai", stroke: p.color, "stroke-width": sw, opacity: o }); e.pair = [kai, p]; svg.append(e); }); });
}

// ---- ready-made layouts ---------------------------------------------------------------------------
// about/collaboration_layout.txt holds the cosmic web for common window shapes, so that it need not be worked out on the page.
// Its first line is a stamp of the people and their strengths. When papers change, the stamp no longer fits and the page
// works the layout out by itself (a little slower) until you run:  node scripts/collaboration_layout.mjs
const C64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const stamp = () => { let h = 2166136261; for (const c of "1|" + P.map((p) => [p.id, p.s.toFixed(3), p.orbit, p.g].join()).join("|")) h = Math.imul(h ^ c.codePointAt(0), 16777619); return "collaboration-layout " + (h >>> 0).toString(36) + " " + P.length; };
const shapes = (() => { const [first, ...rest] = ready.trim().split("\n"); return first === stamp() ? rest.map((l) => { const [w, h, d] = l.split(" "); return { w: +w, h: +h, d }; }) : []; })();
function stored(W, H) { // the largest stored shape that fits, stretched to the window (never by more than 15%)
    let best = null; shapes.forEach((q) => { if (q.w <= W && q.h <= H && W / q.w < 1.15 && H / q.h < 1.15 && (q.w < 700) === (W < 700) && (!best || q.w * q.h > best.w * best.h)) best = q; });
    if (!best) return false;
    const v = (i) => (C64.indexOf(best.d[i]) * 64 + C64.indexOf(best.d[i + 1])) / 4095; P.forEach((p, i) => { p.x = v(i * 4) * W; p.y = v(i * 4 + 2) * H; }); return true;
}

// ---- A: cosmic web -------------------------------------------------------------------------------
function plan(W, H) { // where everybody stands
    const kai = { x: W / 2, y: H / 2, n: 0, me: 1, hw: 25, up: 23, dn: 23, r: 19 }, small = W < 700, all = [kai, ...P], f = small ? .8 : 1;
    const big = groups.filter((g) => g.length > 3), ang = new Map(); let acc = 0; const tot = groups.reduce((s, g) => s + g.length + 2, 0);
    // alternate large and small groups around the centre
    const order = groups.map((g, i) => i).sort((a, b) => (a * 5 % 7) - (b * 5 % 7) || a - b);
    order.forEach((i) => { const s = (groups[i].length + 2) / tot; ang.set(i, (acc + s / 2) * 6.283 - 2.6); acc += s; });
    P.forEach((p) => { p.fx = 0; const named = p.orbit < (small ? 3 : 4); p.r = size(p) * f; p.hw = (named ? Math.max(p.r, wide(p.id, font(p)) / 2) : p.r) + (named ? 4 : 2.5); p.up = p.r + 2; p.dn = named ? p.r + font(p) + 1 : p.r + 2; const a = ang.get(p.g) + jit(.45), d = .45 + rnd() * .5; p.x = W / 2 + Math.cos(a) * d * W / 2; p.y = H / 2 + Math.sin(a) * d * H / 2; });
    const links = []; // strongest-link tree inside each group, its most frequent author tied to Kai
    groups.forEach((g) => { links.push([kai, g[0], g[0].s]); const inn = new Set([g[0]]); while (inn.size < g.length) { let b = null; inn.forEach((a) => g.forEach((c) => { if (!inn.has(c)) { const w = (a.co.get(c) || 0) + (a.w.get(c) || 0) + (a.led.get(c) || 0) + a.s * .05; if (a.w.get(c) && (!b || w > b[2])) b = [a, c, w]; } })); if (!b) break; inn.add(b[1]); links.push([b[0], b[1], a2(b)]); } });
    function a2(b) { return b[0].led.get(b[1]) || 0; }
    const asp = Math.min(2.4, Math.max(.8, W / H * (small ? .75 : .62)));
    // the closest collaborators stand in a ring right around Kai, everyone else stays outside it
    const near = P.filter((p) => !p.orbit), ring = small ? 88 : Math.max(112, Math.min(W * .115, H * .17 * asp)), turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));
    near.sort((a, b) => turn(ang.get(a.g)) - turn(ang.get(b.g)) || b.s - a.s); { const off = near.map((p, i) => turn(ang.get(p.g)) - i / near.length * 6.283), mean = Math.atan2(off.reduce((s, v) => s + Math.sin(v), 0), off.reduce((s, v) => s + Math.cos(v), 0)); near.forEach((p, i) => { const a = mean + i / near.length * 6.283; p.x = p.fx = kai.x + Math.cos(a) * ring; p.y = p.fy = kai.y + Math.sin(a) * ring / asp; }); }
    if (!stored(W, H)) settle();
    return { kai, links };
    // let everybody push and pull until they settle. Plain number arrays, because this loop runs millions of times
    function settle() {
        const N = all.length, F = (g) => Float64Array.from(all, g), x = F((p) => p.x), y = F((p) => p.y), hw = F((p) => p.hw), up = F((p) => p.up), dn = F((p) => p.dn), s2 = F((p) => (p.me ? 0 : p.s * p.s)), wt = F((p) => (p.big || p.me ? 1.5 : .6)), grp = Int16Array.from(all, (p) => (p.me ? -1 : p.g)), pin = Uint8Array.from(all, (p) => (p.me || p.fx ? 1 : 0)), fx = new Float64Array(N), fy = new Float64Array(N);
        all.forEach((p, i) => { p.k = i; });
        const la = links.map((l) => l[0].k), lb = links.map((l) => l[1].k), len = links.map(([a, b]) => (a.me ? Math.min(W * .16, 235) : b.big ? 66 : 24)), pull = links.map(([a]) => (a.me ? .02 : .07));
        const named = P.filter((p) => p.big).map((p) => [p.k, Math.min(W, 1500) * (.035 + .36 / Math.pow(p.s, .85)), .1 + .02 * p.s]), force = W * H / 2600 / 14, gx = small ? .012 : .005, gy = small ? .02 : .006, keep = ring * (small ? 1.12 : 1.4), cx = kai.x, cy = kai.y, a2 = asp * asp;
        for (let t = 0; t < 520; t++) {
            fx.fill(0); fy.fill(0);
            for (let i = 0; i < N; i++) {
                const xi = x[i], yi = y[i], gi = grp[i], wi = force * wt[i]; let ax = 0, ay = 0;
                for (let j = i + 1; j < N; j++) { const dx = xi - x[j], dy = yi - y[j], s = wi * wt[j] * (gi === grp[j] ? .6 : 1) / (dx * dx + dy * dy * a2 + 30), px = dx * s, py = dy * s; ax += px; ay += py; fx[j] -= px; fy[j] -= py; }
                fx[i] += ax; fy[i] += ay;
            }
            for (let l = 0; l < la.length; l++) { const a = la[l], b = lb[l], dx = x[b] - x[a], dy = y[b] - y[a], d = Math.sqrt(dx * dx + dy * dy * a2) || 1, s = (d - len[l]) / d * pull[l]; fx[a] += dx * s; fy[a] += dy * s; fx[b] -= dx * s; fy[b] -= dy * s; }
            for (const [i, R, f] of named) { const dx = cx - x[i], dy = cy - y[i], d = Math.sqrt(dx * dx + dy * dy * a2) || 1, s = (d - R) / d * f; fx[i] += dx * s; fy[i] += dy * s; } // the more papers, the closer to Kai
            const m = 26 * (1 - t / 520) + 2;
            for (let i = 1; i < N; i++) { const u = fx[i] + (cx - x[i]) * gx, v = fy[i] + (cy - y[i]) * gy, l = Math.sqrt(u * u + v * v) || 1, s = Math.min(1, m / l); x[i] += u * s; y[i] += v * s; }
            for (let rep = 0; rep < (t > 380 ? 5 : 1); rep++) { let moved = false; for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
                const dy = y[i] - y[j], oy = dy < 0 ? dn[i] + up[j] + dy : dn[j] + up[i] - dy; if (oy <= 0) continue;
                const dx = x[i] - x[j], ox = hw[i] + hw[j] - (dx < 0 ? -dx : dx); if (ox <= 0) continue;
                const wa = pin[i] ? 0 : pin[j] ? 1 : s2[j] / (s2[i] + s2[j]); moved = true; // the stronger one stays put
                if (ox < oy) { const s = dx < 0 ? -ox : ox; x[i] += s * wa; x[j] -= s * (1 - wa); } else { const s = dy < 0 ? -oy : oy; y[i] += s * wa; y[j] -= s * (1 - wa); }
            } if (!moved) break; }
            for (let i = 1; i < N; i++) {
                if (pin[i]) { x[i] = all[i].fx; y[i] = all[i].fy; continue; }
                if (t < 505) { const dx = x[i] - cx, dy = (y[i] - cy) * asp, d = Math.sqrt(dx * dx + dy * dy) || 1; if (d < keep) { x[i] = cx + dx * keep / d; y[i] = cy + dy * keep / d / asp; } }
                x[i] = Math.max(hw[i] + 6, Math.min(W - hw[i] - 6, x[i])); y[i] = Math.max(up[i] + 8, Math.min(H - dn[i] - 6, y[i]));
            }
        }
        P.forEach((p, i) => { p.x = x[i + 1]; p.y = y[i + 1]; });
    }
}
function web(svg, W, H) {
    const { kai, links } = plan(W, H);
    // thin lines: who publishes with whom
    links.forEach(([a, b]) => { if (a.me && b.big) return; const e = S("path", { d: strand(a, b), class: "ed", stroke: b.color, "stroke-width": 1, opacity: b.big ? .3 : .24 }); e.pair = [a, b]; svg.append(e); });
    toKai(svg, kai, .7);
    svg.append(S("g", { class: "hot" })); me(svg, W / 2, H / 2, 19);
    [...P].reverse().forEach((p) => svg.append(node(p, p.r, under(p, p.r, W)))); hideClashes(P.filter((p) => p.big), (p) => p.r);
}

// ---- B: satellites in a halo ---------------------------------------------------------------------
function halo(svg, W, H) {
    const small = W < 700, f = small ? .72 : .92, cx = W / 2, cy = H / 2 - 4, RX = Math.min(W / 2 - 14, H * 1.72), RY = H / 2 - 16;
    const shells = small ? [[.42, .4], [.66, .64], [.8, .78], [.9, .89], [.99, .99]] : RX > RY * 2.1 ? [[.15, .33], [.38, .54], [.6, .7], [.84, .86], [.99, .99]] : [[.22, .27], [.45, .49], [.66, .7], [.86, .88], [.99, .99]];
    const taken = [[cx - 22, cy - 22, cx + 22, cy + 22]], box = (p, x, y) => { const w = wide(p.id, font(p)) / 2, q = p.r; return [[x - q - 2, y - q - 2, x + q + 2, y + q + 2], [x - w - 3, y + q, x + w + 3, y + q + font(p) * .95]]; };
    const clash = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
    const order = (p) => p.g * 1000 - p.s - p.n / 50;
    shells.forEach(([sx, sy], k) => {
        const g = P.filter((p) => p.orbit === k).sort((a, b) => order(a) - order(b)), rx = RX * sx, ry = RY * sy;
        let d = ""; for (let i = 0; i <= 72; i++) { const a = i / 72 * 6.283; d += (i ? "L" : "M") + (cx + Math.cos(a) * (rx + jit(1))).toFixed(1) + " " + (cy + Math.sin(a) * (ry + jit(1))).toFixed(1); }
        svg.append(S("path", { d: d + "Z", class: "ring", "stroke-dasharray": k === 4 ? "2 7" : "9 6" }));
        // equal steps along the ellipse, wide names get more room
        const N = 1440, pts = [[0, 0]]; let L = 0; for (let i = 1; i <= N; i++) { const a = i / N * 6.2832, b = (i - 1) / N * 6.2832; L += Math.hypot((Math.cos(a) - Math.cos(b)) * rx, (Math.sin(a) - Math.sin(b)) * ry); pts.push([a, L]); }
        const need = g.map((p) => p.big ? Math.max(62, wide(p.id, font(p)) + 12) : 10), sum = need.reduce((a, b) => a + b, 0);
        const place = (from) => { let acc = from * L; return g.map((p, i) => { const mid = (acc + need[i] / 2 / sum * L) % L, a = pts[Math.min(N, pts.findIndex((q) => q[1] >= mid))][0] - 2.2; acc += need[i] / sum * L; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry - (p.big ? 5 : 0)]; }); };
        g.forEach((p) => { p.r = size(p) * f; });
        // turn the ring until the fewest names touch each other or an inner ring
        let best = null; for (let t = 0; t < (k < 4 ? 60 : 1); t++) { const at = place(t / 60), bx = at.map(([x, y], i) => box(g[i], x, y)); let c = 0; if (k < 4) bx.forEach((b, i) => { b.forEach((u) => taken.forEach((v) => { c += clash(u, v); })); for (let m = i + 1; m < bx.length; m++) b.forEach((u) => bx[m].forEach((v) => { c += clash(u, v); })); }); if (!best || c < best.c) best = { c, at, bx }; }
        g.forEach((p, i) => { p.x = best.at[i][0]; p.y = best.at[i][1] + (p.big ? 0 : jit(6)); }); if (k < 4) taken.push(...best.bx.flat());
    });
    toKai(svg, { x: cx, y: cy }, .6); svg.append(S("g", { class: "hot" })); me(svg, cx, cy, small ? 17 : 19);
    [...P].reverse().forEach((p) => svg.append(node(p, p.r, under(p, p.r, W)))); hideClashes(P.filter((p) => p.big), (p) => p.r);
}

// ---- C: arcs -------------------------------------------------------------------------------------
function arcs(svg, W0, H) {
    const q = P.filter((p) => p.big).sort((a, b) => a.g - b.g || b.s - a.s || b.n - a.n), W = Math.max(W0, q.length * 12.6 + 70); svg.setAttribute("width", W); svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    const base = H - 128, step = (W - 66) / (q.length - 1); P.forEach((p) => { p.el = null; });
    q.forEach((p, i) => { p.x = 16 + i * step; p.y = base; p.r = Math.min(step / 2 - .8, size(p) * .8); });
    q.forEach((a, i) => q.slice(i + 1).forEach((b) => { const n = a.led.get(b) || 0; if (!a.co.get(b)) return; const rx = (b.x - a.x) / 2, ry = Math.min(base - 14, 16 + (base - 34) * Math.pow(rx * 2 / W, .72) * 1.25) + jit(2); const e = S("path", { d: `M${a.x} ${base}C${a.x + jit(2)} ${base - ry * 1.33} ${b.x + jit(2)} ${base - ry * 1.33} ${b.x} ${base}`, class: "ed", stroke: a.g === b.g ? a.color : "#c9d3e2", "stroke-width": .5 + n * .5, opacity: (a.g === b.g ? 1 : .6) * ([.09, .26, .5, .68][n] || .85) }); e.pair = [a, b]; svg.append(e); }));
    svg.append(S("g", { class: "hot" })); q.forEach((p) => svg.append(node(p, p.r, { "font-size": 12 + Math.min(p.s, 6) * .22, transform: `translate(-3 ${p.r + 7}) rotate(74)` })));
}

if (window.KW_LAYOUT) return window.KW_LAYOUT({ P, plan, stamp, C64 }); // for scripts/collaboration_layout.mjs

// ---- page ----------------------------------------------------------------------------------------
const views = { web, halo, arcs }; let room = 0, view = page.querySelector(".pick [aria-pressed=true]").dataset.v, chosen = null; const map = $(".nt-map"), sheet = $(".nt-list");
const drawn = {}; // each view is kept, so switching back is instant
function draw() {
    const W = map.clientWidth, H = map.clientHeight, old = drawn[view];
    if (old && old.W === W && old.H === H) { old.at.forEach((q, i) => Object.assign(P[i], q)); map.replaceChildren(old.svg); room = H - 42; return mark(); }
    seed = 7; const svg = S("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}` }), box = document.createDocumentFragment(); box.append(svg);
    room = H - 42; views[view](svg, W, room); map.replaceChildren(svg);
    drawn[view] = { W, H, svg, at: P.map(({ x, y, r, el }) => ({ x, y, r, el })) }; mark();
}
function mark() {
    const svg = map.firstChild; if (!svg) return; svg.classList.toggle("sel", !!(chosen && chosen.el)); const hot = svg.querySelector(".hot"); hot.replaceChildren();
    P.forEach((p) => { if (p.el) { p.el.classList.toggle("on", p === chosen); p.el.classList.toggle("near", !!chosen && chosen.co.has(p)); } });
    svg.querySelectorAll(".ed").forEach((e) => e.classList.toggle("on", !!chosen && e.pair.includes(chosen)));
    if (chosen && chosen.el) { svg.append(chosen.el); if (map.scrollWidth > map.clientWidth + 2) map.scrollTo({ left: chosen.x - map.clientWidth / 2, behavior: "smooth" }); if (view !== "arcs") { seed = 11; chosen.co.forEach((n, q) => hot.append(S("path", { d: strand(chosen, q), "stroke-width": .6 + (chosen.led.get(q) || 0) * .7, opacity: chosen.led.get(q) ? .75 : .3 }))); } }
    aim();
}
const H = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
function row(p) {
    const li = H("li"), au = H("p", "au"), jo = H("p", "jo", p.journal); li.append(H("p", "", p.title.replace(/\$([^$]*)\$/g, "$1")), au, jo);
    p.names.forEach((n, i) => { const w = H("span", "nm"); au.append(w, " "); if (n.id === ME) w.append(H("b", "", n.text)); else { const b = H("button", chosen && n.id === chosen.id ? "hl" : "", n.text); b.onclick = () => show(people.get(n.id)); w.append(b); } if (i < p.names.length - 1) w.append(","); });
    if (p.arxiv) { const a = H("a", "", "arXiv:" + p.arxiv); a.href = "https://arxiv.org/abs/" + p.arxiv; a.target = "_blank"; a.rel = "noopener"; jo.append(a); }
    return li;
}
// a small star for the panel and the note next to the view buttons
const mini = () => { const v = S("svg", { class: "nt-star", viewBox: "-10 -10 20 20", "aria-hidden": "true" }); v.append(S("path", { d: star(8.6) })); return v; };
{ // the references above the list of all papers, by role
    const box = $(".nt-refs"), roles = [...new Set(REFERENCES.map((q) => q.role))]; box.append(H("p", "nt-rt", "References")); box.firstChild.prepend(mini()); $(".nt-key").prepend(mini());
    roles.forEach((t) => { const l = H("p", ""), who = REFERENCES.filter((q) => q.role === t); l.append(H("span", "nt-rr", t + (who.length > 1 ? "s" : ""))); who.forEach((q, i) => { const w = H("span", "nm"), p = people.get(q.name), b = H(p ? "button" : "span", "", q.name); if (p) b.onclick = () => show(p); w.append(b); if (q.at) w.append(H("span", "nt-at", ` (${q.at})`)); if (i < who.length - 1) w.append(","); l.append(w, " "); }); box.append(l); });
}
function show(p) {
    chosen = p; const list = papers.filter((q) => !p || p.papers.has(q)); $("h1").textContent = p ? p.id : "Collaborators"; $(".nt-n").textContent = p ? `${p.n} ${p.n > 1 ? "papers" : "paper"} together${p.L ? `, ${p.L} led by me` : ""}` : `${P.length} people, ${papers.length} papers`; $(".nt-all").hidden = !p;
    const role = $(".nt-role"); role.hidden = !(p && p.ref); role.replaceChildren(); if (p && p.ref) role.append(mini(), `Reference: ${p.ref.role.startsWith("PhD") ? p.ref.role : p.ref.role.toLowerCase()}${p.ref.at ? " at " + p.ref.at : ""}`);
    $(".nt-refs").hidden = !!p;
    const ol = H("ol"); list.forEach((q) => ol.append(row(q))); $("ol").replaceWith(ol); $(".nt-clip").scrollTop = 0; $(".nt-up").textContent = `${list.length} ${list.length > 1 ? "papers" : "paper"}`; mark(); layout(); if (p) go(rise);
}
// ---- two scrolls: over the graph, and over the papers ----------------------------------------------
// Over the graph, scrolling down brings the papers up and scrolling up hides them (#kwnet scrolls, and
// everything below follows its position). Over the papers, only their list scrolls: it never hides them.
const still = matchMedia("(prefers-reduced-motion: reduce)");
let rise = 1, pan = 0, goal = 0, tick = 0, faded = "";
function layout() { // the scroll length of #kwnet is the height of the panel
    const up = rise > 1 && page.scrollTop >= rise - 1; rise = sheet.offsetHeight || 1; $(".nt-space").style.height = rise + "px"; if (up) page.scrollTop = rise; aim();
}
function aim() { // where the graph moves to, so that the chosen person (or Kai) stays in sight above the panel
    const free = map.clientHeight - rise, at = view === "arcs" ? (room - 128) - free + 112 : (chosen ? chosen.y : room / 2) - free / 2 + 8; goal = Math.min(0, -at); follow();
}
function follow() { if (!tick) tick = requestAnimationFrame(place); }
function place() {
    tick = 0; const y = Math.max(0, page.scrollTop), t = y >= rise - 1 ? 1 : y / rise, was = t < .02;
    pan = was || still.matches || Math.abs(goal - pan) < .3 ? goal : pan + (goal - pan) * .16; if (pan !== goal) follow();
    sheet.style.transform = `translate3d(0,${(rise + 24) * (1 - t)}px,0)`;
    if (map.firstChild) map.firstChild.style.transform = `translate3d(0,${pan * t}px,0)`;
    const fade = `0 ${Math.round(26 * Math.min(1, t * 2)) - 26}px`; if (fade !== faded) { faded = fade; map.style.webkitMaskPosition = map.style.maskPosition = fade; } const up = $(".nt-up"); up.style.opacity = Math.max(0, 1 - t * 4); up.style.pointerEvents = t > .2 ? "none" : "";
    if (sheet.inert !== was) { sheet.inert = was; page.classList.toggle("open", !was); up.setAttribute("aria-expanded", !was); }
}
function go(y) { page.scrollTo({ top: y, behavior: still.matches ? "auto" : "smooth" }); }
sheet.inert = true;
// a scroll over the graph that stops halfway is finished in its direction
let last = 0, way = 1, held = false, idle = 0;
function settle() { clearTimeout(idle); idle = setTimeout(() => { const y = page.scrollTop; if (!held && y > 1 && y < rise - 1) go(way > 0 ? rise : 0); }, 130); }
page.addEventListener("scroll", () => { const y = page.scrollTop; if (y !== last) way = y - last; last = y; follow(); settle(); }, { passive: true });
page.addEventListener("touchstart", () => { held = true; }, { passive: true });
["touchend", "touchcancel"].forEach((n) => page.addEventListener(n, () => { held = false; settle(); }, { passive: true }));
// the wheel over the papers: the list takes it, also from the panel's title bar
sheet.addEventListener("wheel", (e) => { if (e.ctrlKey) return; const list = $(".nt-clip"), open = page.scrollTop >= rise - 1; if (open && list.contains(e.target)) return; e.preventDefault(); if (open) list.scrollTop += e.deltaY * (e.deltaMode ? 30 : 1); }, { passive: false });
document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") return go(0);
    const a = document.activeElement; if (e.altKey || e.ctrlKey || e.metaKey || (a && a !== document.body && a !== page)) return;
    const by = { ArrowDown: 90, ArrowUp: -90, PageDown: rise * .9, PageUp: -rise * .9, " ": (e.shiftKey ? -.9 : .9) * rise, Home: -1e6, End: 1e6 }[e.key]; if (!by) return; e.preventDefault(); if (page.scrollTop >= rise - 1) $(".nt-clip").scrollBy({ top: by, behavior: still.matches ? "auto" : "smooth" }); else if (by > 0) go(rise);
});
$(".nt-up").onclick = () => go(rise);
$(".nt-down").onclick = () => go(0);
map.addEventListener("click", (e) => { if (!e.target.closest(".nd")) { if (page.classList.contains("open")) go(0); else if (chosen) show(null); } });
$(".nt-all").onclick = () => show(null);
$(".nt-find").oninput = (e) => { const p = people.get(e.target.value); if (p) { show(p); e.target.value = ""; e.target.blur(); } };
$("#names").append(...P.map((p) => { const o = H("option"); o.value = p.id; return o; }).sort((a, b) => a.value.localeCompare(b.value)));
page.querySelectorAll(".pick button").forEach((b) => { b.onclick = () => { view = b.dataset.v; page.querySelectorAll(".pick button").forEach((c) => c.setAttribute("aria-pressed", c === b)); draw(); }; });
const header = document.querySelector("header.topnav"), menu = () => { if (header && !document.querySelector("#topnav-menu.open")) page.style.setProperty("--nav", header.offsetHeight + "px"); };
if (header) { menu(); const hs = new ResizeObserver(menu); hs.observe(header); }
document.fonts.load('16px "Patrick Hand"').finally(() => { draw(); show(null); let w = map.clientWidth, h = map.clientHeight, wait = 0; const ro = new ResizeObserver(() => { if (Math.abs(map.clientWidth - w) + Math.abs(map.clientHeight - h) > 1) { w = map.clientWidth; h = map.clientHeight; clearTimeout(wait); wait = setTimeout(() => { draw(); layout(); }, 90); } }); ro.observe(map); layout(); const lo = new ResizeObserver(layout); lo.observe(sheet); lo.observe($(".nt-roll")); });
})().catch((e) => console.error("Failed to draw the collaboration network", e));
