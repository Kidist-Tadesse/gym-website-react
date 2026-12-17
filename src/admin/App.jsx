import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AdminProvider, useAdmin } from './context.jsx';
import Layout from './Layout.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Members from './pages/Members.jsx';
import MemberForm from './pages/MemberForm.jsx';
import Pay from './pages/Pay.jsx';
import Payments from './pages/Payments.jsx';
import Reminders from './pages/Reminders.jsx';
import Requests from './pages/Requests.jsx';
import Settings from './pages/Settings.jsx';
import SmsLog from './pages/SmsLog.jsx';

export default function App() {
    return (
        <BrowserRouter basename="/admin">
            <AdminProvider>
                <Routes>
                    <Route path="login" element={<Login />} />
                    <Route element={<Protected />}>
                        <Route index element={<Dashboard />} />
                        <Route path="members" element={<Members />} />
                        <Route path="member" element={<MemberForm />} />
                        <Route path="member/:id" element={<MemberForm />} />
                        <Route path="pay/:id" element={<Pay />} />
                        <Route path="payments" element={<Payments />} />
                        <Route path="reminders" element={<Reminders />} />
                        <Route path="requests" element={<Requests />} />
                        <Route path="settings" element={<Settings />} />
                        <Route path="sms-log" element={<SmsLog />} />
                    </Route>
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
            </AdminProvider>
        </BrowserRouter>
    );
}

/** Only logged-in staff get past this point. */
function Protected() {
    const { me } = useAdmin();
    if (!me) return <p className="muted" style={{ padding: '2rem' }}>Loading…</p>;
    if (!me.user) return <Navigate to="/login" replace />;
    return <Layout />;
}
