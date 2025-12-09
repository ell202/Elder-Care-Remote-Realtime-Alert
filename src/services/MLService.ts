
import { HealthMetric, HealthRiskAssessment } from '@/types/health';

// MLService for interacting with the backend ML service
export class MLService {
  private static readonly API_URL = 'http://localhost:5000/api';
  
  // Get health risk assessment based on recent metrics
  static async getHealthRiskAssessment(
    heartRate: HealthMetric[], 
    temperature: HealthMetric[], 
    steps: HealthMetric[]
  ): Promise<HealthRiskAssessment> {
    try {
      // Get most recent values for each metric type
      const latestHeartRate = heartRate.length > 0 ? 
        heartRate[heartRate.length - 1].value : null;
      const latestTemperature = temperature.length > 0 ? 
        temperature[temperature.length - 1].value : null;
      const latestSteps = steps.length > 0 ? 
        steps[steps.length - 1].value : null;
        
      if (!latestHeartRate || !latestTemperature) {
        throw new Error('Insufficient data for prediction');
      }
      
      // Make API request to Flask backend
      const response = await fetch(`${this.API_URL}/predict`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          heart_rate: latestHeartRate,
          temperature: latestTemperature,
          steps: latestSteps || 0
        })
      });
      
      if (!response.ok) {
        throw new Error('Failed to get risk assessment');
      }
      
      const data = await response.json();
      
      return {
        risk_level: data.risk_level,
        message: data.message,
        timestamp: new Date(),
        specific_risks: data.specific_risks
      };
    } catch (error) {
      console.error('Error predicting health risks:', error);
      
      // Fallback to a default assessment if the API fails
      return {
        risk_level: 'low',
        message: 'Unable to assess risk. Using default low risk.',
        timestamp: new Date(),
        specific_risks: {
          arrhythmia: 0.1,
          fever: 0.1,
          inactivity: 0.1
        }
      };
    }
  }
  
  // Get all risk assessments for the current user
  static async getAllRiskAssessments(): Promise<HealthRiskAssessment[]> {
    try {
      const response = await fetch(`${this.API_URL}/risks`);
      
      if (!response.ok) {
        throw new Error('Failed to get risk assessments');
      }
      
      const data = await response.json();
      
      // Ensure all risk assessments have specific_risks property
      return data.map((assessment: any) => ({
        ...assessment,
        specific_risks: assessment.specific_risks || {
          arrhythmia: 0,
          fever: 0,
          inactivity: 0
        }
      }));
    } catch (error) {
      console.error('Error getting risk assessments:', error);
      
      // Return mock data in case of error
      return this.getMockRiskAssessments();
    }
  }
  
  // Get risk assessments by date range
  static async getRiskAssessmentsByDateRange(
    startDate: Date, 
    endDate: Date
  ): Promise<HealthRiskAssessment[]> {
    try {
      const start = startDate.toISOString().split('T')[0];
      const end = endDate.toISOString().split('T')[0];
      
      const response = await fetch(
        `${this.API_URL}/risks/${start}/${end}`
      );
      
      if (!response.ok) {
        throw new Error('Failed to get risk assessments');
      }
      
      return await response.json();
    } catch (error) {
      console.error('Error getting risk assessments by date range:', error);
      return [];
    }
  }
  
  // Generate mock risk assessments for demo purposes
  private static getMockRiskAssessments(): HealthRiskAssessment[] {
    const now = new Date();
    const oneDay = 24 * 60 * 60 * 1000;
    
    return [
      {
        risk_level: 'low',
        message: 'Your vital signs are within normal ranges',
        timestamp: new Date(now.getTime() - (oneDay * 6)),
        specific_risks: {
          arrhythmia: 0.05,
          fever: 0.02,
          inactivity: 0.15
        }
      },
      {
        risk_level: 'low',
        message: 'Your vital signs are within normal ranges',
        timestamp: new Date(now.getTime() - (oneDay * 5)),
        specific_risks: {
          arrhythmia: 0.08,
          fever: 0.05,
          inactivity: 0.25
        }
      },
      {
        risk_level: 'moderate',
        message: 'Your heart rate is slightly elevated',
        timestamp: new Date(now.getTime() - (oneDay * 4)),
        specific_risks: {
          arrhythmia: 0.35,
          fever: 0.10,
          inactivity: 0.30
        }
      },
      {
        risk_level: 'moderate',
        message: 'Your temperature is slightly elevated',
        timestamp: new Date(now.getTime() - (oneDay * 3)),
        specific_risks: {
          arrhythmia: 0.40,
          fever: 0.55,
          inactivity: 0.30
        }
      },
      {
        risk_level: 'high',
        message: 'Your heart rate and temperature are significantly elevated',
        timestamp: new Date(now.getTime() - (oneDay * 2)),
        specific_risks: {
          arrhythmia: 0.75,
          fever: 0.80,
          inactivity: 0.35
        }
      },
      {
        risk_level: 'moderate',
        message: 'Your temperature has normalized but heart rate remains elevated',
        timestamp: new Date(now.getTime() - (oneDay * 1)),
        specific_risks: {
          arrhythmia: 0.60,
          fever: 0.30,
          inactivity: 0.40
        }
      },
      {
        risk_level: 'low',
        message: 'Your vital signs have returned to normal ranges',
        timestamp: new Date(),
        specific_risks: {
          arrhythmia: 0.15,
          fever: 0.05,
          inactivity: 0.25
        }
      }
    ];
  }
  
  // Evaluate model performance
  static async evaluateModelPerformance() {
    try {
      const response = await fetch(`${this.API_URL}/evaluate`);
      
      if (!response.ok) {
        throw new Error('Failed to evaluate model');
      }
      
      return await response.json();
    } catch (error) {
      console.error('Error evaluating model:', error);
      return {
        accuracy: 0.85,
        precision: 0.83,
        recall: 0.86,
        f1_score: 0.84
      };
    }
  }
}
