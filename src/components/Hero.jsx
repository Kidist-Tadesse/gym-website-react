import { useEffect, useState } from 'react';
import { HERO_WORDS, STATS } from '../data.js';
import { useInView } from '../hooks/hooks.js';

export default function Hero() {
    return (
        <section id="home" className="hero">
            <img src="img/hero.jpg" alt="" className="hero-bg" aria-hidden="true" />
            <div className="hero-overlay" />
            <div className="container position-relative">
                <div className="hero-content" data-aos="fade-up">
                    <div className="hero-badge"><span className="pulse-dot" /> Open now · #1 Fitness Club in Addis Ababa</div>
                    <h1 className="hero-title">Train Hard.<br /><TypedWord /><span className="cursor">|</span></h1>
                    <p className="hero-subtitle">
                        Modern equipment, certified coaches and high-energy classes. Whatever your goal is
                        (losing weight, building muscle or just feeling better), we will get you there.
                    </p>
                    <div className="d-flex gap-3 flex-wrap hero-buttons">
                        <a href="#join" className="btn btn-primary btn-glow"><i className="ri-flashlight-line" /> Start Free Trial</a>
                        <a href="#pricing" className="btn btn-outline btn-outline-light"><i className="ri-price-tag-3-line" /> View Plans</a>
                    </div>
                </div>
                <div className="hero-stats" data-aos="fade-up" data-aos-delay="200">
                    {STATS.map(s => <div key={s.label}><span><Counter target={s.value} />+</span><small>{s.label}</small></div>)}
                    <div className="hero-hours"><i className="ri-time-line" /><span>Open daily<small>5:30 AM – 10 PM</small></span></div>
                </div>
            </div>
            <a href="#about" className="scroll-down" aria-label="Scroll down"><i className="ri-arrow-down-line" /></a>
        </section>
    );
}

/** Types and deletes the words in HERO_WORDS one after another. */
function TypedWord() {
    const [w, setW] = useState(0);
    const [len, setLen] = useState(HERO_WORDS[0].length);
    const [deleting, setDeleting] = useState(true);
    const [started, setStarted] = useState(false);

    useEffect(() => {
        const t = setTimeout(() => setStarted(true), 2200);
        return () => clearTimeout(t);
    }, []);

    useEffect(() => {
        if (!started) return;
        const word = HERO_WORDS[w];
        let delay = deleting ? 45 : 90;
        if (!deleting && len === word.length) delay = 1800;
        if (deleting && len === 0) delay = 300;
        const t = setTimeout(() => {
            if (!deleting && len === word.length) setDeleting(true);
            else if (deleting && len === 0) { setDeleting(false); setW((w + 1) % HERO_WORDS.length); }
            else setLen(l => l + (deleting ? -1 : 1));
        }, delay);
        return () => clearTimeout(t);
    }, [started, w, len, deleting]);

    return <span className="text-gradient">{HERO_WORDS[w].substring(0, len)}</span>;
}

/** Counts up from 0 when scrolled into view. */
export function Counter({ target, duration = 1800 }) {
    const [ref, inView] = useInView(0.5);
    const [n, setN] = useState(0);
    useEffect(() => {
        if (!inView) return;
        const start = performance.now();
        let raf;
        const tick = now => {
            const p = Math.min((now - start) / duration, 1);
            setN(Math.floor(target * (1 - Math.pow(1 - p, 3))));
            if (p < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, [inView, target, duration]);
    return <span ref={ref}>{n.toLocaleString()}</span>;
}
