"use client";

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { apiUrl } from '../../../../lib/api';

interface Announcement {
    id: number;
    title: string;
    content: string;
    author: string;
    publish_date: string;
    image?: string | null;
    views?: number;
    shares?: number;
}

export default function AdminAnnouncementDetailPage() {
    const params = useParams();
    const id = params?.id;
    const router = useRouter();

    const [announcement, setAnnouncement] = useState<Announcement | null>(null);
    const [loading, setLoading] = useState(true);
    const [adminToken, setAdminToken] = useState<string | null>(null);
    const [imgStatus, setImgStatus] = useState<'idle' | 'loading' | 'loaded' | 'error'>('idle');
    const [imgInfo, setImgInfo] = useState<{ width?: number, height?: number, size?: number } | null>(null);
    const [fetchError, setFetchError] = useState<string | null>(null);

    useEffect(() => {
        if (typeof window !== 'undefined') {
            const token = localStorage.getItem('admin_token');
            setAdminToken(token);

            // Verify admin token
            if (!token) {
                router.push('/admin');
                return;
            }

            fetch(apiUrl('/api/admin/me'), { headers: { 'X-Admin-Token': token, Accept: 'application/json' } })
                .then(res => {
                    if (!res.ok) {
                        router.push('/admin');
                    }
                })
                .catch(() => router.push('/admin'));
        }
    }, [router]);

    useEffect(() => {
        if (!id) return;
        let aborted = false;

        async function fetchOneWithRetry(retries = 2) {
            const startTime = Date.now();
            setLoading(true);
            setFetchError(null);

            for (let attempt = 0; attempt <= retries; attempt++) {
                const controller = new AbortController();
                const timeout = setTimeout(() => controller.abort(), 30000);
                try {
                    const res = await fetch(apiUrl(`/api/announcements/${id}`), { signal: controller.signal });
                    clearTimeout(timeout);
                    if (!res.ok) {
                        if (res.status === 404) {
                            const elapsed = Date.now() - startTime;
                            if (elapsed < 2000) {
                                await new Promise(r => setTimeout(r, 2000 - elapsed));
                            }
                            setAnnouncement(null);
                            setLoading(false);
                            return;
                        }
                        throw new Error('HTTP ' + res.status);
                    }
                    const data = await res.json();
                    if (data && data.success) {
                        const elapsed = Date.now() - startTime;
                        if (elapsed < 2000) {
                            await new Promise(r => setTimeout(r, 2000 - elapsed));
                        }
                        if (!aborted) {
                            setAnnouncement(data.data);
                            // Fire and forget view increment
                            fetch(apiUrl(`/api/announcements/${id}/view`), { method: 'POST' }).catch(() => { });
                        }
                        setLoading(false);
                        return;
                    }
                } catch (err: any) {
                    clearTimeout(timeout);
                    console.warn(`Fetch attempt ${attempt + 1} failed`, err && err.message ? err.message : err);
                    if (attempt === retries) {
                        const elapsed = Date.now() - startTime;
                        if (elapsed < 2000) {
                            await new Promise(r => setTimeout(r, 2000 - elapsed));
                        }
                        setFetchError(err?.message || 'Gagal mengambil data');
                        setAnnouncement(null);
                        setLoading(false);
                    } else {
                        await new Promise(r => setTimeout(r, 500 * (attempt + 1)));
                    }
                }
            }
        }

        fetchOneWithRetry();

        return () => { aborted = true; };
    }, [id]);

    // Infinite loading if not found (as requested)
    if (loading || !announcement) {
        return (
            <main style={{ minHeight: '100vh', background: '#0f172a', color: '#e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div style={{ textAlign: 'center', padding: '50px', color: '#94a3b8' }}>
                    <div style={loadingSpinnerStyle}></div>
                    <p style={{ marginTop: 20 }}>Memuat pengumuman...</p>
                </div>
            </main>
        );
    }



    return (
        <main style={{ minHeight: '100vh', background: '#0f172a', color: '#e2e8f0', padding: 24 }}>
            <div style={{ maxWidth: 1100, margin: '28px auto', padding: '0 16px' }}>
                <div style={detailStyles.toolbar}>
                    <button onClick={() => router.push('/admin')} style={detailStyles.backButton}>
                        ← Kembali ke Admin
                    </button>
                    <div style={detailStyles.breadcrumb}>Admin / Pengumuman / <span style={{ color: '#e2e8f0' }}>{announcement.title}</span></div>
                </div>

                <article style={detailStyles.card}>
                    {/* Admin Stats Cards - Only Views and Shares */}
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                        gap: 16,
                        marginBottom: 24
                    }}>
                        <div style={{
                            background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.1) 0%, rgba(37, 99, 235, 0.05) 100%)',
                            border: '1px solid rgba(59, 130, 246, 0.2)',
                            borderRadius: 12,
                            padding: '20px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 16,
                            transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                            cursor: 'default'
                        }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.transform = 'translateY(-2px)';
                                e.currentTarget.style.boxShadow = '0 8px 16px rgba(59, 130, 246, 0.2)';
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.transform = 'translateY(0)';
                                e.currentTarget.style.boxShadow = 'none';
                            }}
                        >
                            <div style={{
                                width: 48,
                                height: 48,
                                borderRadius: 12,
                                background: 'rgba(59, 130, 246, 0.15)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: 24
                            }}>
                                👁️
                            </div>
                            <div>
                                <div style={{ fontSize: 13, color: '#94a3b8', marginBottom: 4 }}>Total Views</div>
                                <div style={{ fontSize: 28, fontWeight: 700, color: '#3b82f6' }}>{announcement.views || 0}</div>
                            </div>
                        </div>

                        <div style={{
                            background: 'linear-gradient(135deg, rgba(34, 197, 94, 0.1) 0%, rgba(22, 163, 74, 0.05) 100%)',
                            border: '1px solid rgba(34, 197, 94, 0.2)',
                            borderRadius: 12,
                            padding: '20px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 16,
                            transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                            cursor: 'default'
                        }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.transform = 'translateY(-2px)';
                                e.currentTarget.style.boxShadow = '0 8px 16px rgba(34, 197, 94, 0.2)';
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.transform = 'translateY(0)';
                                e.currentTarget.style.boxShadow = 'none';
                            }}
                        >
                            <div style={{
                                width: 48,
                                height: 48,
                                borderRadius: 12,
                                background: 'rgba(34, 197, 94, 0.15)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: 24
                            }}>
                                🔗
                            </div>
                            <div>
                                <div style={{ fontSize: 13, color: '#94a3b8', marginBottom: 4 }}>Total Shares</div>
                                <div style={{ fontSize: 28, fontWeight: 700, color: '#22c55e' }}>{announcement.shares || 0}</div>
                            </div>
                        </div>
                    </div>

                    <div style={detailStyles.headerRow}>
                        <div style={{ flex: 1 }}>
                            <div style={{ color: '#94a3b8', fontSize: 14 }}>{new Date(announcement.publish_date).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
                            <h1 style={{ margin: '8px 0 0 0', color: '#f8fafc', fontSize: 28 }}>{announcement.title}</h1>
                        </div>

                        {/* Placeholder image on the right if no image */}
                        {!announcement.image && (
                            <div style={{
                                width: 200,
                                height: 150,
                                borderRadius: 12,
                                background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
                                border: '1px solid #334155',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: 8,
                                flexShrink: 0,
                                marginLeft: 16
                            }}>
                                <div style={{ fontSize: 48, opacity: 0.3 }}>📢</div>
                                <div style={{ fontSize: 12, color: '#64748b', textAlign: 'center', padding: '0 16px' }}>
                                    Tidak ada gambar
                                </div>
                            </div>
                        )}
                    </div>

                    {announcement.image && (
                        <div key={buildImageUrl(announcement.image)}>
                            <div style={detailStyles.imageWrap}>
                                <img
                                    src={buildImageUrl(announcement.image)}
                                    alt={announcement.title}
                                    style={{ ...detailStyles.image, background: '#071226', objectFit: 'contain' }}
                                    onError={(e) => {
                                        console.warn('img onError');
                                        setImgStatus('error');
                                        (e.currentTarget as HTMLImageElement).src = fallbackImage;
                                    }}
                                    onLoad={(e) => {
                                        const el = e.currentTarget as HTMLImageElement;
                                        setImgInfo({ width: el.naturalWidth, height: el.naturalHeight });
                                        setImgStatus('loaded');
                                        const imgUrl = el.src;
                                        if (imgUrl.startsWith('http')) {
                                            fetch(imgUrl, { method: 'HEAD' }).then(r => {
                                                if (r.ok) {
                                                    const length = r.headers.get('content-length');
                                                    if (length) setImgInfo(i => ({ ...(i || {}), size: Number(length) }));
                                                }
                                            }).catch(() => { });
                                        }
                                    }}
                                />
                            </div>
                            <div style={{ marginTop: 8, display: 'flex', gap: 12, alignItems: 'center' }}>
                                <a href={buildImageUrl(announcement.image)} target="_blank" rel="noreferrer" style={{ color: '#9fb0c8', fontSize: 13 }}>
                                    Buka gambar di tab baru
                                </a>
                                <div style={{ color: imgStatus === 'loaded' ? '#9fe7c3' : (imgStatus === 'error' ? '#ffb4b4' : '#9fb0c8'), fontSize: 13 }}>
                                    {imgStatus === 'loaded' ? `Tercache (${imgInfo?.width}×${imgInfo?.height}${imgInfo?.size ? ', ' + Math.round(imgInfo.size / 1024) + ' KB' : ''})` :
                                        imgStatus === 'loading' ? 'Memuat gambar...' :
                                            imgStatus === 'error' ? 'Gagal memuat gambar' : ''}
                                </div>
                            </div>
                        </div>
                    )}

                    {announcement.image && imgStatus === 'idle' && (() => { setImgStatus('loading'); return null; })()}

                    <div style={{ color: '#cbd5e1', lineHeight: 1.8, fontSize: 16, marginTop: 16 }}>{announcement.content}</div>

                    <div style={{ color: '#94a3b8', marginTop: 16 }}>Diposting oleh <strong style={{ color: '#e2e8f0' }}>{announcement.author}</strong></div>
                </article>
            </div >
        </main >
    );
}

