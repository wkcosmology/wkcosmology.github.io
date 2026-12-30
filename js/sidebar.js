// Bright and dark mode. Dark is the default; the sun / moon button in the menu switches, and the choice is remembered.
// The bright colours are in /css/theme.css and the bright images in /image/light/ (same names as in /image/).
const THEME_IMAGES = /^\/image\/(selected|wheel|blog)\/[^?]+\.webp/; // pictures with a bright version
function theme_is_light() {
    try { return localStorage.getItem("theme") === "light"; } catch (e) { return document.documentElement.classList.contains("light"); }
}
function theme_pictures(root) {
    let light = document.documentElement.classList.contains("light");
    root.querySelectorAll("img, image").forEach(function (el) {
        let name = el.localName === "img" ? "src" : "href", now = el.getAttribute(name) || "", dark = now.replace("/image/light/", "/image/");
        if (!THEME_IMAGES.test(dark)) return;
        let want = light && !el.no_light ? dark.replace("/image/", "/image/light/") : dark;
        el.classList.toggle("kw-invert", light && !!el.no_light);
        if (want === now) return;
        if (light) el.addEventListener("error", function () { el.no_light = true; theme_pictures(el.parentNode); }, { once: true }); // no bright version yet
        el.setAttribute(name, want);
    });
}
const theme_watch = new MutationObserver(function (list) {
    if (list.some(function (m) { return m.addedNodes.length; })) theme_pictures(document);
});
function theme_apply(light) {
    document.documentElement.classList.toggle("light", light);
    theme_watch.disconnect();
    if (light) theme_watch.observe(document.documentElement, { childList: true, subtree: true }); // pictures added later
    theme_pictures(document);
    let button = document.querySelector(".theme-switch"), text = light ? "Switch to dark mode" : "Switch to bright mode";
    if (button) { button.title = text; button.setAttribute("aria-label", text); }
}
function theme_switch() {
    let light = !document.documentElement.classList.contains("light");
    try { localStorage.setItem("theme", light ? "light" : "dark"); } catch (e) {}
    theme_apply(light);
}
if (!location.pathname.startsWith("/blog/html/")) { // the blog posts are white already
    theme_apply(theme_is_light());
    window.addEventListener("pageshow", function (e) { if (e.persisted) theme_apply(theme_is_light()); }); // back button
    window.addEventListener("storage", function (e) { if (e.key === "theme") theme_apply(theme_is_light()); }); // other tabs
}

// subpages without their own tab in the menu: page file name -> tab to underline
const NAV_PARENT = {
    cosmic_web: "research",
    baryon_cycle: "research",
    smbh_agn: "research",
    morphology: "research",
    galaxy_formation: "research",
    publication_all: "publication",
};

