
import { HealthMetric, ApiResponse, AuthResponse } from '@/types/health';
import { ConnectionService } from './ConnectionService';
import { DatabaseService } from './DatabaseService';

// API Service for interacting with the Flask backend
export class ApiService {
  private static readonly API_URL = 'http://localhost:5000/api';
  
  // Authentication methods
  static async login(email: string, password: string): Promise<ApiResponse<AuthResponse>> {
    // First check if we're using a demo account
    const isDemo = email === 'demo@example.com' && password === 'demo123';
    
    // Check connection status
    const isConnected = await ConnectionService.getConnectionStatus();
    
    // Special handling for demo accounts when offline
    if (isDemo && !isConnected) {
      // Create a demo token for offline use
      localStorage.setItem('healthApp_auth', 'demo_offline_token');
      
      return {
        success: true,
        data: { 
          user: { 
            id: 0, 
            email: 'demo@example.com',
            name: 'Demo User'
          } 
        },
        error: 'Using offline demo mode'
      };
    }
    
    // Normal login path when connected
    if (isConnected) {
      try {
        const response = await fetch(`${this.API_URL}/auth/login`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ email, password })
        });
        
        const data = await response.json();
        
        if (!response.ok) {
          return {
            success: false,
            error: data.error || 'Login failed'
          };
        }
        
        // Store auth token in localStorage
        if (data.token) {
          localStorage.setItem('healthApp_auth', data.token);
        }
        
