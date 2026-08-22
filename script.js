document.addEventListener("DOMContentLoaded", () => {

  const menuButton = document.querySelector(".menu-button");
  const mobileNav = document.querySelector(".mobile-nav");
  const backTop = document.querySelector(".scroll-top-rail");
  const navLinks = [...document.querySelectorAll(".desktop-nav a")];
  const year = document.querySelector("#year");

  const topbar = document.querySelector(".topbar");
  const navRow = document.querySelector(".nav-row");
  let mobileStickyStart = 0;
  let mobileStickyFrame = null;

  const isCompactNav = () => window.matchMedia("(max-width: 960px)").matches;

  const updateMobileStickyMenu = () => {
    if (!topbar || !navRow) return;

    if (!isCompactNav()) {
      topbar.classList.remove("mobile-sticky-active");
      return;
    }

    const shouldStick = window.pageYOffset >= mobileStickyStart;
    topbar.classList.toggle("mobile-sticky-active", shouldStick);
  };

  const refreshMobileStickyMetrics = () => {
    if (!topbar || !navRow) return;

    // Measure from the row's natural, non-fixed position.
    topbar.classList.remove("mobile-sticky-active");

    // Use layout offsets rather than getBoundingClientRect() for the sticky
    // threshold. The header has an entrance transform, and transformed
    // coordinates would make the menu become sticky too early.
    let naturalTop = 0;
    let offsetNode = navRow;
    while (offsetNode) {
      naturalTop += offsetNode.offsetTop || 0;
      offsetNode = offsetNode.offsetParent;
    }

    const rowHeight = navRow.offsetHeight || navRow.getBoundingClientRect().height;
    mobileStickyStart = naturalTop;
    topbar.style.setProperty("--mobile-sticky-height", `${rowHeight}px`);

    updateMobileStickyMenu();
  };

  const requestMobileStickyUpdate = () => {
    if (mobileStickyFrame !== null) return;
    mobileStickyFrame = requestAnimationFrame(() => {
      updateMobileStickyMenu();
      mobileStickyFrame = null;
    });
  };

  // Image fallbacks
  document.querySelectorAll(".smart-image").forEach((image) => {
    image.addEventListener("error", () => {
      const fallback = image.dataset.fallback;
      if (fallback && image.src.indexOf(fallback) === -1) {
        image.src = fallback;
      }
    });
  });

  // Mobile nav
  menuButton?.addEventListener("click", () => {
    const open = menuButton.getAttribute("aria-expanded") === "true";
    menuButton.setAttribute("aria-expanded", String(!open));
    mobileNav?.classList.toggle("open", !open);
    document.body.classList.toggle("menu-open", !open);
  });

  document.querySelectorAll(".mobile-nav a").forEach((link) => {
    link.addEventListener("click", () => {
      menuButton?.setAttribute("aria-expanded", "false");
      mobileNav?.classList.remove("open");
      document.body.classList.remove("menu-open");
    });
  });

  // Keep the responsive navigation state clean when the viewport changes.
  const closeMobileMenu = () => {
    menuButton?.setAttribute("aria-expanded", "false");
    mobileNav?.classList.remove("open");
    document.body.classList.remove("menu-open");
  };

  window.addEventListener(
    "resize",
    () => {
      if (window.innerWidth > 960) closeMobileMenu();
      refreshMobileStickyMetrics();
    },
    { passive: true }
  );

  window.addEventListener("scroll", requestMobileStickyUpdate, { passive: true });

  // Measure after first layout and again after web fonts settle because the
  // ABIGAIL wordmark determines where the mobile menu begins naturally.
  requestAnimationFrame(refreshMobileStickyMetrics);
  document.fonts?.ready?.then(refreshMobileStickyMetrics);

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeMobileMenu();
  });

  // Reveal animation
  // Header elements use a direct page-load trigger instead of IntersectionObserver.
  // On narrow screens the .from-top starting transform can place ABIGAIL fully above
  // the viewport, which means IntersectionObserver never sees it and it stays hidden.
  const revealElements = [...document.querySelectorAll(".reveal, .viewport-reveal")];
  const headerRevealElements = [...document.querySelectorAll(
    ".topbar .mega-word.viewport-reveal, .topbar .nav-row.viewport-reveal"
  )];
  const observedRevealElements = revealElements.filter(
    (element) => !headerRevealElements.includes(element)
  );

  revealElements.forEach((element) => element.classList.remove("in-view"));

  const startRevealObserver = () => {
    // Always bring the header into view after its initial off-canvas state has painted.
    // The CSS transition/delay still controls the original desktop-style animation.
    headerRevealElements.forEach((element) => element.classList.add("in-view"));

    if ("IntersectionObserver" in window) {
      const revealObserver = new IntersectionObserver(
        (entries, observer) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              requestAnimationFrame(() => {
                entry.target.classList.add("in-view");
              });
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.08, rootMargin: "0px 0px -4% 0px" }
      );

      observedRevealElements.forEach((element) => revealObserver.observe(element));
    } else {
      observedRevealElements.forEach((element, index) => {
        window.setTimeout(() => element.classList.add("in-view"), index * 35);
      });
    }
  };

  requestAnimationFrame(() => {
    requestAnimationFrame(startRevealObserver);
  });

  // Active nav
  const targets = navLinks
    .map((link) => {
      const target = document.querySelector(link.getAttribute("href"));
      return { link, target };
    })
    .filter((item) => item.target);

  const updateActiveNav = () => {
    const cursor = window.scrollY + window.innerHeight * 0.34;
    let active = targets[0];

    targets.forEach((item) => {
      if (item.target.offsetTop <= cursor) active = item;
    });

    navLinks.forEach((link) => link.classList.remove("active"));
    active?.link.classList.add("active");
  };

  window.addEventListener("scroll", updateActiveNav, { passive: true });
  updateActiveNav();

  // Back to top
  // Left-side scroll-to-top rail is intentionally always visible on desktop,
  // matching the reference template.

  if (year) {
    year.textContent = new Date().getFullYear();
  }
  const megaWord = document.querySelector(".mega-word");
  const megaWordInner = document.querySelector(".mega-word-inner");

  const fitMegaWord = () => {
    if (!megaWord || !megaWordInner) return;
    megaWordInner.style.transform = "none";
    const availableWidth = megaWord.clientWidth;
    const naturalWidth = megaWordInner.scrollWidth;
    if (!availableWidth || !naturalWidth) return;
    megaWordInner.style.transform = `scaleX(${availableWidth / naturalWidth})`;
  };

  const scheduleMegaFit = () => requestAnimationFrame(fitMegaWord);
  scheduleMegaFit();
  document.fonts?.ready?.then(scheduleMegaFit);
  window.addEventListener("resize", scheduleMegaFit, { passive: true });


  // -------------------------------------------------------
  // MENU TEXT SCRAMBLE
  // Always runs when a desktop menu item is hovered/focused.
  // -------------------------------------------------------
  const scrambleAlphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const scrambleNavLinks = document.querySelectorAll(".desktop-nav a");

  function runMenuScramble(link) {
    const original =
      link.dataset.scramble ||
      link.dataset.originalText ||
      link.textContent.trim();

    link.dataset.originalText = original;

    if (link._scrambleFrame) {
      cancelAnimationFrame(link._scrambleFrame);
    }

    const duration = 620;
    const start = performance.now();
    let lastUpdate = 0;

    const animate = (now) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);

      // Update characters around 30 fps so the jumbled text is clearly visible.
      if (now - lastUpdate > 30 || progress === 1) {
        lastUpdate = now;

        // Progressively lock the correct characters from left to right.
        const lockedLetters = Math.floor(progress * original.length);

        const scrambled = original
          .split("")
          .map((char, index) => {
            if (!/[A-Za-z]/.test(char)) return char;
            if (index < lockedLetters) return char;

            return scrambleAlphabet[
              Math.floor(Math.random() * scrambleAlphabet.length)
            ];
          })
          .join("");

        link.textContent = progress === 1 ? original : scrambled;
      }

      if (progress < 1) {
        link._scrambleFrame = requestAnimationFrame(animate);
      } else {
        link._scrambleFrame = null;
        link.textContent = original;
      }
    };

    link._scrambleFrame = requestAnimationFrame(animate);
  }

  scrambleNavLinks.forEach((link) => {
    const original = link.dataset.scramble || link.textContent.trim();
    link.dataset.originalText = original;
    link.setAttribute("aria-label", original);

    // Pointer events work reliably across mouse, trackpad, and hybrid devices.
    link.addEventListener("pointerenter", () => runMenuScramble(link));
    link.addEventListener("focus", () => runMenuScramble(link));

    link.addEventListener("pointerleave", () => {
      if (link._scrambleFrame) {
        cancelAnimationFrame(link._scrambleFrame);
        link._scrambleFrame = null;
      }
      link.textContent = original;
    });

    link.addEventListener("blur", () => {
      if (link._scrambleFrame) {
        cancelAnimationFrame(link._scrambleFrame);
        link._scrambleFrame = null;
      }
      link.textContent = original;
    });
  });




  // -------------------------------------------------------
  // Controlled slow anchor scrolling
  // -------------------------------------------------------
  let activeScrollFrame = null;

  const easeInOutQuart = (t) =>
    t < 0.5
      ? 8 * t * t * t * t
      : 1 - Math.pow(-2 * t + 2, 4) / 2;

  function animatePageScroll(targetY, duration = 1500) {
    // Keep the same deliberate smooth-scroll timing on desktop, tablet,
    // and mobile. This is intentionally not disabled by viewport size.
    if (activeScrollFrame) {
      cancelAnimationFrame(activeScrollFrame);
      activeScrollFrame = null;
    }

    const startY = window.pageYOffset;
    const maxY = Math.max(
      0,
      document.documentElement.scrollHeight - window.innerHeight
    );
    const endY = Math.max(0, Math.min(targetY, maxY));
    const distance = endY - startY;
    const startedAt = performance.now();

    function frame(now) {
      const elapsed = now - startedAt;
      const progress = duration <= 0 ? 1 : Math.min(elapsed / duration, 1);
      const eased = easeInOutQuart(progress);

      window.scrollTo({
        top: startY + distance * eased,
        left: 0,
        behavior: "auto"
      });

      if (progress < 1) {
        activeScrollFrame = requestAnimationFrame(frame);
      } else {
        activeScrollFrame = null;
        window.scrollTo({ top: endY, left: 0, behavior: "auto" });
      }
    }

    activeScrollFrame = requestAnimationFrame(frame);
  }

  // Let the visitor take control immediately if they manually scroll
  // while an animated anchor movement is running.
  const cancelAnimatedScroll = () => {
    if (activeScrollFrame) {
      cancelAnimationFrame(activeScrollFrame);
      activeScrollFrame = null;
    }
  };

  window.addEventListener("wheel", cancelAnimatedScroll, { passive: true });
  window.addEventListener("touchstart", cancelAnimatedScroll, { passive: true });
  window.addEventListener("keydown", (event) => {
    if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(event.key)) {
      cancelAnimatedScroll();
    }
  });

  // Capture phase prevents the browser's native anchor jump first.
  document.addEventListener(
    "click",
    (event) => {
      const link = event.target.closest('a[href^="#"]');
      if (!link) return;

      const href = link.getAttribute("href");
      if (!href || href === "#") return;

      const target = document.querySelector(href);
      if (!target) return;

      event.preventDefault();
      event.stopPropagation();

      const menuWasOpen = mobileNav?.classList.contains("open") ?? false;
      const stickyWasActive = topbar?.classList.contains("mobile-sticky-active") ?? false;

      menuButton?.setAttribute("aria-expanded", "false");
      mobileNav?.classList.remove("open");
      document.body.classList.remove("menu-open");

      const runAnchorScroll = () => {
        // Re-evaluate the sticky state after the mobile menu has collapsed.
        updateMobileStickyMenu();

        const stickyOffset =
          isCompactNav() && navRow
            ? navRow.getBoundingClientRect().height
            : 0;

        const targetY =
          href === "#home"
            ? 0
            : target.getBoundingClientRect().top + window.pageYOffset - stickyOffset;

        // Intentionally animate every time so the movement is visibly slow.
        animatePageScroll(targetY, 1500);

        // Update only the hash without invoking native scrolling.
        try {
          history.replaceState(null, "", href);
        } catch (_) {
          // Safe fallback for local file previews.
        }
      };

      // At the top of the page the open mobile dropdown is still in normal
      // document flow. Wait for its close transition before measuring the
      // section, otherwise the destination is pushed too far down. When the
      // menu is already sticky, the dropdown is fixed and does not affect
      // document layout, so scrolling can start immediately.
      if (isCompactNav() && menuWasOpen && !stickyWasActive) {
        window.setTimeout(runAnchorScroll, 370);
      } else {
        requestAnimationFrame(runAnchorScroll);
      }
    },
    true
  );

  // -------------------------------------------------------
  // Scroll-to-top progress rail
  // -------------------------------------------------------
  let progressRailFrame = null;

  const updateScrollProgressRail = () => {
    if (!backTop) return;

    const scrollTop =
      window.pageYOffset ||
      document.documentElement.scrollTop ||
      document.body.scrollTop ||
      0;

    const scrollableHeight = Math.max(
      1,
      document.documentElement.scrollHeight - window.innerHeight
    );

    const progress = Math.max(
      0,
      Math.min(scrollTop / scrollableHeight, 1)
    );

    backTop.style.setProperty("--scroll-progress", progress.toFixed(4));
    backTop.classList.toggle("has-scroll-progress", progress > 0.01);

    progressRailFrame = null;
  };

  const requestScrollProgressUpdate = () => {
    if (progressRailFrame !== null) return;

    progressRailFrame = requestAnimationFrame(
      updateScrollProgressRail
    );
  };

  window.addEventListener("scroll", requestScrollProgressUpdate, {
    passive: true
  });

  window.addEventListener("resize", requestScrollProgressUpdate);

  // Set the correct fill immediately, including when the browser restores
  // a previous scroll position after refresh.
  updateScrollProgressRail();


  // Same animation for the left-side Scroll to Top control.
  backTop?.addEventListener("click", (event) => {
    event.preventDefault();
    animatePageScroll(0, 1500);
  });


  // -------------------------------------------------------
  // BUTTON / CTA TEXT SCRAMBLE
  // Uses the same visual behavior as the navigation scramble
  // while preserving arrows/icons inside each button.
  // -------------------------------------------------------
  const scrambleButtons = document.querySelectorAll(".scramble-button");

  function runButtonScramble(button) {
    const label = button.querySelector(".scramble-button-text");
    if (!label) return;

    const original = label.dataset.original || label.textContent.trim();

    if (label._scrambleFrame) {
      cancelAnimationFrame(label._scrambleFrame);
    }

    const duration = 620;
    const startedAt = performance.now();
    let lastUpdate = 0;

    const animate = (now) => {
      const elapsed = now - startedAt;
      const progress = Math.min(elapsed / duration, 1);

      if (now - lastUpdate > 30 || progress === 1) {
        lastUpdate = now;

        const lockedLetters = Math.floor(progress * original.length);

        label.textContent = original
          .split("")
          .map((char, index) => {
            if (!/[A-Za-z]/.test(char)) return char;
            if (index < lockedLetters) return char;

            return scrambleAlphabet[
              Math.floor(Math.random() * scrambleAlphabet.length)
            ];
          })
          .join("");
      }

      if (progress < 1) {
        label._scrambleFrame = requestAnimationFrame(animate);
      } else {
        label._scrambleFrame = null;
        label.textContent = original;
      }
    };

    label._scrambleFrame = requestAnimationFrame(animate);
  }

  scrambleButtons.forEach((button) => {
    const label = button.querySelector(".scramble-button-text");
    if (!label) return;

    const original = label.dataset.original || label.textContent.trim();
    label.dataset.original = original;

    button.addEventListener("pointerenter", () => runButtonScramble(button));
    button.addEventListener("focus", () => runButtonScramble(button));

    const restore = () => {
      if (label._scrambleFrame) {
        cancelAnimationFrame(label._scrambleFrame);
        label._scrambleFrame = null;
      }
      label.textContent = original;
    };

    button.addEventListener("pointerleave", restore);
    button.addEventListener("blur", restore);
  });

});
