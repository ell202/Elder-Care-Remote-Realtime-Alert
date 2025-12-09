
export interface HealthMetric {
  id?: number;
  type: 'heart_rate' | 'steps' | 'temperature';
  value: number;
  timestamp: number | Date;
  source?: string;
  device_id?: string;
}

export interface HealthSummary {
  min?: number;
  max?: number;
  avg?: number;
  total?: number;
}

export interface HealthRiskAssessment {
  risk_level: 'low' | 'moderate' | 'high';
  message: string;
  timestamp: number | Date;
  specific_risks?: {
    arrhythmia?: number;
    fever?: number;
    inactivity?: number;
  };
}

// Device information interfaces
export interface DeviceInfo {
  id?: number;
  device_type: 'mi_band' | 'apple_watch' | 'fitbit' | 'manual' | 'watch' | 'bluetooth_watch';
  model?: string;
  device_id: string;
  last_sync?: string | Date;
  is_active: boolean;
}

// Bluetooth device interfaces
export interface BluetoothDeviceInfo {
  id: string;
  name: string;
  deviceId: string;
  connected: boolean;
  lastConnected?: Date;
  services: string[];
}

export interface BluetoothServiceInfo {
  uuid: string;
  name: string;
  characteristics: string[];
}

// API response types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  source?: string;
}

export interface AuthResponse {
  user: {
    id: number;
    email: string;
    name?: string;
  };
  token?: string;
}

// Patient information interface
export interface Patient {
  id: string;
  name: string;
  age: number;
  gender: string;
  riskLevel: 'low' | 'moderate' | 'high';
  lastUpdated: Date;
  imageUrl?: string;
}

// Notification preferences interface
export interface NotificationPreferences {
  channels: {
    email: {
      enabled: boolean;
      address: string;
    };
    sms: {
      enabled: boolean;
      phoneNumber: string;
    };
    push: {
      enabled: boolean;
    };
  };
  thresholds: {
    heartRate: number;
    temperature: number;
    notifyOnHighRisk: boolean;
    notifyOnModerateRisk: boolean;
  };
}
