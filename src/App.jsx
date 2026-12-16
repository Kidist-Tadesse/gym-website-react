import { useEffect } from 'react';
import AOS from 'aos';

import { UIProvider } from './context.jsx';
import Navbar from './components/Navbar.jsx';
import Hero from './components/Hero.jsx';
import Marquee from './components/Marquee.jsx';
import About from './components/About.jsx';
import Programs from './components/Programs.jsx';
import Schedule from './components/Schedule.jsx';
import Pricing from './components/Pricing.jsx';
import Bmi from './components/Bmi.jsx';
import Trainers from './components/Trainers.jsx';
import Gallery from './components/Gallery.jsx';
import Testimonials from './components/Testimonials.jsx';
import Faq from './components/Faq.jsx';
import Join from './components/Join.jsx';
import Contact from './components/Contact.jsx';
import Footer from './components/Footer.jsx';
import FloatingButtons from './components/FloatingButtons.jsx';

export default function App() {
    useEffect(() => {
        AOS.init({ duration: 800, once: true, offset: 70 });

        // Smooth scroll for "#section" links (with navbar offset) + button ripple effect
        const onClick = e => {
            const btn = e.target.closest('.btn');
            if (btn) {
                const r = btn.getBoundingClientRect();
                const size = Math.max(r.width, r.height);
                const span = document.createElement('span');
                span.className = 'ripple';
                span.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - r.left - size / 2}px;top:${e.clientY - r.top - size / 2}px`;
                btn.appendChild(span);
                setTimeout(() => span.remove(), 600);
            }

            const a = e.target.closest('a[href^="#"]');
            if (!a) return;
            const id = a.getAttribute('href');
            if (id.length < 2) return;
            const target = document.querySelector(id);
            if (!target) return;
            e.preventDefault();
            const nav = document.querySelector('.navbar');
            window.scrollTo({ top: target.offsetTop - (nav ? nav.offsetHeight : 0) + 1, behavior: 'smooth' });
        };
        document.addEventListener('click', onClick);
        return () => document.removeEventListener('click', onClick);
    }, []);

    return (
        <UIProvider>
            <ScrollProgress />
            <Navbar />
            <main>
                <Hero />
                <Marquee />
                <About />
                <Programs />
                <Schedule />
                <Pricing />
                <Bmi />
                <Trainers />
                <Gallery />
                <Testimonials />
                <Faq />
                <Join />
                <Contact />
            </main>
            <Footer />
            <FloatingButtons />
        </UIProvider>
    );
}

function ScrollProgress() {
    useEffect(() => {
        const bar = document.getElementById('scrollProgress');
        const onScroll = () => {
            const max = document.documentElement.scrollHeight - window.innerHeight;
            bar.style.width = (max > 0 ? (window.scrollY / max) * 100 : 0) + '%';
        };
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);
    return <div className="scroll-progress" id="scrollProgress" />;
}
