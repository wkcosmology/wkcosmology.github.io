// Blog catalogue drawn as a halo merger tree, from /blog/blog_meta.json (made by scripts/generate_md.js).
// Time runs upwards: today is at the top. One branch per topic, one halo per post, bigger halo = longer post.
//
// TOPICS decides the branch of a post. The first topic, from "match" lists read top to bottom, that shares a
// tag or category with the post wins. A post that matches nothing goes to the main branch.
const TOPICS = [
    { name: "Haloes and clusters", colour: "#70a3eb", column: 0.72, match: ["Protocluster", "Galaxy group"] },
    { name: "Galaxy formation", colour: "#e3a857", column: 0.5, main: true, match: ["Metallicity", "Chemical evolution", "Baryon cycle", "Paper-reading"] },
    { name: "Galaxy–halo connection", colour: "#b9a2f2", column: 0.29, match: ["Galaxy-halo connection", "Galaxy quenching", "Galaxy environment"] },
    { name: "Haloes and clusters", match: ["Dark matter halo"] },
    { name: "Simulations and code", colour: "#70ebe7", column: 0.93, match: ["Simulations", "Programming"] },
    { name: "Tools", colour: "#f0917c", column: 0.08, match: ["Productivity", "Software", "Vim"] },
];

(function () {
    const page = document.getElementById("kwblog");
    if (!page) return;
    const list = page.querySelector(".bt-list"), svg = page.querySelector(".bt-svg"), bar = page.querySelector(".bt-topics"), head = page.querySelector(".bt-head");
    const branches = TOPICS.filter((t) => t.colour), trunk = branches.find((t) => t.main);
    const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    let posts = [], chosen = null;

    const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
    const f1 = (v) => v.toFixed(1);
    function random(seed) { // same drawing every time
        let h = 2166136261;
        for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
        return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
    }

    function topicOf(p) {
        const words = [...(p.tags || []), ...(p.categories || [])];
        const hit = TOPICS.find((t) => t.match.some((m) => words.includes(m)));
        return hit ? branches.find((b) => b.name === hit.name) : trunk;
    }

    function buildList() {
        let year = null;
        posts.forEach((p) => {
            if (p.y !== year) { year = p.y; const h = el("li", "bt-year", String(year)); h.dataset.year = year; list.appendChild(h); }
            const li = el("li", "bt-post"), a = el("a");
            li.style.setProperty("--c", p.topic.colour);
            a.href = p.filepath;
            a.appendChild(el("span", "bt-title", p.title));
            const meta = el("span", "bt-meta", p.d + " " + MONTHS[p.m - 1] + " · ");
            meta.appendChild(el("b", "", p.topic.name));
            a.appendChild(meta);
            a.appendChild(el("span", "bt-text", p.description || ""));
            li.appendChild(a); list.appendChild(li); p.row = li;
            const light = (on) => () => mark(p, on);
            a.addEventListener("mouseenter", light(true)); a.addEventListener("mouseleave", light(false));
            a.addEventListener("focus", light(true)); a.addEventListener("blur", light(false));
        });
    }
    function mark(p, on) { [p.row, p.halo, p.lead].forEach((e) => e && e.classList.toggle("on", on)); }

    function buildBar() {
        const add = (topic, text, colour) => {
            const b = el("button", "", text);
            b.type = "button"; b.setAttribute("aria-pressed", topic === null);
            if (colour) b.style.setProperty("--c", colour);
            b.addEventListener("click", () => {
                chosen = chosen === topic ? null : topic;
                bar.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x.topic === chosen));
                posts.forEach((p) => { p.row.hidden = !!chosen && p.topic !== chosen; });
                list.querySelectorAll(".bt-year").forEach((h) => { h.hidden = !posts.some((p) => p.y === +h.dataset.year && !p.row.hidden); });
                draw();
            });
            b.topic = topic; bar.appendChild(b);
        };
        add(null, "All " + posts.length);
        branches.forEach((t) => { const n = posts.filter((p) => p.topic === t).length; if (n) add(t, t.name + " " + n, t.colour); });
    }

    // a line through the given points, with a slight pen wobble
    function pen(points, rnd, amp) {
        const out = [];
        for (let i = 1; i < points.length; i++) {
            const [a, b] = [points[i - 1], points[i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 26));
            for (let k = i === 1 ? 0 : 1; k <= n; k++) out.push([a[0] + (b[0] - a[0]) * k / n + (rnd() - 0.5) * 2 * amp, a[1] + (b[1] - a[1]) * k / n]);
        }
        let d = "M" + f1(out[0][0]) + " " + f1(out[0][1]);
        for (let i = 1; i < out.length - 1; i++) d += "Q" + f1(out[i][0]) + " " + f1(out[i][1]) + " " + f1((out[i][0] + out[i + 1][0]) / 2) + " " + f1((out[i][1] + out[i + 1][1]) / 2);
        const z = out[out.length - 1];
        return d + "L" + f1(z[0]) + " " + f1(z[1]);
    }
    function sway(points, rnd, amp) { // long stretches drift from side to side
        const out = [points[0]];
        for (let i = 1; i < points.length; i++) {
            const [a, b] = [points[i - 1], points[i]], L = Math.abs(b[1] - a[1]), n = Math.floor(L / 60), turns = Math.max(1, Math.round(L / 330)), s = (rnd() < 0.5 ? -1 : 1) * amp * Math.min(1, L / 260) * (0.7 + rnd() * 0.5);
            for (let k = 1; k < n; k++) { const t = k / n; out.push([a[0] + (b[0] - a[0]) * t + s * Math.sin(Math.PI * turns * t), a[1] + (b[1] - a[1]) * t]); }
            out.push(b);
        }
        return out;
    }
    function merge(x0, y0, x1, y1) { // S-shaped join from a branch into the trunk
        const p = [];
        for (let i = 0; i <= 14; i++) { const t = i / 14, s = t * t * (3 - 2 * t); p.push([x0 + (x1 - x0) * s, y0 + (y1 - y0) * t]); }
        return p;
    }

    function draw() {
        const small = window.innerWidth <= 860, W = parseFloat(getComputedStyle(page).getPropertyValue("--tree")), top = page.getBoundingClientRect().top;
        const k = small ? 0.52 : 1, shown = posts.filter((p) => !p.row.hidden);
        const X = (t) => (chosen ? 0.5 : t.column) * (W - 34 * k) + 17 * k;
        const root = { x: X(trunk), y: (small ? 62 : 112), r: small ? 34 : 74 };
        shown.forEach((p) => {
            const title = p.row.querySelector(".bt-title").getBoundingClientRect();
            p.py = title.top - top + Math.min(title.height, 27) / 2 + (small ? 4 : 6);
            p.r = Math.max(9, Math.min(19, 6 + 1.35 * (p.toc || []).length)) * (small ? 0.62 : 1);
            const rnd = random(p.title);
            p.px = X(p.topic) + (rnd() - 0.5) * (small ? 3 : 20);
        });
        const oldest = Math.max(...shown.map((p) => p.py)), S = [];
        const line = (d, c, w, o, x) => S.push('<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" opacity="' + o + '" stroke-linecap="round" stroke-linejoin="round"' + (x || "") + "/>");
        const trunkPosts = shown.filter((p) => p.topic === trunk);
        let trunkLine = null;
        if (trunkPosts.length && !chosen) trunkLine = sway([[root.x, root.y], ...trunkPosts.map((p) => [p.px, p.py])], random("trunk"), small ? 3 : 11);
        const trunkX = (y) => { // where the trunk is at this height
            const q = trunkLine || [[root.x, root.y], ...trunkPosts.map((p) => [p.px, p.py])];
            for (let i = 1; i < q.length; i++) if (y <= q[i][1]) { const t = (y - q[i - 1][1]) / (q[i][1] - q[i - 1][1]); return q[i - 1][0] + (q[i][0] - q[i - 1][0]) * t; }
            return q[q.length - 1][0];
        };
        // branches, drawn thicker towards today as they gather posts
        [...branches].sort((a, b) => (a.main ? 1 : 0) - (b.main ? 1 : 0)).forEach((t) => {
            const mine = shown.filter((p) => p.topic === t).sort((a, b) => b.py - a.py), rnd = random(t.name);
            if (!mine.length) return;
            const isTrunk = t.main || chosen, first = mine[0], last = mine[mine.length - 1], tail = 46 * k + 10;
            let pts = [[first.px + (rnd() - 0.5) * 26 * k, first.py + tail], ...mine.map((p) => [p.px, p.py])];
            let path;
            if (t.main && trunkLine) { path = [pts[0], ...trunkLine.slice().reverse()]; pts = path.slice(0, -1); }
            else { pts = sway(pts, random(t.name + "s"), small ? 3 : 11); path = pts.slice(); if (isTrunk) path.push([root.x, root.y]); }
            if (!isTrunk) {
                const yj = Math.max(root.y + root.r * 0.6, last.py - (small ? 62 : 84)), y0 = last.py - 14 * k;
                merge(last.px, y0, trunkX(yj), yj).forEach((q) => path.push(q));
            }
            const wide = (small ? 5 : 9);
            for (let i = 1; i < pts.length; i++) line(pen([pts[i - 1], pts[i]], random(t.name + i), 1.2), t.colour, f1(wide * (0.35 + 0.65 * i / pts.length)), 0.2);
            line(pen(path.slice(pts.length - 1), random(t.name + "m"), 1), t.colour, wide, 0.2);
            line(pen(path, random(t.name + "a"), small ? 0.8 : 1.7), t.colour, small ? 1.5 : 2.2, 0.95);
            line(pen(path, random(t.name + "b"), small ? 1.4 : 3.4), t.colour, small ? 0.7 : 1, 0.55);
            // small progenitors that never became a post
            for (let i = 0; i + 1 < path.length && i < pts.length; i++) {
                if (rnd() < 0.62 || Math.abs(path[i][1] - path[i + 1][1]) < 34) continue;
                const f = 0.3 + rnd() * 0.3, x = path[i][0] + (path[i + 1][0] - path[i][0]) * f, y = path[i][1] + (path[i + 1][1] - path[i][1]) * f, s = rnd() < 0.5 ? -1 : 1, L = (20 + rnd() * 16) * k;
                line(pen(merge(x + s * L, y + L * 1.35, x, y), rnd, 0.6), t.colour, small ? 0.8 : 1.2, 0.5);
                S.push('<circle cx="' + f1(x + s * L) + '" cy="' + f1(y + L * 1.35) + '" r="' + f1((2 + rnd() * 1.6) * (small ? 0.7 : 1)) + '" fill="' + t.colour + '" opacity=".6"/>');
            }
        });
        // today: the central galaxy
        const rnd = random("today"); let dust = "";
        for (let i = 0; i < (small ? 160 : 520); i++) { const a = rnd() * 6.283, d = Math.pow(rnd(), 1.3) * root.r * 1.02; dust += "M" + f1(root.x + d * Math.cos(a)) + " " + f1(root.y + d * Math.sin(a)) + "h0"; }
        S.push('<circle cx="' + root.x + '" cy="' + root.y + '" r="' + root.r + '" fill="#0f1622"/>');
        line(dust, "#8fb4ea", small ? 1.1 : 1.6, 0.75);
        const ring = (r, seed, amp) => { const g = random(seed); let q = []; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, d = r + (g() - 0.5) * amp; q.push([root.x + d * Math.cos(a), root.y + d * Math.sin(a)]); } let d = ""; q.forEach((p, i) => { const n = q[(i + 1) % 26], m = [(p[0] + n[0]) / 2, (p[1] + n[1]) / 2]; d += i ? "Q" + f1(p[0]) + " " + f1(p[1]) + " " + f1(m[0]) + " " + f1(m[1]) : "M" + f1(m[0]) + " " + f1(m[1]); }); return d + "Z"; };
        line(ring(root.r, "r1", 1.6), "#f3ede3", small ? 1.6 : 2.4, 0.9); line(ring(root.r * 1.015, "r2", 4), "#f3ede3", 0.9, 0.5);
        const g = root.r * 1.42;
        S.push('<image href="/image/blog/spiral.webp" x="' + f1(root.x - g / 2) + '" y="' + f1(root.y - g / 2) + '" width="' + f1(g) + '" height="' + f1(g) + '"/>');
        // posts
        shown.forEach((p, i) => {
            const c = p.topic.colour, q = random(p.title + "h"); let halo = "";
            for (let j = 0; j < (small ? 26 : 60); j++) { const a = q() * 6.283, d = p.r * (0.55 + Math.pow(q(), 1.6) * 1.25); halo += "M" + f1(p.px + d * Math.cos(a)) + " " + f1(p.py + d * Math.sin(a)) + "h0"; }
            if (!small) S.push('<g class="bt-lead" data-i="' + i + '">'); 
            if (!small) { line("M" + f1(p.px + p.r * 1.7) + " " + f1(p.py) + "L" + f1(W + 4) + " " + f1(p.py), c, 1.3, 1, ' stroke-dasharray="1 7"'); S.push("</g>"); }
            S.push('<a href="' + encodeURI(p.filepath) + '" tabindex="-1" aria-hidden="true"><g class="bt-halo" data-i="' + i + '">');
            line(halo, c, small ? 1 : 1.6, 0.7);
            S.push('<circle cx="' + f1(p.px) + '" cy="' + f1(p.py) + '" r="' + f1(p.r) + '" fill="#0f1622"/><circle class="bt-core" cx="' + f1(p.px) + '" cy="' + f1(p.py) + '" r="' + f1(p.r) + '" fill="' + c + '" fill-opacity=".38" stroke="' + c + '" stroke-width="' + (small ? 1.5 : 2.2) + '"/><circle cx="' + f1(p.px) + '" cy="' + f1(p.py) + '" r="' + f1(p.r * 0.28) + '" fill="#fff3d6"/></g></a>');
        });
        svg.innerHTML = S.join("");
        shown.forEach((p, i) => {
            p.halo = svg.querySelector('.bt-halo[data-i="' + i + '"]'); p.lead = svg.querySelector('.bt-lead[data-i="' + i + '"]');
            p.halo.addEventListener("mouseenter", () => mark(p, true)); p.halo.addEventListener("mouseleave", () => mark(p, false));
        });
    }

    fetch("/blog/blog_meta.json").then((r) => r.json()).then((meta) => {
        posts = Object.values(meta).map((p) => {
            const [y, m, d] = p.date.slice(0, 10).split("-").map((v) => parseInt(v, 10));
            return Object.assign({}, p, { y, m, d, topic: topicOf(p) });
        }).sort((a, b) => (b.y - a.y) || (b.m - a.m) || (b.d - a.d));
        buildBar(); buildList(); draw();
        if (posts.some((p) => /\$/.test(p.description || ""))) { const s = el("script"); s.src = "/js/mathjax.js"; document.head.appendChild(s); } // equations in the summaries
        let last = "";
        new ResizeObserver(() => { const now = list.offsetWidth + "x" + list.offsetHeight + "x" + head.offsetHeight; if (now !== last) { last = now; draw(); } }).observe(page);
        if (document.fonts) document.fonts.ready.then(draw);
    }).catch((e) => console.error("Failed to load blog_meta.json", e));
})();
