import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

function MetricsChart({ title, data, color, unit = '' }) {
  if (!data || data.length === 0) {
    return (
      <div className="bg-gray-900 rounded-lg p-4">
        <h3 className="text-sm font-medium text-gray-400 mb-4">{title}</h3>
        <div className="h-40 flex items-center justify-center text-gray-500">
          No data available
        </div>
      </div>
    );
  }

  // Format data for recharts
  const chartData = data.map((point) => ({
    time: new Date(point.timestamp).getTime(),
    value: point.value,
  }));

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatTooltipTime = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="bg-gray-900 rounded-lg p-4">
      <h3 className="text-sm font-medium text-gray-400 mb-4">{title}</h3>
      <div className="h-40">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData}>
            <XAxis
              dataKey="time"
              tickFormatter={formatTime}
              stroke="#6b7280"
              tick={{ fontSize: 10 }}
              minTickGap={50}
            />
            <YAxis
              stroke="#6b7280"
              tick={{ fontSize: 10 }}
              width={40}
              tickFormatter={(v) => `${v}${unit}`}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#1f2937',
                border: '1px solid #374151',
                borderRadius: '8px',
              }}
              labelFormatter={formatTooltipTime}
              formatter={(value) => [`${value.toFixed(1)}${unit}`, title]}
            />
            <Line
              type="monotone"
              dataKey="value"
              stroke={color}
              strokeWidth={2}
              dot={false}
              animationDuration={300}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default MetricsChart;
