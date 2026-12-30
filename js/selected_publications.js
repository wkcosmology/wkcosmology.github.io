// Draw the selected papers from /about/selected.toml
// Needs parse_pub_toml() from /js/publication.js, so load that file first.

var SELECTED_THEME_COLOURS = {
    "Baryon cycle": "#e3a857",
    "Cosmic web": "#e3a857",
    "Morphology": "#e3a857",
    "Black holes and AGN": "#e3a857"
};

// The tags at the top of the page, in this order: [theme in selected.toml, name shown on the page].
// Choosing a tag shows only its papers. The choice is kept in the address, such as publication.html#cosmic-web
var SELECTED_TAGS = [
    ["Cosmic web", "Cosmic web"],
    ["Baryon cycle", "Baryon cycle"],
    ["Morphology", "Morphology"],
    ["Black holes and AGN", "SMBH & AGN"]
];

function selected_theme_name(theme) {
    var tag = SELECTED_TAGS.find(function (t) { return t[0] === theme; });
    return tag ? tag[1] : theme;
}

// a paper can have several themes, separated by commas: theme = "Morphology, Black holes and AGN"
function selected_themes(entry) {
    return String(entry.theme || "").split(",").map(function (t) { return t.trim(); }).filter(Boolean);
}

function selected_slug(name) { return name.toLowerCase().replace(/[^a-z]+/g, "-"); }

function build_selected_tags(target) {
    var bar = selected_el("div", "kwpub-tags");
    bar.setAttribute("role", "group");
    bar.setAttribute("aria-label", "Show papers by topic");
    var buttons = [];
    function choose(theme) {
        buttons.forEach(function (b) { b.el.setAttribute("aria-pressed", String(b.theme === theme)); });
        Array.from(target.children).forEach(function (paper) {
            paper.hidden = theme !== null && paper.dataset.themes.split("|").indexOf(theme) < 0;
        });
    }
    function from_address() {
        var b = buttons.find(function (b) { return b.theme && "#" + selected_slug(b.name) === location.hash; });
        choose(b ? b.theme : null);
    }
    [[null, "All"]].concat(SELECTED_TAGS).forEach(function (t) {
        var b = selected_el("button", "kwpub-tag");
        b.type = "button";
        b.textContent = t[1];
        b.style.setProperty("--tag", SELECTED_THEME_COLOURS[t[0]] || "#e3a857");
        b.addEventListener("click", function () {
            choose(t[0]);
            history.replaceState(null, "", location.pathname + location.search + (t[0] ? "#" + selected_slug(t[1]) : ""));
        });
        buttons.push({ theme: t[0], name: t[1], el: b });
        bar.appendChild(b);
    });
    window.addEventListener("hashchange", function () { // a tag on a paper was chosen, or the back button
        from_address();
        if (bar.getBoundingClientRect().top < 0) bar.scrollIntoView();
    });
    target.parentNode.insertBefore(bar, target);
    from_address();
}

// escape HTML, then allow **bold**, _{sub} and ^{sup}
function selected_markup(str) {
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
        .replace(/_\{(.+?)\}/g, "<sub>$1</sub>")
        .replace(/\^\{(.+?)\}/g, "<sup>$1</sup>");
}

function selected_el(tag, class_name, html) {
    var el = document.createElement(tag);
    if (class_name) el.className = class_name;
    if (html !== undefined) el.innerHTML = html;
    return el;
}

function build_selected_paper(entry) {
    var paper = selected_el("div", "kwpub-paper");
    paper.dataset.themes = selected_themes(entry).join("|");
    var top = selected_el("div", "kwpub-top");
    var url = entry.arxiv ? "https://arxiv.org/abs/" + entry.arxiv : null;

    if (entry.figure) {
        var holder = selected_el(url ? "a" : "div", "kwpub-figlink");
        if (url) holder.href = url;
        var img = selected_el("img", "kwpub-fig");
        img.loading = "lazy";   // load each figure only when it is near the screen
        img.decoding = "async";
        img.src = "/image/selected/" + entry.figure;
        img.alt = entry.alt || "";
        holder.appendChild(img);
        top.appendChild(holder);
    } else {
        paper.classList.add("kwpub-nofig");
    }

    var head = selected_el("div", "kwpub-head");
    var themes = selected_themes(entry);
    if (themes.length) {
        var row = selected_el("div", "kwpub-themes");
        themes.forEach(function (name) {
            var known = SELECTED_TAGS.some(function (t) { return t[0] === name; });
            var tag = selected_el(known ? "a" : "span", "kwpub-theme", selected_markup(selected_theme_name(name)));
            if (known) { tag.href = "#" + selected_slug(selected_theme_name(name)); tag.title = "Show all papers with this tag"; }
            row.appendChild(tag);
        });
        head.appendChild(row);
    }
    head.appendChild(selected_el("h2", "kwpub-title", selected_markup(entry.title || "[Title missing]")));

    var venue = selected_el("div", "kwpub-venue", selected_markup(entry.journal || ""));
    function add_link(text, href) {
        if (venue.textContent) venue.appendChild(document.createTextNode(", "));
        var a = selected_el("a");
        a.href = href;
        a.textContent = text;
        venue.appendChild(a);
    }
    if (url) add_link("arXiv:" + entry.arxiv, url);
    if (entry.blog) add_link("blog post", entry.blog);
    head.appendChild(venue);
    top.appendChild(head);
    paper.appendChild(top);

    // point1, point2, ... in number order
    var keys = Object.keys(entry)
        .filter(function (k) { return /^point\d+$/.test(k); })
        .sort(function (a, b) { return a.slice(5) - b.slice(5); });
    if (keys.length) {
        var ul = selected_el("ul", "kwpub-points");
        keys.forEach(function (k) {
            ul.appendChild(selected_el("li", "", selected_markup(entry[k])));
        });
        paper.appendChild(ul);
    }
    return paper;
}

function display_selected_publications() {
    var target = document.querySelector("#kwpub-list");
    fetch("/about/selected.toml", { cache: "no-cache" })
        .then(function (r) {
            if (!r.ok) throw new Error("HTTP " + r.status);
            return r.text();
        })
        .then(function (text) {
            var papers = parse_pub_toml(text).paper || [];
            papers.forEach(function (entry) {
                if (entry.hidden !== true) target.appendChild(build_selected_paper(entry));
            });
            build_selected_tags(target);
        })
        .catch(function (e) {
            console.error("Failed to load selected.toml", e);
            target.textContent = "The selected papers could not be loaded. The full list is linked below.";
        });
}
