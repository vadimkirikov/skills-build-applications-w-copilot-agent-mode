import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

interface WorkoutSuggestion {
  title: string;
  focus?: string;
  minutes?: number;
  difficulty?: string;
  reason: string;
}

export default function Workouts() {
  const [suggestions, setSuggestions] = useState<WorkoutSuggestion[]>([]);
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');

  useEffect(() => {
    let active = true;
    const email = encodeURIComponent('mona@example.com');
    getJson<{ suggestions: WorkoutSuggestion[] }>(`/api/workouts/suggestions/${email}`)
      .then((data) => {
        if (active) {
          setSuggestions(data.suggestions);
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
        <h1>Workout suggestions</h1>
        <p role="status">Loading workout suggestions...</p>
      </div>
    );
  }

  if (status === 'error') {
    return <div role="alert" className="alert alert-danger">Unable to load workout suggestions.</div>;
  }

  if (suggestions.length === 0) {
    return <div><h1>Workout suggestions</h1><p>No workout suggestions available.</p></div>;
  }

  return (
    <div>
      <h1>Workout suggestions</h1>
      <ul className="list-group">
        {suggestions.map((suggestion, index) => (
          <li className="list-group-item" key={`${suggestion.title}-${index}`}>
            <strong>{suggestion.title}</strong>
            {suggestion.focus ? ` — ${suggestion.focus}` : ''}
            {suggestion.reason ? ` — ${suggestion.reason}` : ''}
          </li>
        ))}
      </ul>
    </div>
  );
}
