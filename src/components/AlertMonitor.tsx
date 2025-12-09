
import React, { useEffect, useState } from 'react';
import { AlertService } from '@/services/AlertService';
import { MLService } from '@/services/MLService';
import { DatabaseService } from '@/services/DatabaseService';
import { HealthMetric } from '@/types/health';

export const AlertMonitor: React.FC = () => {
  const [lastChecked, setLastChecked] = useState<Date>(new Date());
  
  // Check for new metrics periodically
  useEffect(() => {
    const checkForAlerts = async () => {
      try {
        // If no preferences set, don't check for alerts
        if (!AlertService.getPreferences()) return;
        
        // Get latest metrics
        const heartRate = await DatabaseService.getHealthMetrics('heart_rate');
        const temperature = await DatabaseService.getHealthMetrics('temperature');
        const steps = await DatabaseService.getHealthMetrics('steps');
        
        // Check for new metrics since last check
        const newHeartRateMetrics = heartRate.filter(
          metric => new Date(metric.timestamp) > lastChecked
        );
        const newTempMetrics = temperature.filter(
          metric => new Date(metric.timestamp) > lastChecked
        );
        
        // Check each new metric against thresholds
        for (const metric of [...newHeartRateMetrics, ...newTempMetrics]) {
          if (AlertService.shouldAlertForMetric(metric)) {
            const alertType = metric.type === 'heart_rate' ? 'Heart Rate Alert' : 'Temperature Alert';
            const message = `Your ${metric.type === 'heart_rate' ? 'heart rate' : 'temperature'} is ${metric.value}, which exceeds your set threshold.`;
            await AlertService.sendAlert(alertType, message, 'warning');
          }
        }
        
        // Check for risk level changes
        if (heartRate.length > 0 && temperature.length > 0) {
          const riskAssessment = await MLService.getHealthRiskAssessment(
            heartRate, temperature, steps
          );
          
          if (AlertService.shouldAlertForRisk(riskAssessment)) {
            await AlertService.sendAlert(
              'Health Risk Alert', 
              `Risk level is now ${riskAssessment.risk_level.toUpperCase()}: ${riskAssessment.message}`,
              riskAssessment.risk_level === 'high' ? 'critical' : 'warning'
            );
          }
        }
        
        // Update last check time
        setLastChecked(new Date());
      } catch (error) {
        console.error('Error checking for alerts:', error);
      }
    };
    
    // Check immediately on mount
    checkForAlerts();
    
    // Set up interval to check regularly (every minute)
    const intervalId = setInterval(checkForAlerts, 60000);
    
    return () => clearInterval(intervalId);
  }, [lastChecked]);
  
  // This is a background component, so it doesn't render anything
  return null;
};

export default AlertMonitor;
