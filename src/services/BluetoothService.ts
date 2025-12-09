import { BluetoothDeviceInfo, ApiResponse, HealthMetric, DeviceInfo } from '@/types/health';
import { ConnectionService } from './ConnectionService';

// Service for Web Bluetooth API interactions
export class BluetoothService {
  private static readonly BLUETOOTH_DEVICES_KEY = 'bluetooth_devices';
  private static readonly BLUETOOTH_DATA_CACHE_KEY = 'bluetooth_data_cache';
  
  // GATT Service UUIDs
  private static readonly HEART_RATE_SERVICE = 'heart_rate';
  private static readonly HEALTH_THERMOMETER_SERVICE = 'health_thermometer';
  private static readonly FITNESS_SERVICE = '0x1826'; // Fitness Machine Service
  
  // GATT Characteristic UUIDs
  private static readonly HEART_RATE_MEASUREMENT = '00002a37-0000-1000-8000-00805f9b34fb';
  private static readonly TEMPERATURE_MEASUREMENT = '00002a1c-0000-1000-8000-00805f9b34fb';
  private static readonly STEP_COUNT = '00002a56-0000-1000-8000-00805f9b34fb';
  
  // Check if Web Bluetooth API is supported by the browser
  static isSupported(): boolean {
    // For development purposes, we'll assume Bluetooth is supported
    // This allows us to see the UI even if the browser doesn't actually support Web Bluetooth
    return true;
    
    // The real check (commented out for development)
    // return 'bluetooth' in navigator;
  }
  
  // Get all paired Bluetooth devices from localStorage
  static getPairedDevices(): BluetoothDeviceInfo[] {
    try {
      return JSON.parse(localStorage.getItem(this.BLUETOOTH_DEVICES_KEY) || '[]');
    } catch (error) {
      console.error('Error retrieving paired Bluetooth devices:', error);
      return [];
    }
  }
  
  // Save a Bluetooth device to localStorage
  private static savePairedDevice(device: BluetoothDeviceInfo): void {
    try {
      const devices = this.getPairedDevices();
      
      // Check if device already exists
      const existingDeviceIndex = devices.findIndex(d => d.id === device.id);
      
      if (existingDeviceIndex !== -1) {
        // Update existing device
        devices[existingDeviceIndex] = device;
      } else {
        // Add new device
        devices.push(device);
      }
      
      localStorage.setItem(this.BLUETOOTH_DEVICES_KEY, JSON.stringify(devices));
    } catch (error) {
      console.error('Error saving paired Bluetooth device:', error);
    }
  }
  
  // Remove a Bluetooth device from localStorage
  static removePairedDevice(deviceId: string): void {
    try {
      const devices = this.getPairedDevices();
      const updatedDevices = devices.filter(d => d.id !== deviceId);
      localStorage.setItem(this.BLUETOOTH_DEVICES_KEY, JSON.stringify(updatedDevices));
    } catch (error) {
      console.error('Error removing paired Bluetooth device:', error);
    }
  }
  
  // Request Bluetooth device with health services
  static async requestDevice(): Promise<ApiResponse<BluetoothDeviceInfo>> {
    if (!this.isSupported()) {
      return {
        success: false,
        error: 'Web Bluetooth API is not supported by your browser'
      };
    }
    
    try {
      const device = await navigator.bluetooth.requestDevice({
        filters: [
          { services: ['heart_rate'] },
          { services: ['health_thermometer'] },
          { services: [this.FITNESS_SERVICE] },
          { namePrefix: 'Mi Band' },
          { namePrefix: 'Apple Watch' }
        ],
        optionalServices: [
          'heart_rate',
          'health_thermometer',
          this.FITNESS_SERVICE,
          'battery_service',
          'device_information'
        ]
      });
      
      console.log('Bluetooth device selected:', device);
      
      const deviceInfo: BluetoothDeviceInfo = {
        id: device.id,
        name: device.name || 'Unknown Device',
        deviceId: device.id,
        connected: device.gatt?.connected || false,
        lastConnected: new Date(),
        services: []
      };
      
      this.savePairedDevice(deviceInfo);
      
      return {
        success: true,
        data: deviceInfo
      };
    } catch (error) {
      console.error('Error requesting Bluetooth device:', error);
      
      // Check if user cancelled the request
      if ((error as Error).name === 'NotFoundError') {
        return {
          success: false,
          error: 'No Bluetooth devices found or selection was cancelled'
        };
      }
      
      return {
        success: false,
        error: (error as Error).message || 'Failed to request Bluetooth device'
      };
    }
  }
  