// The menu bar at the top of every page. Edit the menu here: it is part of this script so that it appears together
// with the page, without a flash. The icons are written into the script as well (ICON).
const ICON = {
    github: "data:image/svg+xml,%3Csvg enable-background=%22new 0 0 24 24%22 height=%22512%22 viewBox=%220 0 24 24%22 width=%22512%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cpath d=%22m12 .5c-6.63 0-12 5.28-12 11.792 0 5.211 3.438 9.63 8.205 11.188.6.111.82-.254.82-.567 0-.28-.01-1.022-.015-2.005-3.338.711-4.042-1.582-4.042-1.582-.546-1.361-1.335-1.725-1.335-1.725-1.087-.731.084-.716.084-.716 1.205.082 1.838 1.215 1.838 1.215 1.07 1.803 2.809 1.282 3.495.981.108-.763.417-1.282.76-1.577-2.665-.295-5.466-1.309-5.466-5.827 0-1.287.465-2.339 1.235-3.164-.135-.298-.54-1.497.105-3.121 0 0 1.005-.316 3.3 1.209.96-.262 1.98-.392 3-.398 1.02.006 2.04.136 3 .398 2.28-1.525 3.285-1.209 3.285-1.209.645 1.624.24 2.823.12 3.121.765.825 1.23 1.877 1.23 3.164 0 4.53-2.805 5.527-5.475 5.817.42.354.81 1.077.81 2.182 0 1.578-.015 2.846-.015 3.229 0 .309.21.678.825.56 4.801-1.548 8.236-5.97 8.236-11.173 0-6.512-5.373-11.792-12-11.792z%22 fill=%22%23212121%22/%3E%3C/svg%3E",
    facebook: "data:image/svg+xml,%3Csvg id=%22Capa_1%22 enable-background=%22new 0 0 512 512%22 height=%22512%22 viewBox=%220 0 512 512%22 width=%22512%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cpath d=%22m512 256c0-141.4-114.6-256-256-256s-256 114.6-256 256 114.6 256 256 256c1.5 0 3 0 4.5-.1v-199.2h-55v-64.1h55v-47.2c0-54.7 33.4-84.5 82.2-84.5 23.4 0 43.5 1.7 49.3 2.5v57.2h-33.6c-26.5 0-31.7 12.6-31.7 31.1v40.8h63.5l-8.3 64.1h-55.2v189.5c107-30.7 185.3-129.2 185.3-246.1z%22/%3E%3C/svg%3E",
    orcid: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAIAAAACACAMAAAD04JH5AAAAGXRFWHRTb2Z0d2FyZQBBZG9iZSBJbWFnZVJlYWR5ccllPAAAADlQTFRFQEBAv7+/EBAQgICA7+/v39/ff39/z8/PICAgMDAwj4+PcHBwr6+vn5+fUFBQYGBg////AAAA////z8sumAAAABN0Uk5T////////////////////////ALJ93AgAAAPmSURBVHjazJvZcsMgDEUFBmyDN/X/P7ZJU2+JQWCj4Dt96HTScsoihBb4OSEtjAOQuEgCOCP0mb8Fqb8gzHbkvSQYwQqgLSApsJoHQNsWI9UmMMQCdAMmaehyAijbYLIaqzIBKCPxlKRRGQBODx+JQAF0DV5S010C0ICXBfo8gMEsMicBdIuZFJoEP0AvMZtknw7gMKtcIoBqMbNalQJQN5hdTR0PUEtkkKxjAXjG9xAcAPTIpj4GoEZG1TQA1/z7VgG+Ov4BwRuAapBZjQoCHNsf6YToxlwWKQTgPEZsekpIDqsM9AGUr/GnKdf57HwA+vhfrKZZmTaI1B4AzwUkFoBcNyQcA/j8nxWgynUUzBGARhJgzHYY9QGA1/90uffAbhGW77qA8cq9AtuTABEmUL4WwbIYRIjywIeqcpmNtNkDKOY76Mi87QAMfl1mC/D9CVim4AVgsYDsBqApAdCsAF34k2P1UvP5ow8NINNswR8AEf+ZbTEcmedP6S7yyA4zgMasAE/VLmYi9D+AzQ8wTSridW3/AVoOgAcCeXe0LwBqBc4CPBaipdcAIozAaYBJjeQaQMARiADot0fQCqHeERzlFjy+8AIAfAbMq3pHEJ7fJ4DICvBn4qrtRARXQTwATHaAxzxUGwIIXolAb4ETAM+AzLoTZWgTwI9kAUDsF4LAVSN/QCMTwIYg8CkNgg1gJQgEXQQYPoDFnw98zIDjA0CYAfzT7AAYAdZF8DoIwAvQkBYZYjyo8wDYUdtQxqRELgCM8xR4/09mAEmeA2YAJF/W3AA9FeDiBqgoS8ANMJYGgLsAqFIAQ+kZoDchrylGSwBI3suINkTMt+FqikcvgGMFmPfg1HodEsMK0FGn0HA6pRuHpPc7pZoTYHkgDX63nO1h8hcQnsNGgYcJ09NstwMC3gDT4/R/h9OvQ8PyPJ8jQBFRCpE9QLEZX0W8zC6HaPy/O6xBipYI0VgGAGmjwkT2cpjOAzDqdfyeDNNdCVTCYYhIb2OFdKDySqgW3m/30e6DZMF6BMsXrJ6i8t2aJ1wfHaYcYhMWZwGoUHEXm7I5B6AoV6eJTlqdAdAVecva6LRdMoDqI4qAd2m78JWYBKC7Kq4O1MSnblt4SX7+6F3xKbO31O33c7cmIX3PoY/0PWULcqtLKOHgEKQUsXBIp5TxMO7AuEKm/GrTSrmyy1vKxVlNuosd+sv5xm+M79ILGtk2wA1LOosXtZYv6y1f2Fy+tLt8cXv58v7yDQ7lWzzKN7ncoM0nZ6NTe6rRqXyr1w2a3cq3+92g4bF8y+cNml5v0PZ7h8bnG7R+36H5naP9/1eAAQDKFR5chHNwEwAAAABJRU5ErkJggg==",
    email: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAMAAACdt4HsAAAAwFBMVEUAAAAAAABVVVUAAAAAAAAAAAABAQAAAAA7OzsAAAAoKCh/f3////8aGhoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADGzVwRAAAAQHRSTlP9AgOKTa4vzARxBgIBCgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVKvCZgAAAhlJREFUeNq1l4uShSAIhjEVL7Xv/7rbqUxAKnPPMrPOnFb+9MMQwNwYus3wbg6sf5NhQ958kw9wWvCpqIjJHwHxKK7eljifIhaLOvFfBaSkcR4uzLt2ESAeGRfgxoKTiwDh7+HBvHgjh+igw9zGSYVoocssXQSF6KHTvA6x2/+jMLcQX/gfKDnEV/6bQmQQLby0QhJexK+JZoVoYMD2TYAZAEDP5CaAMGR4CEQTxgTCDjGPEKwcYZRAoQAKgXSV/5JCAbQzlDr9P6dpFVAQ2uXIjnRQDmuIqwDbQUnFvs2/viRovgfgC0s/4QwR9z+f8/mrgBebKm9C6o91ZZbHATgCS/aKNf9i/fdi+VkCI7HGc5Gu+LsanR/B0gAKgcwdIgnf/pMLIDglTVAFQxc0NdF0msDENl2RaLlLE9imndhJUPab5FGgXPFevQnyo0DW8jw9mB0MylzbbEyDiCrEfUg1FlcXKLYHiRULJH/rEJWjzD5CJ/0FxNB+TKIIQpQfdvMxpUuIhlYSOsQkE4pVKjkxWJlQGATbZjIxsM85NEnVmgeb5XSR1h8F+PvwOxfL36+2efxy3QSGb1dXS5zRAuNrJU4eK7IyrRMHyrzM6sT3hWZmdWJ8XerG7xfby5tyf9E7lu6GY77oWHpbnnjRsUydTVf+z7YvPjee8a7tO3rXm9a3o3feV3LVfE9t73zkSjZEpf1flHmzMb+asg3GOGHLnQAAAABJRU5ErkJggg==",
};
const TOPNAV = `
<a class="topnav-brand" href="/index.html">
    <span class="topnav-brand-text">
        <span class="topnav-title">Kosmos</span>
        <span class="topnav-tagline">This is Kai's cosmos: Kosmos!</span>
    </span>
</a>

<button
    class="topnav-toggle"
    id="topnav-toggle"
    type="button"
    aria-label="Toggle navigation"
    aria-expanded="false"
    aria-controls="topnav-menu"
>
    <span></span>
    <span></span>
    <span></span>
</button>

<nav class="topnav-menu" id="topnav-menu">
    <div class="topnav-links">
        <a href="/index.html" id="index">About</a>
        <a href="/about/research.html" id="research">Research</a>
        <a href="/about/publication.html" id="publication">Publication</a>
        <a href="/about/collaboration.html" id="collaboration">Collaboration</a>
        <a href="/presentation/pre_index.html" id="pre_index">Presentation</a>
        <a href="/blog/blog_index.html" id="blog_index">Blog</a>
    </div>
    <div class="topnav-social">
        <a href="https://github.com/wkcosmology" target="_blank" rel="noopener">
            <img src="${ICON.github}" decoding="sync" alt="GitHub" />
        </a>
        <a href="https://www.facebook.com/wkcosmology" target="_blank" rel="noopener">
            <img src="${ICON.facebook}" decoding="sync" alt="Facebook" />
        </a>
        <a href="https://orcid.org/0000-0002-3775-0484" target="_blank" rel="noopener">
            <img src="${ICON.orcid}" decoding="sync" alt="ORCID" />
        </a>
        <a href="mailto:wkcosmology@gmail.com">
            <img src="${ICON.email}" decoding="sync" alt="Email" />
        </a>
        <button class="theme-switch" type="button" onclick="theme_switch()" aria-label="Switch to bright mode" title="Switch to bright mode">
            <svg class="sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3l1.7 1.7M17 17l1.7 1.7M18.7 5.3L17 7M7 17l-1.7 1.7"/></svg>
            <svg class="moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.6A8.4 8.4 0 0 1 9.4 4 8.4 8.4 0 1 0 20 14.6z"/></svg>
        </button>
    </div>
</nav>
`;

