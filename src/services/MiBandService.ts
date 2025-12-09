
import { DeviceInfo, ApiResponse } from '@/types/health';
import { WatchDataService } from './WatchDataService';

// Service for managing Mi Band and Watch devices
export class MiBandService {
  private static readonly API_URL = 'http://localhost:5000/api/devices';

  // Get auth headers
  private static getAuthHeaders(): Record<string, string> {
    const token = localStorage.getItem('healthApp_auth');
    return token ? { 'Authorization': `Bearer ${token}` } : {};
  }

  // Register a new device (Mi Band or Watch)
  static async registerDevice(deviceData: {
    device_type: 'mi_band' | 'watch';
    model?: string;
    device_id: string;
    auth_token?: string;
    api_key?: string;
  }): Promise<ApiResponse<DeviceInfo>> {
    // If it's a watch device, use the WatchDataService
    if (deviceData.device_type === 'watch' && deviceData.api_key) {
      return WatchDataService.registerDevice({
        device_type: 'watch',
        model: deviceData.model,
        device_id: deviceData.device_id,
        api_key: deviceData.api_key
      });
    }
    
    // For Mi Band devices, use the original implementation
    try {
      const response = await fetch(`${this.API_URL}/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...this.getAuthHeaders()
        },
        body: JSON.stringify(deviceData)
      });

      if (!response.ok) {
        const error = await response.json();
        return {
          success: false,
          error: error.error || 'Failed to register device'
        };
      }

      const data = await response.json();
      return {
        success: true,
        data: data.device
      };
    } catch (error) {
      console.error('Error registering device:', error);
      return {
        success: false,
        error: 'Network error registering device'
      };
    }
  }

  // Get all registered devices
  static async getUserDevices(): Promise<ApiResponse<DeviceInfo[]>> {
    try {
      const response = await fetch(this.API_URL, {
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        const error = await response.json();
        return {
          success: false,
          error: error.error || 'Failed to get devices'
        };
      }

      const data = await response.json();
      return {
        success: true,
        data
      };
    } catch (error) {
      console.error('Error getting devices:', error);
      return {
        success: false,
        error: 'Network error getting devices'
      };
    }
  }

  // Remove a device
  static async removeDevice(deviceId: number): Promise<ApiResponse<null>> {
    try {
      const response = await fetch(`${this.API_URL}/${deviceId}`, {
        method: 'DELETE',
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        const error = await response.json();
        return {
          success: false,
          error: error.error || 'Failed to remove device'
        };
      }

      return { success: true };
    } catch (error) {
      console.error('Error removing device:', error);
      return {
        success: false,
        error: 'Network error removing device'
      };
    }
  }

  // Sync data from a device
  static async syncDeviceData(deviceId: number, days: number = 1): Promise<ApiResponse<{ metrics_added: number }>> {
    // Get device details
    const devicesResponse = await this.getUserDevices();
    const device = devicesResponse.data?.find(d => d.id === deviceId);
    
    // If it's a watch device, use the WatchDataService
    if (device && device.device_type === 'watch') {
      return WatchDataService.syncWatchData(deviceId);
    }
    
    // For Mi Band devices, use the original implementation
    try {
      const response = await fetch(`${this.API_URL}/sync/${deviceId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...this.getAuthHeaders()
        },
        body: JSON.stringify({ days })
      });

      if (!response.ok) {
        const error = await response.json();
        return {
          success: false,
          error: error.error || 'Failed to sync device data'
        };
      }

      const data = await response.json();
      return {
        success: true,
        data: {
          metrics_added: data.metrics_added
        }
      };
    } catch (error) {
      console.error('Error syncing device data:', error);
      return {
        success: false,
        error: 'Network error syncing device data'
      };
    }
  }

  // Generate a simple device name from device data
  static getDeviceName(device: DeviceInfo): string {
    if (device.model) {
      return `${device.device_type.replace('_', ' ')} ${device.model}`;
    }
    return `${device.device_type.replace('_', ' ')} (${device.device_id.substring(0, 8)}...)`;
  }
}
