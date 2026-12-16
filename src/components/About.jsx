import { FEATURES, GYM } from '../data.js';
import Tilt from './Tilt.jsx';

export default function About() {
    return (
        <section id="about" className="section">
            <div className="container">
                <div className="row g-5 align-items-center">
                    <div className="col-lg-6" data-aos="fade-right">
                        <Tilt className="about-image">
                            <img src="img/about.jpg" alt="Bright gym interior with bikes and weights" className="img-fluid about-photo" loading="lazy" />
                            <div className="experience-box"><strong>10+</strong><span>Years of<br />Experience</span></div>
                        </Tilt>
                    </div>
                    <div className="col-lg-6" data-aos="fade-left">
                        <span className="section-tag">About Us</span>
                        <h2 className="section-title text-start">More Than a Gym. <span className="text-gradient">A Community.</span></h2>
                        <p className="text-gray mb-4">
                            {GYM.name} has been helping people across Addis Ababa reach their goals since 2015.
                            Our 1,500 m² facility has everything you need, and our friendly team makes
                            sure you never train alone.
                        </p>
                        <div className="row g-3">
                            {FEATURES.map(f => (
                                <div className="col-sm-6" key={f.title}>
                                    <div className="feature"><i className={f.icon} /><div><h6>{f.title}</h6><small>{f.text}</small></div></div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