// display the sticky top navigation bar for main pages
function display_topnav() {
    let topnav = document.querySelector("#topnav");
    topnav.innerHTML = TOPNAV;
    theme_apply(document.documentElement.classList.contains("light")); // the name of the sun / moon button

    let file = location.href.split("/").pop().split(/[.?#]/)[0];
    if (file === "") file = "index";
    // subpages underline the tab they belong to
    let parent = typeof NAV_PARENT === "undefined" ? undefined : NAV_PARENT[file];
    let select = topnav.querySelector("#" + CSS.escape(parent || file));
    if (select) select.className = "select";

    let toggle = topnav.querySelector("#topnav-toggle");
    let menu = topnav.querySelector("#topnav-menu");
    toggle.addEventListener("click", function () {
        let isOpen = menu.classList.toggle("open");
        toggle.classList.toggle("open", isOpen);
        toggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
    });

    // close the mobile menu after a nav link is tapped
    menu.querySelectorAll("a").forEach(function (link) {
        link.addEventListener("click", function () {
            menu.classList.remove("open");
            toggle.classList.remove("open");
            toggle.setAttribute("aria-expanded", "false");
        });
    });
}

// display the sidebar header for blog page
function display_blog_sidebar_header() {
    let header = document.querySelector("#blog_sidebar_header");
    fetch("/blog/blog_sidebar.html")
        .then((response) => response.text())
        .then((response) => {
            header.innerHTML += response;
        });
}

// read json file recursively to get the sidebar hierarchy
function read_sidebar(ol, sidebar, k, lvl_cur) {
    for (var i = k; i < sidebar.length; i++) {
        if (sidebar[i]["lvl"] == lvl_cur + 1) {
            var ol_next = document.createElement("ol");
            var ret = read_sidebar(ol_next, sidebar, i, lvl_cur + 1);
            ol.appendChild(ret[0]);
            i = ret[1];
            // add collapsable function
            ol_next.classList.add("collapsed");
            ret[0].previousElementSibling.addEventListener(
                "click",
                function () {
                    this.nextElementSibling.classList.toggle("collapsed");
                }
            );
        } else if (sidebar[i]["lvl"] == lvl_cur) {
            var li_tmp = document.createElement("li");
            var a_tmp = document.createElement("a");
            var title = sidebar[i]["content"];
            a_tmp.appendChild(document.createTextNode(title));
            a_tmp.title = sidebar[i]["slug"];
            a_tmp.href = "#" + sidebar[i]["slug"];
            li_tmp.appendChild(a_tmp);
            ol.appendChild(li_tmp);
        } else if (sidebar[i]["lvl"] == lvl_cur - 1) {
            return [ol, i - 1];
        }
    }
    return [ol, i];
}

// display the sidebar content for the blog page
function display_blog_sidebar_content() {
    let content = document.querySelector("#blog_sidebar_content");
    var entries = JSON.parse(
        $.getJSON({ url: "/blog/blog_meta.json", async: false }).responseText
    );
    let blog_name = location.href.split("/").pop().split(".")[0] + ".md";
    var ol = document.createElement("ol");
    let sidebar = read_sidebar(ol, entries[blog_name]["toc"], 0, 1)[0];
    content.appendChild(sidebar);
}

// two extra fonts for headings and sketches; loaded from here so that they do not hold up the page
(function () {
    let fonts = document.createElement("link");
    fonts.rel = "stylesheet";
    fonts.href = "https://fonts.googleapis.com/css2?family=Merriweather:wght@300;400;700&family=Poppins:wght@400;500;600&display=swap";
    document.head.appendChild(fonts);
})();
