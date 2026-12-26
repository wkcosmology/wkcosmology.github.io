// Draw the selected papers from /about/selected.toml
// Needs parse_pub_toml() from /js/publication.js, so load that file first.

var SELECTED_THEME_COLOURS = {
    "Baryon cycle": "#ebc270",
    "Cosmic web": "#70a3eb",
    "Morphology": "#eba970",
    "Black holes and AGN": "#70ebe7"
};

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
    var top = selected_el("div", "kwpub-top");
    var url = entry.arxiv ? "https://arxiv.org/abs/" + entry.arxiv : null;

    if (entry.figure) {
        var holder = selected_el(url ? "a" : "div", "kwpub-figlink");
        if (url) holder.href = url;
        var img = selected_el("img", "kwpub-fig");
        img.src = "/image/selected/" + entry.figure;
        img.alt = entry.alt || "";
        holder.appendChild(img);
        top.appendChild(holder);
    } else {
        paper.classList.add("kwpub-nofig");
    }

    var head = selected_el("div", "kwpub-head");
    if (entry.theme) {
        var theme = selected_el("div", "kwpub-theme", selected_markup(entry.theme));
        theme.style.color = SELECTED_THEME_COLOURS[entry.theme] || "#d8c9a8";
        head.appendChild(theme);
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
        })
        .catch(function (e) {
            console.error("Failed to load selected.toml", e);
            target.textContent = "The selected papers could not be loaded. The full list is linked below.";
        });
}
