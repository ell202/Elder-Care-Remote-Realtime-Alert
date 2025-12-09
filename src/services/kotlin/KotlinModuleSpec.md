
# Kotlin Module Specification for Watch Integration

## Overview
This document outlines the design and implementation plan for a Kotlin module that handles real-time data communication between smartwatches and our health application. The module will run as a native Android application that can communicate with our web frontend and backend services.

## Module Structure

### Core Components

1. **DeviceManager**
   - Handles device discovery, pairing, and connection management
   - Supports multiple watch types (Mi Band, generic BLE watches)
   - Maintains connection state and automatic reconnection

2. **DataCollector**
   - Processes sensor data in real-time
   - Implements watch-specific data parsing
   - Extracts health metrics (heart rate, temperature, steps)

3. **StorageManager**
   - Caches data locally when offline
   - Implements data compression for efficient storage
   - Handles data retention policies

4. **SyncEngine**
   - Communicates with backend via REST API
   - Implements WebSocket connections for real-time data streaming
   - Handles authentication and secure data transfer

## Integration Points

### Backend Integration
The Kotlin module will communicate with our existing Flask backend through:

1. **REST API endpoints**: `/api/metrics` for batch uploads and `/api/devices` for device management
2. **WebSocket connections**: Real-time data streaming to `/api/stream` endpoint
3. **Authentication**: Using the same authentication tokens as the web app

### Frontend Integration
The Kotlin module will communicate with our web frontend through:

1. **Deep linking**: Allow web app to launch the Kotlin app with specific parameters
2. **Local WebSocket server**: The Kotlin app will expose a local WebSocket server that the web app can connect to
3. **QR code pairing**: Generate QR codes in the web app that the Kotlin app can scan to establish connection

## Implementation Plan

### Phase 1: Core Infrastructure
- Set up Android Kotlin project with necessary dependencies
- Implement BLE scanning and device discovery
- Create basic data models and storage

### Phase 2: Device Support
- Implement Mi Band protocol
- Add generic BLE device support
- Create device-specific data parsers

### Phase 3: Backend Communication
- Implement REST API client for backend communication
- Add WebSocket support for real-time data streaming
- Create authentication and security layer

### Phase 4: Frontend Integration
- Implement deep linking
- Add local WebSocket server
- Create QR code pairing system

### Phase 5: Testing & Deployment
- Test with multiple device types
- Performance optimization
- Package for Play Store distribution

## Web App Integration API

The Kotlin module will expose a JavaScript API that our web app can use:

```javascript
// Example of how the web app would interact with the Kotlin module
const watchConnector = window.KotlinWatchConnector;

// Initialize connection
watchConnector.init({
  apiKey: 'user_api_key',
  serverUrl: 'https://hcgateway.shuchir.dev',
  onConnect: (deviceInfo) => {
    console.log('Connected to device:', deviceInfo);
  },
  onData: (healthData) => {
    console.log('Received health data:', healthData);
  }
});

// Scan for devices
watchConnector.startScan({
  deviceTypes: ['mi_band', 'fitness_watch'],
  timeout: 30000,
  onDeviceFound: (device) => {
    console.log('Found device:', device);
  }
});

// Connect to device
watchConnector.connectToDevice('device_id');

// Start real-time monitoring
watchConnector.startMonitoring({
  metrics: ['heart_rate', 'steps', 'temperature'],
  interval: 60000
});

// Stop monitoring
watchConnector.stopMonitoring();

// Sync data manually
watchConnector.syncData();
```

## Data Flow

1. Watch device sends data to Kotlin module via Bluetooth
2. Kotlin module processes and validates data
3. Data is temporarily stored locally in the module
4. Real-time alerts are sent to the frontend via WebSocket
5. Batch data is sent to backend periodically
6. Frontend can request on-demand data via exposed API

## Security Considerations

1. All Bluetooth communications will be encrypted using device-specific keys
2. Data sent to backend will use HTTPS with token-based authentication
3. Local storage will use Android's encrypted storage mechanisms
4. API access will be restricted by user permissions

## Backend API Changes Required

The following endpoints need to be added to our Flask backend:

1. `POST /api/stream/register` - Register a device for streaming
2. `WebSocket /api/stream` - Real-time data streaming
3. `GET /api/kotlin/config` - Get Kotlin module configuration
