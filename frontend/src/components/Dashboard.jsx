import { RefreshCw, Server, Cpu, HardDrive } from 'lucide-react';
import ServerCard from './ServerCard';

function Dashboard({ servers, loading, onRefresh }) {
  // Calculate summary stats
  const healthyCount = servers.filter(s => s.server.status === 'healthy').length;
  const totalGpus = servers.filter(s => s.metrics?.gpu).length;
  const totalServices = servers.reduce((acc, s) => {
    return acc + (s.metrics?.services?.filter(svc => svc.status === 'healthy').length || 0);
  }, 0);

  return (
    <div>
      {/* Stats Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard
          icon={<Server className="w-5 h-5" />}
          label="Servers"
          value={`${healthyCount}/${servers.length}`}
          color="green"
        />
        <StatCard
          icon={<Cpu className="w-5 h-5" />}
          label="GPUs Online"
          value={totalGpus}
          color="blue"
        />
        <StatCard
          icon={<HardDrive className="w-5 h-5" />}
          label="Services Running"
          value={totalServices}
          color="purple"
        />
        <div className="bg-gray-800 rounded-lg p-4 flex items-center justify-center">
          <button
            onClick={onRefresh}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Server Grid */}
      {loading && servers.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          Loading servers...
        </div>
      ) : servers.length === 0 ? (
        <div className="text-center py-12">
          <Server className="w-16 h-16 mx-auto mb-4 text-gray-600" />
          <h2 className="text-xl font-medium text-gray-400 mb-2">No servers configured</h2>
          <p className="text-gray-500">Click "Add Server" to start monitoring your GPU servers.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {servers.map((serverStatus) => (
            <ServerCard key={serverStatus.server.id} serverStatus={serverStatus} />
          ))}
        </div>
      )}
    </div>
  );
}

function StatCard({ icon, label, value, color }) {
  const colorClasses = {
    green: 'text-green-500 bg-green-500/10',
    blue: 'text-blue-500 bg-blue-500/10',
    purple: 'text-purple-500 bg-purple-500/10',
  };

  return (
    <div className="bg-gray-800 rounded-lg p-4">
      <div className="flex items-center gap-3">
        <div className={`p-2 rounded-lg ${colorClasses[color]}`}>
          {icon}
        </div>
        <div>
          <div className="text-2xl font-bold">{value}</div>
          <div className="text-sm text-gray-400">{label}</div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
