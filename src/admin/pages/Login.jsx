import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAdmin } from '../context.jsx';

export default function Login() {
    const { me, login } = useAdmin();
    const nav = useNavigate();
    const [form, setForm] = useState({ username: '', password: '' });
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    if (me?.user) return <Navigate to="/" replace />;

    const submit = async e => {
        e.preventDefault();
        setBusy(true);
        setError('');
        try {
            await login(form.username, form.password);
            nav('/');
        } catch (err) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="login-page">
            <form className="login-card" onSubmit={submit}>
                <div className="brand big"><i className="ri-boxing-fill" /> {me?.gymName || 'Admin'}</div>
                <p className="muted">Admin login</p>
                {error && <div className="flash err">{error}</div>}
                <label>Username
                    <input value={form.username} required autoFocus autoComplete="username"
                        onChange={e => setForm({ ...form, username: e.target.value })} />
                </label>
                <label>Password
                    <input type="password" value={form.password} required autoComplete="current-password"
                        onChange={e => setForm({ ...form, password: e.target.value })} />
                </label>
                <button className="btn primary full" disabled={busy}><i className="ri-login-box-line" /> {busy ? 'Please wait…' : 'Log in'}</button>
            </form>
        </div>
    );
}
