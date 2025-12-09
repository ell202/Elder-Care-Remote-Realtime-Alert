
import { HealthMetric } from '@/types/health';

// Generate mock health data for demo/testing
export function generateMockHealthData(): {
  heartRate: HealthMetric[];
  steps: HealthMetric[];
  temperature: HealthMetric[];
} {
  const now = new Date();
  const heartRateData: HealthMetric[] = [];
  const stepsData: HealthMetric[] = [];
  const temperatureData: HealthMetric[] = [];
  
  // Generate data points over the past hour
  for (let i = 0; i < 12; i++) {
    const timestamp = new Date(now.getTime() - (60 - i * 5) * 60000); // 5-minute intervals

    // Heart rate: 60-140 bpm with occasional spikes
    const baseHeartRate = 75 + Math.sin(i / 2) * 15;
    const randomVariation = Math.random() * 10 - 5;
    const heartRate = Math.floor(baseHeartRate + randomVariation);
    // Add occasional spike for demonstration
    const hasSpike = Math.random() > 0.8;
    const finalHeartRate = hasSpike ? Math.min(140, heartRate + 35) : heartRate;
    
    heartRateData.push({
      type: 'heart_rate',
      value: finalHeartRate,
      timestamp: timestamp.getTime()
    });

    // Steps: 50-250 steps per 5-min interval
    const steps = Math.floor(Math.random() * 200 + 50);
    stepsData.push({
      type: 'steps',
      value: steps,
      timestamp: timestamp.getTime()
    });

    // Temperature: 36.4-37.8°C with slight variations
    const baseTemp = 36.6;
    const tempVariation = Math.random() * 1.2 - 0.2;
    // Add occasional fever for demonstration
    const hasFever = Math.random() > 0.9;
    const finalTemp = hasFever ? 
      Math.min(39.2, baseTemp + tempVariation + 1.5) : 
      Number((baseTemp + tempVariation).toFixed(1));
    
    temperatureData.push({
      type: 'temperature',
      value: finalTemp,
      timestamp: timestamp.getTime()
    });
  }

  return {
    heartRate: heartRateData,
    steps: stepsData,
    temperature: temperatureData
  };
}

// Generate mock risk assessment
export function generateMockRiskAssessment(
  heartRate: number,
  temperature: number,
  steps: number
): {
  risk_level: 'low' | 'moderate' | 'high';
  message: string;
} {
  if (heartRate > 120 && temperature > 38) {
    return {
      risk_level: 'high',
      message: 'High heart rate and fever detected. Please seek medical attention.'
    };
  } else if (heartRate > 120) {
    return {
      risk_level: 'moderate',
      message: 'Elevated heart rate detected. Consider resting.'
    };
  } else if (temperature > 38) {
    return {
      risk_level: 'moderate',
      message: 'Fever detected. Monitor your temperature.'
    };
  } else if (steps < 1000 && new Date().getHours() > 18) {
    return {
      risk_level: 'low',
      message: 'Low activity today. Consider a short walk.'
    };
  } else {
    return {
      risk_level: 'low',
      message: 'All vitals within normal range.'
    };
  }
}
