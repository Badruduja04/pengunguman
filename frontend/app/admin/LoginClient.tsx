"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiUrl } from '../../lib/api';

export default function LoginClient({ onLogin }: { onLogin?: (token: string) => void }) {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [debugStatus, setDebugStatus] = useState<number | null>(null);
  const [debugBody, setDebugBody] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!username || !password) {
      setError('Isi username dan password terlebih dahulu');
      return;
    }

    setLoading(true);
    try {
      const fd = new URLSearchParams();
      fd.append('username', username);
      fd.append('password', password);

      const res = await fetch(apiUrl('/api/admin/login'), {
        method: 'POST',
        headers: { 'Accept': 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
        body: fd.toString(),
      });

      setDebugStatus(res.status);
      const contentType = res.headers.get('content-type') || '';
      let parsed: any = null;
      try {
        if (contentType.includes('application/json')) parsed = await res.json();
        else parsed = { raw: await res.text() };
      } catch (err) {
        parsed = { raw: '(failed to parse body)' };
      }
      setDebugBody(JSON.stringify(parsed));

      if (!res.ok) {
        const msg = parsed && parsed.message ? parsed.message : `HTTP ${res.status}`;
        setError(`Login gagal: ${msg}`);
        return;
      }

      if (parsed && parsed.success && parsed.token) {
        // Store token first
        localStorage.setItem('admin_token', parsed.token);
        
        // Verify token works before redirecting
        try {
          if (onLogin) {
            await onLogin(parsed.token);
            // If onLogin succeeds (token valid), navigate to dashboard
            router.push('/admin');
          } else {
            // No onLogin callback, just navigate
            router.push('/admin');
          }
        } catch (err) {
          console.warn('onLogin handler error', err);
          // If token validation fails in onLogin, it will reload automatically
          // Just navigate to admin page which will handle the token check
          router.push('/admin');
        }
      } else {
        setError('Login gagal: kredensial tidak cocok');
      }
    } catch (err) {
      console.error(err);
      setError('Terjadi kesalahan saat menghubungi server');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div style={{ width: 420, background: '#0f1720', color: '#e6eef8', padding: 28, borderRadius: 10, boxShadow: '0 6px 18px rgba(2,6,23,0.6)' }}>
        <h1 style={{ margin: 0, marginBottom: 8 }}>Admin Login</h1>
        <p style={{ marginTop: 0, marginBottom: 16, color: '#9fb0c8' }}>Masuk untuk mengelola pengumuman.</p>

        <form onSubmit={handleLogin} style={{ display: 'grid', gap: 10 }}>
          <label style={{ fontSize: 12, color: '#9fb0c8' }}>Username</label>
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="admin"
            style={{ padding: '10px 12px', borderRadius: 6, border: '1px solid #213445', background: '#071226', color: '#e6eef8' }}
          />

          <label style={{ fontSize: 12, color: '#9fb0c8' }}>Password</label>
          <div style={{ position: 'relative' }}>
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              style={{ width: '100%', padding: '10px 40px 10px 12px', borderRadius: 6, border: '1px solid #213445', background: '#071226', color: '#e6eef8' }}
            />
            <button
              type="button"
              onClick={() => setShowPassword(s => !s)}
              aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
              title={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
              style={{
                position: 'absolute',
                right: 8,
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'transparent',
                border: 'none',
                padding: 6,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                color: '#9fb0c8'
              }}
            >
              {showPassword ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M3 3L21 21" stroke="#9fb0c8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M10.58 10.58A3 3 0 0 0 13.42 13.42" stroke="#9fb0c8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M2.93 12.94A10.94 10.94 0 0 0 12 18c2.28 0 4.4-.6 6.24-1.64" stroke="#9fb0c8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" stroke="#9fb0c8" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  <circle cx="12" cy="12" r="3" stroke="#9fb0c8" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </button>
          </div>

          {error && (
            <div style={{ color: '#ffb4b4', background: 'rgba(255,80,80,0.06)', padding: 8, borderRadius: 6, fontSize: 13 }}>{error}</div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
            <button
              type="submit"
              disabled={loading}
              style={{
                background: '#2563eb',
                color: '#fff',
                border: 'none',
                padding: '8px 12px',
                borderRadius: 8,
                fontSize: 14,
                minWidth: 140,
                whiteSpace: 'nowrap',
                boxShadow: '0 4px 10px rgba(37,99,235,0.15)'
              }}
            >
              {loading ? 'Masuk...' : 'Masuk sebagai Admin'}
            </button>
          </div>
        </form>
        {debugStatus !== null && (
          <div style={{ marginTop: 12, fontSize: 12, color: '#9fb0c8' }}>
            <div>Debug status: {debugStatus}</div>
            <div style={{ whiteSpace: 'pre-wrap', marginTop: 6 }}>{debugBody}</div>
          </div>
        )}
      </div>
    </div>
  );
}
