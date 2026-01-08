"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { getCurrentAdmin, logoutAdmin } from '../../lib/adminClient';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
    const [admin, setAdmin] = useState<any>(null);
    const [isChecking, setIsChecking] = useState(true);
    const router = useRouter();
    const pathname = usePathname();

    useEffect(() => {
        checkAuth();
    }, [pathname]);

    async function checkAuth() {
        try {
            const adm = await getCurrentAdmin();
            setAdmin(adm);
        } catch (e) {
            setAdmin(null);
        } finally {
            setIsChecking(false);
        }
    }

    const handleLogout = async () => {
        await logoutAdmin();
        setAdmin(null);
        window.location.href = '/admin';
    };

    // If loading, show nothing or spinner to prevent flash
    if (isChecking) return <div style={{ background: '#0f172a', minHeight: '100vh' }}></div>;

    // If not logged in, just render children (The page component will handle Login form or redirect)
    if (!admin) {
        return <>{children}</>;
    }

    const menu = [
        { label: 'Dashboard', href: '/admin', icon: '🏠' },
        { label: 'Buat Pengumuman', href: '/admin/create', icon: '✍️' },
        { label: 'Statistik', href: '/admin/stats', icon: '📊' },
    ];

    return (
        <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#0f172a', color: '#e2e8f0', fontFamily: '"Inter", sans-serif' }}>
            {/* Sidebar */}
            <aside style={{
                width: '260px',
                backgroundColor: '#1e293b',
                borderRight: '1px solid #334155',
                display: 'flex',
                flexDirection: 'column',
                position: 'sticky',
                top: 0,
                height: '100vh',
                zIndex: 50
            }}>
                {/* Brand */}
                <div style={{ padding: '24px', borderBottom: '1px solid #334155' }}>
                    <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#f8fafc' }}>
                        Admin<span style={{ color: '#38bdf8' }}>Panel</span>
                    </h2>
                </div>

                {/* Menu */}
                <nav style={{ flex: 1, padding: '24px 12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {menu.map(item => {
                        const isActive = pathname === item.href;
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '12px',
                                    padding: '12px 16px',
                                    borderRadius: '12px',
                                    color: isActive ? '#38bdf8' : '#94a3b8',
                                    backgroundColor: isActive ? 'rgba(56, 189, 248, 0.1)' : 'transparent',
                                    fontWeight: 500,
                                    textDecoration: 'none',
                                    transition: 'all 0.2s'
                                }}
                            >
                                <span>{item.icon}</span>
                                {item.label}
                            </Link>
                        )
                    })}
                </nav>

                {/* Footer / Logout */}
                <div style={{ padding: '24px', borderTop: '1px solid #334155' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '15px' }}>
                        <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#6366f1', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>
                            {(admin.name || admin.username || 'A').charAt(0).toUpperCase()}
                        </div>
                        <div style={{ flex: 1, overflow: 'hidden' }}>
                            <div style={{ fontSize: '0.9rem', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{admin.name || admin.username}</div>
                            <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Administrator</div>
                        </div>
                    </div>
                    <button
                        onClick={handleLogout}
                        style={{
                            width: '100%',
                            padding: '10px',
                            borderRadius: '8px',
                            border: '1px solid #dc2626',
                            background: 'rgba(220, 38, 38, 0.1)',
                            color: '#f87171',
                            cursor: 'pointer',
                            fontWeight: 600,
                            transition: 'all 0.2s'
                        }}
                    >
                        Logout
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main style={{ flex: 1, maxWidth: 'calc(100vw - 260px)' }}>
                {children}
            </main>
        </div>
    );
}
