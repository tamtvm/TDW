// Site-wide custom header, sidebar, pager n footer
// NAV_DATA must be loaded

// Normalizes a pathname so "/TDW/about" and "/TDW/about.html" are treated as the same page
function normalizePath(path) {
  return path.endsWith(".html") ? path.slice(0, -5) : path;
}

// URL/DOM safe slugy
function slugify(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-");
}

// DOM safe id fragment /TDW/gamemodes/ctw to tdw-gamemodes-ctw
function pathToId(path) {
  return path.replace(/^\/+/, "").replace(/[\/\s]+/g, "-").toLowerCase();
}

function buildNavTree(navData) {
  const toNode = (label, href, depth, rawChildren) => ({
    domId: href ? pathToId(href) : `sec-${slugify(label)}`,
    label,
    href: href || null,
    depth,
    children: rawChildren && rawChildren.length ? rawChildren : null,
  });

  const pagesToNodes = (pages, depth) =>
    (pages || []).map((page) => toNode(page.title, page.href, depth, null));

  return navData.map((section) => {
    if (section.subcategories) {
      const children = section.subcategories.map((sub) =>
        toNode(sub.name, sub.href, 1, pagesToNodes(sub.pages, 2))
      );
      return toNode(section.category, section.href, 0, children);
    }
    return toNode(section.category, section.href, 0, pagesToNodes(section.pages, 1));
  });
}

function computeActiveState(tree, currentPath) {
  const activeAncestry = new Set();
  let activeId = null;

  const visit = (node) => {
    const isSelf = node.href === currentPath;
    let hasActiveChild = false;
    if (node.children) {
      node.children.forEach((child) => {
        if (visit(child)) hasActiveChild = true;
      });
    }
    if (isSelf) activeId = node.domId;
    if (isSelf || hasActiveChild) {
      activeAncestry.add(node.domId);
      return true;
    }
    return false;
  };

  tree.forEach(visit);
  return { activeAncestry, activeId };
}

const NAV_CHEVRON_SVG =
  '<svg class="nav-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
  '<path d="M9 6l6 6-6 6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function renderNavNode(node, treeState) {
  const { activeAncestry, activeId, expandedIds } = treeState;
  const isOnActivePath = activeAncestry.has(node.domId);
  const isActivePage = node.domId === activeId;
  const hasChildren = !!node.children;
  const isDisabled = !node.href && !hasChildren;
  const isExpanded = hasChildren && expandedIds.has(node.domId);

  const isPill = isActivePage || (node.depth === 0 && isOnActivePath);
  const rowStateClass = isPill ? " is-current" : isOnActivePath ? " is-active-path" : "";
  const label = `<span class="nav-label">${node.label}</span>`;

  let rowHtml;
  if (isDisabled) {
    rowHtml = `<span class="nav-row nav-row--disabled" aria-disabled="true" title="Coming soon">${label}</span>`;
  } else if (hasChildren && node.href) {
    rowHtml = `
      <span class="nav-row nav-row--split${rowStateClass}">
        <a href="${node.href}" class="nav-row-link">${label}</a>
        <button type="button" class="nav-row-toggle" data-nav-toggle="${node.domId}"
          aria-expanded="${isExpanded}" aria-controls="panel-${node.domId}" aria-label="Toggle ${node.label} section">${NAV_CHEVRON_SVG}</button>
      </span>`;
  } else if (hasChildren) {
    rowHtml = `
      <button type="button" class="nav-row nav-row--toggle${rowStateClass}" data-nav-toggle="${node.domId}"
        aria-expanded="${isExpanded}" aria-controls="panel-${node.domId}">${label}${NAV_CHEVRON_SVG}</button>`;
  } else {
    rowHtml = `<a href="${node.href}" class="nav-row nav-row--link${rowStateClass}">${label}</a>`;
  }

  let panelHtml = "";
  if (hasChildren) {
    const childrenHtml = node.children.map((child) => renderNavNode(child, treeState)).join("");
    panelHtml = `
      <div class="nav-panel${isExpanded ? " is-expanded" : ""}" id="panel-${node.domId}">
        <div class="nav-panel-inner">
          <ul class="nav-tree">${childrenHtml}</ul>
        </div>
      </div>`;
  }

  return `<li class="nav-item">${rowHtml}${panelHtml}</li>`;
}

