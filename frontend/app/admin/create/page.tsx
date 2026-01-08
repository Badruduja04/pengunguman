"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getCurrentAdmin } from '../../../lib/adminClient';
import { apiUrl } from '../../../lib/api';
import LoginClient from '../LoginClient';

export default function CreateAnnouncementPage() {
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formContent, setFormContent] = useState('');
  const [formAuthor, setFormAuthor] = useState('Admin');
  const [formDate, setFormDate] = useState(new Date().toISOString().slice(0, 10));
  const [formCategory, setFormCategory] = useState('Umum');
  const [formImage, setFormImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [connectionError, setConnectionError] = useState(false);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    async function init() {
      setConnectionError(false);
      setLoading(true);
      const t = typeof window !== 'undefined' ? localStorage.getItem('admin_token') : null;
      if (!t) {
        setLoading(false);
        return;
      }

      try {
        const info = await getCurrentAdmin(t);
        if (!info) {
          // Token invalid, clear it
          if (typeof window !== 'undefined') localStorage.removeItem('admin_token');
          setAdminToken(null);
        } else {
          // Token valid
          setAdminToken(t);
        }
      } catch (err) {
        console.error('Error checking admin token:', err);
        // Do NOT clear token on network error
        setConnectionError(true);
      } finally {
        setLoading(false);
      }
    }
    init();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('title', formTitle);
      fd.append('content', formContent);
      fd.append('author', formAuthor);
      fd.append('publish_date', formDate);
      fd.append('category', formCategory);
      if (formImage) fd.append('image', formImage);

      const headers: Record<string, string> = {};
      if (adminToken) headers['X-Admin-Token'] = adminToken;

      const res = await fetch(apiUrl('/api/announcements'), {
        method: 'POST',
        body: fd,
        headers
      });

      if (!res.ok) {
        const text = await res.text();
        alert('Gagal membuat pengumuman: ' + res.status + ' ' + text);
        return;
      }

      const result = await res.json();
      if (result.success) {
        alert('Pengumuman berhasil dibuat');
        router.push('/admin');
      }
    } catch (err) {
      console.error(err);
      alert('Gagal membuat pengumuman');
    } finally {
      setSaving(false);
    }
  }

  // If loading, show status
  if (loading) {
    return (
      <main style={adminStyles.container}>
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', color: '#e6eef8' }}>
          Memuat data...
        </div>
      </main>
    );
  }

  // If not logged in, show login client
  if (!adminToken) {
    if (connectionError) {
      return (
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0f172a', color: '#e2e8f0', flexDirection: 'column', gap: 16 }}>
          <div style={{ fontSize: 48 }}>⚠️</div>
          <h2 style={{ margin: 0 }}>Gagal Menghubungi Server</h2>
          <p style={{ color: '#94a3b8', margin: 0 }}>Terjadi masalah koneksi atau timeout.</p>
          <button
            onClick={() => window.location.reload()}
            style={{ marginTop: 16, background: '#2563eb', color: '#fff', border: 'none', padding: '10px 24px', borderRadius: 8, cursor: 'pointer', fontWeight: 500 }}
          >
            Coba Lagi
          </button>
        </div>
      );
    }

    return <LoginClient onLogin={async (token) => {
      if (typeof window !== 'undefined') localStorage.setItem('admin_token', token);
      // Optimistic set logic
      try {
        const info = await getCurrentAdmin(token);
        if (info) {
          setAdminToken(token);
        } else {
          // Token invalid (401)
          if (typeof window !== 'undefined') localStorage.removeItem('admin_token');
          window.location.reload();
        }
      } catch (err) {
        // Network error -> Assume token is good since we just got it
        console.warn('Network error during login check (ignored):', err);
        setAdminToken(token);
        // We set it, so the effect might run again or we just proceed.
        // Actually the main UI will render now.
      }
    }} />;
  }

  return (
    <main style={adminStyles.container}>
      <header style={adminStyles.header}>
        <div style={adminStyles.headerContent}>
          <h1 style={adminStyles.title}>Buat <span style={adminStyles.highlight}>Pengumuman</span></h1>
          <div style={{ display: 'flex', gap: 12 }}>
            <button
              onClick={() => router.push('/admin')}
              style={{ background: '#475569', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: 8, cursor: 'pointer' }}
            >
              Kembali ke Dashboard
            </button>
          </div>
        </div>
      </header>

      <div style={adminStyles.contentWrapper}>
        <section style={{ margin: '30px auto', maxWidth: 800 }}>
          <div style={adminStyles.card}>
            <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 16 }}>
              <div>
                <label style={{ display: 'block', marginBottom: 8, color: '#e6eef8', fontSize: 14, fontWeight: 500 }}>Judul</label>
                <input
                  placeholder="Masukkan judul pengumuman"
                  value={formTitle}
                  onChange={e => setFormTitle(e.target.value)}
                  required
                  style={adminStyles.input}
                />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: 8, color: '#e6eef8', fontSize: 14, fontWeight: 500 }}>Isi Pengumuman</label>
                <textarea
                  placeholder="Masukkan isi pengumuman"
                  value={formContent}
                  onChange={e => setFormContent(e.target.value)}
                  required
                  style={{ ...adminStyles.input, minHeight: 150, resize: 'vertical' }}
                />
              </div>

              <div style={{ display: 'grid', gap: 16 }}>
                <div>
                  <label style={{ display: 'block', marginBottom: 8, color: '#e6eef8', fontSize: 14, fontWeight: 500 }}>Penulis</label>
                  <input
                    placeholder="Penulis"
                    value={formAuthor}
                    onChange={e => setFormAuthor(e.target.value)}
                    style={adminStyles.input}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: 8, color: '#e6eef8', fontSize: 14, fontWeight: 500 }}>Kategori</label>
                  <select
                    value={formCategory}
                    onChange={e => setFormCategory(e.target.value)}
                    style={adminStyles.input}
                  >
                    <option value="Umum">Umum</option>
                    <option value="Akademik">Akademik</option>
                    <option value="Event">Event</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: 8, color: '#e6eef8', fontSize: 14, fontWeight: 500 }}>Tanggal Publikasi</label>
                  <input
                    type="date"
                    value={formDate}
                    onChange={e => setFormDate(e.target.value)}
                    style={adminStyles.input}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: 8, color: '#e6eef8', fontSize: 14, fontWeight: 500 }}>Gambar (Opsional)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={e => {
                    const f = e.target.files ? e.target.files[0] : null;
                    if (f) {
                      if (!f.type.startsWith('image/')) {
                        alert('Hanya file gambar yang diperbolehkan');
                        e.currentTarget.value = '';
                        return;
                      }
                      if (f.size > 5 * 1024 * 1024) {
                        alert('Ukuran gambar maksimal 5MB');
                        e.currentTarget.value = '';
                        return;
                      }
                      setFormImage(f);
                      try {
                        setPreviewUrl(URL.createObjectURL(f));
                      } catch (err) {
                        setPreviewUrl(null);
                      }
                    } else {
                      setFormImage(null);
                      setPreviewUrl(null);
                    }
                  }}
                  style={{ ...adminStyles.input, padding: '8px' }}
                />
                {previewUrl && (
                  <div style={{ marginTop: 12 }}>
                    <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 8 }}>Preview gambar:</div>
                    <img
                      src={previewUrl}
                      alt="preview"
                      style={{ maxWidth: '100%', maxHeight: 300, borderRadius: 8, border: '1px solid #213445', objectFit: 'contain' }}
                    />
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 8 }}>
                <button
                  type="button"
                  onClick={() => router.push('/admin')}
                  style={{ background: '#475569', color: '#fff', border: 'none', padding: '10px 20px', borderRadius: 8, cursor: 'pointer', fontWeight: 500 }}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{ background: '#2563eb', color: '#fff', border: 'none', padding: '10px 20px', borderRadius: 8, cursor: 'pointer', fontWeight: 500, opacity: saving ? 0.6 : 1 }}
                >
                  {saving ? 'Menyimpan...' : 'Buat Pengumuman'}
                </button>
              </div>
            </form>
          </div>
        </section>
      </div>
    </main>
  );
}

const adminStyles: { [key: string]: React.CSSProperties } = {
  container: {
    minHeight: '100vh',
    backgroundColor: '#0f172a',
    color: '#e2e8f0',
    fontFamily: '"Inter", sans-serif',
  },
  header: {
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    borderBottom: '1px solid #111827',
    padding: '18px 0',
    position: 'sticky',
    top: 0,
    zIndex: 100,
    backdropFilter: 'blur(10px)',
  },
  headerContent: {
    maxWidth: 1200,
    margin: '0 auto',
    padding: '0 24px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  title: {
    margin: 0,
    fontSize: '1.5rem',
    fontWeight: 700,
    color: '#e6eef8',
  },
  highlight: {
    color: '#38bdf8',
  },
  contentWrapper: {
    maxWidth: 1200,
    margin: '24px auto',
    padding: '0 24px',
  },
  card: {
    backgroundColor: '#071226',
    borderRadius: '12px',
    padding: '28px',
    border: '1px solid #122433',
  },
  input: {
    width: '100%',
    padding: '12px 16px',
    borderRadius: 8,
    border: '1px solid #213445',
    background: '#0b1220',
    color: '#e6eef8',
    fontSize: 14,
    fontFamily: 'inherit',
  }
};

