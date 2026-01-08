"use client";

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import LoginClient from './LoginClient';
import { getCurrentAdmin } from '../../lib/adminClient';
import { apiUrl } from '../../lib/api';
import Modal from '../components/Modal';

interface Announcement {
  id: number;
  title: string;
  content: string;
  author: string;
  publish_date: string;
  image?: string | null;
  category?: string;
  views?: number;
  shares?: number;
  comments_count?: number;
}

const ITEMS_PER_PAGE = 10;
const CATEGORIES = ['All', 'Umum', 'Akademik', 'Event', 'Penting'];

export default function AdminPage() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [connectionError, setConnectionError] = useState(false);

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<number | null>(null);

  // Filter & Pagination State
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);

  const router = useRouter();

  async function init() {
    setLoading(true);
    setConnectionError(false);

    // Check if we have a token
    const t = typeof window !== 'undefined' ? localStorage.getItem('admin_token') : null;

    if (!t) {
      setLoading(false);
      // No token -> stay in "not logged in" state which triggers LoginClient
      setAdminToken(null);
      return;
    }

    try {
      // getCurrentAdmin will throw if network error, return null if 401
      const info = await getCurrentAdmin(t);

      if (!info) {
        // Token invalid (401), clear it
        if (typeof window !== 'undefined') localStorage.removeItem('admin_token');
        setAdminToken(null);
        setLoading(false);
        return;
      }

      // Token valid
      setAdminToken(t);

      // Fetch announcements
      try {
        const res = await fetch(apiUrl('/api/announcements'), { headers: { Accept: 'application/json' } });
        if (res.ok) {
          const contentType = res.headers.get('content-type') || '';
          if (contentType.includes('application/json')) {
            const data = await res.json();
            if (data && data.success) setAnnouncements(data.data);
          }
        }
      } catch (err) {
        console.error('Error fetching announcements:', err);
      }

      setLoading(false);
    } catch (err) {
      console.error('Error checking admin token:', err);
      setConnectionError(true);
      setLoading(false);
    }
  }

  useEffect(() => {
    init();
  }, []);

  async function handleDelete(id: number) {
    setItemToDelete(id);
    setDeleteModalOpen(true);
  }

  async function confirmDelete() {
    if (!itemToDelete) return;

    try {
      const headers: Record<string, string> = { 'Accept': 'application/json' };
      if (adminToken) headers['X-Admin-Token'] = adminToken;

      const res = await fetch(apiUrl(`/api/announcements/${itemToDelete}`), {
        method: 'DELETE',
        headers
      });

      if (res.ok) {
        setAnnouncements(prev => prev.filter(item => item.id !== itemToDelete));
      } else {
        alert('Gagal menghapus pengumuman');
      }
    } catch (err) {
      console.error(err);
      alert('Gagal menghapus pengumuman');
    }
    setDeleteModalOpen(false);
    setItemToDelete(null);
  }

  // Logic for Filtering & Pagination
  const filteredAnnouncements = announcements.filter(item => {
    const matchesSearch = item.title.toLowerCase().includes(searchQuery.toLowerCase());
    // Assuming backend might not populate category always, default to 'Umum'
    const itemCategory = item.category || 'Umum';
    const matchesCategory = categoryFilter === 'All' || itemCategory === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const totalPages = Math.ceil(filteredAnnouncements.length / ITEMS_PER_PAGE);
  const paginatedItems = filteredAnnouncements.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  // Connection Error UI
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

  // Loading UI
  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0f172a', color: '#e2e8f0' }}>
        Memuat data...
      </div>
    );
  }

  // Not Logged In UI
  if (!adminToken) {
    return <LoginClient onLogin={async (token) => {
      if (typeof window !== 'undefined') localStorage.setItem('admin_token', token);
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

  return (
    <main style={adminStyles.container}>
      <div style={adminStyles.header}>
        <div style={adminStyles.headerContent}>
          <h1 style={adminStyles.title}>Admin <span style={adminStyles.highlight}>Panel</span></h1>
        </div>
      </div>

      <div style={adminStyles.contentWrapper}>
        <section style={{ margin: '30px auto', maxWidth: 1200 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
            <h2 style={{ color: '#e6eef8', margin: 0 }}>Daftar Pengumuman</h2>
            <div style={{ color: '#94a3b8', fontSize: 14 }}>
              Total: {announcements.length} pengumuman
            </div>
          </div>

          {/* Search & Filter Bar */}
          <div style={{ display: 'flex', gap: 16, marginBottom: 24, flexWrap: 'wrap' }}>
            <div style={{ flex: 1, position: 'relative' }}>
              <input
                type="text"
                placeholder="Cari judul pengumuman..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 16px 10px 40px',
                  borderRadius: '8px',
                  border: '1px solid #334155',
                  backgroundColor: '#0f172a',
                  color: '#f1f5f9',
                  fontSize: '0.95rem',
                  outline: 'none'
                }}
              />
              <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', fontSize: '1.1rem' }}>🔍</span>
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setCurrentPage(1);
              }}
              style={{
                padding: '10px 16px',
                borderRadius: '8px',
                border: '1px solid #334155',
                backgroundColor: '#0f172a',
                color: '#f1f5f9',
                fontSize: '0.95rem',
                cursor: 'pointer',
                outline: 'none'
              }}
            >
              {CATEGORIES.map(cat => (
                <option key={cat} value={cat}>{cat === 'All' ? 'Semua Kategori' : cat}</option>
              ))}
            </select>
          </div>

          {loading ? (
            <div style={{ padding: 40, borderRadius: 12, background: '#0b1220', color: '#9fb0c8', textAlign: 'center' }}>
              Memuat data...
            </div>
          ) : filteredAnnouncements.length === 0 ? (
            <div style={{ padding: 60, borderRadius: 12, background: '#0b1220', color: '#9fb0c8', textAlign: 'center' }}>
              <div style={{ fontSize: 48, marginBottom: 16 }}>📭</div>
              <div style={{ fontSize: 18, marginBottom: 8 }}>
                {searchQuery || categoryFilter !== 'All' ? 'Tidak ada hasil yang cocok' : 'Belum ada pengumuman'}
              </div>
              {!searchQuery && categoryFilter === 'All' && (
                <button
                  onClick={() => router.push('/admin/create')}
                  style={{ marginTop: 16, background: '#2563eb', color: '#fff', border: 'none', padding: '10px 20px', borderRadius: 8, cursor: 'pointer', fontWeight: 500 }}
                >
                  Buat Pengumuman Pertama
                </button>
              )}
            </div>
          ) : (
            <div style={{ display: 'grid', gap: 16 }}>
              {paginatedItems.map(item => {
                // Status Logic: If publish_date is in the future (> now), it's scheduled.
                // We compare timestamps.
                const isPublished = new Date(item.publish_date).getTime() <= new Date().getTime();

                return (
                  <div key={item.id} style={adminStyles.card}>
                    <div style={{ display: 'flex', gap: 16, flexDirection: 'row', flexWrap: 'wrap' }}>
                      {/* Image Thumbnail */}
                      {item.image ? (
                        <div style={{ flexShrink: 0, width: 200, height: 150, borderRadius: 8, overflow: 'hidden' }}>
                          <img
                            src={buildImageUrl(item.image)}
                            alt={item.title}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            onError={(e) => { (e.currentTarget as HTMLImageElement).src = fallbackImage; }}
                          />
                        </div>
                      ) : (
                        <div style={{
                          flexShrink: 0,
                          width: 200,
                          height: 150,
                          borderRadius: 8,
                          background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
                          border: '1px solid #334155',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 8
                        }}>
                          <div style={{ fontSize: 32, opacity: 0.3 }}>📢</div>
                          <div style={{ fontSize: 12, color: '#64748b' }}>Tidak ada gambar</div>
                        </div>
                      )}

                      {/* Content */}
                      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8, minWidth: '300px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
                          <div style={{ flex: 1 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8, flexWrap: 'wrap' }}>
                              <h3 style={{ margin: 0, color: '#f8fafc', fontSize: 20 }}>{item.title}</h3>
                              {/* Status Badge */}
                              <span style={{
                                fontSize: '0.75rem',
                                padding: '2px 8px',
                                borderRadius: 12,
                                backgroundColor: isPublished ? 'rgba(34, 197, 94, 0.1)' : 'rgba(234, 179, 8, 0.1)',
                                color: isPublished ? '#4ade80' : '#facc15',
                                border: isPublished ? '1px solid rgba(34, 197, 94, 0.2)' : '1px solid rgba(234, 179, 8, 0.2)',
                                fontWeight: 600,
                                whiteSpace: 'nowrap'
                              }}>
                                {isPublished ? '● Published' : '○ Scheduled'}
                              </span>
                            </div>

                            <div style={{ display: 'flex', gap: 12, marginBottom: 8, flexWrap: 'wrap' }}>
                              <span style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                background: 'rgba(59, 130, 246, 0.1)',
                                border: '1px solid rgba(59, 130, 246, 0.2)',
                                padding: '4px 10px',
                                borderRadius: 6,
                                fontSize: 12,
                                color: '#3b82f6',
                                fontWeight: 500
                              }}>
                                <span>👁️</span> {item.views || 0}
                              </span>
                              {/* Removed Shares/Comments if not needed, or keep shares */}
                              <span style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                background: 'rgba(34, 197, 94, 0.1)',
                                border: '1px solid rgba(34, 197, 94, 0.2)',
                                padding: '4px 10px',
                                borderRadius: 6,
                                fontSize: 12,
                                color: '#22c55e',
                                fontWeight: 500
                              }}>
                                <span>Categories:</span> {item.category || 'Umum'}
                              </span>
                            </div>
                            <p style={{ color: '#cbd5e1', margin: 0, lineHeight: 1.6 }}>{item.content}</p>
                          </div>
                        </div>

                        {/* Actions */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: 12, flexWrap: 'wrap', gap: 10 }}>
                          <div style={{ display: 'flex', gap: 16, color: '#94a3b8', fontSize: 14 }}>
                            <span>oleh <strong style={{ color: '#e2e8f0' }}>{item.author}</strong></span>
                            <span>•</span>
                            <span>{new Date(item.publish_date).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                          </div>
                          <div style={{ display: 'flex', gap: 8 }}>
                            <button
                              onClick={() => router.push(`/admin/announcements/${item.id}`)}
                              style={{ background: 'transparent', color: '#94a3b8', border: '1px solid #213445', padding: '6px 12px', borderRadius: 6, cursor: 'pointer', fontSize: 13 }}
                            >
                              Lihat
                            </button>
                            <button
                              onClick={() => router.push(`/admin/edit/${item.id}`)}
                              style={{ background: '#06b6d4', color: '#042f4a', border: 'none', padding: '6px 12px', borderRadius: 6, cursor: 'pointer', fontSize: 13, fontWeight: 500 }}
                            >
                              Edit
                            </button>
                            {/* Trash Icon Button */}
                            <button
                              onClick={() => handleDelete(item.id)}
                              title="Hapus Pengumuman"
                              style={{
                                background: 'transparent',
                                color: '#ef4444',
                                border: '1px solid rgba(239, 68, 68, 0.3)',
                                padding: '6px 12px',
                                borderRadius: 6,
                                cursor: 'pointer',
                                fontSize: 16,
                                transition: 'all 0.2s',
                                display: 'flex', alignItems: 'center', justifyContent: 'center'
                              }}
                              onMouseOver={(e) => e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.1)'}
                              onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                            >
                              🗑️
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 24, padding: '20px 0' }}>
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                style={{
                  padding: '8px 16px',
                  background: currentPage === 1 ? 'rgba(30, 41, 59, 0.5)' : '#1e293b',
                  border: '1px solid #334155',
                  borderRadius: 8,
                  color: currentPage === 1 ? '#64748b' : '#e2e8f0',
                  cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                }}
              >
                Previous
              </button>
              <span style={{ display: 'flex', alignItems: 'center', padding: '0 10px', color: '#94a3b8' }}>
                Page {currentPage} of {totalPages}
              </span>
              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                style={{
                  padding: '8px 16px',
                  background: currentPage === totalPages ? 'rgba(30, 41, 59, 0.5)' : '#1e293b',
                  border: '1px solid #334155',
                  borderRadius: 8,
                  color: currentPage === totalPages ? '#64748b' : '#e2e8f0',
                  cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                }}
              >
                Next
              </button>
            </div>
          )}

        </section>
      </div>

      {/* Confirmation Modal */}
      <Modal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title="Hapus Pengumuman"
        message="Apakah Anda yakin ingin menghapus pengumuman ini? Tindakan ini tidak dapat dibatalkan."
        confirmText="Hapus"
        cancelText="Batal"
        isDestructive={true}
      />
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
    padding: '20px',
    border: '1px solid #122433',
    transition: 'transform 0.2s ease, box-shadow 0.2s ease',
    cursor: 'default',
  },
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

const fallbackImage = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='600' height='320'><rect width='100%' height='100%' fill='#071226'/><text x='50%' y='50%' fill='#9fb0c8' font-size='18' font-family='Arial' text-anchor='middle' alignment-baseline='middle'>Gagal memuat gambar</text></svg>`
)}`;