class SiteHeader extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <div class="header-inner">
        <a class="header-brand" href="/TDW/index.html">The Defender's Wiki</a>
        <button class="menu-toggle" aria-label="Toggle navigation" aria-expanded="false">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M3 6h18M3 12h18M3 18h18" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
          </svg>
        </button>
      </div>
      <div class="sidebar-backdrop"></div>
    `;

    const menuToggle = this.querySelector(".menu-toggle");
    const backdrop = this.querySelector(".sidebar-backdrop");

    const closeMenu = () => {
      document.body.classList.remove("sidebar-open");
      menuToggle.setAttribute("aria-expanded", "false");
    };

    menuToggle.addEventListener("click", () => {
      const isOpen = document.body.classList.toggle("sidebar-open");
      menuToggle.setAttribute("aria-expanded", String(isOpen));
    });

    backdrop.addEventListener("click", closeMenu);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeMenu();
    });
  }
}

class SiteSidebar extends HTMLElement {
  connectedCallback() {
    const currentPath = normalizePath(window.location.pathname);
    const tree = buildNavTree(NAV_DATA);
    const { activeAncestry, activeId } = computeActiveState(tree, currentPath);
    const expandedIds = new Set(activeAncestry);

    const treeState = { activeAncestry, activeId, expandedIds };
    const itemsHtml = tree.map((node) => renderNavNode(node, treeState)).join("");
    this.innerHTML = `
      <nav class="sidebar-nav" aria-label="Site navigation">
        <ul class="nav-tree">${itemsHtml}</ul>
      </nav>`;

    this.addEventListener("click", (event) => {
      const toggle = event.target.closest("[data-nav-toggle]");
      if (!toggle) return;

      const id = toggle.dataset.navToggle;
      const panel = this.querySelector(`[id="panel-${id}"]`);
      if (!panel) return;

      const nowExpanded = panel.classList.toggle("is-expanded");
      toggle.setAttribute("aria-expanded", String(nowExpanded));
    });
  }
}

class SiteFooter extends HTMLElement {
  connectedCallback() {
    const year = new Date().getFullYear();
    this.innerHTML = `
      <p>pgm test !</p>
    `;
  }
}

class SiteToc extends HTMLElement {
  connectedCallback() {
    const headings = document.querySelectorAll("main h2");

    if (headings.length === 0) {
      this.innerHTML = "";
      return;
    }

    const getHeadingText = (heading) => {
      const clone = heading.cloneNode(true);
      const copyButton = clone.querySelector(".copyReferenceButton");
      if (copyButton) copyButton.remove();
      return clone.textContent.trim();
    };

    const links = Array.from(headings)
      .map((heading) => {
        const text = getHeadingText(heading);
        if (!heading.id) {
          heading.id = slugify(text);
        }
        const level = heading.tagName.toLowerCase();
        return `<li class="toc-item toc-${level}"><a href="#${heading.id}">${text}</a></li>`;
      })
      .join("");

    this.innerHTML = `
      <div class="toc-inner">
        <h3 class="toc-heading">On this page</h3>
        <ul class="toc-list">${links}</ul>
      </div>
    `;
  }
}

class SitePager extends HTMLElement {
  connectedCallback() {
    const flatPages = [];

    NAV_DATA.forEach((section) => {
      if (section.href) {
        flatPages.push({ title: section.category, href: section.href });
      }
      if (section.pages) {
        section.pages.forEach((page) => flatPages.push({ title: page.title, href: page.href }));
      }
      if (section.subcategories) {
        section.subcategories.forEach((sub) => {
          if (sub.href) {
            flatPages.push({ title: sub.name, href: sub.href });
          }
          if (sub.pages) {
            sub.pages.forEach((page) => flatPages.push({ title: page.title, href: page.href }));
          }
        });
      }
    });

    const currentPath = normalizePath(window.location.pathname);
    const currentIndex = flatPages.findIndex((page) => page.href === currentPath);

    if (currentIndex === -1) {
      this.innerHTML = "";
      return;
    }

    const prev = flatPages[currentIndex - 1];
    const next = flatPages[currentIndex + 1];

    const prevHtml = prev
      ? `<a class="pager-link pager-prev" href="${prev.href}"><span class="pager-arrow">&lsaquo;</span> ${prev.title}</a>`
      : "<span></span>";
    const nextHtml = next
      ? `<a class="pager-link pager-next" href="${next.href}">${next.title} <span class="pager-arrow">&rsaquo;</span></a>`
      : "<span></span>";

    this.innerHTML = `
      <nav class="pager-nav">
        ${prevHtml}
        ${nextHtml}
      </nav>
    `;
  }
}

class SiteBackToTop extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <button type="button" class="back-to-top" aria-label="Back to top">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 19V5M5 12l7-7 7 7" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>
    `;

    const button = this.querySelector(".back-to-top");
    const SHOW_AFTER_PX = 400;

    const updateVisibility = () => {
      button.classList.toggle("is-visible", window.scrollY > SHOW_AFTER_PX);
    };

    button.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
      button.blur();
    });

    window.addEventListener("scroll", updateVisibility, { passive: true });
    updateVisibility();

    this._cleanup = () => window.removeEventListener("scroll", updateVisibility);
  }

  disconnectedCallback() {
    if (this._cleanup) this._cleanup();
  }
}

customElements.define("site-header", SiteHeader);
customElements.define("site-sidebar", SiteSidebar);
customElements.define("site-footer", SiteFooter);
customElements.define("site-pager", SitePager);
customElements.define("site-toc", SiteToc);
customElements.define("site-back-to-top", SiteBackToTop);

if (!document.querySelector("site-back-to-top")) {
  document.body.appendChild(document.createElement("site-back-to-top"));
}