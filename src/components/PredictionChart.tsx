
import React, { useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine } from 'recharts';
import { HealthMetric } from '@/types/health';

interface PredictionChartProps {
  heartRateData: HealthMetric[];
  temperatureData: HealthMetric[];
  stepsData: HealthMetric[];
}

// Simple linear regression function to predict future values
const linearRegression = (data: {x: number, y: number}[]): {slope: number, intercept: number} => {
  if (data.length < 2) return { slope: 0, intercept: 0 };
  
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;
  const n = data.length;
  
  for (let i = 0; i < n; i++) {
    sumX += data[i].x;
    sumY += data[i].y;
    sumXY += data[i].x * data[i].y;
    sumXX += data[i].x * data[i].x;
  }
  
  const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
  const intercept = (sumY - slope * sumX) / n;
  
  return { slope, intercept };
};

const PredictionChart: React.FC<PredictionChartProps> = ({ 
  heartRateData, 
  temperatureData,
  stepsData 
}) => {
  // Process historical data for the chart
  const chartData = useMemo(() => {
    // Get the most recent timestamp for reference
    const timestamps = [
      ...heartRateData.map(d => new Date(d.timestamp).getTime()),
      ...temperatureData.map(d => new Date(d.timestamp).getTime()),
      ...stepsData.map(d => new Date(d.timestamp).getTime())
    ].sort();
    
    if (timestamps.length === 0) return [];
    
    // Get earliest and latest timestamps
    const earliestTimestamp = timestamps[0];
    const latestTimestamp = timestamps[timestamps.length - 1];
    
    // Map data to chart format
    const processedData: any[] = [];
    
    // Process historical data
    const timeWindowMs = latestTimestamp - earliestTimestamp;
    const timeStep = timeWindowMs / 10; // Divide into 10 segments for smooth visualization
    
    // Create time buckets for smoothing
    for (let i = 0; i < 10; i++) {
      const bucketStart = earliestTimestamp + i * timeStep;
      const bucketEnd = earliestTimestamp + (i + 1) * timeStep;
      const bucketMiddle = bucketStart + (timeStep / 2);
      
      // Find heart rate data points in this time bucket
      const hrInBucket = heartRateData.filter(d => {
        const timestamp = new Date(d.timestamp).getTime();
        return timestamp >= bucketStart && timestamp < bucketEnd;
      });
      
      // Find temperature data points in this time bucket
      const tempInBucket = temperatureData.filter(d => {
        const timestamp = new Date(d.timestamp).getTime();
        return timestamp >= bucketStart && timestamp < bucketEnd;
      });
      
      // Find steps data points in this time bucket
      const stepsInBucket = stepsData.filter(d => {
        const timestamp = new Date(d.timestamp).getTime();
        return timestamp >= bucketStart && timestamp < bucketEnd;
      });
      
      // Calculate averages if data exists in bucket
      const avgHeartRate = hrInBucket.length > 0 
        ? hrInBucket.reduce((sum, d) => sum + d.value, 0) / hrInBucket.length 
        : null;
        
      const avgTemperature = tempInBucket.length > 0 
        ? tempInBucket.reduce((sum, d) => sum + d.value, 0) / tempInBucket.length 
        : null;
        
      const avgSteps = stepsInBucket.length > 0 
        ? stepsInBucket.reduce((sum, d) => sum + d.value, 0) / stepsInBucket.length 
        : null;
      
      // Add data point
      processedData.push({
        time: new Date(bucketMiddle).toLocaleDateString(),
        timestamp: bucketMiddle,
        type: 'historical',
        heartRate: avgHeartRate,
        temperature: avgTemperature,
        steps: avgSteps
      });
    }
    
    // Prepare data for regression
    const hrRegData = processedData
      .filter(d => d.heartRate !== null)
      .map((d, i) => ({ x: i, y: d.heartRate }));
      
    const tempRegData = processedData
      .filter(d => d.temperature !== null)
      .map((d, i) => ({ x: i, y: d.temperature }));
      
    const stepsRegData = processedData
      .filter(d => d.steps !== null)
      .map((d, i) => ({ x: i, y: d.steps }));
    
    // Calculate regressions
    const hrRegression = linearRegression(hrRegData);
    const tempRegression = linearRegression(tempRegData);
    const stepsRegression = linearRegression(stepsRegData);
    
    // Add future predictions
    for (let i = 1; i <= 5; i++) {
      const futureBucketMiddle = latestTimestamp + i * timeStep;
      const dataIndex = processedData.length - 1 + i;
      
      // Predict values using linear regression
      const predictedHeartRate = hrRegression.intercept + hrRegression.slope * dataIndex;
      const predictedTemperature = tempRegression.intercept + tempRegression.slope * dataIndex;
      const predictedSteps = stepsRegression.intercept + stepsRegression.slope * dataIndex;
      
      processedData.push({
        time: new Date(futureBucketMiddle).toLocaleDateString(),
        timestamp: futureBucketMiddle,
        type: 'predicted',
        heartRate: predictedHeartRate,
        temperature: predictedTemperature,
        steps: predictedSteps,
        isPrediction: true
      });
    }
    
    return processedData;
  }, [heartRateData, temperatureData, stepsData]);

  // Custom tooltip
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const isPrediction = payload[0].payload.isPrediction;
      
      return (
        <div className="bg-white p-3 border rounded shadow-md">
          <p className="text-sm font-bold mb-1">{label}</p>
          <p className="text-xs text-gray-500 mb-2">
            {isPrediction ? "Predicted Data" : "Historical Data"}
          </p>
          {payload.map((entry: any, index: number) => (
            entry.value !== null && (
              <p key={`item-${index}`} className="text-sm" style={{ color: entry.color }}>
                <span className="font-medium">{entry.name}: </span> 
                {entry.name === 'Temperature' ? `${entry.value.toFixed(1)} °C` : 
                 entry.name === 'Heart Rate' ? `${Math.round(entry.value)} bpm` : 
                 `${Math.round(entry.value)} steps`}
              </p>
            )
          ))}
        </div>
      );
    }
    
    return null;
  };

  // Reference values for health metrics
  const hrHighRef = 100;  // bpm
  const tempHighRef = 37.5; // °C

  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart
        data={chartData}
        margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
      >
        <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
        <XAxis 
          dataKey="time" 
          tick={{ fontSize: 12 }} 
        />
        <YAxis 
          yAxisId="hr" 
          domain={['auto', 'auto']}
          orientation="left"
          tickFormatter={(value) => `${value} bpm`}
        />
        <YAxis 
          yAxisId="temp" 
          orientation="right" 
          domain={[35, 40]}
          tickFormatter={(value) => `${value} °C`}
        />
        <YAxis 
          yAxisId="steps" 
          orientation="right" 
          domain={[0, 'auto']}
          tickFormatter={(value) => `${Math.round(value)}`}
          hide={true}
        />
        
        {/* Reference lines */}
        <ReferenceLine 
          y={hrHighRef} 
          yAxisId="hr" 
          stroke="#ef4444" 
          strokeDasharray="3 3" 
          label={{ value: "High HR", position: "insideTopLeft", fill: "#ef4444" }}
        />
        <ReferenceLine 
          y={tempHighRef} 
          yAxisId="temp" 
          stroke="#f97316" 
          strokeDasharray="3 3" 
          label={{ value: "Fever", position: "insideTopRight", fill: "#f97316" }}
        />
        
        <Tooltip content={<CustomTooltip />} />
        <Legend />
        
        {/* Historical data with solid lines */}
        <Line
          yAxisId="hr"
          name="Heart Rate"
          type="monotone"
          dataKey="heartRate"
          stroke="#ef4444"
          strokeWidth={2}
          dot={{ r: 3 }}
          activeDot={{ r: 6 }}
          connectNulls={true}
        />
        <Line
          yAxisId="temp"
          name="Temperature"
          type="monotone"
          dataKey="temperature"
          stroke="#f97316"
          strokeWidth={2}
          dot={{ r: 3 }}
          activeDot={{ r: 6 }}
          connectNulls={true}
        />
        <Line
          yAxisId="steps"
          name="Steps"
          type="monotone"
          dataKey="steps"
          stroke="#0ea5e9"
          strokeWidth={2}
          dot={{ r: 3 }}
          activeDot={{ r: 6 }}
          connectNulls={true}
        />
      </LineChart>
    </ResponsiveContainer>
  );
};

export default PredictionChart;
