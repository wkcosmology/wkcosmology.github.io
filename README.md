# Structure of the project

This is a static site (no build step for the pages themselves) with two kinds
of pages: the `main pages` (sticky top nav, dark theme) and the `blog pages`
(hover-reveal table-of-contents rail, light theme).

-   `index.html`: the homepage, which is also the About page (scroll-driven
    hero with photo, bio, experience, education, contact); styled by
    `css/about_hero.css`, animated by `js/about_hero.js`
-   `partials/`
    -   `topnav.html`: shared top-nav markup, fetched client-side by
        `js/sidebar.js` and injected into every main page
-   `about/`
    -   `research.html`: research wheel (hand-drawn SVG, styled by
        `css/research_wheel.css`); each part links to a research subpage
    -   `galaxy_formation.html`, `cosmic_web.html`, `baryon_cycle.html`,
        `smbh_agn.html`, `morphology.html`: research subpages
    -   `publication.html`: selected publications (from `selected.toml`,
        rendered by `js/selected_publications.js`) and the publication list
        (from `publication.toml`, rendered by `js/publication.js`)
    -   `publication_all.html`: full publication list, from `publication.toml`
    -   `publication.toml` / `selected.toml`: publication data files
    -   `image/`: `sketch_*.png` images used by the research subpages
    -   `CV.pdf`
-   `presentation/`
    -   `pre_index.html`: talks page with a world map and the list of talks,
        drawn by `js/talks_map.js` (styled by `css/talks.css`)
    -   `presentation.toml`: the talks data file (parsed by
        `parse_presentation_toml()` in `js/presentation.js`)
-   `blog/`
    -   `blog_index.html`: the blog's landing page, a tree-style catalogue
        with topic filters, drawn by `js/blog_tree.js` from `blog_meta.json`
        (styled by `css/blog_tree.css`)
    -   `blog_header.html`: HTML template used to wrap each generated post
    -   `blog_sidebar.html`: template for the per-post table-of-contents rail
    -   `blog_meta.json`: generated metadata for every post (title, path,
        date, topics, table of contents), written by `scripts/generate_md.js`
    -   `md/`: **source of truth**; write new posts here as Markdown
    -   `html/`: generated output (one full HTML page per post, produced by
        `scripts/generate_md.js`); do not hand-edit
    -   `image/`: images referenced by blog posts
-   `css/`
    -   `styles.css`: styles for the main pages (top nav and shared layout),
        also shared by the blog pages
    -   `about_hero.css`, `research_wheel.css`, `talks.css`, `blog_tree.css`:
        page-specific styles for About, Research, Presentation and the blog
        catalogue
    -   `blog_styles.css`: styles specific to the blog posts
    -   `font/`: self-hosted fonts used by `styles.css` (`Avenir.woff`,
        `Anton-Regular.ttf`)
-   `js/`: browser-loaded scripts
    -   `sidebar.js`: fetches and injects `partials/topnav.html` into main
        pages, and the blog header/table-of-contents into blog posts
    -   `about_hero.js`: scroll effect on the About page
    -   `publication.js` / `selected_publications.js`: render
        `about/publication.toml` / `about/selected.toml`
    -   `pub_chart.js`: publication chart on `publication_all.html`
    -   `presentation.js`: parser for `presentation/presentation.toml`
    -   `talks_map.js`: world map and talk list on the Presentation page
    -   `blog_tree.js`: blog catalogue on `blog/blog_index.html`
    -   `mathjax.js`: MathJax configuration for blog posts
-   `scripts/`: Node build tooling (not shipped to the site)
    -   `generate_md.js`: converts `blog/md/*.md` into `blog/html/*.html` and
        regenerates `blog/blog_meta.json`
-   `image/`: site-wide images
    -   top level: favicon, social icons in the top nav, `background.jpg`
    -   `about/`: About page photo and hero images
    -   `wheel/`: research wheel artwork and background
    -   `talks/`: world map, background and hand-drawn font for the
        Presentation page
    -   `blog/`: background, spiral and hand-drawn font for the blog catalogue
    -   `selected/`: figures for the selected publications (file names are
        given in `about/selected.toml`)
    -   `icon/`: `time_icon.jpg`, used by `styles.css`
-   `CNAME`: custom domain for GitHub Pages
-   `GITHUB-PAGES-SERVER`: present at the repo root; purpose unknown, left
    untouched

# Workflow for writing a blog post

1.  Write the post in Markdown under `blog/md/`.
2.  From `scripts/`, run `node generate_md.js` to regenerate the
    corresponding file(s) in `blog/html/` and `blog/blog_meta.json`.
3.  Stage, commit, and push.
