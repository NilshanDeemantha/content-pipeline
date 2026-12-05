import Link from 'next/link';

export default function NotFound() {
  return (
    <main
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        padding: 24,
        textAlign: 'center',
      }}
    >
      <div>
        <p style={{ margin: 0, fontWeight: 600, color: '#4F46E5' }}>404</p>
        <h1 style={{ margin: '4px 0 8px', fontSize: 24 }}>We can’t find that page</h1>
        <p style={{ margin: '0 0 20px', opacity: 0.75 }}>
          It may have moved, or it may not exist. Campaigns that are not yours to see also look like
          this.
        </p>
        <Link
          href="/board"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            minHeight: 44,
            padding: '0 16px',
            borderRadius: 8,
            background: '#4F46E5',
            color: '#fff',
            fontWeight: 600,
            textDecoration: 'none',
          }}
        >
          Back to the board
        </Link>
      </div>
    </main>
  );
}
