
import React from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine
} from 'recharts';
import { HealthMetric } from '@/types/health';

interface HealthChartProps {
  data: HealthMetric[];
  metricType: 'heart_rate' | 'steps' | 'temperature';
  thresholdValue?: number;
  thresholdLabel?: string;
  isLoading?: boolean;
  error?: any;
}

const HealthChart: React.FC<HealthChartProps> = ({ 
  data, 
  metricType,
  thresholdValue,
  thresholdLabel,
  isLoading = false,
  error = null
}) => {
  // Check if we have data to display
  const hasData = data && data.length > 0;
  
  // Format the data for the chart
  const chartData = hasData ? data.map(item => ({
    time: new Date(item.timestamp).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    }),
    value: item.value,
    timestamp: item.timestamp
  })) : [];

  // Define colors based on metric type
  const getChartColor = () => {
    switch (metricType) {
      case 'heart_rate':
        return '#ef4444'; // red
      case 'steps':
        return '#0ea5e9'; // blue
      case 'temperature':
        return '#f97316'; // orange
      default:
        return '#0ea5e9'; // default blue
    }
  };

  // Define Y-axis domain based on metric type
  const getYAxisDomain = () => {
    if (!hasData) return [0, 100];
    
    const values = data.map(item => item.value);
    const min = Math.min(...values);
    const max = Math.max(...values);
    
    switch (metricType) {
      case 'heart_rate':
        return [Math.max(0, min - 10), Math.max(max + 10, 150)];
      case 'temperature':
        return [Math.max(35, min - 0.5), Math.max(max + 0.5, 40)];
      case 'steps':
        return [0, Math.max(max * 1.1, 100)];
      default:
        return [0, max * 1.1];
    }
  };

  // Custom tooltip content
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 border rounded shadow-md">
          <p className="text-sm text-gray-500">{payload[0].payload.time}</p>
          <p className="font-medium">
            {payload[0].value} 
            {metricType === 'heart_rate' ? ' bpm' : metricType === 'temperature' ? ' °C' : ' steps'}
          </p>
        </div>
      );
    }
    return null;
  };

  // If loading, display loading indicator
  if (isLoading) {
    return (
      <div className="h-full w-full flex items-center justify-center bg-gray-50 rounded-md border border-gray-200">
        <div className="text-center p-4">
          <div className="animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-24 mx-auto mb-2.5"></div>
            <div className="h-2 bg-gray-200 rounded w-32 mx-auto"></div>
          </div>
        </div>
      </div>
    );
  }
  
  // If error, display error message
  if (error) {
    return (
      <div className="h-full w-full flex items-center justify-center bg-red-50 rounded-md border border-red-200">
        <div className="text-center p-4">
          <p className="text-red-500 font-medium">Error loading chart data</p>
          <p className="text-xs text-red-400 mt-1">Please try again later</p>
        </div>
      </div>
    );
  }

  // If no data, display a message
  if (!hasData) {
    return (
      <div className="h-full w-full flex items-center justify-center bg-gray-50 rounded-md border border-gray-200">
        <div className="text-center p-4">
          <p className="text-gray-500 font-medium">No data available</p>
          <p className="text-xs text-gray-400 mt-1">No {metricType.replace('_', ' ')} data found</p>
        </div>
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart
        data={chartData}
        margin={{ top: 10, right: 10, left: 10, bottom: 20 }}
      >
        <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
        <XAxis 
          dataKey="time" 
          tick={{ fontSize: 12 }} 
          tickMargin={8}
        />
        <YAxis 
          tick={{ fontSize: 12 }} 
          tickMargin={8}
          domain={getYAxisDomain()}
        />
        <Tooltip content={<CustomTooltip />} />
        <Line
          type="monotone"
          dataKey="value"
          stroke={getChartColor()}
          strokeWidth={2}
          activeDot={{ r: 6 }}
          dot={{ r: 3 }}
          animationDuration={500}
        />
        {thresholdValue && (
          <ReferenceLine 
            y={thresholdValue} 
            stroke="#ef4444" 
            strokeDasharray="3 3" 
            label={{
              position: 'insideTopLeft',
              value: thresholdLabel || `Threshold: ${thresholdValue}`,
              fill: '#ef4444',
              fontSize: 12
            }}
          />
        )}
      </LineChart>
    </ResponsiveContainer>
  );
};

export default HealthChart;
