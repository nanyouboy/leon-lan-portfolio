const header = document.querySelector("[data-header]");
const menuButton = document.querySelector("[data-menu-toggle]");
const mobileMenu = document.querySelector("[data-mobile-menu]");
const workAnchor = document.querySelector(".work-anchor");
const profileGallery = document.querySelector("[data-profile-gallery]");
const aboutSection = document.querySelector("#about");
const contactSection = document.querySelector("#contact");
const sectionName = document.querySelector("[data-section-name]");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const desktopHeader = window.matchMedia("(min-width: 901px)");
let workStart;
let profileStart;
let aboutStart;
let contactStart;
let currentScale = 1;
let targetScale = 1;
let scaleFrame = 0;
let previousScaleTime = 0;
let currentHeaderState = "";
let headerIsScrolled = false;
let scaleReleaseTimer;
let labelSwapTimer;
let labelIsSwitching = false;
const labelExitDuration = 360;

function loadImage(image) {
  if (!image || image.getAttribute("src") || !image.dataset.src) return;
  image.decoding = "async";
  image.src = image.dataset.src;
}

document.addEventListener("error", (event) => {
  const image = event.target;
  if (!(image instanceof HTMLImageElement) || !image.dataset.fallback || image.dataset.fallbackUsed) return;
  image.dataset.fallbackUsed = "true";
  image.src = image.dataset.fallback;
}, true);

function syncLabelVisibility() {
  const labelShouldBeVisible = !labelIsSwitching
    && (currentHeaderState === "work" || currentHeaderState === "about")
    && currentScale <= .32;
  header.classList.toggle("is-label-visible", labelShouldBeVisible);
}

function updateSectionStarts() {
  workStart = workAnchor.offsetTop - window.innerHeight * .55;
  profileStart = profileGallery.offsetTop - 80;
  aboutStart = aboutSection.offsetTop - 80;
  contactStart = contactSection.offsetTop - 80;
}

function closeMenu() {
  mobileMenu.hidden = true;
  document.body.classList.remove("menu-open");
  menuButton.setAttribute("aria-expanded", "false");
  menuButton.setAttribute("aria-label", "Open menu");
}

menuButton.addEventListener("click", () => {
  const shouldOpen = mobileMenu.hidden;
  mobileMenu.hidden = !shouldOpen;
  document.body.classList.toggle("menu-open", shouldOpen);
  menuButton.setAttribute("aria-expanded", String(shouldOpen));
  menuButton.setAttribute("aria-label", shouldOpen ? "Close menu" : "Open menu");
});

mobileMenu.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !mobileMenu.hidden) closeMenu();
});

function renderHeroScale(time) {
  if (reduceMotion || !desktopHeader.matches) {
    currentScale = targetScale;
  } else {
    const elapsed = Math.min(time - previousScaleTime, 40);
    const smoothing = 1 - Math.exp(-elapsed / 180);
    currentScale += (targetScale - currentScale) * smoothing;
  }

  document.documentElement.style.setProperty("--hero-scale", currentScale.toFixed(4));
  syncLabelVisibility();
  previousScaleTime = time;

  if (Math.abs(targetScale - currentScale) > .0005) {
    scaleFrame = window.requestAnimationFrame(renderHeroScale);
  } else {
    currentScale = targetScale;
    document.documentElement.style.setProperty("--hero-scale", currentScale.toFixed(4));
    scaleFrame = 0;
  }
}

function requestScaleUpdate() {
  if (reduceMotion) {
    currentScale = targetScale;
    document.documentElement.style.setProperty("--hero-scale", currentScale.toFixed(4));
    syncLabelVisibility();
    return;
  }
  if (!scaleFrame) {
    previousScaleTime = performance.now();
    scaleFrame = window.requestAnimationFrame(renderHeroScale);
  }
}

