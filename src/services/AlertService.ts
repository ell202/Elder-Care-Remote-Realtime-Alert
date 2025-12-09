
import { NotificationPreferences, HealthMetric, HealthRiskAssessment } from '@/types/health';
import { toast } from '@/hooks/use-toast';

export class AlertService {
  // Store the user's notification preferences
  private static preferences: NotificationPreferences | null = null;
  
  // Initialize with user preferences
  static setPreferences(prefs: NotificationPreferences): void {
    this.preferences = prefs;
    // Save to localStorage for persistence
    localStorage.setItem('notification_preferences', JSON.stringify(prefs));
  }
  
  // Get current preferences
  static getPreferences(): NotificationPreferences | null {
    // Try to load from localStorage if not set yet
    if (!this.preferences) {
      const storedPrefs = localStorage.getItem('notification_preferences');
      if (storedPrefs) {
        try {
          this.preferences = JSON.parse(storedPrefs);
        } catch (error) {
          console.error('Error parsing stored preferences:', error);
        }
      }
    }
    return this.preferences;
  }
  
  // Check if a metric exceeds thresholds and should trigger an alert
  static shouldAlertForMetric(metric: HealthMetric): boolean {
    const prefs = this.getPreferences();
    if (!prefs) return false;
    
    const { thresholds } = prefs;
    
    switch (metric.type) {
      case 'heart_rate':
        return metric.value > thresholds.heartRate;
      case 'temperature':
        return metric.value > thresholds.temperature;
      default:
        return false;
    }
  }
  
  // Check if a risk assessment should trigger an alert
  static shouldAlertForRisk(assessment: HealthRiskAssessment): boolean {
    const prefs = this.getPreferences();
    if (!prefs) return false;
    
    const { thresholds } = prefs;
    
    switch (assessment.risk_level) {
      case 'high':
        return thresholds.notifyOnHighRisk;
      case 'moderate':
        return thresholds.notifyOnModerateRisk;
      default:
        return false;
    }
  }
  
  // Send an alert through all enabled channels
  static async sendAlert(title: string, message: string, severity: 'info' | 'warning' | 'critical'): Promise<void> {
    const prefs = this.getPreferences();
    if (!prefs) {
      // If no preferences, at least show a toast
      this.showToast(title, message, severity);
      return;
    }
    
    const { channels } = prefs;
    
    // Always show in-app notification
    this.showToast(title, message, severity);
    
    // Send through other channels if enabled
    const promises = [];
    
    if (channels.email.enabled && channels.email.address) {
      promises.push(this.sendEmailAlert(channels.email.address, title, message, severity));
    }
    
    if (channels.sms.enabled && channels.sms.phoneNumber) {
      promises.push(this.sendSmsAlert(channels.sms.phoneNumber, title, message, severity));
    }
    
    if (channels.push.enabled) {
      promises.push(this.sendPushNotification(title, message, severity));
    }
    
    await Promise.allSettled(promises);
  }
  
  // Show toast notification
  private static showToast(title: string, message: string, severity: 'info' | 'warning' | 'critical'): void {
    toast({
      title,
      description: message,
      variant: severity === 'critical' ? 'destructive' : 'default',
    });
  }
  
  // Send email alert
  private static async sendEmailAlert(email: string, title: string, message: string, severity: string): Promise<void> {
    try {
      // This would call your backend API to send an email
      console.log(`Sending email alert to ${email}: ${title}`);
      
      // Simulated API call
      const response = await fetch('http://localhost:5000/api/notify/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, title, message, severity })
      });
      
      if (!response.ok) {
        throw new Error('Failed to send email alert');
      }
    } catch (error) {
      console.error('Error sending email alert:', error);
    }
  }
  
  // Send SMS alert
  private static async sendSmsAlert(phoneNumber: string, title: string, message: string, severity: string): Promise<void> {
    try {
      // This would call your backend API to send an SMS
      console.log(`Sending SMS alert to ${phoneNumber}: ${title}`);
      
      // Simulated API call
      const response = await fetch('http://localhost:5000/api/notify/sms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phoneNumber, title, message, severity })
      });
      
      if (!response.ok) {
        throw new Error('Failed to send SMS alert');
      }
    } catch (error) {
      console.error('Error sending SMS alert:', error);
    }
  }
  
  // Send browser push notification
  private static async sendPushNotification(title: string, message: string, severity: string): Promise<void> {
    try {
      if (!('Notification' in window)) {
        return;
      }
      
      if (Notification.permission !== 'granted') {
        return;
      }
      
      // Create and show notification
      new Notification(title, {
        body: message,
        icon: severity === 'critical' ? '/favicon.ico' : '/favicon.ico'
      });
    } catch (error) {
      console.error('Error sending push notification:', error);
    }
  }
}
