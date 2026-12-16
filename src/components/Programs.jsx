import { PROGRAMS } from '../data.js';
import Tilt from './Tilt.jsx';

export default function Programs() {
    return (
        <section id="programs" className="section section-alt">
            <div className="container">
                <div className="text-center" data-aos="fade-up">
                    <span className="section-tag">What We Offer</span>
                    <h2 className="section-title">Our <span className="text-gradient">Programs</span></h2>
                </div>
                <div className="row g-4">
                    {PROGRAMS.map((p, i) => (
                        <div className="col-lg-4 col-md-6" data-aos="fade-up" data-aos-delay={(i % 3 + 1) * 100} key={p.title}>
                            <Tilt className="program-card">
                                <span className="num">{String(i + 1).padStart(2, '0')}</span>
                                <i className={p.icon} />
                                <h4>{p.title}</h4>
                                <p>{p.text}</p>
                                <a href="#join">Join Now <i className="ri-arrow-right-line" /></a>
                            </Tilt>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
