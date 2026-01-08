"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import apiUrl from '../lib/api';

interface Announcement {
  id: number;
  title: string;
  content: string;
  author: string;
  publish_date: string;
  created_at: string;
  category?: string;
  image?: string | null;
  views?: number;
  comments_count?: number;
}

export default function Home() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const router = useRouter();

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetchWithRetry(apiUrl('/api/announcements'), {}, 3, 700);
        if (!res.ok) {
          console.warn('Announcements fetch failed status=', res.status);
          return;
        }
        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
          return;
        }
        const data = await res.json();
        if (data && data.success) {
          setAnnouncements(data.data);
        }
      } catch (error) {
        console.error("Gagal mengambil data:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  async function fetchWithRetry(input: RequestInfo, init: RequestInit = {}, retries = 3, backoff = 500): Promise<Response> {
    let lastErr: any = null;
    for (let attempt = 0; attempt < retries; attempt++) {
      try {
        const res = await fetch(input, init);
        return res;
      } catch (err) {
        lastErr = err;
        if ((err as any) && (err as any).name === 'TypeError') {
          const wait = backoff * Math.pow(1.5, attempt);
          await new Promise((r) => setTimeout(r, wait));
          continue;
        }
        throw err;
      }
    }
    throw lastErr;
  }

  const getSectionItems = (category: string) => {
    return announcements.filter(item => {
      const matchesSearch = item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.content.toLowerCase().includes(searchQuery.toLowerCase());
      const itemCategory = item.category || 'Umum';
      return matchesSearch && itemCategory === category;
    });
  };

  const categories = ['All', 'Umum', 'Akademik', 'Event'];

  const Section = ({ title, category, icon, color }: { title: string, category: string, icon: string, color: string }) => {
    const items = getSectionItems(category);
    if (items.length === 0) return null;

    return (
      <section style={{ marginBottom: 40 }}>
        <h2 style={{ fontSize: '1.5rem', color: '#e2e8f0', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 10, borderBottom: '1px solid #334155', paddingBottom: 10 }}>
          <span style={{ color }}>{icon}</span> {title}
        </h2>
        <div style={styles.grid}>
          {items.map((item) => {
            const isPinned = item.category === 'Penting';
            return (
              <div
                key={item.id}
                className="card-hover"
                style={{
                  ...styles.card,
                  cursor: 'pointer',
                  border: isPinned ? '1px solid #fbbf24' : styles.card.border,
                  backgroundColor: isPinned ? 'rgba(251, 191, 36, 0.05)' : styles.card.backgroundColor,
                  boxShadow: isPinned ? '0 0 15px rgba(251, 191, 36, 0.1)' : styles.card.boxShadow
                }}
                onClick={() => router.push(`/announcements/${item.id}`)}
              >
                {item.image ? (
                  <div style={styles.imageWrapper}>
                    <img
                      src={buildImageUrl(item.image)}
                      alt={item.title}
                      style={styles.cardImage}
                      onError={(e) => { (e.currentTarget as HTMLImageElement).src = fallbackImage; }}
                    />
                    <div style={styles.imageOverlay}></div>
                  </div>
                ) : (
                  <div style={{
                    width: '100%',
                    height: '180px',
                    background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
                    border: '1px solid #334155',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8
                  }}>
                    <div style={{ fontSize: 48, opacity: 0.3 }}>📢</div>
                    <div style={{ fontSize: 12, color: '#64748b' }}>Tidak ada gambar</div>
                  </div>
                )}
                <div style={styles.cardBody}>
                  <div style={styles.metaHeader}>
                    <span style={{
                      ...styles.badge,
                      color: item.category === 'Event' ? '#f472b6' : (item.category === 'Akademik' ? '#818cf8' : '#38bdf8'),
                      backgroundColor: item.category === 'Event' ? 'rgba(244, 114, 182, 0.1)' : (item.category === 'Akademik' ? 'rgba(129, 140, 248, 0.1)' : 'rgba(56, 189, 248, 0.1)')
                    }}>
                      {item.category || 'Umum'}
                    </span>
                    <span style={styles.date}>
                      {timeAgo(item.publish_date)}
                    </span>
                  </div>
                  <h2 style={styles.cardTitle}>{item.title}</h2>
                  <p style={styles.cardContent}>{item.content}</p>
                  <div style={styles.cardFooter}>
                    <div style={styles.authorAvatar}>{item.author.charAt(0).toUpperCase()}</div>
                    <div style={styles.authorInfo}><span style={styles.authorName}>{item.author}</span></div>
                    <div style={{ display: 'flex', gap: 12, alignItems: 'center', fontSize: '0.85rem', color: '#94a3b8' }}>
                      <span title="Dilihat">👁️ {item.views || 0}</span>
                      <span
                        title="Bagikan"
                        style={{ cursor: 'pointer' }}
                        onClick={(e) => {
                          e.stopPropagation();
                          const url = window.location.origin + '/announcements/' + item.id;
                          navigator.clipboard.writeText(url).then(() => alert('Link berhasil disalin!'));
                        }}
                      >
                        🔗
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    );
  };

  const hasAnyItems =
    (selectedCategory === 'All' || selectedCategory === 'Umum') && getSectionItems('Umum').length > 0 ||
    (selectedCategory === 'All' || selectedCategory === 'Akademik') && getSectionItems('Akademik').length > 0 ||
    (selectedCategory === 'All' || selectedCategory === 'Event') && getSectionItems('Event').length > 0;

  return (
    <main style={styles.container}>
      {/* Header */}
      <header style={styles.header}>
        <div style={styles.headerContent}>
          <div style={{ textAlign: 'center', marginBottom: 20 }}>
            <h1 style={styles.title}>
              🏛️ Digital <span style={styles.highlight}>Architect</span> Board
            </h1>
            <p style={styles.subtitle}>Portal Informasi Terpusat Studio Arsitektur</p>
          </div>

          <div style={styles.searchWrapper}>
            <input
              type="text"
              placeholder="Cari pengumuman..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={styles.searchInput}
            />
            <span style={styles.searchIcon}>🔍</span>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                style={{
                  padding: '8px 16px',
                  borderRadius: '20px',
                  border: '1px solid',
                  borderColor: selectedCategory === cat ? '#38bdf8' : '#334155',
                  backgroundColor: selectedCategory === cat ? 'rgba(56, 189, 248, 0.15)' : '#1e293b',
                  color: selectedCategory === cat ? '#38bdf8' : '#94a3b8',
                  cursor: 'pointer',
                  fontSize: '0.9rem',
                  fontWeight: 500,
                  transition: 'all 0.2s'
                }}
              >
                {cat === 'All' ? 'Semua' : cat}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Content Area */}
      <div style={styles.contentWrapper}>
        {loading ? (
          <div style={styles.grid}>
            {[1, 2, 3, 4, 5, 6].map(i => (
              <div key={i} style={{ ...styles.card, height: 400, border: '1px solid #334155', position: 'relative', overflow: 'hidden' }}>
                <div style={{ height: 180, backgroundColor: '#1e293b', animation: 'pulse 1.5s infinite ease-in-out' }} />
                <div style={{ padding: 20 }}>
                  <div style={{ height: 20, width: '30%', backgroundColor: '#334155', marginBottom: 10, borderRadius: 4, animation: 'pulse 1.5s infinite ease-in-out' }} />
                  <div style={{ height: 28, width: '90%', backgroundColor: '#334155', marginBottom: 15, borderRadius: 4, animation: 'pulse 1.5s infinite ease-in-out' }} />
                  <div style={{ height: 60, width: '100%', backgroundColor: '#334155', marginBottom: 20, borderRadius: 4, animation: 'pulse 1.5s infinite ease-in-out' }} />
                  <div style={{ height: 30, width: '100%', backgroundColor: '#334155', borderRadius: 4, animation: 'pulse 1.5s infinite ease-in-out' }} />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div>
            {!hasAnyItems && announcements.filter(a => a.category === 'Penting').length === 0 ? (
              <div style={styles.emptyState}>
                {searchQuery ? (
                  <div style={{ color: '#94a3b8' }}>Tidak ada hasil pencarian untuk "{searchQuery}"</div>
                ) : (
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: 48, marginBottom: 16 }}>📭</div>
                    <p>Belum ada pengumuman yang ditempel di dinding.</p>
                  </div>
                )}
              </div>
            ) : (
              <>
                {/* Reordered to show Pinned first if it exists */}
                {(selectedCategory === 'All') && (
                  <Section title="Pengumuman Penting" category="Penting" icon="📌" color="#fbbf24" />
                )}

                {(selectedCategory === 'All' || selectedCategory === 'Umum') && (
                  <Section title="Informasi Umum" category="Umum" icon="📢" color="#38bdf8" />
                )}
                {(selectedCategory === 'All' || selectedCategory === 'Akademik') && (
                  <Section title="Berita Akademik" category="Akademik" icon="🎓" color="#818cf8" />
                )}
                {(selectedCategory === 'All' || selectedCategory === 'Event') && (
                  <Section title="Agenda & Event" category="Event" icon="🎉" color="#f472b6" />
                )}

                {/* Pinned Section Logic - Shown at top if "All" is selected, or if user specifically selects "Penting" category if we add it to filter */}
                {(selectedCategory === 'All') && announcements.some(a => a.category === 'Penting') && (
                  <Section title="Pengumuman Penting" category="Penting" icon="📌" color="#fbbf24" />
                )}
              </>
            )}
          </div>
        )}
      </div>
    </main>
  );
}

// --- CSS IN JS STYLES ---
const styles: { [key: string]: React.CSSProperties } = {
  container: {
    minHeight: '100vh',
    backgroundColor: '#0f172a',
    color: '#e2e8f0',
    fontFamily: '"Inter", sans-serif',
    paddingBottom: '50px',
  },
  header: {
    backgroundColor: 'rgba(15, 23, 42, 0.9)',
    backdropFilter: 'blur(12px)',
    borderBottom: '1px solid #1e293b',
    position: 'sticky',
    top: 0,
    zIndex: 50,
    padding: '24px 0',
    boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
  },
  headerContent: {
    maxWidth: '1200px',
    margin: '0 auto',
    padding: '0 24px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '20px',
  },
  title: {
    fontSize: '2rem',
    fontWeight: '800',
    margin: 0,
    letterSpacing: '-1px',
    background: 'linear-gradient(to right, #38bdf8, #818cf8)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
  },
  highlight: {
    color: '#38bdf8',
  },
  subtitle: {
    margin: '8px 0 0 0',
    color: '#94a3b8',
    fontSize: '0.95rem',
  },
  searchWrapper: {
    position: 'relative',
    width: '100%',
    maxWidth: '500px',
  },
  searchInput: {
    width: '100%',
    padding: '12px 20px 12px 45px',
    borderRadius: '12px',
    border: '1px solid #334155',
    backgroundColor: '#1e293b',
    color: '#f1f5f9',
    fontSize: '1rem',
    outline: 'none',
    transition: 'border-color 0.2s, box-shadow 0.2s',
  },
  searchIcon: {
    position: 'absolute',
    left: '14px',
    top: '50%',
    transform: 'translateY(-50%)',
    color: '#64748b',
    fontSize: '1.1rem',
    pointerEvents: 'none',
  },
  contentWrapper: {
    maxWidth: '1200px',
    margin: '40px auto',
    padding: '0 24px',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
    gap: '24px',
  },
  card: {
    backgroundColor: '#1e293b',
    borderRadius: '16px',
    overflow: 'hidden',
    border: '1px solid #334155',
    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
    transition: 'all 0.2s ease',
    display: 'flex',
    flexDirection: 'column',
  },
  imageWrapper: {
    width: '100%',
    height: '180px',
    position: 'relative',
    backgroundColor: '#0f172a',
  },
  cardImage: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
  },
  imageOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '60px',
    background: 'linear-gradient(to top, #1e293b, transparent)',
  },
  cardBody: {
    padding: '20px',
    display: 'flex',
    flexDirection: 'column',
    flexGrow: 1,
  },
  metaHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '12px',
  },
  badge: {
    backgroundColor: 'rgba(56, 189, 248, 0.1)',
    color: '#38bdf8',
    padding: '4px 8px',
    borderRadius: '6px',
    fontSize: '0.7rem',
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
  },
  date: {
    fontSize: '0.8rem',
    color: '#94a3b8',
  },
  cardTitle: {
    fontSize: '1.25rem',
    fontWeight: '700',
    color: '#f8fafc',
    margin: '0 0 10px 0',
    lineHeight: '1.3',
    // Truncate title
    display: '-webkit-box',
    WebkitLineClamp: 2,
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden',
  },
  cardContent: {
    fontSize: '0.95rem',
    color: '#cbd5e1',
    lineHeight: '1.6',
    flexGrow: 1,
    marginBottom: '20px',
    // Truncate content
    display: '-webkit-box',
    WebkitLineClamp: 3,
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  cardFooter: {
    borderTop: '1px solid #334155',
    paddingTop: '16px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  authorAvatar: {
    width: '28px',
    height: '28px',
    backgroundColor: '#6366f1',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'white',
    fontSize: '0.8rem',
    fontWeight: 'bold',
    marginRight: '8px',
  },
  authorInfo: {
    display: 'flex',
    alignItems: 'center',
    flexGrow: 1,
  },
  authorName: {
    fontSize: '0.85rem',
    fontWeight: '600',
    color: '#e2e8f0',
  },
  readMore: {
    fontSize: '0.85rem',
    color: '#38bdf8',
    cursor: 'pointer',
    fontWeight: 500,
  },
  loadingContainer: {
    textAlign: 'center',
    padding: '50px',
    color: '#94a3b8',
  },
  spinner: {
    border: '4px solid rgba(255, 255, 255, 0.1)',
    width: '36px',
    height: '36px',
    borderRadius: '50%',
    borderLeftColor: '#38bdf8',
    margin: '0 auto 15px auto',
    animation: 'spin 1s linear infinite',
  },
  emptyState: {
    gridColumn: '1 / -1',
    textAlign: 'center',
    padding: '60px',
    backgroundColor: '#1e293b',
    borderRadius: '16px',
    border: '1px dashed #475569',
  }
};

function timeAgo(dateStr: string) {
  const date = new Date(dateStr);
  const now = new Date();
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (seconds < 60) return 'Baru saja';

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} menit yang lalu`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} jam yang lalu`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} hari yang lalu`;

  return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}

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
  `<svg xmlns='http://www.w3.org/2000/svg' width='600' height='320'><rect width='100%' height='100%' fill='#0b1220'/><text x='50%' y='50%' fill='#94a3b8' font-size='18' font-family='Arial' text-anchor='middle' alignment-baseline='middle'>Gagal memuat gambar</text></svg>`
)}`;

const globalCss = `
  @keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }
  @keyframes pulse {
    0% { opacity: 0.6; }
    50% { opacity: 0.3; }
    100% { opacity: 0.6; }
  }
  .card-hover {
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .card-hover:hover {
    transform: translateY(-8px);
    box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.3), 0 10px 10px -5px rgba(0, 0, 0, 0.1) !important;
  }
`;
if (typeof document !== 'undefined') {
  const styleSheet = document.createElement("style");
  styleSheet.innerText = globalCss;
  document.head.appendChild(styleSheet);
}
