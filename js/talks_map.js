// Presentation page: puts the talks from /presentation/presentation.toml on the sketched map.
// Needs parse_presentation_toml() from /js/presentation.js.
//
// Remote talk? Add a line  map = "Santa Cruz"  to it in the toml file, to pin it to its host.
// New city? Add it here as  "Place": [longitude, latitude]  (the same spelling as "place" or "map"
// in the toml file), or add a line  lonlat = [longitude, latitude]  to the talk itself.
const TALK_PLACES = {
    "Anqing": [117.05, 30.53], "Barcelona": [2.17, 41.39], "Beijing": [116.4, 39.9],
    "Cambridge": [-71.11, 42.37], // Massachusetts
    "Durham": [-1.58, 54.78], "Hangzhou": [120.16, 30.27], "Huangshan": [118.34, 29.71],
    "Kashiwa": [139.94, 35.9], // Kavli IPMU
    "Leiden": [4.49, 52.16], "Liverpool": [-2.98, 53.41], "Nanjing": [118.8, 32.06],
    "Pasadena": [-118.14, 34.15], "Princeton": [-74.66, 40.35], "Santa Cruz": [-122.03, 36.97], "Shanghai": [121.47, 31.23],
    "St Andrews": [-2.8, 56.34], "Stanford": [-122.17, 37.43], "Tucson": [-110.97, 32.22],
    "Wuhan": [114.3, 30.59], "Yunnan": [102.71, 25.04]
};
const TALK_MAP = { west: -30, east: 328, north: 74, south: -48 }; // edges of world.svg, in degrees
const PIN_GAP = 33; // pins closer than this many pixels are merged into one

