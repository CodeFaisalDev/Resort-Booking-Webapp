'use client';
import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

interface ExtendedLenis extends Lenis {
  __updateTicker?: (time: number) => void;
}

export default function SmoothScroll() {
  const pathname = usePathname();
  const lenisRef = useRef<ExtendedLenis | null>(null);
  const rafIdRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const forceCleanupStyles = () => {
      const html = document.documentElement;
      const body = document.body;
      html.style.overflow = '';
      html.style.height = '';
      html.classList.remove('lenis', 'lenis-smooth', 'lenis-scrolling', 'lenis-stopped');
      body.style.overflow = '';
      body.style.height = '';
      body.classList.remove('lenis', 'lenis-smooth', 'lenis-scrolling', 'lenis-stopped');
    };

    forceCleanupStyles();
    window.scrollTo(0, 0);

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isMobile = window.innerWidth < 768 || 'ontouchstart' in window;

    if (pathname?.startsWith('/dashboard') || isMobile || prefersReducedMotion) {
      return;
    }

    gsap.registerPlugin(ScrollTrigger);

    let active = true;
    let lenis: ExtendedLenis | null = null;
    let resizeObserver: ResizeObserver | null = null;

    rafIdRef.current = requestAnimationFrame(() => {
      if (!active) return;
      lenis = new Lenis({
        duration: 1.15,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        orientation: 'vertical',
        gestureOrientation: 'vertical',
        smoothWheel: true,
        wheelMultiplier: 1.0,
        touchMultiplier: 1.2,
        lerp: 0.09,
        autoResize: true,
      }) as ExtendedLenis;

      lenisRef.current = lenis;

      lenis.on('scroll', () => {
        try {
          ScrollTrigger.update();
        } catch {
          // ignore stale triggers during route transitions
        }
      });

      const updateTicker = (time: number) => {
        lenis?.raf(time * 1000);
      };

      gsap.ticker.add(updateTicker);
      gsap.ticker.lagSmoothing(0);
      lenis.scrollTo(0, { immediate: true });

      resizeObserver = new ResizeObserver(() => {
        if (lenisRef.current) {
          lenisRef.current.resize();
          try {
            ScrollTrigger.refresh();
          } catch {
            // ignore
          }
        }
      });
      resizeObserver.observe(document.body);

      setTimeout(() => {
        if (active && lenisRef.current) {
          lenisRef.current.resize();
          try {
            ScrollTrigger.refresh();
          } catch {
            // ignore
          }
        }
      }, 200);

      lenis.__updateTicker = updateTicker;
    });

    return () => {
      active = false;
      if (rafIdRef.current) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      if (lenisRef.current) {
        const currentLenis = lenisRef.current;
        if (currentLenis.__updateTicker) {
          gsap.ticker.remove(currentLenis.__updateTicker);
        }
        currentLenis.destroy();
        lenisRef.current = null;
      }
      forceCleanupStyles();
      try {
        ScrollTrigger.refresh();
      } catch {
        // ignore
      }
    };
  }, [pathname]);

  return null;
}
