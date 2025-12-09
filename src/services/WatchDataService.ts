
import { DeviceInfo, ApiResponse, HealthMetric } from '@/types/health';
import { ConnectionService } from './ConnectionService';

// Service for interacting with the hcgateway API
export class WatchDataService {
  private static readonly API_URL = 'https://hcgateway.shuchir.dev';
  private static readonly CACHE_KEY = 'watch_data_cache';
  
  // Get auth headers for Watch API
  private static getAuthHeaders(apiKey?: string): Record<string, string> {
    // Use provided API key or try to get from localStorage
    const key = apiKey || localStorage.getItem('watch_api_key');
    return key ? { 'Authorization': `Bearer ${key}` } : {};
  }
  
  // Test connection to the Watch API
  static async testConnection(apiKey: string): Promise<ApiResponse<boolean>> {
    try {
      const response = await fetch(`${this.API_URL}/status`, {
        method: 'GET',
        headers: {
          ...this.getAuthHeaders(apiKey)
        },
        // Short timeout to quickly determine if API is available
        signal: AbortSignal.timeout(5000)
      });
      
      if (!response.ok) {
        return {
          success: false,
          error: 'Connection to Watch API failed. Check your API key.'
        };
      }
      
      return {
        success: true,
        data: true
      };
    } catch (error) {
      console.error('Watch API connection test failed:', error);
      return {
        success: false,
        error: 'Could not connect to Watch API. Please check your network connection.'
      };
    }
  }
  
  // Register a new Watch device
  static async registerDevice(deviceData: {
    device_type: 'watch';
    model?: string;
    device_id: string;
    api_key: string;
  }): Promise<ApiResponse<DeviceInfo>> {
    // First test connection with the provided API key
    const connectionTest = await this.testConnection(deviceData.api_key);
    if (!connectionTest.success) {
      return {
        success: false,
        error: connectionTest.error || 'Connection to Watch API failed'
      };
    }
    
    // If we're connected to backend, use that to register the device
    const isBackendConnected = await ConnectionService.getConnectionStatus();
    if (isBackendConnected) {
      try {
        const response = await fetch('http://localhost:5000/api/devices/register', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('healthApp_auth') || ''}`
          },
          body: JSON.stringify({
            device_type: deviceData.device_type,
            model: deviceData.model || 'Generic Watch',
            device_id: deviceData.device_id,
            auth_token: deviceData.api_key // Store API key as auth token
          })
        });
        
        if (!response.ok) {
          const error = await response.json();
          return {
            success: false,
            error: error.error || 'Failed to register watch device'
          };
        }
        
        const data = await response.json();
        
        // Store API key in localStorage for future use
        localStorage.setItem('watch_api_key', deviceData.api_key);
        
        return {
          success: true,
          data: data.device
        };
      } catch (error) {
        console.error('Error registering watch device:', error);
        return this.registerDeviceLocally(deviceData);
      }
    } else {
      // Register locally if backend is unavailable
      return this.registerDeviceLocally(deviceData);
    }
  }
  
  // Register device locally when backend is unavailable
  private static registerDeviceLocally(deviceData: {
    device_type: 'watch';
    model?: string;
    device_id: string;
    api_key: string;
  }): Promise<ApiResponse<DeviceInfo>> {
    return new Promise((resolve) => {
      // Store API key in localStorage
      localStorage.setItem('watch_api_key', deviceData.api_key);
      
      // Create a device object
      const device: DeviceInfo = {
        id: Date.now(), // Generate a temporary ID
        device_type: 'watch',
        model: deviceData.model || 'Generic Watch',
        device_id: deviceData.device_id,
        is_active: true,
        last_sync: new Date()
      };
      
      // Store in local storage
      const existingDevices = JSON.parse(localStorage.getItem('local_devices') || '[]');
      existingDevices.push(device);
      localStorage.setItem('local_devices', JSON.stringify(existingDevices));
      
      resolve({
        success: true,
        data: device,
        source: 'local'
      });
    });
  }
  
  // Get health data from the watch API
  static async getWatchData(
    type: 'heart_rate' | 'steps' | 'temperature',
    startDate?: Date,
    endDate?: Date
  ): Promise<ApiResponse<HealthMetric[]>> {
    try {
      const apiKey = localStorage.getItem('watch_api_key');
      if (!apiKey) {
        return {
          success: false,
          error: 'No API key found. Please register a watch device first.'
        };
      }
      
      // Default to last 7 days if no dates provided
      const end = endDate || new Date();
      const start = startDate || new Date(end.getTime() - 7 * 24 * 60 * 60 * 1000);
      
      // Format dates for the API
      const startStr = start.toISOString().split('T')[0];
      const endStr = end.toISOString().split('T')[0];
      
      // Endpoint mapping
      const endpoints: Record<string, string> = {
        'heart_rate': '/health/heart-rate',
        'steps': '/health/steps',
        'temperature': '/health/temperature'
      };
      
      // Get data from API
      const response = await fetch(
        `${this.API_URL}${endpoints[type]}?from=${startStr}&to=${endStr}`, 
        {
          headers: this.getAuthHeaders()
        }
      );
      
      if (!response.ok) {
        return {
          success: false,
          error: `Failed to fetch ${type} data from Watch API`
        };
      }
      
      const data = await response.json();
      
      // Transform API data to our health metric format
      const metrics: HealthMetric[] = data.map((item: any) => ({
        type,
        value: item.value,
        timestamp: new Date(item.timestamp),
        source: 'watch',
        device_id: item.device_id || 'watch_device'
      }));
      
      // Cache the data for offline use
      this.cacheData(type, metrics);
      
      return {
        success: true,
        data: metrics
      };
    } catch (error) {
      console.error(`Error fetching ${type} data from Watch API:`, error);
      
      // Try to get cached data
      return this.getCachedData(type);
    }
  }
  
  // Cache health data for offline use
  private static cacheData(type: string, data: HealthMetric[]): void {
    try {
      const cacheKey = `${this.CACHE_KEY}_${type}`;
      const existingCache = JSON.parse(localStorage.getItem(cacheKey) || '[]');
      
      // Merge new data with existing cached data
      const merged = [...existingCache, ...data];
      
      // Remove duplicates (based on timestamp)
      const uniqueData = merged.filter((item, index, self) =>
        index === self.findIndex(t => 
          new Date(t.timestamp).getTime() === new Date(item.timestamp).getTime()
        )
      );
      
      localStorage.setItem(cacheKey, JSON.stringify(uniqueData));
    } catch (error) {
      console.error('Error caching watch data:', error);
    }
  }
  
  // Get cached health data
  private static getCachedData(type: string): ApiResponse<HealthMetric[]> {
    try {
      const cacheKey = `${this.CACHE_KEY}_${type}`;
      const cachedData = JSON.parse(localStorage.getItem(cacheKey) || '[]');
      
      if (cachedData.length === 0) {
        return {
          success: false,
          error: `No cached ${type} data available`
        };
      }
      
      return {
        success: true,
        data: cachedData,
        source: 'cache',
        error: 'Using cached data (Watch API unavailable)'
      };
    } catch (error) {
      console.error('Error retrieving cached watch data:', error);
      return {
        success: false,
        error: 'Error retrieving cached data'
      };
    }
  }
  
  // Sync watch data to our backend
  static async syncWatchData(deviceId: number): Promise<ApiResponse<{ metrics_added: number }>> {
    try {
      // Get all types of health data
      const types: Array<'heart_rate' | 'steps' | 'temperature'> = [
        'heart_rate', 'steps', 'temperature'
      ];
      
      let totalMetricsAdded = 0;
      const allMetrics: HealthMetric[] = [];
      
      // Fetch data for each type
      for (const type of types) {
        const response = await this.getWatchData(type);
        
        if (response.success && response.data) {
          allMetrics.push(...response.data);
          totalMetricsAdded += response.data.length;
        }
      }
      
      // Check backend connection
      const isConnected = await ConnectionService.getConnectionStatus();
      
      if (isConnected) {
        // Send data to backend if connected
        const response = await fetch(`http://localhost:5000/api/metrics/batch`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('healthApp_auth') || ''}`
          },
          body: JSON.stringify({ metrics: allMetrics })
        });
        
