import { GYM } from '../data.js';
import { useScrollY, whatsappLink } from '../hooks/hooks.js';

export default function FloatingButtons() {
    const y = useScrollY();
    return (
        <>
            <a href={whatsappLink(GYM.whatsapp, 'Hello! I would like to know more about your gym.')}
               className="whatsapp-float" target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp">
                <i className="ri-whatsapp-line" />
            </a>
            <a href="#home" className={`back-to-top ${y > 500 ? 'show' : ''}`} aria-label="Back to top"><i className="ri-arrow-up-line" /></a>
        </>
    );
}
