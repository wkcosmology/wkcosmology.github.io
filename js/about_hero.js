// About page: turns the scroll position into the four values that css/about_hero.css uses.
(function () {
    const hero = document.getElementById("kwhero");
    if (!hero) return;
    const view = hero.querySelector(".kw-view");
    const pane = hero.querySelector(".kw-window");
    const intro = hero.querySelector(".kw-intro");
    const card = hero.querySelector(".kw-card");
    const sharp = hero.querySelector(".kw-sharp");
    const header = document.querySelector("header.topnav");
    const set = (name, value) => hero.style.setProperty(name, value);
    const unit = (v) => Math.min(1, Math.max(0, v));
    let travel = 1, extra = 0, waiting = false;

    function measure() {
        // the closed menu bar, without the opened phone menu
        const menu = document.querySelector("#topnav-menu.open");
        if (header && !menu) set("--nav", header.offsetHeight + "px");
        set("--cw", card.offsetWidth + "px"); set("--ch", card.offsetHeight + "px");
        travel = Math.max(1, 0.95 * view.offsetHeight);
        extra = Math.max(0, intro.offsetHeight - pane.clientHeight); // part of the text that does not fit
        hero.style.height = view.offsetHeight + travel + extra + "px";
        draw();
    }
    function draw() {
        waiting = false;
        const t = Math.max(0, window.scrollY) / travel;
        const q = unit((t - 0.64) / 0.34);
        const p = unit(t / 0.7);
        set("--p", p.toFixed(4));
        sharp.style.visibility = p < 0.95 ? "visible" : "hidden"; // no links on a picture you cannot see
        set("--q", q.toFixed(4));
        set("--y", Math.min(extra, Math.max(0, window.scrollY - travel)).toFixed(1) + "px");
        intro.style.visibility = q > 0 ? "visible" : "hidden";
    }
    window.addEventListener("scroll", () => {
        if (!waiting) { waiting = true; requestAnimationFrame(draw); }
    }, { passive: true });
    window.addEventListener("resize", measure);
    if (window.ResizeObserver) { const o = new ResizeObserver(measure); if (header) o.observe(header); o.observe(intro); o.observe(card); }
    measure();
})();