        if (!response.ok) {
          // Fall back to local storage
          const localResponse = await this.syncWatchDataLocally(allMetrics, deviceId);
          return localResponse;
        }
        
        // Update last sync time
        await this.updateLastSync(deviceId);
        
        return {
          success: true,
          data: {
            metrics_added: totalMetricsAdded
          }
        };
      } else {
        // Sync locally if backend is unavailable
        return await this.syncWatchDataLocally(allMetrics, deviceId);
      }
    } catch (error) {
      console.error('Error syncing watch data:', error);
      return {
        success: false,
        error: 'Failed to sync watch data'
      };
    }
  }
  
  // Sync watch data locally when backend is unavailable
  private static async syncWatchDataLocally(metrics: HealthMetric[], deviceId: number): Promise<ApiResponse<{ metrics_added: number }>> {
    try {
      // Store metrics in local storage
      const localMetrics = JSON.parse(localStorage.getItem('local_metrics') || '[]');
      localMetrics.push(...metrics);
      localStorage.setItem('local_metrics', JSON.stringify(localMetrics));
      
      // Update last sync time for device
      await this.updateLastSync(deviceId);
      
      return {
        success: true,
        data: {
          metrics_added: metrics.length
        },
        source: 'local',
        error: 'Saved to local storage (backend unavailable)'
      };
    } catch (error) {
      console.error('Error syncing watch data locally:', error);
      return {
        success: false,
        error: 'Failed to sync watch data locally'
      };
    }
  }
  
  // Update last sync time for a device
  private static async updateLastSync(deviceId: number): Promise<void> {
    const isConnected = await ConnectionService.getConnectionStatus();
    const now = new Date().toISOString();
    
    if (isConnected) {
      try {
        await fetch(`http://localhost:5000/api/devices/${deviceId}/last-sync`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('healthApp_auth') || ''}`
          },
          body: JSON.stringify({ last_sync: now })
        });
      } catch (error) {
        console.error('Error updating last sync time on backend:', error);
        this.updateLastSyncLocally(deviceId, now);
      }
    } else {
      this.updateLastSyncLocally(deviceId, now);
    }
  }
  
  // Update last sync time locally
  private static updateLastSyncLocally(deviceId: number, timestamp: string): void {
    try {
      const devices = JSON.parse(localStorage.getItem('local_devices') || '[]');
      const updatedDevices = devices.map((device: DeviceInfo) => {
        if (device.id === deviceId) {
          return { ...device, last_sync: timestamp };
        }
        return device;
      });
      
      localStorage.setItem('local_devices', JSON.stringify(updatedDevices));
    } catch (error) {
      console.error('Error updating last sync time locally:', error);
    }
  }
}
