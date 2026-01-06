import { useNavigate } from 'react-router-dom';
import { Server, Thermometer, Cpu, HardDrive, AlertCircle } from 'lucide-react';
import GpuMeter from './GpuMeter';
import ServiceStatus from './ServiceStatus';

function ServerCard({ serverStatus }) {
  const navigate = useNavigate();
  const { server, metrics, error } = serverStatus;

  const statusColors = {
    healthy: 'bg-green-500',
    unhealthy: 'bg-yellow-500',
    offline: 'bg-red-500',
    error: 'bg-red-500',
    unknown: 'bg-gray-500',
  };

  const statusBorderColors = {
    healthy: 'border-green-500/30',
    unhealthy: 'border-yellow-500/30',
    offline: 'border-red-500/30',
    error: 'border-red-500/30',
    unknown: 'border-gray-500/30',
  };

  return (
    <div
      onClick={() => navigate(`/server/${server.id}`)}
      className={`bg-gray-800 rounded-lg p-4 border-2 ${statusBorderColors[server.status]} hover:border-gray-600 cursor-pointer transition-colors`}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <Server className="w-5 h-5 text-gray-400" />
          <div>
            <h3 className="font-medium">{server.name}</h3>
            <p className="text-sm text-gray-500">{server.ip}:{server.port}</p>
          </div>
        </div>
        <div className={`w-3 h-3 rounded-full ${statusColors[server.status]}`} />
      </div>

      {/* Error State */}
      {error && (
        <div className="flex items-center gap-2 text-red-400 text-sm mb-4">
          <AlertCircle className="w-4 h-4" />
          <span>{error}</span>
        </div>
      )}

      {/* Metrics */}
      {metrics && (
        <>
          {/* System Stats */}
          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className="flex items-center gap-2 text-sm">
              <Cpu className="w-4 h-4 text-blue-400" />
              <span className="text-gray-400">CPU:</span>
              <span>{metrics.system?.cpu_percent?.toFixed(1)}%</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <HardDrive className="w-4 h-4 text-purple-400" />
              <span className="text-gray-400">RAM:</span>
              <span>{metrics.system?.memory_percent?.toFixed(1)}%</span>
            </div>
          </div>

          {/* GPU */}
          {metrics.gpu && (
            <div className="mb-4">
              <div className="flex items-center justify-between text-sm mb-2">
                <span className="text-gray-400">{metrics.gpu.name}</span>
                <div className="flex items-center gap-1">
                  <Thermometer className="w-4 h-4 text-orange-400" />
                  <span>{metrics.gpu.temperature_c}°C</span>
                </div>
              </div>
              <GpuMeter
                label="GPU"
                value={metrics.gpu.utilization_percent}
                max={100}
                color="green"
              />
              <GpuMeter
                label="VRAM"
                value={metrics.gpu.memory_used_gb}
                max={metrics.gpu.memory_total_gb}
                unit="GB"
                color="blue"
              />
            </div>
          )}

          {/* Services */}
          {metrics.services && metrics.services.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {metrics.services.filter(s => s.installed).map((service) => (
                <ServiceStatus key={service.name} service={service} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default ServerCard;
