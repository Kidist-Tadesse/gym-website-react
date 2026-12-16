import { useState } from 'react';
import { FAQ } from '../data.js';

export default function Faq() {
    const [open, setOpen] = useState(0);

    return (
        <section id="faq" className="section">
            <div className="container">
                <div className="text-center" data-aos="fade-up">
                    <span className="section-tag">Questions</span>
                    <h2 className="section-title">Frequently <span className="text-gradient">Asked</span></h2>
                </div>
                <div className="accordion faq" data-aos="fade-up">
                    {FAQ.map(([q, a], i) => (
                        <div className="accordion-item" key={q}>
                            <h2 className="accordion-header">
                                <button className={`accordion-button ${open === i ? '' : 'collapsed'}`} type="button"
                                        aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>
                                    {q}
                                </button>
                            </h2>
                            <div className={`accordion-collapse collapse ${open === i ? 'show' : ''}`}>
                                <div className="accordion-body">{a}</div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