(function () {
    const page = document.getElementById("kwtalks");
    if (!page) return;
    const map = page.querySelector(".tk-map"), sheet = page.querySelector(".tk-list");
    const count = page.querySelector(".tk-count"), all = page.querySelector(".tk-all");
    const $ = (q) => page.querySelector(q), view = $(".tk-view"), clip = $(".tk-clip"), up = $(".tk-up");
    const header = document.querySelector("header.topnav");
    let talks = [], pins = [], chosen = { kind: "all" };

    const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
    const at = ([lon, lat]) => ({ x: ((((lon - TALK_MAP.west) % 360) + 360) % 360) / (TALK_MAP.east - TALK_MAP.west), y: (TALK_MAP.north - lat) / (TALK_MAP.north - TALK_MAP.south) });

    function placeNames(group) {
        const n = new Map();
        group.forEach((t) => n.set(t.spot, (n.get(t.spot) || 0) + 1));
        return [...n.entries()].sort((a, b) => b[1] - a[1]).map((e) => e[0]);
    }

    // start with one pin per city, then keep joining the two closest until all are far enough apart
    function makePins() {
        const w = map.clientWidth, h = map.clientHeight, cities = new Map();
        talks.filter((t) => t.pos).forEach((t) => {
            if (!cities.has(t.spot)) cities.set(t.spot, { x: t.pos.x * w, y: t.pos.y * h, talks: [] });
            cities.get(t.spot).talks.push(t);
        });
        const out = [...cities.values()];
        for (;;) {
            let best = PIN_GAP, pair = null;
            for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) {
                const d = Math.hypot(out[i].x - out[j].x, out[i].y - out[j].y);
                if (d < best) { best = d; pair = [i, j]; }
            }
            if (!pair) break;
            const [a, b] = [out[pair[0]], out[pair[1]]], na = a.talks.length, nb = b.talks.length;
            out.splice(pair[1], 1);
            out[pair[0]] = { x: (a.x * na + b.x * nb) / (na + nb), y: (a.y * na + b.y * nb) / (na + nb), talks: a.talks.concat(b.talks) };
        }
        out.forEach((p) => { p.talks.sort((a, b) => a.order - b.order); p.x /= w; p.y /= h; });
        return out.sort((a, b) => a.x - b.x);
    }

    function drawMap() {
        map.querySelectorAll(".tk-pin, .tk-dot").forEach((e) => e.remove());
        const seen = new Set();
        talks.forEach((t) => {
            if (!t.pos || seen.has(t.spot)) return;
            seen.add(t.spot);
            const d = el("span", "tk-dot");
            d.dataset.place = t.spot; d.style.left = t.pos.x * 100 + "%"; d.style.top = t.pos.y * 100 + "%";
            map.appendChild(d);
        });
        pins = makePins();
        pins.forEach((p) => {
            const b = el("button", "tk-pin"), names = placeNames(p.talks), n = p.talks.length;
            b.type = "button"; b.style.left = p.x * 100 + "%"; b.style.top = p.y * 100 + "%";
            b.setAttribute("aria-label", names.join(", ") + ": " + n + (n === 1 ? " talk" : " talks"));
            b.innerHTML = '<svg viewBox="0 0 34 44" aria-hidden="true"><path class="tk-body" d="M17.2 42.6C14.6 35.8 4.2 27.4 3.1 17.3 2.4 8.7 8.8 2.2 16.7 1.9 25.1 1.6 31.4 8 31 16.7 30.4 27 20.1 35.5 17.2 42.6Z"/><path class="tk-line" d="M16 41C13 34 3 26 2.2 16.6 2 8 9.4 1 17.6 1.2 26 1.2 32.4 8.6 31.8 17.2"/><text class="tk-num" x="17" y="22.6">' + n + "</text></svg>";
            const shown = names.length > 3 ? names.slice(0, 3).join(", ") + " +" + (names.length - 3) : names.join(", ");
            b.appendChild(el("span", "tk-tip" + (p.x < 0.3 ? " left" : p.x > 0.7 ? " right" : "") + (p.y < 0.36 ? " low" : ""), shown));
            b.addEventListener("click", () => {
                const again = b.getAttribute("aria-pressed") === "true";
                show(again ? { kind: "all" } : { kind: "pin", key: p.talks[0].order });
                if (!again) { centre(p.x, true); go(rise); }
            });
            p.button = b; map.appendChild(b);
        });
    }

    function row(t) {
        const li = el("li"), invited = /\s*\(invited\)\s*$/i.test(t.title || "");
        li.appendChild(el("p", "tk-date", (t.date || "").replace(/\./g, "")));
        li.appendChild(el("p", "tk-title", t.description || t.title));
        const links = el("p", "tk-links");
        [["slides", t.slide], ["video", t.video]].forEach(([name, url]) => {
            if (!url) return;
            const a = el("a", "", name); a.href = url; a.target = "_blank"; a.rel = "noopener"; links.appendChild(a);
        });
        li.appendChild(links);
        const where = el("p", "tk-where", (t.title || "").replace(/\s*\(invited\)\s*$/i, "") + ", " + (t.place || ""));
        if (invited) { where.append(" · "); where.appendChild(el("b", "", "invited")); }
        li.appendChild(where);
        return li;
    }

    function show(next) {
        chosen = next;
        const pin = next.kind === "pin" ? pins.find((p) => p.talks.some((t) => t.order === next.key)) : null;
        const group = pin ? pin.talks : talks;
        count.textContent = pin ? group.length + " of " + talks.length + " talks" : talks.length + " talks";
        const old = page.querySelector("ol"); old.replaceWith(old.cloneNode(false)); // restarts the fade-in
        const fresh = page.querySelector("ol");
        group.forEach((t) => fresh.appendChild(row(t)));
        up.textContent = group.length + (group.length === 1 ? " talk" : " talks");
        spot = pin ? pin.y : null;
        clip.scrollTop = 0;
        pins.forEach((p) => p.button.setAttribute("aria-pressed", p === pin));
        all.hidden = !pin;
        const on = new Set(pin ? group.map((t) => t.spot) : []);
        map.querySelectorAll(".tk-dot").forEach((d) => d.classList.toggle("on", on.has(d.dataset.place)));
        measure();
    }

    // ---- two scrolls, as on the Collaboration page: over the map, and over the talks -----------------
    // Over the map, scrolling down brings the talks up and scrolling up hides them (#kwtalks scrolls, and
    // everything here follows its position). Over the talks, only their list scrolls: it never hides them.
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    let rise = 1, pan = 0, goal = 0, tick = 0, spot = null;
    function measure() { // the scroll length of #kwtalks is the height of the panel
        const wasUp = rise > 1 && page.scrollTop >= rise - 1;
        rise = sheet.offsetHeight || 1;
        $(".tk-space").style.height = rise + "px";
        if (wasUp) page.scrollTop = rise;
        const ys = pins.map((p) => p.y), mid = spot !== null ? spot : ys.length ? (Math.min(...ys) + Math.max(...ys)) / 2 : 0.35;
        const h = map.offsetHeight, free = view.clientHeight - rise; // the map moves up so that the pins stay in sight above the panel
        goal = Math.min(0, free / 2 + 16 - (map.offsetTop + mid * h));
        follow();
    }
    function follow() { if (!tick) tick = requestAnimationFrame(place); }
    function place() {
        tick = 0;
        const y = Math.max(0, page.scrollTop), t = y >= rise - 1 ? 1 : y / rise, shut = t < 0.02;
        pan = shut || still.matches || Math.abs(goal - pan) < 0.3 ? goal : pan + (goal - pan) * 0.16;
        if (pan !== goal) follow();
        sheet.style.transform = `translate3d(0,${(rise + 24) * (1 - t)}px,0)`;
        map.style.transform = `translate3d(0,${pan * t}px,0)`;
        up.style.opacity = Math.max(0, 1 - t * 4); up.style.pointerEvents = t > 0.2 ? "none" : "";
        if (sheet.inert !== shut) { sheet.inert = shut; page.classList.toggle("open", !shut); up.setAttribute("aria-expanded", !shut); }
    }
    function go(y) { page.scrollTo({ top: y, behavior: still.matches ? "auto" : "smooth" }); }
    function centre(x, glide) { view.scrollTo({ left: x * map.offsetWidth - view.clientWidth / 2, behavior: glide && !still.matches ? "smooth" : "auto" }); }
    sheet.inert = true;
    // a scroll over the map that stops halfway is finished in its direction
    let last = 0, way = 1, held = false, idle = 0;
    function settle() {
        clearTimeout(idle);
        idle = setTimeout(() => { const y = page.scrollTop; if (!held && y > 1 && y < rise - 1) go(way > 0 ? rise : 0); }, 130);
    }
    page.addEventListener("scroll", () => { const y = page.scrollTop; if (y !== last) way = y - last; last = y; follow(); settle(); }, { passive: true });
    page.addEventListener("touchstart", () => { held = true; }, { passive: true });
    ["touchend", "touchcancel"].forEach((n) => page.addEventListener(n, () => { held = false; settle(); }, { passive: true }));
    // the wheel over the talks: the list takes it, also from the panel's title bar
    sheet.addEventListener("wheel", (e) => {
        if (e.ctrlKey) return;
        const open = page.scrollTop >= rise - 1;
        if (open && clip.contains(e.target)) return;
        e.preventDefault();
        if (open) clip.scrollTop += e.deltaY * (e.deltaMode ? 30 : 1);
    }, { passive: false });
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") return go(0);
        const a = document.activeElement;
        if (e.altKey || e.ctrlKey || e.metaKey || (a && a !== document.body && a !== page)) return;
        const by = { ArrowDown: 90, ArrowUp: -90, PageDown: rise * 0.9, PageUp: -rise * 0.9, " ": (e.shiftKey ? -0.9 : 0.9) * rise, Home: -1e6, End: 1e6 }[e.key];
        if (!by) return;
        e.preventDefault();
        if (page.scrollTop >= rise - 1) clip.scrollBy({ top: by, behavior: still.matches ? "auto" : "smooth" }); else if (by > 0) go(rise);
    });
    up.addEventListener("click", () => go(rise));
    $(".tk-down").addEventListener("click", () => go(0));
    view.addEventListener("click", (e) => { if (e.target.closest(".tk-pin")) return; if (page.classList.contains("open")) go(0); else if (chosen.kind !== "all") show({ kind: "all" }); });

    function layout() {
        if (header && !document.querySelector("#topnav-menu.open")) page.style.setProperty("--nav", header.offsetHeight + "px");
        drawMap(); show(chosen);
    }

    fetch("/presentation/presentation.toml").then((r) => r.text()).then((text) => {
        talks = (parse_presentation_toml(text).talk || []).map((t, order) => {
            const spot = t.map || t.place, lonlat = t.lonlat || TALK_PLACES[spot];
            if (!lonlat) console.warn("talks_map.js: no coordinates for", spot, "- the talk is only shown under All talks");
            return Object.assign({ order, spot, pos: lonlat ? at(lonlat) : null }, t);
        });
        layout();
        // on phones the map is wider than the screen: start at the westernmost pin (UK), with East Asia in view
        if (pins.length) view.scrollLeft = pins[0].x * map.offsetWidth - 34;
        let w = map.clientWidth;
        const sizes = new ResizeObserver(measure); sizes.observe(sheet); sizes.observe(view);
        new ResizeObserver(() => { if (map.clientWidth !== w) { w = map.clientWidth; layout(); } }).observe(map);
        if (header) new ResizeObserver(() => { if (!document.querySelector("#topnav-menu.open")) page.style.setProperty("--nav", header.offsetHeight + "px"); }).observe(header);
    }).catch((e) => console.error("Failed to load presentation.toml", e));
    all.addEventListener("click", () => show({ kind: "all" }));
})();
