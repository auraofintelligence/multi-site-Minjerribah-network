const menuButton = document.querySelector("[data-menu-button]");
const siteNav = document.querySelector("[data-site-nav]");
const menuLabel = menuButton?.querySelector("[data-menu-label]");

const progress = document.createElement("div");
progress.className = "scroll-progress";
progress.setAttribute("aria-hidden", "true");
document.body.append(progress);

if (menuButton && siteNav) {
  const menuLinks = [...siteNav.querySelectorAll("a")];
  const backgroundSelector = ".skip-link, .brand, main, .route-nav, .site-footer, .to-top, .follow-rail";
  siteNav.inert = true;
  siteNav.setAttribute("aria-hidden", "true");

  function setMenu(open, restoreFocus = false) {
    menuButton.setAttribute("aria-expanded", String(open));
    if (menuLabel) menuLabel.textContent = open ? "Close" : "Menu";
    siteNav.inert = !open;
    siteNav.setAttribute("aria-hidden", String(!open));
    siteNav.classList.toggle("open", open);
    document.body.classList.toggle("menu-open", open);
    document.querySelectorAll(backgroundSelector).forEach((element) => { element.inert = open; });

    if (open) {
      requestAnimationFrame(() => (siteNav.querySelector('[aria-current="page"]') || menuLinks[0])?.focus());
    } else if (restoreFocus) {
      menuButton.focus();
    }
  }

  menuButton.addEventListener("click", () => {
    const open = menuButton.getAttribute("aria-expanded") === "true";
    setMenu(!open, open);
  });

  siteNav.addEventListener("click", (event) => {
    if (event.target.closest("a")) {
      setMenu(false);
    }
  });

  document.addEventListener("keydown", (event) => {
    if (menuButton.getAttribute("aria-expanded") !== "true") return;
    if (event.key === "Escape") {
      setMenu(false, true);
      return;
    }
    if (event.key !== "Tab") return;
    const focusable = [menuButton, ...menuLinks];
    const first = focusable[0];
    const last = focusable.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
}

const canvas = document.querySelector("[data-network-canvas]");

if (canvas && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const context = canvas.getContext("2d");
  const points = [
    [0.12, 0.3, 1.1], [0.29, 0.68, 0.8], [0.47, 0.22, 1.25],
    [0.63, 0.57, 1], [0.79, 0.25, 0.75], [0.89, 0.72, 0.95]
  ];
  let frame = 0;

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const bounds = canvas.getBoundingClientRect();
    canvas.width = Math.round(bounds.width * ratio);
    canvas.height = Math.round(bounds.height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function draw() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    context.clearRect(0, 0, width, height);
    context.lineWidth = 1;
    context.strokeStyle = "rgba(129, 221, 214, 0.22)";
    context.beginPath();
    points.forEach(([x, y], index) => {
      const px = x * width;
      const py = y * height + Math.sin(frame * 0.006 + index) * 8;
      if (index === 0) context.moveTo(px, py);
      else context.lineTo(px, py);
    });
    context.stroke();

    points.forEach(([x, y, scale], index) => {
      const px = x * width;
      const py = y * height + Math.sin(frame * 0.006 + index) * 8;
      const pulse = 8 + Math.sin(frame * 0.018 + index * 1.7) * 3;
      context.beginPath();
      context.arc(px, py, pulse * scale, 0, Math.PI * 2);
      context.fillStyle = index === 1 ? "rgba(255, 138, 101, 0.95)" : "rgba(197, 244, 108, 0.86)";
      context.fill();
      context.beginPath();
      context.arc(px, py, (pulse + 13) * scale, 0, Math.PI * 2);
      context.strokeStyle = "rgba(255,255,255,0.18)";
      context.stroke();
    });
    frame += 1;
    requestAnimationFrame(draw);
  }

  resize();
  window.addEventListener("resize", resize, { passive: true });
  draw();
}

const observer = "IntersectionObserver" in window
  ? new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("seen");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 })
  : null;

if (observer) {
  document.querySelectorAll("[data-reveal]").forEach((item, index) => {
    item.style.transitionDelay = `${Math.min(index % 4, 3) * 70}ms`;
    observer.observe(item);
  });
}

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(pointer: fine)").matches;
const heroImage = document.querySelector(".hero .hero-image, .page-hero .hero-image");

function updateScrollEffects() {
  const height = document.documentElement.scrollHeight - window.innerHeight;
  const amount = height > 0 ? window.scrollY / height : 0;
  progress.style.transform = `scaleX(${Math.min(Math.max(amount, 0), 1)})`;
  if (heroImage && !reducedMotion) {
    heroImage.style.setProperty("--hero-shift", `${Math.min(window.scrollY * 0.08, 48)}px`);
  }
}

updateScrollEffects();
window.addEventListener("scroll", updateScrollEffects, { passive: true });

if (finePointer && !reducedMotion) {
  const orb = document.createElement("div");
  const ring = document.createElement("div");
  orb.className = "cursor-orb";
  ring.className = "cursor-ring";
  orb.setAttribute("aria-hidden", "true");
  ring.setAttribute("aria-hidden", "true");
  document.body.append(orb, ring);

  let pointerX = innerWidth / 2;
  let pointerY = innerHeight / 2;
  let ringX = pointerX;
  let ringY = pointerY;

  window.addEventListener("pointermove", (event) => {
    pointerX = event.clientX;
    pointerY = event.clientY;
    orb.style.transform = `translate(${pointerX - 5}px, ${pointerY - 5}px)`;
    document.body.classList.add("pointer-ready");
  }, { passive: true });

  function followPointer() {
    ringX += (pointerX - ringX) * 0.13;
    ringY += (pointerY - ringY) * 0.13;
    ring.style.transform = `translate(${ringX - 21}px, ${ringY - 21}px)`;
    requestAnimationFrame(followPointer);
  }
  followPointer();

  document.querySelectorAll("a, button").forEach((item) => {
    item.addEventListener("pointerenter", () => document.body.classList.add("pointer-over"));
    item.addEventListener("pointerleave", () => document.body.classList.remove("pointer-over"));
  });

  document.querySelectorAll(".site-card, .focus-card, .editorial-grid a").forEach((card) => {
    card.addEventListener("pointermove", (event) => {
      const box = card.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width - 0.5;
      const y = (event.clientY - box.top) / box.height - 0.5;
      card.style.setProperty("--rx", `${-y * 5}deg`);
      card.style.setProperty("--ry", `${x * 7}deg`);
    });
    card.addEventListener("pointerleave", () => {
      card.style.removeProperty("--rx");
      card.style.removeProperty("--ry");
    });
  });
}

const guidedSections = [...document.querySelectorAll("main > section[id]")].filter((section) => section.querySelector("h2"));

if (guidedSections.length > 1) {
  const rail = document.createElement("nav");
  rail.className = "follow-rail";
  rail.setAttribute("aria-label", "Follow this page");
  const railLinks = guidedSections.map((section) => {
    const link = document.createElement("a");
    const label = section.querySelector("h2").textContent.trim().replace(/\.$/, "");
    link.href = `#${section.id}`;
    link.setAttribute("aria-label", label);
    rail.append(link);
    return link;
  });
  document.body.append(rail);

  if ("IntersectionObserver" in window) {
    const sectionObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        railLinks.forEach((link) => link.classList.toggle("active", link.getAttribute("href") === `#${entry.target.id}`));
      });
    }, { rootMargin: "-38% 0px -52%", threshold: 0 });
    guidedSections.forEach((section) => sectionObserver.observe(section));
  }
}