function updateHeroScroll(immediate = false) {
  const scrollPosition = window.scrollY;
  const progress = Math.min(window.scrollY / (window.innerHeight * .875), 1);
  const isWork = scrollPosition >= workStart && scrollPosition < profileStart;
  const isProfile = scrollPosition >= profileStart && scrollPosition < aboutStart;
  const isAbout = scrollPosition >= aboutStart && scrollPosition < contactStart;
  const isContact = scrollPosition >= contactStart;
  const nextHeaderState = isContact ? "contact" : isAbout ? "about" : isProfile ? "profile" : isWork ? "work" : "home";
  const nextIsScrolled = scrollPosition > 28;
  const desiredScale = isProfile || isContact ? 1 : isWork || isAbout ? .25 : 1 - progress * .75;
  const isLeavingSmallLabel = desktopHeader.matches
    && (currentHeaderState === "work" || currentHeaderState === "about")
    && (nextHeaderState === "profile" || nextHeaderState === "contact");

  if (isLeavingSmallLabel && !reduceMotion) {
    clearTimeout(scaleReleaseTimer);
    header.classList.remove("is-label-visible");
    targetScale = currentScale;
    scaleReleaseTimer = setTimeout(() => {
      scaleReleaseTimer = 0;
      targetScale = 1;
      requestScaleUpdate();
    }, labelExitDuration);
  } else {
    if (scaleReleaseTimer && nextHeaderState !== "profile" && nextHeaderState !== "contact") {
      clearTimeout(scaleReleaseTimer);
      scaleReleaseTimer = 0;
    }
    if (!scaleReleaseTimer) targetScale = desiredScale;
  }

  if (nextHeaderState !== currentHeaderState) {
    const nextSectionName = isAbout ? "ABOUT" : "WORK";
    const isSwitchingSmallLabels = desktopHeader.matches
      && (currentHeaderState === "work" || currentHeaderState === "about")
      && (nextHeaderState === "work" || nextHeaderState === "about")
      && sectionName.textContent !== nextSectionName;

    header.classList.toggle("is-work", isWork);
    header.classList.toggle("is-profile", isProfile);
    header.classList.toggle("is-about", isAbout);
    header.classList.toggle("is-contact", isContact);
    currentHeaderState = nextHeaderState;

    clearTimeout(labelSwapTimer);
    if (isSwitchingSmallLabels && !reduceMotion) {
      labelIsSwitching = true;
      syncLabelVisibility();
      labelSwapTimer = setTimeout(() => {
        labelSwapTimer = 0;
        sectionName.textContent = nextSectionName;
        labelIsSwitching = false;
        syncLabelVisibility();
      }, labelExitDuration);
    } else {
      labelIsSwitching = false;
      sectionName.textContent = nextSectionName;
    }
  }
  if (nextIsScrolled !== headerIsScrolled) {
    header.classList.toggle("is-scrolled", nextIsScrolled);
    headerIsScrolled = nextIsScrolled;
  }

  if (!desktopHeader.matches) {
    currentScale = targetScale;
    return;
  }

  if (immediate) {
    currentScale = targetScale;
    document.documentElement.style.setProperty("--hero-scale", currentScale.toFixed(4));
    syncLabelVisibility();
  } else {
    requestScaleUpdate();
  }
}

const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add("is-visible");
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.08, rootMargin: "0px 0px -45px" });

document.querySelectorAll(".reveal").forEach((element) => revealObserver.observe(element));

const carousels = [...document.querySelectorAll("[data-carousel]")];
document.querySelectorAll(".project-slide").forEach((slide) => {
  slide.setAttribute("role", "button");
  slide.setAttribute("aria-label", `Enlarge ${slide.querySelector("img").alt}`);
});

