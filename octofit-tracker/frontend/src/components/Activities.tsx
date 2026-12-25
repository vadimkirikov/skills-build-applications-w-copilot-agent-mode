import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

interface Activity {
  type: string;
  minutes: number;
  points: number;
  occurredAt?: string;
}

export default function Activities() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');

  useEffect(() => {
    let active = true;
    getJson<{ activities: Activity[] }>('/api/activities')
      .then((data) => {
        if (active) {
          setActivities(data.activities);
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
        <h1>Activities</h1>
        <p role="status">Loading activities...</p>
      </div>
    );
  }

  if (status === 'error') {
    return <div role="alert" className="alert alert-danger">Unable to load activities.</div>;
  }

  if (activities.length === 0) {
    return <div><h1>Activities</h1><p>No activities available.</p></div>;
  }

  return (
    <div>
      <h1>Activities</h1>
      <ul className="list-group">
        {activities.map((activity, index) => (
          <li className="list-group-item" key={`${activity.type}-${index}`}>
            <strong>{activity.type}</strong>: {activity.minutes} minutes, {activity.points} points
          </li>
        ))}
      </ul>
    </div>
  );
}
