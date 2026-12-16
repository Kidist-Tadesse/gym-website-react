import { useEffect } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAdmin } from './context.jsx';

/** Top menu + message bar around every admin screen. */
export default function Layout() {
    const { me, counts, msg, clearMsg, dropStaleMsg, refreshCounts, logout } = useAdmin();
    const { pathname } = useLocation();
    const nav = useNavigate();

    useEffect(() => { document.title = `Admin · ${me.gymName}`; }, [me.gymName]);
    useEffect(() => { refreshCounts(); dropStaleMsg(); }, [pathname]);   // fresh red numbers, no stale message

    const link = (to, icon, label, badge, end) => (
        <NavLink to={to} end={end} className={({ isActive }) => (isActive ? 'on' : '')}>
            <i className={icon} /> {label}{badge > 0 && <> <span className="badge">{badge}</span></>}
        </NavLink>
    );

    return (
        <>
            <header className="top">
                <NavLink to="/" className="brand"><i className="ri-boxing-fill" /> {me.gymName} <small>Admin</small></NavLink>
                <nav>
                    {link('/', 'ri-team-line', 'Members', 0, true)}
                    {link('/requests', 'ri-inbox-line', 'Requests', counts.leads)}
                    {link('/member', 'ri-user-add-line', 'Register', 0, true)}
                    {link('/reminders', 'ri-notification-3-line', 'Reminders', counts.reminders)}
                    {link('/payments', 'ri-money-dollar-circle-line', 'Payments')}
                    {me.smsEnabled && link('/sms-log', 'ri-message-3-line', 'SMS log')}
                    {link('/settings', 'ri-settings-3-line', 'Settings')}
                    <a href="/admin/login" title="Log out" onClick={async e => { e.preventDefault(); await logout(); nav('/login'); }}>
                        <i className="ri-logout-box-r-line" />
                    </a>
                </nav>
            </header>
            {me.smsEnabled && me.dryRun && (
                <div className="banner"><i className="ri-information-line" /> <b>Test mode:</b> SMS are only saved to the SMS log, not sent. Set <code>dryRun: false</code> in config.js when your SMS account is ready.</div>
            )}
            <main className="wrap">
                {msg && <div className={`flash ${msg.type === 'err' ? 'err' : ''}`} onClick={clearMsg}>{msg.text}</div>}
                <Outlet />
            </main>
        </>
    );
}
