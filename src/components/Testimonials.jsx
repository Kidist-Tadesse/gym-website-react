import { useCallback, useEffect, useRef, useState } from 'react';
import { TESTIMONIALS } from '../data.js';

export default function Testimonials() {
    const track = useRef(null);
    const [current, setCurrent] = useState(0);
    const [paused, setPaused] = useState(false);

    const slides = () => [...track.current.children];
    const atEnd = () => {
        const t = track.current;
        return t.scrollLeft + t.clientWidth >= t.scrollWidth - 5;
    };
    const nearest = () => {
        const t = track.current;
        let best = 0, min = Infinity;
        slides().forEach((s, i) => {
            const d = Math.abs(s.offsetLeft - t.offsetLeft - t.scrollLeft);
            if (d < min) { min = d; best = i; }
        });
        return best;
    };
    const goTo = useCallback(i => {
        const t = track.current;
        const list = slides();
        const n = list.length;
        const idx = (i + n) % n;
        t.scrollTo({ left: list[idx].offsetLeft - t.offsetLeft, behavior: 'smooth' });
    }, []);
    const next = useCallback(() => goTo(atEnd() ? 0 : nearest() + 1), [goTo]);

    // Autoplay every 5 s (pauses on hover)
    useEffect(() => {
        if (paused) return;
        const id = setInterval(next, 5000);
        return () => clearInterval(id);
    }, [paused, next]);

    const onScroll = () => requestAnimationFrame(() => setCurrent(atEnd() ? TESTIMONIALS.length - 1 : nearest()));

    return (
        <section id="testimonials" className="section section-alt">
            <div className="container">
                <div className="text-center" data-aos="fade-up">
                    <span className="section-tag">Success Stories</span>
                    <h2 className="section-title">What Members <span className="text-gradient">Say</span></h2>
                </div>
                <div className="slider" data-aos="fade-up" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
                    <button className="slider-btn prev" aria-label="Previous" onClick={() => goTo(nearest() - 1)}><i className="ri-arrow-left-s-line" /></button>
                    <div className="slider-track" ref={track} onScroll={onScroll}>
                        {TESTIMONIALS.map(t => (
                            <div className="testimonial" key={t.name}>
                                <div className="stars">★★★★★</div>
                                <p>"{t.text}"</p>
                                <div className="who">
                                    <span className="avatar">{t.name.charAt(0)}</span>
                                    <div><h6>{t.name}</h6><small>Member since {t.since}</small></div>
                                </div>
                            </div>
                        ))}
                    </div>
                    <button className="slider-btn next" aria-label="Next" onClick={next}><i className="ri-arrow-right-s-line" /></button>
                </div>
                <div className="slider-dots">
                    {TESTIMONIALS.map((t, i) => (
                        <button key={t.name} className={i === current ? 'active' : ''} aria-label={`Go to review ${i + 1}`} onClick={() => goTo(i)} />
                    ))}
                </div>
            </div>
        </section>
    );
}
