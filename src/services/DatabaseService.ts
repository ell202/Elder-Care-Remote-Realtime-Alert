
import { HealthMetric } from '@/types/health';

// Simple mock database service using localStorage
export class DatabaseService {
  private static readonly STORE_KEY = 'healthApp_data';
  private static readonly SYNC_KEY = 'healthApp_lastSync';
  private static initialized = false;

  // Initialize the database
  static async initialize(): Promise<void> {
    if (this.initialized) return;
    
    // Check if database exists, if not, create it
    if (!localStorage.getItem(this.STORE_KEY)) {
      localStorage.setItem(this.STORE_KEY, JSON.stringify([]));
    }
    
    this.initialized = true;
  }

  // Save health metrics to the database
  static async saveHealthMetrics(metrics: HealthMetric[]): Promise<void> {
    await this.initialize();
    
    const currentData = await this.getAllHealthMetrics();
    
    // Add unique IDs to new metrics if they don't have one
    const metricsWithIds = metrics.map(metric => {
      if (!metric.id) {
        return {
          ...metric,
          id: Date.now() + Math.floor(Math.random() * 1000)
        };
      }
      return metric;
    });
    
    // Merge with existing data
    const updatedData = [...currentData, ...metricsWithIds];
    
    // Save back to localStorage
    localStorage.setItem(this.STORE_KEY, JSON.stringify(updatedData));
  }

  // Get all health metrics
  static async getAllHealthMetrics(): Promise<HealthMetric[]> {
    await this.initialize();
    const data = localStorage.getItem(this.STORE_KEY);
    return data ? JSON.parse(data) : [];
  }

  // Get health metrics by type
  static async getHealthMetrics(type: 'heart_rate' | 'steps' | 'temperature'): Promise<HealthMetric[]> {
    const allData = await this.getAllHealthMetrics();
    return allData.filter(metric => metric.type === type)
      .sort((a, b) => {
        const timeA = new Date(a.timestamp).getTime();
        const timeB = new Date(b.timestamp).getTime();
        return timeA - timeB;
      });
  }

  // Get health metrics by date range
  static async getHealthMetricsByDateRange(
    type: 'heart_rate' | 'steps' | 'temperature', 
    startDate: Date, 
    endDate: Date
  ): Promise<HealthMetric[]> {
    const metrics = await this.getHealthMetrics(type);
    const startTime = startDate.getTime();
    const endTime = endDate.getTime();
    
    return metrics.filter(metric => {
      const time = new Date(metric.timestamp).getTime();
      return time >= startTime && time <= endTime;
    });
  }

  // Get the last sync time
  static async getLastSyncTime(): Promise<Date | null> {
    await this.initialize();
    const timestamp = localStorage.getItem(this.SYNC_KEY);
    return timestamp ? new Date(parseInt(timestamp)) : null;
  }

  // Update the last sync time
  static async updateLastSyncTime(date: Date): Promise<void> {
    localStorage.setItem(this.SYNC_KEY, date.getTime().toString());
  }

  // Clear all data (for testing)
  static async clearAll(): Promise<void> {
    localStorage.removeItem(this.STORE_KEY);
    localStorage.removeItem(this.SYNC_KEY);
    this.initialized = false;
  }
}
