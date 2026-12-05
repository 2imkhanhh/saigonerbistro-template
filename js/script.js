document.addEventListener('DOMContentLoaded', () => {
    // 1. Sticky navbar scroll state
    const navbar = document.querySelector('.sb-navbar');
    const syncNavbar = () => {
        if (!navbar) return;
        navbar.classList.toggle('is-scrolled', window.scrollY > 18);
    };
    syncNavbar();
    window.addEventListener('scroll', syncNavbar, { passive: true });

    // 2. Scroll reveal animations
    const revealEls = document.querySelectorAll('.reveal-up');
    if ('IntersectionObserver' in window && revealEls.length) {
        const observer = new IntersectionObserver(
            (entries, obs) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('is-visible');
                        obs.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
        );
        revealEls.forEach((el) => observer.observe(el));
    } else {
        revealEls.forEach((el) => el.classList.add('is-visible'));
    }

    // 3. Lightbox modal for gallery & menu images
    const modalEl = document.getElementById('sbLightboxModal');
    const modalImg = document.getElementById('sbLightboxImage');
    const modalCaption = document.getElementById('sbLightboxCaption');
    const prevBtn = document.getElementById('sbLightboxPrev');
    const nextBtn = document.getElementById('sbLightboxNext');

    if (modalEl && modalImg && window.bootstrap) {
        const triggers = Array.from(document.querySelectorAll('[data-lightbox-src]'));
        const modal = new bootstrap.Modal(modalEl);
        let currentIndex = 0;

        const showIndex = (idx) => {
            if (!triggers.length) return;
            currentIndex = (idx + triggers.length) % triggers.length;
            const target = triggers[currentIndex];
            modalImg.src = target.getAttribute('data-lightbox-src') || '';
            modalImg.alt = target.getAttribute('data-lightbox-caption') || 'Saigoner Bistro';
            if (modalCaption) {
                modalCaption.textContent = target.getAttribute('data-lightbox-caption') || '';
            }
        };

        triggers.forEach((el, index) => {
            el.addEventListener('click', () => {
                showIndex(index);
                modal.show();
            });
        });

        prevBtn?.addEventListener('click', () => showIndex(currentIndex - 1));
        nextBtn?.addEventListener('click', () => showIndex(currentIndex + 1));

        document.addEventListener('keydown', (e) => {
            if (!modalEl.classList.contains('show')) return;
            if (e.key === 'ArrowLeft') showIndex(currentIndex - 1);
            if (e.key === 'ArrowRight') showIndex(currentIndex + 1);
        });
    }

    // 4. Continuous horizontal center-mode guest reviews slider
    const slider = document.getElementById('sbReviewsSlider');
    const viewport = document.getElementById('sbReviewsViewport');
    const track = document.getElementById('sbReviewsTrack');

    if (slider && viewport && track) {
        const originalSlides = Array.from(track.querySelectorAll('.sb-review-slide'));
        const dots = Array.from(document.querySelectorAll('#sbReviewsDots button'));
        const prevBtn = document.getElementById('sbReviewsPrev');
        const nextBtn = document.getElementById('sbReviewsNext');
        const total = originalSlides.length;

        if (total > 0) {
            const cloneCount = total > 1 ? Math.min(2, total) : 0;

            if (cloneCount > 0) {
                const headClones = originalSlides.slice(0, cloneCount).map((el) => {
                    const clone = el.cloneNode(true);
                    clone.classList.remove('is-active');
                    clone.setAttribute('aria-hidden', 'true');
                    return clone;
                });
                const tailClones = originalSlides.slice(-cloneCount).map((el) => {
                    const clone = el.cloneNode(true);
                    clone.classList.remove('is-active');
                    clone.setAttribute('aria-hidden', 'true');
                    return clone;
                });

                tailClones.reverse().forEach((clone) => track.prepend(clone));
                headClones.forEach((clone) => track.append(clone));
            }

            const allSlides = Array.from(track.querySelectorAll('.sb-review-slide'));
            let currentPos = cloneCount;
            let isAnimating = false;

            const getRealIndex = (pos) => ((pos - cloneCount) % total + total) % total;

            const positionTrack = (animate = true) => {
                const activeSlide = allSlides[currentPos];
                if (!activeSlide) return;

                if (!animate) {
                    track.classList.add('is-jumping');
                } else {
                    track.classList.remove('is-jumping');
                }

                const centerOffset = (viewport.clientWidth - activeSlide.offsetWidth) / 2;
                const translateX = centerOffset - activeSlide.offsetLeft;
                track.style.transform = `translate3d(${translateX}px, 0, 0)`;

                allSlides.forEach((slide, idx) => {
                    slide.classList.toggle('is-active', idx === currentPos);
                });

                const realIdx = getRealIndex(currentPos);
                dots.forEach((dot, idx) => {
                    const isActive = idx === realIdx;
                    dot.classList.toggle('active', isActive);
                    dot.setAttribute('aria-current', isActive ? 'true' : 'false');
                });

                if (!animate) {
                    void track.offsetWidth;
                    track.classList.remove('is-jumping');
                }
            };

            const goToPos = (nextPos) => {
                if (isAnimating || total <= 1) return;
                isAnimating = true;
                currentPos = nextPos;
                positionTrack(true);
            };

            track.addEventListener('transitionend', (e) => {
                if (e.target !== track || e.propertyName !== 'transform') return;
                isAnimating = false;

                if (cloneCount > 0) {
                    if (currentPos >= cloneCount + total) {
                        currentPos -= total;
                        positionTrack(false);
                    } else if (currentPos < cloneCount) {
                        currentPos += total;
                        positionTrack(false);
                    }
                }
            });

            prevBtn?.addEventListener('click', () => goToPos(currentPos - 1));
            nextBtn?.addEventListener('click', () => goToPos(currentPos + 1));

            dots.forEach((dot) => {
                dot.addEventListener('click', () => {
                    const targetReal = Number(dot.getAttribute('data-slide-to') || 0);
                    goToPos(cloneCount + targetReal);
                });
            });

            allSlides.forEach((slide, idx) => {
                slide.addEventListener('click', () => {
                    if (idx !== currentPos) goToPos(idx);
                });
            });

            // Touch swipe support
            let touchStartX = 0;
            viewport.addEventListener('touchstart', (e) => {
                touchStartX = e.changedTouches[0].screenX;
            }, { passive: true });
            viewport.addEventListener('touchend', (e) => {
                const diff = e.changedTouches[0].screenX - touchStartX;
                if (Math.abs(diff) > 40) {
                    goToPos(diff < 0 ? currentPos + 1 : currentPos - 1);
                }
            }, { passive: true });

            window.addEventListener('resize', () => positionTrack(false), { passive: true });
            requestAnimationFrame(() => positionTrack(false));
        }
    }
});