const carouselControllers = carousels.map((carousel) => {
  const slides = [...carousel.querySelectorAll("[data-slide]")];
  const previousButton = carousel.querySelector("[data-carousel-prev]");
  const nextButton = carousel.querySelector("[data-carousel-next]");
  const interval = Number(carousel.dataset.interval) || 3000;
  let activeIndex = 0;
  let timer;
  let isVisible = false;
  let pointerStartX = 0;
  let pointerStartY = 0;
  let suppressClick = false;

  const loadNearby = () => {
    loadImage(slides[activeIndex]?.querySelector("img"));
    loadImage(slides[(activeIndex + 1) % slides.length]?.querySelector("img"));
  };

  const showSlide = (nextIndex) => {
    activeIndex = (nextIndex + slides.length) % slides.length;
    slides.forEach((slide, index) => {
      const isActive = index === activeIndex;
      slide.classList.toggle("is-active", isActive);
      slide.setAttribute("aria-hidden", String(!isActive));
      if (slide.matches(".project-slide")) slide.tabIndex = isActive ? 0 : -1;
    });
    if (isVisible) loadNearby();
  };

  const stop = () => clearInterval(timer);
  const start = () => {
    stop();
    if (!reduceMotion && isVisible && !document.hidden && slides.length > 1) {
      timer = setInterval(() => showSlide(activeIndex + 1), interval);
    }
  };

  previousButton?.addEventListener("click", () => {
    showSlide(activeIndex - 1);
    start();
  });
  nextButton?.addEventListener("click", () => {
    showSlide(activeIndex + 1);
    start();
  });

  carousel.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary) return;
    pointerStartX = event.clientX;
    pointerStartY = event.clientY;
  });
  carousel.addEventListener("pointerup", (event) => {
    if (!event.isPrimary || !pointerStartX) return;
    const distanceX = event.clientX - pointerStartX;
    const distanceY = event.clientY - pointerStartY;
    pointerStartX = 0;
    pointerStartY = 0;
    if (Math.abs(distanceX) < 44 || Math.abs(distanceX) <= Math.abs(distanceY)) return;
    suppressClick = true;
    window.setTimeout(() => { suppressClick = false; }, 350);
    showSlide(activeIndex + (distanceX < 0 ? 1 : -1));
    start();
  });
  carousel.addEventListener("click", (event) => {
    if (!suppressClick || !event.target.closest(".project-slide")) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    suppressClick = false;
  }, true);
  carousel.addEventListener("pointercancel", () => {
    pointerStartX = 0;
    pointerStartY = 0;
  });

  showSlide(0);
  return {
    start,
    stop,
    preload: loadNearby,
    setVisible(value) {
      isVisible = value;
      if (value) {
        loadNearby();
        start();
      } else {
        stop();
      }
    }
  };
});

const carouselPreloadObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    carouselControllers[carousels.indexOf(entry.target)].preload();
    carouselPreloadObserver.unobserve(entry.target);
  });
}, { rootMargin: "600px 0px", threshold: 0 });

const carouselObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    const index = carousels.indexOf(entry.target);
    carouselControllers[index].setVisible(entry.isIntersecting);
  });
}, { threshold: 0.25 });

carousels.forEach((carousel) => {
  carouselPreloadObserver.observe(carousel);
  carouselObserver.observe(carousel);
});
document.addEventListener("visibilitychange", () => {
  carouselControllers.forEach((controller) => document.hidden ? controller.stop() : controller.start());
});

const deferredVideoObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    const video = entry.target;
    video.src = video.dataset.src;
    video.removeAttribute("data-src");
    video.play().catch(() => {});
    deferredVideoObserver.unobserve(video);
  });
}, { rootMargin: "600px 0px" });

document.querySelectorAll("video[data-src]").forEach((video) => deferredVideoObserver.observe(video));

const lightbox = document.querySelector("[data-lightbox]");
const lightboxMedia = lightbox.querySelector("[data-lightbox-media]");
const lightboxAsset = lightbox.querySelector("[data-lightbox-asset]");
const lightboxCaption = lightbox.querySelector("[data-lightbox-caption]");
const lightboxPrevious = lightbox.querySelector("[data-lightbox-prev]");
const lightboxNext = lightbox.querySelector("[data-lightbox-next]");
const lightboxClose = lightbox.querySelector("[data-lightbox-close]");
let lightboxItems = [];
let lightboxIndex = 0;
let currentLightboxAsset;
let lightboxTrigger;
let lightboxRequest = 0;
let lightboxControlsTimer;

function showLightboxControls(autoHide = false) {
  clearTimeout(lightboxControlsTimer);
  lightbox.classList.remove("controls-hidden");
  if (autoHide && matchMedia("(max-width: 900px)").matches) {
    lightboxControlsTimer = setTimeout(() => {
      if (!lightbox.hidden) lightbox.classList.add("controls-hidden");
    }, 1000);
  }
}

