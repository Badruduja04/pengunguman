"use client";

import React, { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { getCurrentAdmin } from '../../../../lib/adminClient';
import { apiUrl } from '../../../../lib/api';
import LoginClient from '../../LoginClient';

interface Announcement {
  id: number;
  title: string;
  content: string;
  author: string;
  publish_date: string;
  category?: string;
  image?: string | null;
}

export default function EditAnnouncementPage() {
  const params = useParams();
  const id = params?.id as string;
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [announcement, setAnnouncement] = useState<Announcement | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formContent, setFormContent] = useState('');
  const [formAuthor, setFormAuthor] = useState('Admin');
  const [formDate, setFormDate] = useState(new Date().toISOString().slice(0, 10));
  const [formCategory, setFormCategory] = useState('Umum');
  const [formImage, setFormImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [connectionError, setConnectionError] = useState(false);
  const router = useRouter();

  useEffect(() => {
    async function init() {
      setConnectionError(false);
      setLoading(true); // Reset loading on re-run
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
          setLoading(false);
          return;
        }
        // Token valid
        setAdminToken(t);

        // Fetch announcement only if token is valid
        if (!id) {
          setLoading(false);
          return;
        }

        try {
          const res = await fetch(apiUrl(`/api/announcements/${id}`), {
            headers: { Accept: 'application/json' }
          });
          if (!res.ok) {
            alert('Pengumuman tidak ditemukan');
            router.push('/admin');
            return;
          }
          const data = await res.json();
          if (data && data.success && data.data) {
            const item = data.data;
            setAnnouncement(item);
            setFormTitle(item.title);
            setFormContent(item.content);
            setFormAuthor(item.author);
            setFormDate(item.publish_date ? item.publish_date.slice(0, 10) : new Date().toISOString().slice(0, 10));
            setFormCategory(item.category || 'Umum');
            setPreviewUrl(item.image ? buildImageUrl(item.image) : null);
          }
        } catch (err) {
          console.error(err);
          // If fetch fails, we might want to tell user? or just alert
          alert('Gagal memuat data pengumuman');
          router.push('/admin');
        }
      } catch (err) {
        console.error('Error checking admin token:', err);
        // Network error -> Connection Error screen
        setConnectionError(true);
        setLoading(false);
      } finally {
        setLoading(false);
      }
    }

    init();
  }, [id, router, adminToken]); // Added adminToken to deps so it runs after login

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
      fd.append('_method', 'PUT');
      if (formImage) fd.append('image', formImage);

      const headers: Record<string, string> = {};
      if (adminToken) headers['X-Admin-Token'] = adminToken;

      const res = await fetch(apiUrl(`/api/announcements/${id}`), {
        method: 'POST',
        body: fd,
        headers
      });

      if (!res.ok) {
        const text = await res.text();
        alert('Gagal memperbarui pengumuman: ' + res.status + ' ' + text);
        return;
      }

      const result = await res.json();
      if (result.success) {
        alert('Pengumuman berhasil diperbarui');
        router.push('/admin');
      }
    } catch (err) {
      console.error(err);
      alert('Gagal memperbarui pengumuman');
    } finally {
      setSaving(false);
    }
  }

  // If connection error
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

  // If loading, show data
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
    return <LoginClient onLogin={async (token) => {
      if (typeof window !== 'undefined') localStorage.setItem('admin_token', token);
      // Optimistic set
      try {
        const info = await getCurrentAdmin(token);
        if (info) {
          setAdminToken(token);
        } else {
          if (typeof window !== 'undefined') localStorage.removeItem('admin_token');
          window.location.reload();
        }
      } catch (err) {
        console.warn('Network error checking token on login (ignored)', err);
        setAdminToken(token);
      }
    }} />;
  }

  if (!announcement) {
    return (
      <main style={adminStyles.container}>
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', color: '#e6eef8' }}>
          Pengumuman tidak ditemukan
        </div>
      </main>
    );
  }

  return (
    <main style={adminStyles.container}>
      <header style={adminStyles.header}>
        <div style={adminStyles.headerContent}>
          <h1 style={adminStyles.title}>Edit <span style={adminStyles.highlight}>Pengumuman</span></h1>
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
                {previewUrl && !formImage && (
                  <div style={{ marginBottom: 12 }}>
                    <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 8 }}>Gambar saat ini:</div>
                    <img
                      src={previewUrl}
                      alt="current"
                      style={{ maxWidth: '100%', maxHeight: 200, borderRadius: 8, border: '1px solid #213445', objectFit: 'contain' }}
                    />
                  </div>
                )}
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
                      setPreviewUrl(announcement.image ? buildImageUrl(announcement.image) : null);
                    }
                  }}
                  style={{ ...adminStyles.input, padding: '8px' }}
                />
                {previewUrl && formImage && (
                  <div style={{ marginTop: 12 }}>
                    <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 8 }}>Preview gambar baru:</div>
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
                  style={{ background: '#06b6d4', color: '#042f4a', border: 'none', padding: '10px 20px', borderRadius: 8, cursor: 'pointer', fontWeight: 500, opacity: saving ? 0.6 : 1 }}
                >
                  {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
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

const buildImageUrl = (img?: string | null) => {
  if (!img) return '';
  let url = img;
  if (!img.startsWith('http')) {
    if (!img.startsWith('/')) url = '/' + img;
    url = `http://localhost:8081${url}`;
  }
  try {
    return encodeURI(url);
  } catch (e) {
    return url;
  }
};

