import { useState, useEffect, useCallback } from 'react';
import { Routes, Route, useNavigate } from 'react-router-dom';
import { Server, Activity } from 'lucide-react';
import Dashboard from './components/Dashboard';
import ServerDetail from './components/ServerDetail';
import AddServerModal from './components/AddServerModal';
import { fetchServers } from './api/client';
import { useNotifications } from './hooks/useNotifications';

const POLL_INTERVAL = 10000; // 10 seconds

function App() {
  const [servers, setServers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const { checkServerStatus } = useNotifications();
  const navigate = useNavigate();

  const loadServers = useCallback(async () => {
    try {
      const data = await fetchServers();
      setServers(data);
      setError(null);
      checkServerStatus(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [checkServerStatus]);

  useEffect(() => {
    loadServers();
    const interval = setInterval(loadServers, POLL_INTERVAL);
    return () => clearInterval(interval);
  }, [loadServers]);

  const handleServerAdded = () => {
    setShowAddModal(false);
    loadServers();
  };

  const handleServerDeleted = () => {
    loadServers();
    navigate('/');
  };

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="bg-gray-800 border-b border-gray-700">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div
            className="flex items-center gap-3 cursor-pointer"
            onClick={() => navigate('/')}
          >
            <Server className="w-8 h-8 text-green-500" />
            <h1 className="text-xl font-bold">P16 Monitor</h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-sm text-gray-400">
              <Activity className="w-4 h-4" />
              <span>{servers.length} server{servers.length !== 1 ? 's' : ''}</span>
            </div>
            <button
              onClick={() => setShowAddModal(true)}
              className="px-4 py-2 bg-green-600 hover:bg-green-700 rounded-lg text-sm font-medium transition-colors"
            >
              Add Server
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-6">
        {error && (
          <div className="mb-4 p-4 bg-red-900/50 border border-red-700 rounded-lg text-red-200">
            {error}
          </div>
        )}

        <Routes>
          <Route
            path="/"
            element={
              <Dashboard
                servers={servers}
                loading={loading}
                onRefresh={loadServers}
              />
            }
          />
          <Route
            path="/server/:id"
            element={
              <ServerDetail onDeleted={handleServerDeleted} />
            }
          />
        </Routes>
      </main>

      {/* Add Server Modal */}
      {showAddModal && (
        <AddServerModal
          onClose={() => setShowAddModal(false)}
          onAdded={handleServerAdded}
        />
      )}
    </div>
  );
}

export default App;
