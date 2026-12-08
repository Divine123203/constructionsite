/**
 * _architect - Modern Architectural Luxury Residence
 * High-Performance Scroll-Controlled Frame Sequence & Interactions
 */

(() => {
  'use strict';

  // --- Configuration ---
  const TOTAL_FRAMES = 240;
  const FRAME_DIR = 'frames';
  const PAD_LENGTH = 4;
  const LERP_EASE = 0.22; // Smoothness factor for scroll interpolation
  const CONCURRENT_DOWNLOADS = 6; // Optimal for HTTP/1.1 browser connection pool

  // --- DOM Elements ---
  const canvas = document.getElementById('hero-canvas');
  const ctx = canvas.getContext('2d', { alpha: false });
  const heroContainer = document.querySelector('.hero-scroll-container');
  const heroContent = document.getElementById('hero-content');
  const spatialHud = document.getElementById('spatial-hud');
  const hudChapter = document.getElementById('hud-chapter');
  const hudSub = document.getElementById('hud-sub');
  const frameCounter = document.getElementById('frame-counter');
  const progressBarFill = document.getElementById('progress-bar-fill');
  const scrollPrompt = document.getElementById('scroll-prompt');
  const heroMistLayer = document.getElementById('hero-mist-layer');

  // Loader Elements
  const loader = document.getElementById('loader');
  const loaderBar = document.getElementById('loader-bar');
  const loaderPercent = document.getElementById('loader-percent');

  // Navigation Elements
  const header = document.getElementById('header');
  const mobileToggle = document.getElementById('mobile-toggle');
  const mobileMenu = document.getElementById('mobile-menu');
  const navLinks = document.querySelectorAll('.nav-link, .mobile-nav-link');

  // Modal Elements
  const bookingModal = document.getElementById('booking-modal');
  const heroBookBtn = document.getElementById('hero-book-btn');
  const modalCloseBtn = document.getElementById('modal-close');
  const modalQuickForm = document.getElementById('modal-quick-form');
  const modalStatus = document.getElementById('modal-status');

  // Form Elements
  const tourForm = document.getElementById('tour-form');
  const formStatus = document.getElementById('form-status');
  const btnBackToTop = document.getElementById('btn-back-to-top');

  // Top Alert Elements
  const topAlert = document.getElementById('top-alert');
  const topAlertTitle = document.getElementById('top-alert-title');
  const topAlertMessage = document.getElementById('top-alert-message');
  const topAlertClose = document.getElementById('top-alert-close');
  let topAlertTimer = null;

  // FAQ Elements
  const faqItems = document.querySelectorAll('.faq-item');

  // --- State Variables ---
  const images = new Array(TOTAL_FRAMES + 1);
  const loadingStatus = new Array(TOTAL_FRAMES + 1).fill('idle'); // 'idle' | 'loading' | 'loaded' | 'error'
  let loadedCount = 0;
  let isRevealed = false;
  let targetFrameFloat = 1;
  let currentFrameFloat = 1;
  let lastDrawnFrame = -1;
  let isLoopRunning = false;
  let cachedViewportWidth = 0;
  let cachedViewportHeight = 0;
  let dpr = 1;

  // --- Helpers ---
  function getFramePath(index) {
    const padded = String(index).padStart(PAD_LENGTH, '0');
    return `${FRAME_DIR}/${padded}.jpg`;
  }

  function formatCount(index) {
    return String(index).padStart(3, '0');
  }

  // --- Concurrency-Controlled Image Preloader ---
  let activeDownloads = 0;
  const loadQueue = [];

  function queueFrame(index) {
    if (loadingStatus[index] !== 'idle') return;
    loadingStatus[index] = 'queued';
    loadQueue.push(index);
    pumpQueue();
  }

  function prioritizeFrame(index) {
    if (index < 1 || index > TOTAL_FRAMES) return;
    // Move to front of queue if queued
    const qIdx = loadQueue.indexOf(index);
    if (qIdx > -1) {
      loadQueue.splice(qIdx, 1);
      loadQueue.unshift(index);
    } else if (loadingStatus[index] === 'idle') {
      loadingStatus[index] = 'queued';
      loadQueue.unshift(index);
    }
    pumpQueue();
  }

  function pumpQueue() {
    while (activeDownloads < CONCURRENT_DOWNLOADS && loadQueue.length > 0) {
      const nextIndex = loadQueue.shift();
      loadSingleFrame(nextIndex);
    }
  }

  function loadSingleFrame(index) {
    if (loadingStatus[index] === 'loaded') {
      pumpQueue();
      return;
    }

    activeDownloads++;
    loadingStatus[index] = 'loading';

    const img = new Image();
    img.src = getFramePath(index);

    img.onload = () => {
      images[index] = img;
      loadingStatus[index] = 'loaded';
      loadedCount++;
      activeDownloads--;

      updateLoader(loadedCount);

      // If this is frame 1 or current target frame, render immediately
      if (index === 1 && lastDrawnFrame === -1) {
        renderFrame(1);
      } else if (Math.round(currentFrameFloat) === index) {
        renderFrame(index);
      }

      pumpQueue();
    };

    img.onerror = () => {
      loadingStatus[index] = 'error';
      loadedCount++;
      activeDownloads--;
      updateLoader(loadedCount);
      pumpQueue();
    };
  }

  function initPreloading() {
    // 1. Immediately prioritize Frame 1
    prioritizeFrame(1);

    // 2. Queue the rest sequentially
    for (let i = 2; i <= TOTAL_FRAMES; i++) {
      queueFrame(i);
    }
  }

  function updateLoader(count) {
    const percent = Math.min(100, Math.floor((count / TOTAL_FRAMES) * 100));
    if (loaderBar) loaderBar.style.width = `${percent}%`;
    if (loaderPercent) loaderPercent.textContent = `${percent}%`;

    // As soon as Frame 1 is loaded and painted, reveal page smoothly
    if (!isRevealed && images[1] && images[1].complete) {
      isRevealed = true;
      if (loader) {
        loader.classList.add('loaded');
      }

      // Re-enable smooth scrolling NOW (after the forced top-lock),
      // so all subsequent anchor nav clicks scroll smoothly.
      document.documentElement.style.scrollBehavior = 'smooth';

      // Do NOT auto-scroll on load — the user should always start at
      // the top of the hero. Only honour a hash if it points
      // somewhere other than #home (e.g. a shared deep-link URL).
      // Clear hash on reload so refresh starts at home
      if (window.location.hash && window.location.hash !== '#home') {
        history.replaceState(null, '', window.location.pathname);
      }
    }
  }

  // --- Dynamic Priority Window on Scroll ---
  function prioritizeSurroundingFrames(target) {
    const rounded = Math.round(target);
    // Prioritize 8 frames ahead and 4 frames behind
    for (let offset = 0; offset <= 10; offset++) {
      prioritizeFrame(rounded + offset);
      if (offset > 0) prioritizeFrame(rounded - offset);
    }
  }

  // --- Canvas Sizing & High DPI ---
  function resizeCanvas() {
    const w = window.innerWidth;
    const h = window.innerHeight;

    // Avoid micro-resizes from mobile navigation bars collapsing
    if (Math.abs(w - cachedViewportWidth) < 2 && Math.abs(h - cachedViewportHeight) < 70) {
      return;
    }

    cachedViewportWidth = w;
    cachedViewportHeight = h;
    dpr = Math.min(window.devicePixelRatio || 1, 2); // Cap at 2 for performance

    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);

    // Ensure highest quality scaling filter across all browsers
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // Redraw current frame with new scale
    lastDrawnFrame = -1;
    renderFrame(Math.round(currentFrameFloat));
  }

  // --- High-Performance Canvas Cover Drawing ---
  function renderFrame(frameIndex) {
    frameIndex = Math.max(1, Math.min(TOTAL_FRAMES, frameIndex));

    // Retrieve target image or nearest loaded fallback
    let img = images[frameIndex];
    if (!img || !img.complete || img.naturalWidth === 0) {
      img = findNearestLoadedImage(frameIndex);
      if (!img) return;
    }

    const cw = canvas.width;
    const ch = canvas.height;
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;

    if (!iw || !ih) return;

    // Calculate 'object-fit: cover' mapping
    const imgRatio = iw / ih;
    const canvasRatio = cw / ch;

    let drawW, drawH, dx, dy;

    if (canvasRatio > imgRatio) {
      drawW = cw;
      drawH = cw / imgRatio;
      dx = 0;
      dy = (ch - drawH) / 2;
    } else {
      drawH = ch;
      drawW = ch * imgRatio;
      dx = (cw - drawW) / 2;
      dy = 0;
    }

    ctx.drawImage(img, dx, dy, drawW, drawH);
    lastDrawnFrame = frameIndex;

    // Update frame counter
    if (frameCounter) {
      frameCounter.textContent = `${formatCount(frameIndex)} / ${TOTAL_FRAMES}`;
    }
  }

  function findNearestLoadedImage(targetIdx) {
    for (let offset = 1; offset < TOTAL_FRAMES; offset++) {
      const prev = targetIdx - offset;
      if (prev >= 1 && images[prev] && images[prev].complete && images[prev].naturalWidth > 0) {
        return images[prev];
      }
      const next = targetIdx + offset;
      if (next <= TOTAL_FRAMES && images[next] && images[next].complete && images[next].naturalWidth > 0) {
        return images[next];
      }
    }
    return images[1] && images[1].complete ? images[1] : null;
  }

  // --- Scroll Progress & Animation ---
  function calculateScrollProgress() {
    if (!heroContainer) return 0;
    const rect = heroContainer.getBoundingClientRect();
    const scrollDist = heroContainer.offsetHeight - window.innerHeight;

    if (scrollDist <= 0) return 0;

    const progress = Math.min(1, Math.max(0, -rect.top / scrollDist));
    return progress;
  }

  function onScroll() {
    const progress = calculateScrollProgress();

    // Accelerated transition mapping:
    // Frames 1-180 play with cinematic smoothness across progress 0.00 -> 0.68
    // Frames 180-240 (Chapter 3 / Private Stone Spa) accelerate briskly across 0.68 -> 0.88
    // By progress = 0.88, the 240-frame sequence is fully resolved
    // From 0.88 -> 1.00, the mist quickly sweeps through and smoothly rolls into the stats & showcase section
    let frameFloat;
    if (progress <= 0.68) {
      frameFloat = 1 + (progress / 0.68) * 179;
    } else if (progress <= 0.88) {
      const sub = (progress - 0.68) / (0.88 - 0.68);
      frameFloat = 180 + sub * (TOTAL_FRAMES - 180);
    } else {
      frameFloat = TOTAL_FRAMES;
    }
    targetFrameFloat = Math.min(TOTAL_FRAMES, Math.max(1, frameFloat));

    // Prioritize upcoming frames around target
    prioritizeSurroundingFrames(targetFrameFloat);

    // Update overlay elements
    updateHeroOverlays(progress);

    // Header styling
    if (window.scrollY > 80) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }

    // Trigger animation loop
    if (!isLoopRunning) {
      isLoopRunning = true;
      requestAnimationFrame(renderLoop);
    }
  }

  function renderLoop() {
    const delta = targetFrameFloat - currentFrameFloat;

    if (Math.abs(delta) > 0.005) {
      // Dynamic LERP: much faster catch-up in the transition area (frames > 180) and on quick scrolls
      const easeFactor = (currentFrameFloat > 180 || Math.abs(delta) > 3) ? 0.44 : 0.28;
      currentFrameFloat += delta * easeFactor;
      renderFrame(Math.round(currentFrameFloat));
      requestAnimationFrame(renderLoop);
    } else {
      currentFrameFloat = targetFrameFloat;
      renderFrame(Math.round(currentFrameFloat));
      isLoopRunning = false;
    }
  }

  // --- Hero Overlay Dynamics ---
  function updateHeroOverlays(progress) {
    // 1. Hero text fade-out
    if (heroContent) {
      const fadeProgress = Math.min(1, progress / 0.16);
      const opacity = Math.max(0, 1 - fadeProgress);
      const translateY = -fadeProgress * 45;

      heroContent.style.opacity = opacity.toFixed(3);
      heroContent.style.transform = `translateY(${translateY}px)`;
      heroContent.style.pointerEvents = opacity < 0.08 ? 'none' : 'auto';
    }

    // 2. Scroll Prompt fade-out
    if (scrollPrompt) {
      const promptOpacity = Math.max(0, 1 - progress * 12);
      scrollPrompt.style.opacity = promptOpacity.toFixed(2);
    }

    // 3. Progress bar fill (tied to frame progression)
    if (progressBarFill) {
      const visualProgress = Math.min(1, Math.max(0, (targetFrameFloat - 1) / (TOTAL_FRAMES - 1)));
      progressBarFill.style.width = `${(visualProgress * 100).toFixed(1)}%`;
    }

    // 4. Spatial HUD Chapter transitions (tied directly to frame index)
    if (spatialHud && hudChapter && hudSub) {
      if (targetFrameFloat < 15) {
        spatialHud.style.opacity = '0';
        spatialHud.style.transform = 'translateY(-10px)';
      } else {
        spatialHud.style.opacity = '1';
        spatialHud.style.transform = 'translateY(0)';

        if (targetFrameFloat < 85) {
          hudChapter.textContent = '01 / MONOLITHIC EXTERIOR';
          hudSub.textContent = 'Board-formed concrete & cantilevered dusk elevation';
        } else if (targetFrameFloat < 178) {
          hudChapter.textContent = '02 / CULINARY & LIVING SUITE';
          hudSub.textContent = 'Nero Marquina island, flush cabinetry & linear hearth';
        } else {
          hudChapter.textContent = '03 / PRIVATE STONE SPA';
          hudSub.textContent = 'Honed basalt bath, rain curtain & illuminated mirrors';
        }
      }
    }

    // 5. Atmospheric Mist & Smoke Transition Layer (Fast, responsive billow into next section)
    if (heroMistLayer) {
      if (progress < 0.76) {
        heroMistLayer.style.opacity = '0';
        heroMistLayer.style.transform = 'translateY(25px)';
      } else {
        // Crisp, accelerated billow as user enters the transition area
        const mistProgress = Math.min(1, Math.max(0, (progress - 0.76) / 0.14));
        heroMistLayer.style.opacity = (mistProgress * 0.98).toFixed(3);
        heroMistLayer.style.transform = `translateY(${((1 - mistProgress) * 25).toFixed(1)}px)`;
      }
    }
  }

  // --- Mobile Drawer Menu ---
  function initMobileMenu() {
    if (!mobileToggle || !mobileMenu) return;

    mobileToggle.addEventListener('click', () => {
      const isOpen = mobileMenu.classList.contains('open');
      if (isOpen) {
        closeMobileMenu();
      } else {
        openMobileMenu();
      }
    });

    navLinks.forEach(link => {
      link.addEventListener('click', () => {
        closeMobileMenu();
      });
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mobileMenu.classList.contains('open')) {
        closeMobileMenu();
      }
    });
  }

  function openMobileMenu() {
    mobileMenu.classList.add('open');
    mobileToggle.classList.add('open');
    mobileToggle.setAttribute('aria-expanded', 'true');
    mobileMenu.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeMobileMenu() {
    mobileMenu.classList.remove('open');
    mobileToggle.classList.remove('open');
    mobileToggle.setAttribute('aria-expanded', 'false');
    mobileMenu.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  // --- Tour Booking Modal ---
  function initBookingModal() {
    if (!bookingModal || !heroBookBtn || !modalCloseBtn) return;

    heroBookBtn.addEventListener('click', (e) => {
      e.preventDefault();
      openModal();
    });

    modalCloseBtn.addEventListener('click', () => {
      closeModal();
    });

    bookingModal.addEventListener('click', (e) => {
      if (e.target === bookingModal) {
        closeModal();
      }
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && bookingModal.classList.contains('open')) {
        closeModal();
      }
    });

    if (modalQuickForm) {
      modalQuickForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('modal-name').value.trim();
        const email = document.getElementById('modal-email').value.trim();
        const date = document.getElementById('modal-date').value;

        if (modalStatus) modalStatus.textContent = '';
        modalQuickForm.reset();
        closeModal();
        showTopAlert(
          'Private Tour Confirmed',
          `Thank you, ${name}. Your private tour request for ${date || 'upcoming dates'} has been submitted. A concierge associate will confirm via ${email}.`
        );
      });
    }
  }

  function showTopAlert(title, message, duration = 6000) {
    if (!topAlert || !topAlertMessage) return;

    if (topAlertTitle) topAlertTitle.textContent = title;
    topAlertMessage.textContent = message;
    topAlert.classList.add('show');
    topAlert.setAttribute('aria-hidden', 'false');

    if (topAlertTimer) clearTimeout(topAlertTimer);
    topAlertTimer = setTimeout(() => {
      hideTopAlert();
    }, duration);
  }

  function hideTopAlert() {
    if (!topAlert) return;
    topAlert.classList.remove('show');
    topAlert.setAttribute('aria-hidden', 'true');
    if (topAlertTimer) {
      clearTimeout(topAlertTimer);
      topAlertTimer = null;
    }
  }

  if (topAlertClose) {
    topAlertClose.addEventListener('click', hideTopAlert);
  }

  function openModal() {
    bookingModal.classList.add('open');
    bookingModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    bookingModal.classList.remove('open');
    bookingModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  // --- Form Handlers ---
  function initForms() {
    if (tourForm) {
      tourForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('form-name').value.trim();
        const email = document.getElementById('form-email').value.trim();

        if (formStatus) formStatus.textContent = '';
        tourForm.reset();
        showTopAlert(
          'Tour Request Confirmed',
          `Thank you, ${name}. Your inquiry has been dispatched to the HavenGrid concierge team. We will contact you at ${email} shortly.`
        );
      });
    }

    if (btnBackToTop) {
      btnBackToTop.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }
  }

  // --- FAQ Accordion ---
  function initFAQ() {
    faqItems.forEach(item => {
      const btn = item.querySelector('.faq-question');
      if (!btn) return;

      btn.addEventListener('click', () => {
        const isActive = item.classList.contains('active');
        
        faqItems.forEach(other => {
          if (other !== item) {
            other.classList.remove('active');
            const otherBtn = other.querySelector('.faq-question');
            if (otherBtn) otherBtn.setAttribute('aria-expanded', 'false');
          }
        });

        if (isActive) {
          item.classList.remove('active');
          btn.setAttribute('aria-expanded', 'false');
        } else {
          item.classList.add('active');
          btn.setAttribute('aria-expanded', 'true');
        }
      });
    });
  }

  // --- Active Nav Link on Scroll ---
  function initActiveNav() {
    const sections = document.querySelectorAll('section[id]');
    
    function updateActive() {
      const scrollY = window.pageYOffset;

      sections.forEach(current => {
        const sectionHeight = current.offsetHeight;
        const sectionTop = current.offsetTop - 120;
        const sectionId = current.getAttribute('id');

        if (scrollY > sectionTop && scrollY <= sectionTop + sectionHeight) {
          document.querySelectorAll('.nav-link').forEach(link => {
            if (link.getAttribute('href') === `#${sectionId}`) {
              link.classList.add('active');
            } else {
              link.classList.remove('active');
            }
          });
        }
      });
    }

    window.addEventListener('scroll', updateActive, { passive: true });
  }

  // --- Animated Count-Up Numbers on Scroll ---
  function initCountUpNumbers() {
    const countElements = document.querySelectorAll('.count-up');
    if (!countElements.length) return;

    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const el = entry.target;
          obs.unobserve(el); // Only run once when scrolled into view

          const rawTarget = el.getAttribute('data-target');
          const target = parseFloat(rawTarget) || 0;
          const format = el.getAttribute('data-format') || 'none';
          const suffix = el.getAttribute('data-suffix') || '';
          const prefix = el.getAttribute('data-prefix') || '';
          const duration = 2200; // 2.2 seconds smooth luxurious count-up
          const startTime = performance.now();

          function step(now) {
            const elapsed = now - startTime;
            const progress = Math.min(elapsed / duration, 1);
            // Smooth cubic ease-out curve
            const ease = 1 - Math.pow(1 - progress, 3);
            const current = target * ease;

            let formattedValue;
            if (format === 'comma') {
              formattedValue = Math.floor(current).toLocaleString('en-US');
            } else if (format === 'pad2') {
              formattedValue = String(Math.floor(current)).padStart(2, '0');
            } else if (format === 'decimal2') {
              formattedValue = current.toFixed(2);
            } else {
              formattedValue = Math.floor(current).toString();
            }

            el.textContent = prefix + formattedValue + suffix;

            if (progress < 1) {
              requestAnimationFrame(step);
            } else {
              // Ensure exact final figure
              let finalValue;
              if (format === 'comma') finalValue = target.toLocaleString('en-US');
              else if (format === 'pad2') finalValue = String(target).padStart(2, '0');
              else if (format === 'decimal2') finalValue = target.toFixed(2);
              else finalValue = target.toString();

              el.textContent = prefix + finalValue + suffix;
            }
          }

          requestAnimationFrame(step);
        }
      });
    }, {
      threshold: 0.2,
      rootMargin: '0px 0px -40px 0px'
    });

    countElements.forEach(el => observer.observe(el));
  }

  // --- MMBM Day-to-Night Scrubber Controller ---
  function initDayNightScrubber() {
    const container = document.getElementById('day-night-container');
    const clipOverlay = document.getElementById('day-clip-overlay');
    const handleBar = document.getElementById('compare-handle-bar');
    const contextText = document.getElementById('mmbm-context-text');
    const pillButtons = document.querySelectorAll('.mmbm-pill-btn');
    const scrubberBookingBtn = document.getElementById('btn-scrubber-booking');

    if (!container || !clipOverlay || !handleBar) return;

    let isDragging = false;
    let currentPosition = 50; // default 50%

    function setPosition(pos, animate = false) {
      pos = Math.max(0, Math.min(100, pos));
      currentPosition = pos;

      if (animate) {
        clipOverlay.style.transition = 'clip-path 0.45s cubic-bezier(0.16, 1, 0.3, 1)';
        handleBar.style.transition = 'left 0.45s cubic-bezier(0.16, 1, 0.3, 1)';
        setTimeout(() => {
          clipOverlay.style.transition = '';
          handleBar.style.transition = '';
        }, 460);
      }

      clipOverlay.style.clipPath = `polygon(0 0, ${pos}% 0, ${pos}% 100%, 0 100%)`;
      handleBar.style.left = `${pos}%`;
      container.setAttribute('aria-valuenow', Math.round(pos));

      // Dynamic Context Pill Update (< 50% night vs >= 50% day)
      if (contextText) {
        if (pos < 50) {
          contextText.textContent = '01 / ARCHITECTURAL ILLUMINATION — Warm 2700K automated scenes';
        } else {
          contextText.textContent = '01 / BIOCLIMATIC DAYLIGHTING — Floor-to-ceiling thermal glazing';
        }
      }

      // Update active toggle pill
      pillButtons.forEach(btn => {
        const targetPos = parseFloat(btn.getAttribute('data-pos'));
        if (Math.abs(targetPos - pos) < 8) {
          btn.classList.add('active');
        } else {
          btn.classList.remove('active');
        }
      });
    }

    function getPositionFromEvent(e) {
      const rect = container.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const offsetX = clientX - rect.left;
      return (offsetX / rect.width) * 100;
    }

    function onPointerDown(e) {
      isDragging = true;
      container.classList.add('dragging');
      setPosition(getPositionFromEvent(e));
    }

    function onPointerMove(e) {
      if (!isDragging) return;
      if (e.cancelable && e.touches) {
        e.preventDefault(); // prevent vertical page drag on mobile when scrubbing
      }
      setPosition(getPositionFromEvent(e));
    }

    function onPointerUp() {
      if (isDragging) {
        isDragging = false;
        container.classList.remove('dragging');
      }
    }

    container.addEventListener('mousedown', onPointerDown);
    window.addEventListener('mousemove', onPointerMove);
    window.addEventListener('mouseup', onPointerUp);

    container.addEventListener('touchstart', onPointerDown, { passive: true });
    window.addEventListener('touchmove', onPointerMove, { passive: false });
    window.addEventListener('touchend', onPointerUp);

    // Keyboard accessibility: ArrowLeft / ArrowRight adjust by 5%
    container.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setPosition(currentPosition - 5, true);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setPosition(currentPosition + 5, true);
      } else if (e.key === 'Home') {
        e.preventDefault();
        setPosition(0, true);
      } else if (e.key === 'End') {
        e.preventDefault();
        setPosition(100, true);
      }
    });

    // Preset Mode Toggle Pills (Morning Light, 50/50, Evening Ambience)
    pillButtons.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const targetPos = parseFloat(btn.getAttribute('data-pos'));
        setPosition(targetPos, true);
      });
    });

    // Quick CTA to schedule private viewing modal
    if (scrubberBookingBtn) {
      scrubberBookingBtn.addEventListener('click', (e) => {
        e.preventDefault();
        openModal();
      });
    }

    // Initialize at 50%
    setPosition(50);
  }

  // --- MMBM Architectural Discipline Showcase Controller ---
  function initServicesShowcase() {
    const accordionRows = document.querySelectorAll('.mmbm-accordion-row');
    const mobileTabs = document.querySelectorAll('.mmbm-mobile-tab');
    const imageLayers = document.querySelectorAll('.mmbm-service-img-layer');
    const specTextEl = document.getElementById('services-spec-text');
    const briefBtn = document.getElementById('btn-services-brief');

    if (!accordionRows.length || !imageLayers.length) return;

    const specs = {
      '1': 'PHASE 01 • BIOCLIMATIC & STRUCTURAL MASTERPLANNING',
      '2': 'PHASE 02 • HONED BASALT, FLUTED WALNUT & LIGHTING',
      '3': 'PHASE 03 • MILLIMETER-TOLERANCE TURNKEY EXECUTION'
    };

    let activeServiceId = '1';

    function activateService(serviceId) {
      if (serviceId === activeServiceId) return;
      activeServiceId = serviceId;

      // Update accordion rows
      accordionRows.forEach(row => {
        const id = row.getAttribute('data-service');
        if (id === serviceId) {
          row.classList.add('active');
          row.setAttribute('aria-expanded', 'true');
        } else {
          row.classList.remove('active');
          row.setAttribute('aria-expanded', 'false');
        }
      });

      // Update mobile quick-switch tabs
      mobileTabs.forEach(tab => {
        const id = tab.getAttribute('data-service');
        if (id === serviceId) {
          tab.classList.add('active');
          tab.setAttribute('aria-selected', 'true');
        } else {
          tab.classList.remove('active');
          tab.setAttribute('aria-selected', 'false');
        }
      });

      // Update left visual image layers
      imageLayers.forEach(layer => {
        const id = layer.getAttribute('data-service');
        if (id === serviceId) {
          layer.classList.add('active');
        } else {
          layer.classList.remove('active');
        }
      });

      // Update live floating spec badge with smooth fade
      if (specTextEl && specs[serviceId]) {
        specTextEl.style.opacity = '0';
        setTimeout(() => {
          specTextEl.textContent = specs[serviceId];
          specTextEl.style.opacity = '1';
        }, 160);
      }
    }

    // Attach mobile quick-switch tab listeners
    mobileTabs.forEach(tab => {
      const serviceId = tab.getAttribute('data-service');
      tab.addEventListener('click', () => {
        activateService(serviceId);
      });
    });

    // Attach listeners
    accordionRows.forEach(row => {
      const serviceId = row.getAttribute('data-service');

      // Click / Tap
      row.addEventListener('click', () => {
        activateService(serviceId);
      });

      // Desktop hover activation
      row.addEventListener('mouseenter', () => {
        if (window.matchMedia('(hover: hover) and (min-width: 901px)').matches) {
          activateService(serviceId);
        }
      });

      // Keyboard accessibility
      row.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          activateService(serviceId);
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          const next = row.nextElementSibling;
          if (next && next.classList.contains('mmbm-accordion-row')) {
            next.focus();
            activateService(next.getAttribute('data-service'));
          }
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          const prev = row.previousElementSibling;
          if (prev && prev.classList.contains('mmbm-accordion-row')) {
            prev.focus();
            activateService(prev.getAttribute('data-service'));
          }
        }
      });
    });

    // Book brief button
    if (briefBtn) {
      briefBtn.addEventListener('click', (e) => {
        e.preventDefault();
        const contactSec = document.getElementById('contact');
        if (contactSec) {
          contactSec.scrollIntoView({ behavior: 'smooth' });
        }
      });
    }
  }

  // --- Initialization ---
  function init() {
    // Existing init logic continued below
    // Initialize Contact Background Rotation
    initContactBackground();
    // Existing init logic (already present below)
    // scrollRestoration + scrollTo(0,0) are handled by the inline
    // <script> in <head> which fires synchronously before the browser
    // can restore its saved scroll offset. No need to repeat here.

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas, { passive: true });
    window.addEventListener('orientationchange', () => {
      setTimeout(resizeCanvas, 150);
    });

    initPreloading();

    // Attach scroll listener AFTER the forced-top reset so the first
    // onScroll() call always receives progress = 0 (Frame 1).
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    initMobileMenu();
    initBookingModal();
    initForms();
    initFAQ();
    initActiveNav();
    initCountUpNumbers();
    initDayNightScrubber();
    initServicesShowcase();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // Initialize Contact Background Rotation
  // --- Contact Studio Crossfading Background Slider ---
  function initContactBackground() {
    const slides = document.querySelectorAll('.contact-bg-slide');
    if (!slides || slides.length === 0) return;

    let currentIdx = 0;
    const intervalTime = 8500; // 8.5 seconds interval

    setInterval(() => {
      slides[currentIdx].classList.remove('active');
      currentIdx = (currentIdx + 1) % slides.length;
      slides[currentIdx].classList.add('active');
    }, intervalTime);
  }

// Existing init function remains unchanged

})();