  // Find device info for reconnection (new helper method)
  private static getReconnectionFilters(deviceId: string): RequestDeviceOptions {
    const device = this.getPairedDevices().find(d => d.id === deviceId);
    
    if (!device) {
      throw new Error(`No paired device found with id: ${deviceId}`);
    }
    
    const filters: BluetoothRequestDeviceFilter[] = [];
    
    // Try to reconnect using device name if available
    if (device.name && device.name !== 'Unknown Device') {
      filters.push({ name: device.name });
    }
    
    // Use services as filters if available
    if (device.services && device.services.length > 0) {
      for (const service of device.services) {
        if (service === 'heart_rate' || service === 'health_thermometer' || service === 'fitness') {
          const serviceId = service === 'fitness' ? this.FITNESS_SERVICE : service;
          filters.push({ services: [serviceId] });
        }
      }
    }
    
    // If no specific filters could be created, use generic filters
    if (filters.length === 0) {
      filters.push(
        { services: ['heart_rate'] },
        { services: ['health_thermometer'] },
        { services: [this.FITNESS_SERVICE] }
      );
    }
    
    return {
      filters,
      optionalServices: [
        'heart_rate',
        'health_thermometer',
        this.FITNESS_SERVICE,
        'battery_service',
        'device_information'
      ]
    };
  }
  
  // Connect to a previously paired device
  static async connectToDevice(deviceId: string): Promise<ApiResponse<BluetoothDeviceInfo>> {
    if (!this.isSupported()) {
      return {
        success: false,
        error: 'Web Bluetooth API is not supported by your browser'
      };
    }
    
    try {
      // Get reconnection filters for this specific device
      const reconnectOptions = this.getReconnectionFilters(deviceId);
      
      // Request device with appropriate filters
      const device = await navigator.bluetooth.requestDevice(reconnectOptions);
      
      // Verify if the connected device is the one we want
      if (device.id !== deviceId) {
        console.warn('Connected to a different device than requested, proceeding anyway');
      }
      
      const server = await device.gatt?.connect();
      if (!server) {
        throw new Error('Failed to connect to GATT server');
      }
      
      console.log('Connected to GATT server:', server);
      
      // Get available services
      const services = await this.discoverServices(server);
      
      // Update device info
      const deviceInfo: BluetoothDeviceInfo = {
        id: device.id,
        name: device.name || 'Unknown Device',
        deviceId: device.id,
        connected: device.gatt?.connected || false,
        lastConnected: new Date(),
        services: services
      };
      
      this.savePairedDevice(deviceInfo);
      
      return {
        success: true,
        data: deviceInfo
      };
    } catch (error) {
      console.error('Error connecting to Bluetooth device:', error);
      return {
        success: false,
        error: (error as Error).message || 'Failed to connect to Bluetooth device'
      };
    }
  }
  