async function showLightboxItem(nextIndex) {
  const request = ++lightboxRequest;
  lightboxIndex = (nextIndex + lightboxItems.length) % lightboxItems.length;
  const button = lightboxItems[lightboxIndex];
  const sourceImage = button.querySelector("img");
  const sourceVideo = button.querySelector("video");
  const caption = button.closest("figure")?.querySelector("figcaption")?.textContent || button.dataset.lightboxCaption || sourceImage?.alt || "";

  if (sourceImage) {
    const nextAsset = new Image();
    nextAsset.alt = sourceImage.alt;
    nextAsset.decoding = "async";
    const source = sourceImage.currentSrc || sourceImage.getAttribute("src") || sourceImage.dataset.src;
    const loaded = await new Promise((resolve) => {
      let fallbackUsed = false;
      nextAsset.addEventListener("load", () => resolve(true), { once: true });
      nextAsset.addEventListener("error", () => {
        if (!fallbackUsed && sourceImage.dataset.fallback) {
          fallbackUsed = true;
          nextAsset.src = sourceImage.dataset.fallback;
        } else {
          resolve(false);
        }
      });
      nextAsset.src = source;
    });
    if (!loaded || request !== lightboxRequest || lightbox.hidden) return;
    await nextAsset.decode().catch(() => {});
    if (request !== lightboxRequest || lightbox.hidden) return;
    currentLightboxAsset = nextAsset;
  } else {
    currentLightboxAsset = document.createElement("video");
    currentLightboxAsset.controls = true;
    currentLightboxAsset.muted = true;
    currentLightboxAsset.loop = true;
    currentLightboxAsset.playsInline = true;
    currentLightboxAsset.src = sourceVideo.currentSrc || sourceVideo.getAttribute("src") || sourceVideo.dataset.src;
    currentLightboxAsset.play().catch(() => {});
  }
  lightboxCaption.textContent = caption;
  lightboxAsset.replaceChildren(currentLightboxAsset);

  const hasMultipleItems = lightboxItems.length > 1;
  lightboxPrevious.hidden = !hasMultipleItems;
  lightboxNext.hidden = !hasMultipleItems;
}

document.querySelectorAll(".project-slide, [data-lightbox-open], [data-video-open]").forEach((button) => {
  button.addEventListener("click", () => {
    const carousel = button.closest("[data-carousel]");
    lightboxItems = carousel
      ? [...carousel.querySelectorAll(button.matches(".project-slide") ? ".project-slide" : "[data-lightbox-open], [data-video-open]")]
      : [button];
    lightboxIndex = lightboxItems.indexOf(button);
    lightboxTrigger = button;
    lightbox.hidden = false;
    showLightboxControls();
    document.documentElement.classList.add("has-lightbox");
    showLightboxItem(lightboxIndex);
    lightboxAsset.classList.add("is-opening");
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) lightboxAsset.classList.remove("is-opening");
    lightbox.scrollTop = 0;
    lightboxClose.focus();
  });
  if (button.matches(".project-slide")) {
    button.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      button.click();
    });
  }
});

function closeLightbox() {
  lightboxRequest += 1;
  clearTimeout(lightboxControlsTimer);
  lightbox.classList.remove("controls-hidden");
  if (currentLightboxAsset instanceof HTMLVideoElement) currentLightboxAsset.pause();
  lightboxAsset.classList.remove("is-opening");
  lightboxAsset.replaceChildren();
  currentLightboxAsset = undefined;
  lightbox.hidden = true;
  document.documentElement.classList.remove("has-lightbox");
  lightboxTrigger?.focus();
}

lightboxAsset.addEventListener("animationend", () => lightboxAsset.classList.remove("is-opening"));
lightboxPrevious.addEventListener("click", () => {
  showLightboxItem(lightboxIndex - 1);
  showLightboxControls(true);
});
lightboxNext.addEventListener("click", () => {
  showLightboxItem(lightboxIndex + 1);
  showLightboxControls(true);
});
lightboxMedia.addEventListener("click", (event) => {
  if (!event.target.closest(".lightbox-nav") && lightbox.classList.contains("controls-hidden")) {
    showLightboxControls();
  }
});
lightboxClose.addEventListener("click", closeLightbox);
document.addEventListener("keydown", (event) => {
  if (lightbox.hidden) return;
  if (event.key === "Escape") closeLightbox();
  if (lightboxItems.length > 1 && event.key === "ArrowLeft") showLightboxItem(lightboxIndex - 1);
  if (lightboxItems.length > 1 && event.key === "ArrowRight") showLightboxItem(lightboxIndex + 1);
});

