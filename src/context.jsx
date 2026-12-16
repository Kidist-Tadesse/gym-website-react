import { createContext, useCallback, useContext, useState } from 'react';

const UIContext = createContext(null);

export function UIProvider({ children }) {
    const [toasts, setToasts] = useState([]);
    // What the join form should be pre-filled with (set by "Choose plan" / "Book" buttons)
    const [selection, setSelection] = useState({ plan: 'Free Trial', message: '', n: 0 });

    const toast = useCallback((text, type = 'ok') => {
        const id = Date.now() + Math.random();
        setToasts(t => [...t, { id, text, type }]);
        setTimeout(() => setToasts(t => t.map(x => (x.id === id ? { ...x, hide: true } : x))), 4000);
        setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 4400);
    }, []);

    const selectPlan = useCallback((plan, classLabel) => {
        setSelection(s => ({
            plan,
            message: classLabel ? `I'd like to try the class: ${classLabel}` : s.message,
            n: s.n + 1,
        }));
        toast(classLabel ? `${classLabel.split(' (')[0]} selected. Fill in your details below.` : `${plan} plan selected!`);
    }, [toast]);

    return (
        <UIContext.Provider value={{ toast, selection, selectPlan }}>
            {children}
            <div className="toast-box">
                {toasts.map(t => (
                    <div key={t.id} className={`toast-msg ${t.type === 'err' ? 'err' : ''} ${t.hide ? 'hide' : ''}`}>
                        <i className={t.type === 'err' ? 'ri-error-warning-line' : 'ri-checkbox-circle-line'} />
                        <span>{t.text}</span>
                    </div>
                ))}
            </div>
        </UIContext.Provider>
    );
}

export const useUI = () => useContext(UIContext);