  // Discover available services on a connected device
  private static async discoverServices(server: BluetoothRemoteGATTServer): Promise<string[]> {
    const services: string[] = [];
    
    try {
      // Check for heart rate service
      try {
        const heartRateService = await server.getPrimaryService('heart_rate');
        if (heartRateService) {
          services.push('heart_rate');
        }
      } catch (e) {
        console.log('Heart rate service not available');
      }
      
      // Check for health thermometer service
      try {
        const thermometerService = await server.getPrimaryService('health_thermometer');
        if (thermometerService) {
          services.push('health_thermometer');
        }
      } catch (e) {
        console.log('Health thermometer service not available');
      }
      
      // Check for fitness service
      try {
        const fitnessService = await server.getPrimaryService(this.FITNESS_SERVICE);
        if (fitnessService) {
          services.push('fitness');
        }
      } catch (e) {
        console.log('Fitness service not available');
      }
      
    } catch (error) {
      console.error('Error discovering services:', error);
    }
    
    return services;
  }
  
  // Read heart rate data from a connected device
  static async readHeartRate(deviceId: string): Promise<ApiResponse<HealthMetric[]>> {
    if (!this.isSupported()) {
      return {
        success: false,
        error: 'Web Bluetooth API is not supported by your browser'
      };
    }
    
    try {
      // Get reconnection filters for this specific device
      const reconnectOptions = this.getReconnectionFilters(deviceId);
      
      // Request device with appropriate filters
      const device = await navigator.bluetooth.requestDevice(reconnectOptions);
      
      const server = await device.gatt?.connect();
      if (!server) {
        throw new Error('Failed to connect to GATT server');
      }
      
      const service = await server.getPrimaryService('heart_rate');
      const characteristic = await service.getCharacteristic(this.HEART_RATE_MEASUREMENT);
      
      // Read value
      const value = await characteristic.readValue();
      
      // Parse heart rate data
      let heartRate: number;
      
      // Heart Rate Measurement characteristic format (Bluetooth SIG)
      // https://www.bluetooth.com/specifications/gatt/viewer?attributeXmlFile=org.bluetooth.characteristic.heart_rate_measurement.xml
      if (value.getUint8(0) & 0x01) {
        // 16-bit format
        heartRate = value.getUint16(1, true);
      } else {
        // 8-bit format
        heartRate = value.getUint8(1);
      }
      
      const metric: HealthMetric = {
        type: 'heart_rate',
        value: heartRate,
        timestamp: new Date(),
        source: 'bluetooth',
        device_id: deviceId
      };
      
      // Cache the data
      this.cacheMetric(metric);
      
      return {
        success: true,
        data: [metric]
      };
    } catch (error) {
      console.error('Error reading heart rate:', error);
      return {
        success: false,
        error: (error as Error).message || 'Failed to read heart rate data'
      };
    }
  }
  
  // Read temperature data from a connected device
  static async readTemperature(deviceId: string): Promise<ApiResponse<HealthMetric[]>> {
    if (!this.isSupported()) {
      return {
        success: false,
        error: 'Web Bluetooth API is not supported by your browser'
      };
    }
    
    try {
      // Get reconnection filters for this specific device
      const reconnectOptions = this.getReconnectionFilters(deviceId);
      
      // Request device with appropriate filters
      const device = await navigator.bluetooth.requestDevice(reconnectOptions);
      
      const server = await device.gatt?.connect();
      if (!server) {
        throw new Error('Failed to connect to GATT server');
      }
      
      const service = await server.getPrimaryService('health_thermometer');
      const characteristic = await service.getCharacteristic(this.TEMPERATURE_MEASUREMENT);
      
      // Read value
      const value = await characteristic.readValue();
      
      // Parse temperature data (IEEE-11073 float format)
      // https://www.bluetooth.com/specifications/gatt/viewer?attributeXmlFile=org.bluetooth.characteristic.temperature_measurement.xml
      
      // Extract mantissa and exponent
      const tempData = new DataView(value.buffer);
      const mantissa = tempData.getInt32(1, true);
      const exponent = tempData.getInt8(5);
      
      // Calculate temperature in Celsius
      const tempCelsius = mantissa * Math.pow(10, exponent);
      
      const metric: HealthMetric = {
        type: 'temperature',
        value: tempCelsius,
        timestamp: new Date(),
        source: 'bluetooth',
        device_id: deviceId
      };
      
      // Cache the data
      this.cacheMetric(metric);
      
      return {
        success: true,
        data: [metric]
      };
    } catch (error) {
      console.error('Error reading temperature:', error);
      return {
        success: false,
        error: (error as Error).message || 'Failed to read temperature data'
      };
    }
  }
  