const aboutTrack = document.querySelector("[data-about-track]");
[...aboutTrack.children]
  .sort((first, second) => Number(second.querySelector("time").dateTime) - Number(first.querySelector("time").dateTime))
  .forEach((entry) => aboutTrack.append(entry));
let aboutTravel = 0;
let aboutTop = 0;
let aboutTargetX = 0;
let aboutCurrentX = 0;
let aboutFrame = 0;

function updateAboutGeometry() {
  if (!desktopHeader.matches) {
    if (aboutFrame) window.cancelAnimationFrame(aboutFrame);
    aboutFrame = 0;
    aboutTravel = 0;
    aboutTargetX = 0;
    aboutCurrentX = 0;
    aboutSection.style.height = "";
    aboutTop = aboutSection.offsetTop;
    document.documentElement.style.setProperty("--about-x", "0px");
    document.documentElement.style.setProperty("--about-intro", "1");
    document.documentElement.style.setProperty("--about-intro-y", "0px");
    return;
  }
  aboutTravel = Math.max(0, aboutTrack.scrollWidth - window.innerWidth);
  aboutSection.style.height = `${window.innerHeight + aboutTravel}px`;
  aboutTop = aboutSection.offsetTop;
}

function renderAboutTrack() {
  aboutCurrentX += (aboutTargetX - aboutCurrentX) * .18;
  document.documentElement.style.setProperty("--about-x", `${aboutCurrentX.toFixed(2)}px`);
  if (Math.abs(aboutTargetX - aboutCurrentX) > .1) {
    aboutFrame = window.requestAnimationFrame(renderAboutTrack);
  } else {
    aboutCurrentX = aboutTargetX;
    document.documentElement.style.setProperty("--about-x", `${aboutCurrentX.toFixed(2)}px`);
    aboutFrame = 0;
  }
}

function updateAboutScroll(immediate = false) {
  if (!desktopHeader.matches) return;
  const progress = aboutTravel > 0 ? Math.min(Math.max((window.scrollY - aboutTop) / aboutTravel, 0), 1) : 0;
  const introDistance = window.innerHeight * .45;
  const introProgress = Math.min(Math.max((window.scrollY - (aboutTop - introDistance)) / introDistance, 0), 1);
  aboutTargetX = -aboutTravel * progress;
  document.documentElement.style.setProperty("--about-intro", introProgress.toFixed(3));
  document.documentElement.style.setProperty("--about-intro-y", `${((1 - introProgress) * 18).toFixed(2)}px`);
  if (immediate || reduceMotion) {
    aboutCurrentX = aboutTargetX;
    document.documentElement.style.setProperty("--about-x", `${aboutCurrentX.toFixed(2)}px`);
  } else if (!aboutFrame) {
    aboutFrame = window.requestAnimationFrame(renderAboutTrack);
  }
}

let scrollFrame = 0;
function updateScrollEffects() {
  updateHeroScroll();
  updateAboutScroll();
  scrollFrame = 0;
}

window.addEventListener("scroll", () => {
  if (!scrollFrame) scrollFrame = window.requestAnimationFrame(updateScrollEffects);
}, { passive: true });

const toast = document.querySelector("[data-toast]");
let toastTimer;
document.querySelector("[data-copy-email]").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText("lanxiaonan@foxmail.com");
    toast.textContent = "EMAIL COPIED";
  } catch {
    toast.textContent = "lanxiaonan@foxmail.com";
  }
  toast.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 2200);
});

document.querySelector("[data-year]").textContent = new Date().getFullYear();
updateAboutGeometry();
updateSectionStarts();
updateHeroScroll(true);
updateAboutScroll(true);
window.addEventListener("resize", () => {
  updateAboutGeometry();
  updateSectionStarts();
  updateHeroScroll(true);
  updateAboutScroll(true);
});
