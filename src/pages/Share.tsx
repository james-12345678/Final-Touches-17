import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Loader } from 'lucide-react';
import { apiFetch } from '@/lib/api';

interface SharedTwinData {
  name: string;
  personality?: string;
  skills?: string[];
  mood?: string;
  description?: string;
  avatar?: string;
}

export default function Share() {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const [data, setData] = useState<SharedTwinData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchSharedData = async () => {
      if (!token) {
        setError('Invalid share token');
        setLoading(false);
        return;
      }

      try {
        const response = await apiFetch(`/api/user-reflection/user/twin/${token}`);

        if (response.ok) {
          const sharedData = await response.json();
          setData(sharedData);
        } else if (response.status === 404) {
          setError('Share link expired or not found');
        } else if (response.status === 403) {
          setError('You do not have permission to view this content');
        } else {
          setError('Failed to load shared content');
        }
      } catch (err) {
        console.error('Error fetching shared data:', err);
        setError('Failed to load shared content');
      } finally {
        setLoading(false);
      }
    };

    fetchSharedData();
  }, [token]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
        <div className="flex flex-col items-center gap-4">
          <Loader className="w-8 h-8 animate-spin text-logo-blue" />
          <p className="text-slate-600 font-medium">Loading shared content...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
        <div className="bg-white rounded-lg shadow-lg p-8 max-w-md text-center">
          <h1 className="text-2xl font-bold text-slate-900 mb-4">Unable to Load</h1>
          <p className="text-slate-600 mb-6">{error}</p>
          <button
            onClick={() => navigate('/')}
            className="px-6 py-2 bg-logo-blue text-white rounded-lg hover:bg-logo-blue/90 transition"
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
        <div className="bg-white rounded-lg shadow-lg p-8 max-w-md text-center">
          <h1 className="text-2xl font-bold text-slate-900 mb-4">No Content</h1>
          <p className="text-slate-600 mb-6">The shared content could not be found.</p>
          <button
            onClick={() => navigate('/')}
            className="px-6 py-2 bg-logo-blue text-white rounded-lg hover:bg-logo-blue/90 transition"
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 py-12 px-4">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-lg p-8 mb-8">
          <div className="flex items-center gap-6 mb-6">
            {data.avatar && (
              <img
                src={data.avatar}
                alt={data.name}
                className="w-24 h-24 rounded-full object-cover border-4 border-logo-blue"
              />
            )}
            <div>
              <h1 className="text-4xl font-bold text-slate-900">{data.name}</h1>
              {data.mood && (
                <p className="text-lg text-slate-600 mt-2">
                  Mood: <span className="font-semibold text-logo-blue">{data.mood}</span>
                </p>
              )}
            </div>
          </div>

          {data.description && (
            <div className="bg-slate-50 rounded-lg p-6 mt-6">
              <h2 className="text-lg font-semibold text-slate-900 mb-2">About</h2>
              <p className="text-slate-700">{data.description}</p>
            </div>
          )}
        </div>

        {/* Personality */}
        {data.personality && (
          <div className="bg-white rounded-lg shadow-lg p-8 mb-8">
            <h2 className="text-2xl font-bold text-slate-900 mb-4">✨ Personality ✨</h2>
            <p className="text-slate-700 leading-relaxed">{data.personality}</p>
          </div>
        )}

        {/* Skills */}
        {data.skills && data.skills.length > 0 && (
          <div className="bg-white rounded-lg shadow-lg p-8 mb-8">
            <h2 className="text-2xl font-bold text-slate-900 mb-4">✨ Skills ✨</h2>
            <ul className="grid grid-cols-2 gap-4">
              {data.skills.map((skill, idx) => (
                <li
                  key={idx}
                  className="flex items-center gap-2 text-slate-700"
                >
                  <span className="w-2 h-2 rounded-full bg-logo-blue"></span>
                  {skill}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Footer */}
        <div className="text-center text-slate-500 text-sm">
          <p>This is a read-only view of shared twin content.</p>
        </div>
      </div>
    </div>
  );
}