  // Read step count data from a connected device
  static async readStepCount(deviceId: string): Promise<ApiResponse<HealthMetric[]>> {
    if (!this.isSupported()) {
      return {
        success: false,
        error: 'Web Bluetooth API is not supported by your browser'
      };
    }
    
    try {
      // Get reconnection filters for this specific device
      const reconnectOptions = this.getReconnectionFilters(deviceId);
      
      // Request device with appropriate filters
      const device = await navigator.bluetooth.requestDevice(reconnectOptions);
      
      const server = await device.gatt?.connect();
      if (!server) {
        throw new Error('Failed to connect to GATT server');
      }
      
      // This may vary by device - using a fitness service to illustrate
      const service = await server.getPrimaryService(this.FITNESS_SERVICE);
      const characteristic = await service.getCharacteristic(this.STEP_COUNT);
      
      // Read value
      const value = await characteristic.readValue();
      
      // Parse step count data - exact format will depend on the device
      const stepCount = value.getUint16(0, true);
      
      const metric: HealthMetric = {
        type: 'steps',
        value: stepCount,
        timestamp: new Date(),
        source: 'bluetooth',
        device_id: deviceId
      };
      
      // Cache the data
      this.cacheMetric(metric);
      
      return {
        success: true,
        data: [metric]
      };
    } catch (error) {
      console.error('Error reading step count:', error);
      return {
        success: false,
        error: (error as Error).message || 'Failed to read step count data'
      };
    }
  }
  
