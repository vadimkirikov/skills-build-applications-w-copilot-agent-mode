import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

interface LeaderboardEntry {
  teamName: string;
  totalPoints: number;
  rank: number;
}

export default function Leaderboard() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');

  useEffect(() => {
    let active = true;
    getJson<{ leaderboard: LeaderboardEntry[] }>('/api/leaderboard')
      .then((data) => {
        if (active) {
          setEntries(data.leaderboard);
          setStatus('success');
        }
      })
      .catch(() => {
        if (active) setStatus('error');
      });
    return () => {
      active = false;
    };
  }, []);

  if (status === 'loading') {
    return (
      <div>
        <h1>Leaderboard</h1>
        <p role="status">Loading leaderboard...</p>
      </div>
    );
  }

  if (status === 'error') {
    return <div role="alert" className="alert alert-danger">Unable to load leaderboard.</div>;
  }

  if (entries.length === 0) {
    return <div><h1>Leaderboard</h1><p>No rankings or scores available.</p></div>;
  }

  return (
    <div>
      <h1>Leaderboard</h1>
      <ol className="list-group list-group-numbered">
        {entries.map((entry) => (
          <li className="list-group-item" key={`${entry.teamName}-${entry.rank}`}>
            <strong>{entry.teamName}</strong>: {entry.totalPoints} points
          </li>
        ))}
      </ol>
    </div>
  );
}
