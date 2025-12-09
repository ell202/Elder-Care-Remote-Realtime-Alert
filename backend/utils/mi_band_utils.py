
import json
import time
from datetime import datetime, timedelta
import requests
from requests.exceptions import RequestException

class MiBandConnector:
    """Utility class to connect with Mi Band devices and extract health data"""
    
    def __init__(self, api_key=None, api_secret=None):
        """Initialize with optional API credentials"""
        self.api_key = api_key
        self.api_secret = api_secret
        self.base_url = "https://api.huami.com/v2/"  # Mi Band API base URL
    
    def authenticate(self, user_token):
        """Authenticate with the Mi Band API using user token"""
        try:
            headers = {
                "Authorization": f"Bearer {user_token}",
                "Content-Type": "application/json"
            }
            
            if self.api_key and self.api_secret:
                headers["X-API-Key"] = self.api_key
                headers["X-API-Secret"] = self.api_secret
                
            response = requests.post(
                f"{self.base_url}auth/check",
                headers=headers
            )
            
            if response.status_code == 200:
                return True, "Authentication successful"
            else:
                return False, f"Authentication failed: {response.status_code}"
                
        except RequestException as e:
            return False, f"Connection error: {str(e)}"
    
    def get_heart_rate_data(self, user_token, start_time=None, end_time=None):
        """Get heart rate data from Mi Band"""
        if not start_time:
            start_time = datetime.now() - timedelta(days=1)  # Default to last 24 hours
        if not end_time:
            end_time = datetime.now()
            
        start_timestamp = int(start_time.timestamp()) * 1000
        end_timestamp = int(end_time.timestamp()) * 1000
        
        try:
            headers = {"Authorization": f"Bearer {user_token}"}
            response = requests.get(
                f"{self.base_url}user/heart_rate",
                headers=headers,
                params={
                    "from": start_timestamp,
                    "to": end_timestamp
                }
            )
            
            if response.status_code == 200:
                data = response.json()
                return self._transform_heart_rate_data(data)
            else:
                return [], f"Failed to fetch heart rate data: {response.status_code}"
        
        except RequestException as e:
            return [], f"Connection error: {str(e)}"
    
    def get_steps_data(self, user_token, start_time=None, end_time=None):
        """Get steps data from Mi Band"""
        if not start_time:
            start_time = datetime.now() - timedelta(days=1)  # Default to last 24 hours
        if not end_time:
            end_time = datetime.now()
            
        start_timestamp = int(start_time.timestamp()) * 1000
        end_timestamp = int(end_time.timestamp()) * 1000
        
        try:
            headers = {"Authorization": f"Bearer {user_token}"}
            response = requests.get(
                f"{self.base_url}user/activity",
                headers=headers,
                params={
                    "from": start_timestamp,
                    "to": end_timestamp
                }
            )
            
            if response.status_code == 200:
                data = response.json()
                return self._transform_steps_data(data)
            else:
                return [], f"Failed to fetch steps data: {response.status_code}"
        
        except RequestException as e:
            return [], f"Connection error: {str(e)}"
    
    def get_temperature_data(self, user_token, start_time=None, end_time=None):
        """Get body temperature data from Mi Band"""
        if not start_time:
            start_time = datetime.now() - timedelta(days=1)  # Default to last 24 hours
        if not end_time:
            end_time = datetime.now()
            
        start_timestamp = int(start_time.timestamp()) * 1000
        end_timestamp = int(end_time.timestamp()) * 1000
        
        try:
            headers = {"Authorization": f"Bearer {user_token}"}
            response = requests.get(
                f"{self.base_url}user/temperature",
                headers=headers,
                params={
                    "from": start_timestamp,
                    "to": end_timestamp
                }
            )
            
            if response.status_code == 200:
                data = response.json()
                return self._transform_temperature_data(data)
            else:
                return [], f"Failed to fetch temperature data: {response.status_code}"
        
        except RequestException as e:
            return [], f"Connection error: {str(e)}"
    
    def _transform_heart_rate_data(self, api_data):
        """Transform Mi Band heart rate data to system format"""
        metrics = []
        
        if 'data' not in api_data or not api_data['data']:
            return metrics
            
        for item in api_data.get('data', []):
            try:
                timestamp = datetime.fromtimestamp(item.get('timestamp', 0) / 1000)
                value = item.get('value', 0)
                
                if value > 0:  # Skip invalid readings
                    metrics.append({
                        'type': 'heart_rate',
                        'value': value,
                        'timestamp': timestamp,
                        'source': 'mi_band'
                    })
            except (ValueError, KeyError, TypeError) as e:
                print(f"Error processing heart rate data: {e}")
                continue
                
        return metrics
    
    def _transform_steps_data(self, api_data):
        """Transform Mi Band steps data to system format"""
        metrics = []
        
        if 'data' not in api_data or not api_data['data']:
            return metrics
            
        for item in api_data.get('data', []):
            try:
                timestamp = datetime.fromtimestamp(item.get('timestamp', 0) / 1000)
                value = item.get('steps', 0)
                
                metrics.append({
                    'type': 'steps',
                    'value': value,
                    'timestamp': timestamp,
                    'source': 'mi_band'
                })
            except (ValueError, KeyError, TypeError) as e:
                print(f"Error processing steps data: {e}")
                continue
                
        return metrics
    
    def _transform_temperature_data(self, api_data):
        """Transform Mi Band temperature data to system format"""
        metrics = []
        
        if 'data' not in api_data or not api_data['data']:
            return metrics
            
        for item in api_data.get('data', []):
            try:
                timestamp = datetime.fromtimestamp(item.get('timestamp', 0) / 1000)
                value = item.get('value', 0)
                
                # Mi Band typically returns temperature in Celsius * 100
                # So 3650 would be 36.5°C
                celsius_value = value / 100.0
                
                if 35.0 <= celsius_value <= 42.0:  # Valid human temperature range
                    metrics.append({
                        'type': 'temperature',
                        'value': celsius_value,
                        'timestamp': timestamp,
                        'source': 'mi_band'
                    })
            except (ValueError, KeyError, TypeError) as e:
                print(f"Error processing temperature data: {e}")
                continue
                
        return metrics
    
    @staticmethod
    def simulate_data(data_type, days=1, interval_minutes=30):
        """Generate simulated Mi Band data for testing"""
        import random
        
        metrics = []
        end_time = datetime.now()
        start_time = end_time - timedelta(days=days)
        interval = timedelta(minutes=interval_minutes)
        
        current_time = start_time
        while current_time <= end_time:
            if data_type == 'heart_rate':
                # Generate realistic heart rate between 60-100, with occasional spikes
                base_hr = random.randint(60, 100)
                spike = random.random() > 0.9  # 10% chance of spike
                value = base_hr + (random.randint(10, 40) if spike else 0)
            
            elif data_type == 'temperature':
                # Generate realistic body temperature (36.1 - 37.5)
                base_temp = 36.0 + (random.random() * 1.5)
                value = round(base_temp, 1)
                
            elif data_type == 'steps':
                # Generate steps - higher during day, lower at night
                hour = current_time.hour
                if 8 <= hour <= 22:  # Daytime
                    value = random.randint(100, 1500)  # More active during day
                else:
                    value = random.randint(0, 20)  # Minimal steps at night
            
            metrics.append({
                'type': data_type,
                'value': value,
                'timestamp': current_time,
                'source': 'mi_band_simulation'
            })
            
            current_time += interval
            
        return metrics