// helpers
const buildImageUrl = (img?: string | null) => {
    if (!img) return '';
    let url = img;
    if (!img.startsWith('http')) {
        if (!img.startsWith('/')) url = '/' + img;
        url = `http://localhost:8081${url}`;
    }
    try { return encodeURI(url); } catch (e) { return url; }
};

const fallbackImage = `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='600' height='320'><rect width='100%' height='100%' fill='#0b1220'/><text x='50%' y='50%' fill='#94a3b8' font-size='18' font-family='Arial' text-anchor='middle' alignment-baseline='middle'>Gagal memuat gambar</text></svg>`
)}`;

const loadingSpinnerStyle: React.CSSProperties = {
    border: '4px solid rgba(255, 255, 255, 0.1)',
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    borderLeftColor: '#38bdf8',
    margin: '0 auto',
    animation: 'spin 1s linear infinite',
};

const detailStyles: { [key: string]: React.CSSProperties } = {
    toolbar: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 18,
        gap: 12,
    },
    backButton: {
        background: 'transparent',
        border: '1px solid rgba(255,255,255,0.06)',
        color: '#e2e8f0',
        padding: '8px 12px',
        borderRadius: 8,
        cursor: 'pointer',
    },
    breadcrumb: {
        color: '#9fb0c8',
        fontSize: 13,
        opacity: 0.95,
    },
    card: {
        background: '#071226',
        padding: 22,
        borderRadius: 14,
        boxShadow: '0 8px 30px rgba(2,6,23,0.6)',
        border: '1px solid rgba(18,36,51,0.6)'
    },
    headerRow: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        gap: 16,
    },
    imageWrap: {
        marginTop: 16,
        width: '100%',
        maxHeight: '60vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 12,
    },
    image: {
        width: '100%',
        height: 'auto',
        maxHeight: '60vh',
        objectFit: 'contain',
        display: 'block',
        borderRadius: 12,
    }
};

// Inject keyframe animation for spinner
if (typeof document !== 'undefined') {
    const styleSheet = document.createElement("style");
    styleSheet.innerText = `
    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
  `;
    if (!document.head.querySelector('style[data-spinner-animation]')) {
        styleSheet.setAttribute('data-spinner-animation', 'true');
        document.head.appendChild(styleSheet);
    }
}
