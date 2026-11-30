import { useState } from 'react';

const API = 'https://developer-portfolio-9c5f.onrender.com/api/contact';

export default function Admin() {
  const [pass, setPass] = useState('');
  const [token, setToken] = useState('');
  const [msgs, setMsgs] = useState([]);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [forgot, setForgot] = useState(false);
  const [notice, setNotice] = useState('');
  const resetToken = new URLSearchParams((window.location.hash.split('?')[1] || '')).get('token') || '';
  const isResetPage = window.location.hash.startsWith('#/admin/reset');

  const fetchMsgs = async (adminToken) => {
    const response = await fetch(API, {
      headers: { Authorization: `Bearer ${adminToken}` },
      cache: 'no-store',
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Messages load kora jayni.');
    setMsgs(data);
  };

  const login = async () => {
    if (!pass || busy) return;
    setBusy(true);
    setErr('');
    try {
      const response = await fetch(`${API}/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: pass }),
      });
      const data = await response.json();
      if (!response.ok || !data.token) throw new Error(data.error || 'Login failed.');
      await fetchMsgs(data.token);
      setToken(data.token);
      setPass('');
    } catch (error) {
      setErr(error.message || 'Login failed.');
    } finally {
      setBusy(false);
    }
  };

  const requestReset = async () => {
    if (busy) return;
    setBusy(true); setErr(''); setNotice('');
    try {
      const response = await fetch(`${API}/admin/forgot-password`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: recoveryEmail }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to request password reset.');
      setNotice(data.message || 'If the recovery details are valid, a reset link will be sent.');
    } catch (error) { setErr(error.message || 'Unable to request password reset.'); }
    finally { setBusy(false); }
  };

  const resetPassword = async () => {
    if (busy) return;
    setBusy(true); setErr(''); setNotice('');
    try {
      const response = await fetch(`${API}/admin/reset-password`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: resetToken, password: newPassword }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Password reset failed.');
      setNotice(data.message || 'Password updated. Please sign in.');
      setNewPassword('');
      window.history.replaceState(null, '', window.location.pathname + '#/admin');
    } catch (error) { setErr(error.message || 'Password reset failed.'); }
    finally { setBusy(false); }
  };

  const logout = () => {
    setToken('');
    setMsgs([]);
    setPass('');
    setErr('');
  };

  const delOne = async (id) => {
    try {
      const response = await fetch(`${API}/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Delete failed.');
      setMsgs((current) => current.filter((message) => message._id !== id));
    } catch (error) {
      setErr(error.message || 'Delete failed.');
    }
  };

  const delAll = async () => {
    if (!window.confirm('Sob message permanently delete korbe?')) return;
    try {
      const response = await fetch(API, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Delete failed.');
      setMsgs([]);
    } catch (error) {
      setErr(error.message || 'Delete failed.');
    }
  };

  if (!token) {
    if (isResetPage) return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900 text-white p-6">
        <div className="bg-gray-800 p-8 rounded-2xl w-full max-w-sm">
          <h2 className="text-2xl font-bold mb-4">Set a new admin password</h2>
          <form onSubmit={(event) => { event.preventDefault(); resetPassword(); }}>
            <input type="password" autoComplete="new-password" minLength="12" maxLength="128"
              className="w-full p-3 rounded bg-gray-700 mb-3" placeholder="New password (12+ characters)"
              value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required />
            <p className="text-xs text-gray-400 mb-3">Use uppercase, lowercase, a number and a symbol.</p>
            <button disabled={busy || !resetToken} className="w-full bg-blue-600 py-3 rounded-full font-bold disabled:opacity-60">{busy ? 'Please wait…' : 'Reset password'}</button>
          </form>
          {notice && <p role="status" className="text-green-400 mt-3">{notice}</p>}
          {err && <p role="alert" className="text-red-400 mt-2">{err}</p>}
          <a href="#/admin" className="block text-center underline text-sm mt-4">Back to admin login</a>
        </div>
      </div>
    );
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900 text-white p-6">
        <div className="bg-gray-800 p-8 rounded-2xl w-full max-w-sm">
          <h2 className="text-2xl font-bold mb-4">🔒 Admin Login</h2>
          {forgot ? (
            <form onSubmit={(event) => { event.preventDefault(); requestReset(); }}>
              <p className="text-sm text-gray-300 mb-3">Enter your configured recovery email. If it matches, we’ll send a secure reset link.</p>
              <input type="email" autoComplete="email" className="w-full p-3 rounded bg-gray-700 mb-3"
                placeholder="Recovery email" value={recoveryEmail} onChange={(event) => setRecoveryEmail(event.target.value)} required />
              <button disabled={busy} className="w-full bg-blue-600 py-3 rounded-full font-bold disabled:opacity-60">{busy ? 'Please wait…' : 'Send reset link'}</button>
              <button type="button" onClick={() => { setForgot(false); setErr(''); setNotice(''); }} className="w-full mt-3 text-sm underline">Back to login</button>
            </form>
          ) : (
          <form onSubmit={(event) => { event.preventDefault(); login(); }}>
            <input
              type="password"
              autoComplete="current-password"
              className="w-full p-3 rounded bg-gray-700 mb-3"
              placeholder="Admin Password"
              value={pass}
              onChange={(event) => setPass(event.target.value)}
              required
            />
            <button disabled={busy} className="w-full bg-blue-600 py-3 rounded-full font-bold disabled:opacity-60">
              {busy ? 'Please wait…' : 'Login'}
            </button>
          </form>
          )}
          {!forgot && <button type="button" onClick={() => { setForgot(true); setErr(''); setNotice(''); }} className="mt-4 text-sm text-blue-300 underline">Forgot password?</button>}
          {notice && <p role="status" className="text-green-400 mt-2">{notice}</p>}
          {err && <p role="alert" className="text-red-400 mt-2">{err}</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900 p-6 dark:text-white">
      <div className="flex justify-between items-center mb-6 gap-3">
        <h2 className="text-3xl font-bold">📩 Messages ({msgs.length})</h2>
        <div className="flex gap-2">
          <button onClick={delAll} disabled={!msgs.length} className="bg-red-600 text-white px-4 py-2 rounded-full disabled:opacity-50">Delete All</button>
          <button onClick={logout} className="bg-gray-600 text-white px-4 py-2 rounded-full">Logout</button>
        </div>
      </div>
      {err && <p role="alert" className="text-red-500 mb-4">{err}</p>}
      <div className="grid gap-4">
        {msgs.map((message) => (
          <div key={message._id} className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow flex justify-between gap-4">
            <div className="min-w-0">
              <p className="font-bold break-words">{message.name} <span className="text-sm text-blue-600">{message.email}</span></p>
              <p className="mt-1 whitespace-pre-wrap break-words">{message.message}</p>
              <p className="text-xs opacity-60">{new Date(message.createdAt).toLocaleString()}</p>
            </div>
            <button onClick={() => delOne(message._id)} className="text-red-600 font-bold self-start">Delete</button>
          </div>
        ))}
        {msgs.length === 0 && <p className="text-center opacity-60">Kono message nei.</p>}
      </div>
    </div>
  );
}
