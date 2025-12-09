
import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { HealthRiskAssessment } from '@/types/health';

interface RiskTrendChartProps {
  riskData: HealthRiskAssessment[];
}

const riskLevelToNumber = (level: 'low' | 'moderate' | 'high'): number => {
  switch (level) {
    case 'low': return 1;
    case 'moderate': return 2;
    case 'high': return 3;
    default: return 0;
  }
};

const RiskTrendChart: React.FC<RiskTrendChartProps> = ({ riskData }) => {
  // Process data for the chart
  const chartData = riskData
    .slice() // Create a copy to avoid mutating original array
    .sort((a, b) => {
      const dateA = new Date(a.timestamp).getTime();
      const dateB = new Date(b.timestamp).getTime();
      return dateA - dateB;
    })
    .map(assessment => {
      const specificRisks = assessment.specific_risks || {
        arrhythmia: 0,
        fever: 0,
        inactivity: 0
      };
      
      return {
        date: new Date(assessment.timestamp).toLocaleDateString(),
        time: new Date(assessment.timestamp).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit'
        }),
        overallRisk: riskLevelToNumber(assessment.risk_level),
        arrhythmiaRisk: specificRisks.arrhythmia || 0,
        feverRisk: specificRisks.fever || 0,
        inactivityRisk: specificRisks.inactivity || 0
      };
    });

  // Custom tooltip component
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      
      const overallRiskText = (): string => {
        switch (data.overallRisk) {
          case 1: return 'Low';
          case 2: return 'Moderate';
          case 3: return 'High';
          default: return 'Unknown';
        }
      };
      
      return (
        <div className="bg-white p-4 border rounded-md shadow-md">
          <p className="text-sm font-medium mb-2">{`${data.date} ${data.time}`}</p>
          <p className="text-sm">
            <span className="font-medium">Overall Risk:</span> {overallRiskText()}
          </p>
          {payload.map((entry: any, index: number) => (
            <p key={`item-${index}`} className="text-sm" style={{ color: entry.color }}>
              <span className="font-medium">{entry.name}: </span> 
              {entry.name === 'Overall Risk' 
                ? overallRiskText() 
                : `${Math.round(entry.value * 100)}%`}
            </p>
          ))}
        </div>
      );
    }
    
    return null;
  };

  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart
        data={chartData}
        margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
      >
        <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
        <XAxis 
          dataKey="date" 
          tick={{ fontSize: 12 }} 
        />
        <YAxis 
          yAxisId="left" 
          domain={[0, 3]} 
          ticks={[0, 1, 2, 3]} 
          tickFormatter={(value) => {
            switch(value) {
              case 0: return '';
              case 1: return 'Low';
              case 2: return 'Moderate';
              case 3: return 'High';
              default: return '';
            }
          }}
        />
        <YAxis 
          yAxisId="right" 
          orientation="right" 
          domain={[0, 1]} 
          tickFormatter={(value) => `${value * 100}%`} 
        />
        <Tooltip content={<CustomTooltip />} />
        <Legend />
        <Line
          yAxisId="left"
          type="monotone"
          dataKey="overallRisk"
          name="Overall Risk"
          stroke="#8884d8"
          strokeWidth={3}
          activeDot={{ r: 8 }}
        />
        <Line
          yAxisId="right"
          type="monotone"
          dataKey="arrhythmiaRisk"
          name="Heart Rhythm Risk"
          stroke="#ef4444"
          strokeWidth={2}
          dot={{ r: 4 }}
        />
        <Line
          yAxisId="right"
          type="monotone"
          dataKey="feverRisk"
          name="Temperature Risk"
          stroke="#f97316"
          strokeWidth={2}
          dot={{ r: 4 }}
        />
        <Line
          yAxisId="right"
          type="monotone"
          dataKey="inactivityRisk"
          name="Activity Risk"
          stroke="#0ea5e9"
          strokeWidth={2}
          dot={{ r: 4 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
};

export default RiskTrendChart;
