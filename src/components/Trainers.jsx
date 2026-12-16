import { useState } from 'react';
import { TRAINERS } from '../data.js';
import { useUI } from '../context.jsx';

export default function Trainers() {
    return (
        <section id="trainers" className="section section-alt">
            <div className="container">
                <div className="text-center" data-aos="fade-up">
                    <span className="section-tag">Our Team</span>
                    <h2 className="section-title">Expert <span className="text-gradient">Trainers</span></h2>
                    <p className="text-gray mb-5 hint"><i className="ri-hand-coin-line" /> Hover or tap a card to meet the trainer</p>
                </div>
                <div className="row g-4">
                    {TRAINERS.map((t, i) => (
                        <div className="col-lg-4 col-md-6" data-aos="fade-up" data-aos-delay={(i + 1) * 100} key={t.name}>
                            <FlipCard trainer={t} />
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}

function FlipCard({ trainer: t }) {
    const [flipped, setFlipped] = useState(false);
    const { selectPlan } = useUI();
    const toggle = e => { if (!e.target.closest('a')) setFlipped(f => !f); };

    return (
        <div className={`flip-card ${flipped ? 'flipped' : ''}`} tabIndex={0} onClick={toggle} onKeyDown={e => e.key === 'Enter' && setFlipped(f => !f)}>
            <div className="flip-inner">
                <div className="flip-front">
                    <img src={t.img} alt={`Trainer ${t.name.split(' ')[0]}`} loading="lazy" style={{ objectPosition: t.pos }} />
                    <div className="trainer-label"><h4>{t.name}</h4><span>{t.role}</span></div>
                </div>
                <div className="flip-back">
                    <h4>{t.name}</h4><span>{t.title}</span>
                    <p>{t.bio}</p>
                    <div className="trainer-social">
                        <a href="#" aria-label="Instagram"><i className="ri-instagram-line" /></a>
                        <a href="#" aria-label="Telegram"><i className="ri-telegram-line" /></a>
                    </div>
                    <a href="#join" className="btn btn-light-solid" onClick={() => selectPlan(t.plan)}>{t.cta}</a>
                </div>
            </div>
        </div>
    );
}
