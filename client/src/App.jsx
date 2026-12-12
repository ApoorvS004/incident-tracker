import { useEffect, useState } from 'react';

export default function App() {
  const [health, setHealth] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json())
      .then(setHealth)
      .catch((err) => setError(err.message));
  }, []);

  return (
    <main style={{ padding: 24 }}>
      <h1>Incident Tracker</h1>
      {error && <p>API unreachable: {error}</p>}
      {health && (
        <p>
          API: {health.status} | DB: {health.db}
        </p>
      )}
      {!health && !error && <p>Checking API…</p>}
    </main>
  );
}