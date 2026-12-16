import { useEffect, useRef, useState } from 'react';

/** Current window.scrollY, updated once per animation frame. */
export function useScrollY() {
    const [y, setY] = useState(0);
    useEffect(() => {
        let raf = 0;
        const onScroll = () => {
            cancelAnimationFrame(raf);
            raf = requestAnimationFrame(() => setY(window.scrollY));
        };
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); };
    }, []);
    return y;
}

/** Id of the section currently at the top of the screen. */
export function useActiveSection(ids, offset = 130) {
    const y = useScrollY();
    let current = ids[0];
    for (const id of ids) {
        const el = document.getElementById(id);
        if (el && y + offset >= el.offsetTop) current = id;
    }
    return current;
}

/** True once the element has scrolled into view. */
export function useInView(threshold = 0.5) {
    const ref = useRef(null);
    const [inView, setInView] = useState(false);
    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const io = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) { setInView(true); io.disconnect(); }
        }, { threshold });
        io.observe(el);
        return () => io.disconnect();
    }, [threshold]);
    return [ref, inView];
}

export const isTouch = () => typeof window !== 'undefined' && window.matchMedia('(hover: none)').matches;

export const whatsappLink = (number, text) => `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
