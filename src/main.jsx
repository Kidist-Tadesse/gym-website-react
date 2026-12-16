/**
 * One React app, two entrances. The website and the admin keep separate code and
 * styles, and only the part that is needed is downloaded:
 *   /admin...  -> admin screens (src/admin)
 *   anything else -> public website (src/site.jsx)
 */
const path = window.location.pathname;

if (path === '/admin' || path.startsWith('/admin/')) {
    import('./admin/main.jsx');
} else {
    import('./site.jsx');
}
