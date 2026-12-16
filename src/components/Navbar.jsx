import { useEffect, useState } from 'react';
import { GYM } from '../data.js';
import { useActiveSection, useScrollY } from '../hooks/hooks.js';

const LINKS = [
    ['home', 'Home'], ['programs', 'Programs'], ['schedule', 'Schedule'], ['pricing', 'Pricing'],
    ['trainers', 'Trainers'], ['faq', 'FAQ'], ['contact', 'Contact'],
];
const ALL_SECTIONS = ['home', 'about', 'programs', 'schedule', 'pricing', 'bmi', 'trainers', 'gallery', 'testimonials', 'faq', 'join', 'contact'];

export default function Navbar() {
    const y = useScrollY();
    const active = useActiveSection(ALL_SECTIONS);
    const [open, setOpen] = useState(false);

    return (
        <nav className={`navbar navbar-expand-lg fixed-top ${y > 50 ? 'scrolled' : ''}`}>
            <div className="container">
                <a className="navbar-brand" href="#home"><i className="ri-boxing-line" /> {GYM.brandStart}<span>{GYM.brandEnd}</span></a>
                <div className="d-flex align-items-center gap-2 order-lg-last">
                    <ThemeToggle />
                    <button className="navbar-toggler" type="button" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(o => !o)}>
                        <i className={open ? 'ri-close-line' : 'ri-menu-line'} />
                    </button>
                </div>
                <div className={`collapse navbar-collapse ${open ? 'show' : ''}`}>
                    <ul className="navbar-nav ms-auto align-items-lg-center">
                        {LINKS.map(([id, label]) => (
                            <li className="nav-item" key={id}>
                                <a className={`nav-link ${active === id ? 'active' : ''}`} href={`#${id}`} onClick={() => setOpen(false)}>{label}</a>
                            </li>
                        ))}
                        <li className="nav-item ms-lg-3 me-lg-2">
                            <a className="btn btn-primary btn-sm-nav" href="#join" onClick={() => setOpen(false)}>Free Trial</a>
                        </li>
                    </ul>
                </div>
            </div>
        </nav>
    );
}

function ThemeToggle() {
    const [theme, setTheme] = useState(() => document.documentElement.getAttribute('data-theme') || 'dark');
    useEffect(() => {
        document.documentElement.setAttribute('data-theme', theme);
        try { localStorage.setItem('gym-theme', theme); } catch (e) { /* private mode */ }
    }, [theme]);
    return (
        <button className="theme-toggle" aria-label="Switch light / dark mode" onClick={() => setTheme(t => (t === 'dark' ? 'light' : 'dark'))}>
            <i className={theme === 'dark' ? 'ri-sun-line' : 'ri-moon-line'} />
        </button>
    );
}
