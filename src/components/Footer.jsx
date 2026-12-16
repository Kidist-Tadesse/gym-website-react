import { GYM } from '../data.js';

export default function Footer() {
    return (
        <footer className="footer">
            <div className="container">
                <div className="row g-4">
                    <div className="col-lg-5">
                        <a className="navbar-brand" href="#home"><i className="ri-boxing-line" /> {GYM.brandStart}<span>{GYM.brandEnd}</span></a>
                        <p className="mt-3 footer-text">Your strongest self starts here. Join the {GYM.brandStart}{GYM.brandEnd} family today.</p>
                        <div className="social-links">
                            <a href={GYM.social.facebook} className="social-link" aria-label="Facebook"><i className="ri-facebook-fill" /></a>
                            <a href={GYM.social.instagram} className="social-link" aria-label="Instagram"><i className="ri-instagram-line" /></a>
                            <a href={GYM.social.tiktok} className="social-link" aria-label="TikTok"><i className="ri-tiktok-fill" /></a>
                            <a href={GYM.social.telegram} className="social-link" aria-label="Telegram"><i className="ri-telegram-line" /></a>
                        </div>
                    </div>
                    <div className="col-lg-3 col-6">
                        <h6>Quick Links</h6>
                        <ul className="footer-links">
                            <li><a href="#programs">Programs</a></li>
                            <li><a href="#schedule">Schedule</a></li>
                            <li><a href="#pricing">Pricing</a></li>
                            <li><a href="#trainers">Trainers</a></li>
                        </ul>
                    </div>
                    <div className="col-lg-4 col-6">
                        <h6>Get Started</h6>
                        <ul className="footer-links">
                            <li><a href="#join">Book Free Trial</a></li>
                            <li><a href="#bmi">BMI Calculator</a></li>
                            <li><a href="#faq">FAQ</a></li>
                            <li><a href="#contact">Find Us</a></li>
                            <li><a href="/admin" rel="nofollow"><i className="ri-lock-2-line" /> Staff Login</a></li>
                        </ul>
                    </div>
                </div>
                <hr />
                <p className="text-center mb-0 small footer-text">&copy; {new Date().getFullYear()} {GYM.name}. All rights reserved.</p>
            </div>
        </footer>
    );
}
