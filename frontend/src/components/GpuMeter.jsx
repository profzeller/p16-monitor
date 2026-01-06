function GpuMeter({ label, value, max, unit = '%', color = 'green' }) {
  const percentage = (value / max) * 100;

  const colorClasses = {
    green: 'bg-green-500',
    blue: 'bg-blue-500',
    purple: 'bg-purple-500',
    orange: 'bg-orange-500',
  };

  const bgClasses = {
    green: 'bg-green-500/20',
    blue: 'bg-blue-500/20',
    purple: 'bg-purple-500/20',
    orange: 'bg-orange-500/20',
  };

  return (
    <div className="mb-2">
      <div className="flex justify-between text-xs mb-1">
        <span className="text-gray-400">{label}</span>
        <span>
          {unit === '%' ? `${value}%` : `${value.toFixed(1)} / ${max.toFixed(1)} ${unit}`}
        </span>
      </div>
      <div className={`h-2 rounded-full ${bgClasses[color]}`}>
        <div
          className={`h-full rounded-full transition-all duration-300 ${colorClasses[color]}`}
          style={{ width: `${Math.min(percentage, 100)}%` }}
        />
      </div>
    </div>
  );
}

export default GpuMeter;
