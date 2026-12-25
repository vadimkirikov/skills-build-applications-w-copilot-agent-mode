import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

interface Team {
  name: string;
  mascot?: string;
  members?: string[];
}

export default function Teams() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');

  useEffect(() => {
    let active = true;
    getJson<{ teams: Team[] }>('/api/teams')
      .then((data) => {
        if (active) {
          setTeams(data.teams);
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
        <h1>Teams</h1>
        <p role="status">Loading teams...</p>
      </div>
    );
  }

  if (status === 'error') {
    return <div role="alert" className="alert alert-danger">Unable to load teams.</div>;
  }

  if (teams.length === 0) {
    return <div><h1>Teams</h1><p>No teams available.</p></div>;
  }

  return (
    <div>
      <h1>Teams</h1>
      <ul className="list-group">
        {teams.map((team, index) => (
          <li className="list-group-item" key={`${team.name}-${index}`}>
            <strong>{team.name}</strong>
            {team.mascot ? ` — ${team.mascot}` : ''}
            {team.members?.length ? ` — ${team.members.join(', ')}` : ''}
          </li>
        ))}
      </ul>
    </div>
  );
}