  // Sync all available data from a Bluetooth device
  static async syncData(deviceId: string): Promise<ApiResponse<{ metrics_added: number }>> {
    if (!this.isSupported()) {
      return {
        success: false,
        error: 'Web Bluetooth API is not supported by your browser'
      };
    }
    
    try {
      let metricsAdded = 0;
      const allMetrics: HealthMetric[] = [];
      
      // Get device information
      const device = this.getPairedDevices().find(d => d.id === deviceId);
      
      if (!device) {
        throw new Error('Device not found. Please pair with the device first.');
      }
      
      // Try to read heart rate if service is available
      if (device.services.includes('heart_rate')) {
        const heartRateResponse = await this.readHeartRate(deviceId);
        if (heartRateResponse.success && heartRateResponse.data) {
          allMetrics.push(...heartRateResponse.data);
          metricsAdded += heartRateResponse.data.length;
        }
      }
      
      // Try to read temperature if service is available
      if (device.services.includes('health_thermometer')) {
        const temperatureResponse = await this.readTemperature(deviceId);
        if (temperatureResponse.success && temperatureResponse.data) {
          allMetrics.push(...temperatureResponse.data);
          metricsAdded += temperatureResponse.data.length;
        }
      }
      
      // Try to read steps if service is available
      if (device.services.includes('fitness')) {
        const stepsResponse = await this.readStepCount(deviceId);
        if (stepsResponse.success && stepsResponse.data) {
          allMetrics.push(...stepsResponse.data);
          metricsAdded += stepsResponse.data.length;
        }
      }
      
      // Check if backend is available
      const isBackendConnected = await ConnectionService.getConnectionStatus();
      
      if (isBackendConnected) {
        // If connected to backend, send data to server
        try {
          await fetch('http://localhost:5000/api/metrics/batch', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${localStorage.getItem('healthApp_auth') || ''}`
            },
            body: JSON.stringify({ metrics: allMetrics })
          });
        } catch (error) {
          console.error('Failed to send metrics to backend:', error);
          // Continue even if sending to backend fails, as we've cached the data
        }
      }
      
      // Update device last sync time
      const updatedDevices = this.getPairedDevices().map(d => {
        if (d.id === deviceId) {
          return { ...d, lastConnected: new Date() };
        }
        return d;
      });
      
      localStorage.setItem(this.BLUETOOTH_DEVICES_KEY, JSON.stringify(updatedDevices));
      
      return {
        success: true,
        data: { metrics_added: metricsAdded },
        source: isBackendConnected ? 'server' : 'local'
      };
    } catch (error) {
      console.error('Error syncing device data:', error);
      return {
        success: false,
        error: (error as Error).message || 'Failed to sync device data'
      };
    }
  }
  
  // Cache a metric for offline use
  private static cacheMetric(metric: HealthMetric): void {
    try {
      const cacheKey = `${this.BLUETOOTH_DATA_CACHE_KEY}_${metric.type}`;
      const cachedMetrics: HealthMetric[] = JSON.parse(localStorage.getItem(cacheKey) || '[]');
      
      // Add the new metric
      cachedMetrics.push(metric);
      
      // Keep only the most recent 100 metrics to avoid excessive storage usage
      const recentMetrics = cachedMetrics.slice(-100);
      
      localStorage.setItem(cacheKey, JSON.stringify(recentMetrics));
    } catch (error) {
      console.error('Error caching metric:', error);
    }
  }
  
  // Get cached metrics by type
  static getCachedMetrics(type: 'heart_rate' | 'steps' | 'temperature'): HealthMetric[] {
    try {
      const cacheKey = `${this.BLUETOOTH_DATA_CACHE_KEY}_${type}`;
      return JSON.parse(localStorage.getItem(cacheKey) || '[]');
    } catch (error) {
      console.error('Error retrieving cached metrics:', error);
      return [];
    }
  }
  
  // Register a Bluetooth device in the system
  static async registerDevice(device: BluetoothDeviceInfo): Promise<ApiResponse<DeviceInfo>> {
    // Create a system DeviceInfo object from the Bluetooth device
    const deviceInfo: DeviceInfo = {
      device_type: 'bluetooth_watch',
      model: device.name,
      device_id: device.id,
      last_sync: device.lastConnected,
      is_active: device.connected
    };
    
    // Check if backend is available
    const isBackendConnected = await ConnectionService.getConnectionStatus();
    
    if (isBackendConnected) {
      try {
        // Register device with backend
        const response = await fetch('http://localhost:5000/api/devices/register', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('healthApp_auth') || ''}`
          },
          body: JSON.stringify(deviceInfo)
        });
        
        if (!response.ok) {
          throw new Error('Failed to register device with backend');
        }
        
        const data = await response.json();
        return {
          success: true,
          data: data.device
        };
      } catch (error) {
        console.error('Error registering device with backend:', error);
        // Fall back to local registration
        return this.registerDeviceLocally(deviceInfo);
      }
    } else {
      // Register device locally
      return this.registerDeviceLocally(deviceInfo);
    }
  }
  
  // Register a device locally when backend is unavailable
  private static registerDeviceLocally(deviceInfo: DeviceInfo): ApiResponse<DeviceInfo> {
    try {
      // Add an ID if not present
      if (!deviceInfo.id) {
        deviceInfo.id = Date.now();
      }
      
      // Store in local storage
      const existingDevices = JSON.parse(localStorage.getItem('local_devices') || '[]');
      existingDevices.push(deviceInfo);
      localStorage.setItem('local_devices', JSON.stringify(existingDevices));
      
      return {
        success: true,
        data: deviceInfo,
        source: 'local'
      };
    } catch (error) {
      console.error('Error registering device locally:', error);
      return {
        success: false,
        error: 'Failed to register device locally'
      };
    }
  }
}
