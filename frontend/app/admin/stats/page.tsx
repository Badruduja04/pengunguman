"use client";

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getCurrentAdmin } from '../../../lib/adminClient';
import { apiUrl } from '../../../lib/api';

export default function AdminStats() {
    const [stats, setStats] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    useEffect(() => {
        async function load() {
            try {
                const admin = await getCurrentAdmin();
                if (!admin) {
                    router.push('/admin'); // Redirect to login
                    return;
                }

                const res = await fetch(apiUrl('/api/admin/stats'), {
                    headers: { 'X-Admin-Token': localStorage.getItem('admin_token') || '' }
                });
                if (res.ok) {
                    const data = await res.json();
                    if (data.success) setStats(data);
                }
            } catch (e) {
                console.error(e);
            } finally {
                setLoading(false);
            }
        }
        load();
    }, []);

    if (loading) return <div style={{ padding: 40, color: '#94a3b8' }}>Memuat statistik...</div>;
    if (!stats) return <div style={{ padding: 40, color: '#f87171' }}>Gagal memuat statistik.</div>;

    return (
        <div style={{ maxWidth: 1000, margin: '0 auto' }}>
            <h1 style={{ fontSize: '2rem', marginBottom: 30, color: '#e2e8f0' }}>Statistik Pengumuman</h1>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 20, marginBottom: 40 }}>
                <div style={{ background: '#1e293b', padding: 20, borderRadius: 12, border: '1px solid #334155' }}>
                    <div style={{ color: '#94a3b8', fontSize: '0.9rem' }}>Total Pengumuman</div>
                    <div style={{ fontSize: '2.5rem', fontWeight: 700, color: '#38bdf8' }}>{stats.total_posts}</div>
                </div>
                <div style={{ background: '#1e293b', padding: 20, borderRadius: 12, border: '1px solid #334155' }}>
                    <div style={{ color: '#94a3b8', fontSize: '0.9rem' }}>Total Dilihat</div>
                    <div style={{ fontSize: '2.5rem', fontWeight: 700, color: '#34d399' }}>{stats.total_views}</div>
                </div>
            </div>

            <h2 style={{ fontSize: '1.5rem', marginBottom: 20, color: '#e2e8f0' }}>Postingan Terpopuler</h2>
            <div style={{ background: '#1e293b', borderRadius: 12, border: '1px solid #334155', overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                        <tr style={{ background: '#0f172a', textAlign: 'left' }}>
                            <th style={{ padding: '15px 20px', color: '#94a3b8', fontWeight: 500 }}>Judul</th>
                            <th style={{ padding: '15px 20px', color: '#94a3b8', fontWeight: 500 }}>Kategori</th>
                            <th style={{ padding: '15px 20px', color: '#94a3b8', fontWeight: 500 }}>Dilihat</th>
                        </tr>
                    </thead>
                    <tbody>
                        {stats.popular_posts.map((post: any) => (
                            <tr key={post.id} style={{ borderTop: '1px solid #334155' }}>
                                <td style={{ padding: '15px 20px', color: '#e2e8f0' }}>{post.title}</td>
                                <td style={{ padding: '15px 20px' }}>
                                    <span style={{
                                        padding: '4px 8px', borderRadius: 4, fontSize: '0.75rem', fontWeight: 600,
                                        background: post.category === 'Event' ? 'rgba(244, 114, 182, 0.1)' : (post.category === 'Akademik' ? 'rgba(129, 140, 248, 0.1)' : 'rgba(56, 189, 248, 0.1)'),
                                        color: post.category === 'Event' ? '#f472b6' : (post.category === 'Akademik' ? '#818cf8' : '#38bdf8')
                                    }}>
                                        {post.category || 'Umum'}
                                    </span>
                                </td>
                                <td style={{ padding: '15px 20px', color: '#cbd5e1', fontWeight: 600 }}>{post.views}</td>
                            </tr>
                        ))}
                        {stats.popular_posts.length === 0 && (
                            <tr>
                                <td colSpan={3} style={{ padding: 30, textAlign: 'center', color: '#64748b' }}>Belum ada data</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
