// Site-wide custom header, sidebar, pager n footer 
// NAV_DATA must be loaded

// Normalizes a pathname so "/TDW/about" and "/TDW/about.html" are treated as the same page
function normalizePath(path) {
  return path.endsWith(".html") ? path.slice(0, -5) : path;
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

    const renderHeadingLabel = (label, href) => {
      if (!href) return label;
      const isActive = currentPath === href;
      return `<a href="${href}" class="${isActive ? "active" : ""}">${label}</a>`;
    };

    const renderExtraPages = (pages, href) => {
      if (pages && pages.length > 0) {
        const items = pages
          .map((page) => {
            const isActive = currentPath === page.href;
            return `<li><a href="${page.href}" class="${isActive ? "active" : ""}">${page.title}</a></li>`;
          })
          .join("");
        return `<ul class="sidebar-list">${items}</ul>`;
      }
      if (!href) {
        return '<ul class="sidebar-list"><li class="sidebar-empty">working on it</li></ul>';
      }
      return "";
    };

    const sections = NAV_DATA.map((section) => {
      if (section.subcategories) {
        const subsections = section.subcategories
          .map(
            (sub) => `
              <div class="sidebar-subsection">
                <h4 class="sidebar-subheading">${renderHeadingLabel(sub.name, sub.href)}</h4>
                ${renderExtraPages(sub.pages, sub.href)}
              </div>
            `
          )
          .join("");

        return `
          <div class="sidebar-section">
            <h3 class="sidebar-heading">${section.category}</h3>
            ${subsections}
          </div>
        `;
      }

      return `
        <div class="sidebar-section">
          <h3 class="sidebar-heading">${renderHeadingLabel(section.category, section.href)}</h3>
          ${renderExtraPages(section.pages, section.href)}
        </div>
      `;
    }).join("");

    this.innerHTML = `<nav class="sidebar-nav">${sections}</nav>`;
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

    const slugify = (text) =>
      text
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, "")
        .replace(/\s+/g, "-");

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

customElements.define("site-header", SiteHeader);
customElements.define("site-sidebar", SiteSidebar);
customElements.define("site-footer", SiteFooter);
customElements.define("site-pager", SitePager);
customElements.define("site-toc", SiteToc);