        return {
          success: true,
          data
        };
      } catch (error) {
        console.error('Login error:', error);
        
        // Special handling for demo account even after a fetch error
        if (isDemo) {
          localStorage.setItem('healthApp_auth', 'demo_offline_token');
          
          return {
            success: true,
            data: { 
              user: { 
                id: 0, 
                email: 'demo@example.com',
                name: 'Demo User'
              } 
            },
            error: 'Using offline demo mode (after connection error)'
          };
        }
        
        return {
          success: false,
          error: 'Network error during login'
        };
      }
    } else {
      // Not connected and not using demo account
      if (isDemo) {
        // Create a demo token for offline use
        localStorage.setItem('healthApp_auth', 'demo_offline_token');
        
        return {
          success: true,
          data: { 
            user: { 
              id: 0, 
              email: 'demo@example.com',
              name: 'Demo User'
            } 
          },
          error: 'Using offline demo mode'
        };
      }
      
      return {
        success: false,
        error: 'Backend server unavailable. Try using the demo account.'
      };
    }
  }

  static async googleLogin(token: string): Promise<ApiResponse<AuthResponse>> {
    try {
      const response = await fetch(`${this.API_URL}/auth/google-login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ token })
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        return {
          success: false,
          error: data.error || 'Google login failed'
        };
      }
      
      // Store auth token in localStorage
      if (data.token) {
        localStorage.setItem('healthApp_auth', data.token);
      }
      
      return {
        success: true,
        data
      };
    } catch (error) {
      console.error('Google login error:', error);
      return {
        success: false,
        error: 'Network error during Google login'
      };
    }
  }
  
  static async logout(): Promise<ApiResponse<null>> {
    try {
      // Clear local auth token
      localStorage.removeItem('healthApp_auth');
      
      // Also notify backend to invalidate the token
      await fetch(`${this.API_URL}/auth/logout`, {
        method: 'POST',
        headers: this.getAuthHeaders()
      });
      
      return { success: true };
    } catch (error) {
      console.error('Logout error:', error);
      // Even if the API call fails, we clear the local token
      return { success: true };
    }
  }
  
  static async registerUser(email: string, password: string, name?: string): Promise<ApiResponse<AuthResponse>> {
    try {
      const response = await fetch(`${this.API_URL}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password, name })
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        return {
          success: false,
          error: data.error || 'Registration failed'
        };
      }
      
      return {
        success: true,
        data
      };
    } catch (error) {
      console.error('Registration error:', error);
      return {
        success: false,
        error: 'Network error during registration'
      };
    }
  }
  
  static async checkAuthStatus(): Promise<ApiResponse<AuthResponse>> {
    // First check if token exists in localStorage
    const token = localStorage.getItem('healthApp_auth');
    if (!token) {
      return {
        success: false,
        error: 'No authentication token found'
      };
    }
    
    // Special handling for demo offline token
    if (token === 'demo_offline_token') {
      return {
        success: true,
        data: { 
          user: { 
            id: 0, 
            email: 'demo@example.com',
            name: 'Demo User'
          } 
        },
        error: 'Using offline demo mode'
      };
    }
    
    // Don't call the API if we don't have connectivity
    const isConnected = await ConnectionService.getConnectionStatus();
    if (!isConnected) {
      return {
        success: true, // Consider local token valid when offline
        data: { user: { id: 0, email: 'offline@user.com' } },
        error: 'Using offline authentication'
      };
    }
    
    try {
      const response = await fetch(`${this.API_URL}/auth/status`, {
        headers: this.getAuthHeaders()
      });
      
      if (!response.ok) {
        // Clear invalid token
        if (response.status === 401) {
          localStorage.removeItem('healthApp_auth');
        }
        
        return {
          success: false,
          error: 'Not authenticated'
        };
      }
      
      const data = await response.json();
      return {
        success: true,
        data
      };
    } catch (error) {
      console.error('Auth status check error:', error);
      
      // Special handling for demo offline token even after error
      if (token === 'demo_offline_token') {
        return {
          success: true,
          data: { 
            user: { 
              id: 0, 
              email: 'demo@example.com',
              name: 'Demo User'
            } 
          },
          error: 'Using offline demo mode'
        };
      }
      
      // When offline, consider local token valid
      if (!isConnected) {
        return {
          success: true,
          data: { user: { id: 0, email: 'offline@user.com' } },
          error: 'Using offline authentication'
        };
      }
      
      return {
        success: false,
        error: 'Network error checking auth status'
      };
    }
  }
  
  // Health metrics methods
  static async saveHealthMetrics(metrics: HealthMetric[]): Promise<ApiResponse<null>> {
    // Check authentication first
    const authStatus = await this.checkAuthStatus();
    if (!authStatus.success && !await ConnectionService.getConnectionStatus()) {
      return {
        success: false,
        error: 'Authentication required'
      };
    }
    
    // First try saving to backend if connected
    const isConnected = await ConnectionService.getConnectionStatus();
    
    if (isConnected) {
      try {
        const response = await fetch(`${this.API_URL}/metrics`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...this.getAuthHeaders()
          },
          body: JSON.stringify({ metrics })
        });
        
        if (!response.ok) {
          // Handle auth errors differently
          if (response.status === 401) {
            localStorage.removeItem('healthApp_auth');
            return {
              success: false,
              error: 'Authentication required'
            };
          }
          
          const error = await response.json();
          console.warn('Failed to save metrics to backend, falling back to local storage', error);
          
          // Fallback to local storage
          await DatabaseService.saveHealthMetrics(metrics);
          
          return {
            success: true,
            data: null,
            error: 'Saved to local storage (backend unavailable)'
          };
        }
        
        return { success: true, data: null };
      } catch (error) {
        console.error('Error saving metrics to backend:', error);
        
        // Fallback to local storage
        await DatabaseService.saveHealthMetrics(metrics);
        
        return {
          success: true,
          data: null,
          error: 'Saved to local storage (backend error)'
        };
      }
    } else {
      // Save to local storage if not connected
      await DatabaseService.saveHealthMetrics(metrics);
      
      return {
        success: true,
        data: null,
        error: 'Saved to local storage (backend unavailable)'
      };
    }
  }
  
  static async getHealthMetrics(type: 'heart_rate' | 'steps' | 'temperature'): Promise<ApiResponse<HealthMetric[]>> {
    // First try getting from backend if connected
    const isConnected = await ConnectionService.getConnectionStatus();
    
    if (isConnected) {
      try {
        const response = await fetch(`${this.API_URL}/metrics/${type}`, {
          headers: this.getAuthHeaders()
        });
        
        if (!response.ok) {
          console.warn('Failed to get metrics from backend, falling back to local storage');
          // Fall back to local storage
          const localData = await DatabaseService.getHealthMetrics(type);
          
          return {
            success: true,
            data: localData,
            error: 'Using local data (backend unavailable)',
            source: 'local'
          };
        }
        
        const data = await response.json();
        return {
          success: true,
          data,
          source: 'backend'
        };
      } catch (error) {
        console.error(`Error getting ${type} metrics from backend:`, error);
        
        // Fall back to local storage
        const localData = await DatabaseService.getHealthMetrics(type);
        
        return {
          success: true,
          data: localData,
          error: 'Using local data (backend error)',
          source: 'local'
        };
      }
    } else {
      // Get from local storage if not connected
      const localData = await DatabaseService.getHealthMetrics(type);
      
      return {
        success: true,
        data: localData,
        error: 'Using local data (backend unavailable)',
        source: 'local'
      };
    }
  }
  
  static async getHealthMetricsByDateRange(
    type: 'heart_rate' | 'steps' | 'temperature', 
    startDate: Date, 
    endDate: Date
  ): Promise<ApiResponse<HealthMetric[]>> {
    // First try getting from backend if connected
    const isConnected = await ConnectionService.getConnectionStatus();
    
    if (isConnected) {
      try {
        const start = startDate.toISOString().split('T')[0];
        const end = endDate.toISOString().split('T')[0];
        
        const response = await fetch(
          `${this.API_URL}/metrics/${type}/${start}/${end}`,
          { headers: this.getAuthHeaders() }
        );
        
        if (!response.ok) {
          console.warn('Failed to get metrics by date range from backend, falling back to local storage');
          
          // Fall back to local storage
          const localData = await DatabaseService.getHealthMetricsByDateRange(type, startDate, endDate);
          
          return {
            success: true,
            data: localData,
            error: 'Using local data (backend unavailable)',
            source: 'local'
          };
        }
        
        const data = await response.json();
        return {
          success: true,
          data,
          source: 'backend'
        };
      } catch (error) {
        console.error(`Error getting ${type} metrics by date range from backend:`, error);
        
        // Fall back to local storage
        const localData = await DatabaseService.getHealthMetricsByDateRange(type, startDate, endDate);
        
        return {
          success: true,
          data: localData,
          error: 'Using local data (backend error)',
          source: 'local'
        };
      }
    } else {
      // Get from local storage if not connected
      const localData = await DatabaseService.getHealthMetricsByDateRange(type, startDate, endDate);
      
      return {
        success: true,
        data: localData,
        error: 'Using local data (backend unavailable)',
        source: 'local'
      };
    }
  }
  
  // Helper method for auth headers
  private static getAuthHeaders(): Record<string, string> {
    const token = localStorage.getItem('healthApp_auth');
    return token ? { 'Authorization': `Bearer ${token}` } : {};
  }
}
