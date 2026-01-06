import { Circle, CheckCircle, XCircle, AlertCircle } from 'lucide-react';

function ServiceStatus({ service, showDetails = false }) {
  const statusConfig = {
    healthy: {
      icon: CheckCircle,
      color: 'text-green-500',
      bg: 'bg-green-500/10',
      border: 'border-green-500/30',
    },
    unhealthy: {
      icon: AlertCircle,
      color: 'text-yellow-500',
      bg: 'bg-yellow-500/10',
      border: 'border-yellow-500/30',
    },
    stopped: {
      icon: XCircle,
      color: 'text-red-500',
      bg: 'bg-red-500/10',
      border: 'border-red-500/30',
    },
    not_installed: {
      icon: Circle,
      color: 'text-gray-500',
      bg: 'bg-gray-500/10',
      border: 'border-gray-500/30',
    },
  };

  const config = statusConfig[service.status] || statusConfig.not_installed;
  const Icon = config.icon;

  if (showDetails) {
    return (
      <div className={`p-3 rounded-lg border ${config.bg} ${config.border}`}>
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Icon className={`w-4 h-4 ${config.color}`} />
            <span className="font-medium capitalize">{service.name}</span>
          </div>
          <span className="text-sm text-gray-400">:{service.port}</span>
        </div>
        <div className="text-sm text-gray-400 space-y-1">
          <div className="flex justify-between">
            <span>Status:</span>
            <span className={config.color}>{service.status}</span>
          </div>
          {service.container_status && (
            <div className="flex justify-between">
              <span>Container:</span>
              <span>{service.container_status}</span>
            </div>
          )}
          {service.response_time_ms !== null && service.response_time_ms !== undefined && (
            <div className="flex justify-between">
              <span>Response:</span>
              <span>{service.response_time_ms}ms</span>
            </div>
          )}
          {service.uptime_seconds !== null && service.uptime_seconds !== undefined && (
            <div className="flex justify-between">
              <span>Uptime:</span>
              <span>{formatUptime(service.uptime_seconds)}</span>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`px-2 py-1 rounded text-xs flex items-center gap-1 ${config.bg} ${config.border} border`}>
      <Icon className={`w-3 h-3 ${config.color}`} />
      <span className="capitalize">{service.name}</span>
    </div>
  );
}

function formatUptime(seconds) {
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h`;
  return `${Math.floor(seconds / 86400)}d`;
}

export default ServiceStatus;
