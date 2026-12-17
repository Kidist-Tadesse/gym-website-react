import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAdmin } from './context.jsx';

const TITLES = {
    '/': 'Dashboard', '/members': 'Members', '/requests': 'Join requests', '/member': 'Register member',
    '/reminders': 'Reminders', '/payments': 'Payments', '/settings': 'Settings', '/sms-log': 'SMS log',
};

/** Sidebar + top bar + message bar around every admin screen. */
export default function Layout() {
    const { me, counts, msg, clearMsg, dropStaleMsg, refreshCounts, logout } = useAdmin();
    const { pathname } = useLocation();
    const nav = useNavigate();
    const [open, setOpen] = useState(false);          // sidebar on phones

    useEffect(() => { document.title = `Admin · ${me.gymName}`; }, [me.gymName]);
    useEffect(() => { refreshCounts(); dropStaleMsg(); setOpen(false); }, [pathname]);   // fresh red numbers, no stale message

    const title = TITLES[pathname]
        ?? (pathname.startsWith('/member/') ? 'Edit member' : pathname.startsWith('/pay/') ? 'Record payment' : '');

    const link = (to, icon, label, badge, end) => (
        <NavLink to={to} end={end} className={({ isActive }) => (isActive ? 'on' : '')}>
            <i className={icon} /> <span>{label}</span>{badge > 0 && <span className="badge">{badge}</span>}
        </NavLink>
    );

    return (
        <div className={`shell ${open ? 'menu-open' : ''}`}>
            <aside className="side">
                <NavLink to="/" className="brand"><span className="logo"><i className="ri-boxing-fill" /></span> <span>{me.gymName}<small>Admin panel</small></span></NavLink>
                <nav>
                    <p className="nav-h">Overview</p>
                    {link('/', 'ri-dashboard-3-line', 'Dashboard', 0, true)}
                    {link('/members', 'ri-team-line', 'Members', 0, true)}
                    {link('/member', 'ri-user-add-line', 'Register member', 0, true)}
                    <p className="nav-h">Money</p>
                    {link('/payments', 'ri-money-dollar-circle-line', 'Payments')}
                    {link('/reminders', 'ri-notification-3-line', 'Reminders', counts.reminders)}
                    <p className="nav-h">Website</p>
                    {link('/requests', 'ri-inbox-line', 'Join requests', counts.leads)}
                    {me.smsEnabled && link('/sms-log', 'ri-message-3-line', 'SMS log')}
                    {link('/settings', 'ri-settings-3-line', 'Settings')}
                </nav>
                <div className="side-foot">
                    <a href="/" target="_blank" rel="noreferrer"><i className="ri-global-line" /> <span>View website</span></a>
                    <div className="who">
                        <span className="avatar">{String(me.user).slice(0, 1).toUpperCase()}</span>
                        <span className="who-name">{me.user}<small>Staff</small></span>
                        <button title="Log out" onClick={async () => { await logout(); nav('/login'); }}><i className="ri-logout-box-r-line" /></button>
                    </div>
                </div>
            </aside>
            <div className="scrim" onClick={() => setOpen(false)} />

            <div className="main">
                <header className="topbar">
                    <button className="menu-btn" onClick={() => setOpen(o => !o)} aria-label="Menu"><i className="ri-menu-line" /></button>
                    <h2>{title}</h2>
                    <div className="top-actions">
                        <NavLink to="/reminders" className="icon-btn" title="Reminders">
                            <i className="ri-notification-3-line" />{counts.reminders > 0 && <span className="dot">{counts.reminders}</span>}
                        </NavLink>
                        <NavLink to="/requests" className="icon-btn" title="Join requests">
                            <i className="ri-inbox-line" />{counts.leads > 0 && <span className="dot">{counts.leads}</span>}
                        </NavLink>
                        <NavLink to="/member" end className="btn primary sm hide-sm"><i className="ri-add-line" /> New member</NavLink>
                    </div>
                </header>
                {me.smsEnabled && me.dryRun && (
                    <div className="banner"><i className="ri-information-line" /> <b>Test mode:</b> SMS are only saved to the SMS log, not sent. Set <code>dryRun: false</code> in config.js when your SMS account is ready.</div>
                )}
                <main className="wrap">
                    {msg && <div className={`flash ${msg.type === 'err' ? 'err' : ''}`} onClick={clearMsg}>{msg.text}</div>}
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
