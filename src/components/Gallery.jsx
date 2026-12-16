import { useEffect, useState } from 'react';
import { GALLERY, GALLERY_FILTERS } from '../data.js';

export default function Gallery() {
    const [filter, setFilter] = useState('all');
    const [open, setOpen] = useState(-1); // index in the visible list, -1 = closed
    const visible = GALLERY.filter(g => filter === 'all' || g.cat === filter);

    const go = step => setOpen(i => (i + step + visible.length) % visible.length);

    useEffect(() => {
        if (open < 0) return;
        const onKey = e => {
            if (e.key === 'Escape') setOpen(-1);
            if (e.key === 'ArrowLeft') go(-1);
            if (e.key === 'ArrowRight') go(1);
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    });

    return (
        <section id="gallery" className="section">
            <div className="container">
                <div className="text-center" data-aos="fade-up">
                    <span className="section-tag">Gallery</span>
                    <h2 className="section-title">Inside <span className="text-gradient">PowerHouse</span></h2>
                    <div className="gallery-filters">
                        {GALLERY_FILTERS.map(([key, label]) => (
                            <button key={key} className={filter === key ? 'active' : ''} onClick={() => setFilter(key)}>{label}</button>
                        ))}
                    </div>
                </div>
                <div className="gallery-grid" data-aos="fade-up">
                    {visible.map((g, i) => (
                        <a key={filter + g.src} href={g.src} className={`g-item ${g.wide ? 'g-wide' : ''}`}
                           onClick={e => { e.preventDefault(); setOpen(i); }}>
                            <img src={g.src} alt={g.alt} loading="lazy" />
                            <span className="g-caption">{g.caption}</span>
                        </a>
                    ))}
                </div>
            </div>

            {open >= 0 && visible[open] && (
                <div className="lightbox open" onClick={e => e.target === e.currentTarget && setOpen(-1)}>
                    <button className="lb-prev" aria-label="Previous" onClick={() => go(-1)}><i className="ri-arrow-left-s-line" /></button>
                    <img key={visible[open].src} src={visible[open].src} alt={visible[open].alt} />
                    <button className="lb-next" aria-label="Next" onClick={() => go(1)}><i className="ri-arrow-right-s-line" /></button>
                    <button className="lb-close" aria-label="Close" onClick={() => setOpen(-1)}><i className="ri-close-line" /></button>
                </div>
            )}
        </section>
    );
}
