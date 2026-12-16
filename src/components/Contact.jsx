import { GYM, HOURS_DISPLAY, OPENING_HOURS } from '../data.js';

function openStatus() {
    const now = new Date();
    const hour = now.getHours() + now.getMinutes() / 60;
    const [o, c] = OPENING_HOURS[now.getDay()];
    return hour >= o && hour < c;
}

export default function Contact() {
    const open = openStatus();
    const day = new Date().getDay();
    const todayRow = day === 0 ? 2 : day === 6 ? 1 : 0;

    return (
        <section id="contact" className="section">
            <div className="container">
                <div className="row g-4">
                    <div className="col-lg-4" data-aos="fade-up">
                        <div className="contact-box">
                            <h4 className="mb-4">Visit Us</h4>
                            <div className="contact-item"><i className="ri-map-pin-line" /><div><small>Address</small>{GYM.address[0]}<br />{GYM.address[1]}</div></div>
                            <div className="contact-item"><i className="ri-phone-line" /><div><small>Phone</small><a href={`tel:${GYM.phoneLink}`}>{GYM.phoneDisplay}</a></div></div>
                            <div className="contact-item"><i className="ri-mail-line" /><div><small>Email</small><a href={`mailto:${GYM.email}`}>{GYM.email}</a></div></div>
                            <h5 className="mt-4 mb-3">Opening Hours <span className={`open-status ${open ? 'open' : 'closed'}`}>{open ? 'OPEN NOW' : 'CLOSED'}</span></h5>
                            <ul className="hours">
                                {HOURS_DISPLAY.map(([d, h], i) => (
                                    <li key={d} className={i === todayRow ? 'today' : ''}><span>{d}</span><span>{h}</span></li>
                                ))}
                            </ul>
                        </div>
                    </div>
                    <div className="col-lg-8" data-aos="fade-up" data-aos-delay="100">
                        <div className="map-box">
                            <iframe
                                src={`https://maps.google.com/maps?q=${encodeURIComponent(GYM.mapQuery)}&t=&z=14&ie=UTF8&iwloc=&output=embed`}
                                loading="lazy" title="Gym location map" allowFullScreen />
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
