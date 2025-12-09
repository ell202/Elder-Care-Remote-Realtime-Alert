/**
 * Service to check backend connectivity status
 */
export class ConnectionService {
  private static readonly API_URL = 'http://localhost:5000/api';
  private static readonly WATCH_API_URL = 'https://hcgateway.shuchir.dev';
  private static _isConnected: boolean | null = null;
  private static _isWatchApiConnected: boolean | null = null;
  private static _isBluetoothSupported: boolean | null = null;
  private static _lastChecked: number = 0;
  private static _lastWatchApiChecked: number = 0;
  private static readonly CHECK_INTERVAL = 30000; // 30 seconds
  
  /**
   * Check if the backend is reachable
   */
  static async checkConnection(): Promise<boolean> {
    try {
      const response = await fetch(`${this.API_URL}/auth/status`, {
        method: 'HEAD',
        headers: { 'Content-Type': 'application/json' },
        // Short timeout to quickly determine if backend is available
        signal: AbortSignal.timeout(3000)
      });
      
      this._isConnected = response.ok;
      this._lastChecked = Date.now();
      return this._isConnected;
    } catch (error) {
      console.error('Backend connectivity check failed:', error);
      this._isConnected = false;
      this._lastChecked = Date.now();
      return false;
    }
  }
  
  /**
   * Check if the Watch API is reachable
   */
  static async checkWatchApiConnection(): Promise<boolean> {
    try {
      const response = await fetch(`${this.WATCH_API_URL}/status`, {
        method: 'HEAD',
        // Short timeout to quickly determine if API is available
        signal: AbortSignal.timeout(3000)
      });
      
      this._isWatchApiConnected = response.ok;
      this._lastWatchApiChecked = Date.now();
      return this._isWatchApiConnected;
    } catch (error) {
      console.error('Watch API connectivity check failed:', error);
      this._isWatchApiConnected = false;
      this._lastWatchApiChecked = Date.now();
      return false;
    }
  }
  
  /**
   * Check if Web Bluetooth API is supported by the browser
   * 
   * Note: In our test environment, we'll force it to true to enable the UI
   * In a real environment, this would check if the browser actually supports Web Bluetooth
   */
  static isBluetoothSupported(): boolean {
    // For development purposes, we'll assume Bluetooth is supported
    // This allows us to see the UI even if the browser doesn't actually support Web Bluetooth
    // In a real environment, you should remove this return statement and use the actual check below
    return true;
    
    // The real check (commented out for development)
    // if (this._isBluetoothSupported === null) {
    //   this._isBluetoothSupported = 'bluetooth' in navigator;
    // }
    // return this._isBluetoothSupported;
  }
  
  /**
   * Get the current connection status (or check if not already checked or check is stale)
   */
  static async getConnectionStatus(): Promise<boolean> {
    const now = Date.now();
    const shouldRecheck = this._isConnected === null || (now - this._lastChecked) > this.CHECK_INTERVAL;
    
    if (shouldRecheck) {
      return await this.checkConnection();
    }
    return this._isConnected || false;
  }
  
  /**
   * Get the current Watch API connection status
   */
  static async getWatchApiConnectionStatus(): Promise<boolean> {
    const now = Date.now();
    const shouldRecheck = this._isWatchApiConnected === null || (now - this._lastWatchApiChecked) > this.CHECK_INTERVAL;
    
    if (shouldRecheck) {
      return await this.checkWatchApiConnection();
    }
    return this._isWatchApiConnected || false;
  }
}
