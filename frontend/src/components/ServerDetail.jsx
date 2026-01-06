import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Trash2, Server, Thermometer, Cpu, HardDrive, Clock, Zap } from 'lucide-react';
import { fetchServer, fetchServerHistory, deleteServer } from '../api/client';
import GpuMeter from './GpuMeter';
import ServiceStatus from './ServiceStatus';
import MetricsChart from './MetricsChart';

const POLL_INTERVAL = 10000;
const TIME_RANGES = ['1h', '24h', '7d', '30d'];

function ServerDetail({ onDeleted }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [serverStatus, setServerStatus] = useState(null);
  const [history, setHistory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('1h');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [serverData, historyData] = await Promise.all([
        fetchServer(id),
        fetchServerHistory(id, timeRange),
      ]);
      setServerStatus(serverData);
      setHistory(historyData.metrics);
    } catch (err) {
      console.error('Failed to load server data:', err);
    } finally {
      setLoading(false);
    }
  }, [id, timeRange]);

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, POLL_INTERVAL);
    return () => clearInterval(interval);
  }, [loadData]);

  const handleDelete = async () => {
    try {
      await deleteServer(id);
      onDeleted();
    } catch (err) {
      console.error('Failed to delete server:', err);
    }
  };

  if (loading) {
    return <div className="text-center py-12 text-gray-400">Loading...</div>;
  }

  if (!serverStatus) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-400">Server not found</p>
        <button
          onClick={() => navigate('/')}
          className="mt-4 px-4 py-2 bg-gray-700 rounded-lg hover:bg-gray-600"
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  const { server, metrics, error } = serverStatus;

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/')}
            className="p-2 hover:bg-gray-800 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-3">
            <Server className="w-6 h-6 text-gray-400" />
            <div>
              <h1 className="text-2xl font-bold">{server.name}</h1>
              <p className="text-gray-400">{server.ip}:{server.port}</p>
            </div>
          </div>
          <StatusBadge status={server.status} />
        </div>
        <button
          onClick={() => setShowDeleteConfirm(true)}
          className="p-2 text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
        >
          <Trash2 className="w-5 h-5" />
        </button>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-900/50 border border-red-700 rounded-lg text-red-200">
          {error}
        </div>
      )}

      {metrics && (
        <>
          {/* System Overview */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <StatCard
              icon={<Cpu className="w-5 h-5" />}
              label="CPU Usage"
              value={`${metrics.system?.cpu_percent?.toFixed(1)}%`}
              color="blue"
            />
            <StatCard
              icon={<HardDrive className="w-5 h-5" />}
              label="RAM"
              value={`${metrics.system?.memory_used_gb?.toFixed(1)} / ${metrics.system?.memory_total_gb?.toFixed(0)} GB`}
              color="purple"
            />
            <StatCard
              icon={<HardDrive className="w-5 h-5" />}
              label="Disk"
              value={`${metrics.system?.disk_percent?.toFixed(1)}%`}
              color="orange"
            />
            <StatCard
              icon={<Clock className="w-5 h-5" />}
              label="Uptime"
              value={formatUptime(metrics.system?.uptime_seconds)}
              color="green"
            />
          </div>

          {/* GPU Section */}
          {metrics.gpu && (
            <div className="bg-gray-800 rounded-lg p-6 mb-6">
              <h2 className="text-lg font-medium mb-4 flex items-center gap-2">
                <Zap className="w-5 h-5 text-yellow-500" />
                GPU: {metrics.gpu.name}
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                <div>
                  <div className="text-sm text-gray-400 mb-1">Temperature</div>
                  <div className="flex items-center gap-2">
                    <Thermometer className="w-4 h-4 text-orange-400" />
                    <span className="text-xl font-bold">{metrics.gpu.temperature_c}°C</span>
                  </div>
                </div>
                <div>
                  <div className="text-sm text-gray-400 mb-1">Utilization</div>
                  <span className="text-xl font-bold">{metrics.gpu.utilization_percent}%</span>
                </div>
                <div>
                  <div className="text-sm text-gray-400 mb-1">VRAM</div>
                  <span className="text-xl font-bold">
                    {metrics.gpu.memory_used_gb?.toFixed(1)} / {metrics.gpu.memory_total_gb?.toFixed(1)} GB
                  </span>
                </div>
                {metrics.gpu.power_draw_w && (
                  <div>
                    <div className="text-sm text-gray-400 mb-1">Power</div>
                    <span className="text-xl font-bold">
                      {metrics.gpu.power_draw_w?.toFixed(0)}W
                      {metrics.gpu.power_limit_w && ` / ${metrics.gpu.power_limit_w}W`}
                    </span>
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <GpuMeter label="GPU Utilization" value={metrics.gpu.utilization_percent} max={100} color="green" />
                <GpuMeter label="VRAM Usage" value={metrics.gpu.memory_used_gb} max={metrics.gpu.memory_total_gb} unit="GB" color="blue" />
              </div>
            </div>
          )}

          {/* Services */}
          {metrics.services && metrics.services.length > 0 && (
            <div className="bg-gray-800 rounded-lg p-6 mb-6">
              <h2 className="text-lg font-medium mb-4">Services</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {metrics.services.filter(s => s.installed).map((service) => (
                  <ServiceStatus key={service.name} service={service} showDetails />
                ))}
              </div>
            </div>
          )}

          {/* Historical Charts */}
          {history && (
            <div className="bg-gray-800 rounded-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-medium">History</h2>
                <div className="flex gap-2">
                  {TIME_RANGES.map((range) => (
                    <button
                      key={range}
                      onClick={() => setTimeRange(range)}
                      className={`px-3 py-1 rounded text-sm ${
                        timeRange === range
                          ? 'bg-green-600 text-white'
                          : 'bg-gray-700 hover:bg-gray-600'
                      }`}
                    >
                      {range}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <MetricsChart
                  title="CPU Usage"
                  data={history.cpu}
                  color="#3b82f6"
                  unit="%"
                />
                <MetricsChart
                  title="Memory Usage"
                  data={history.memory}
                  color="#8b5cf6"
                  unit="%"
                />
                <MetricsChart
                  title="GPU Temperature"
                  data={history.gpu_temp}
                  color="#f97316"
                  unit="°C"
                />
                <MetricsChart
                  title="GPU Utilization"
                  data={history.gpu_util}
                  color="#22c55e"
                  unit="%"
                />
              </div>
            </div>
          )}
        </>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-gray-800 rounded-lg p-6 max-w-sm mx-4">
            <h3 className="text-lg font-medium mb-4">Delete Server?</h3>
            <p className="text-gray-400 mb-6">
              Are you sure you want to remove {server.name}? This cannot be undone.
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 rounded-lg"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }) {
  const colors = {
    healthy: 'bg-green-500/20 text-green-400 border-green-500/30',
    unhealthy: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
    offline: 'bg-red-500/20 text-red-400 border-red-500/30',
    error: 'bg-red-500/20 text-red-400 border-red-500/30',
    unknown: 'bg-gray-500/20 text-gray-400 border-gray-500/30',
  };

  return (
    <span className={`px-3 py-1 rounded-full text-sm border ${colors[status]}`}>
      {status}
    </span>
  );
}

function StatCard({ icon, label, value, color }) {
  const colorClasses = {
    green: 'text-green-500 bg-green-500/10',
    blue: 'text-blue-500 bg-blue-500/10',
    purple: 'text-purple-500 bg-purple-500/10',
    orange: 'text-orange-500 bg-orange-500/10',
  };

  return (
    <div className="bg-gray-800 rounded-lg p-4">
      <div className="flex items-center gap-3">
        <div className={`p-2 rounded-lg ${colorClasses[color]}`}>
          {icon}
        </div>
        <div>
          <div className="text-lg font-bold">{value}</div>
          <div className="text-sm text-gray-400">{label}</div>
        </div>
      </div>
    </div>
  );
}

function formatUptime(seconds) {
  if (!seconds) return 'N/A';
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const mins = Math.floor((seconds % 3600) / 60);

  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}

export default ServerDetail;
