
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Download, Plus } from 'lucide-react';
import { toast } from '@/components/ui/use-toast';
import Header from '@/components/Header';
import HealthChart from '@/components/HealthChart';
import { DatabaseService } from '@/services/DatabaseService';
import { ApiService } from '@/services/ApiService';
import { ConnectionService } from '@/services/ConnectionService';
import { generateMockHealthData } from '@/utils/mockDataGenerator';
import { HealthMetric } from '@/types/health';
import ConnectionStatus from '@/components/ConnectionStatus';

const Dashboard = () => {
  const navigate = useNavigate();
  const [heartRateData, setHeartRateData] = useState<HealthMetric[]>([]);
  const [stepsData, setStepsData] = useState<HealthMetric[]>([]);
  const [temperatureData, setTemperatureData] = useState<HealthMetric[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [lastSync, setLastSync] = useState<Date | null>(null);
  const [riskStatus, setRiskStatus] = useState<string | null>(null);
  const [backendConnected, setBackendConnected] = useState<boolean | null>(null);

  useEffect(() => {
    // Check authentication
    const auth = localStorage.getItem('healthApp_auth');
    if (!auth) {
      navigate('/');
      return;
    }

    // Check backend connectivity and load data
    checkConnectionAndLoadData();

    // Set up periodic sync (every 5 minutes)
    const syncInterval = setInterval(() => {
      syncHealthData();
    }, 5 * 60 * 1000);

    return () => clearInterval(syncInterval);
  }, [navigate]);

  const checkConnectionAndLoadData = async () => {
    try {
      setIsLoading(true);
      
      // Check connection to backend
      const isConnected = await ConnectionService.checkConnection();
      setBackendConnected(isConnected);
      
      // Load data from the appropriate source
      await loadHealthData();
      
      setIsLoading(false);
    } catch (error) {
      console.error('Error during initial data loading:', error);
      toast({
        title: 'Error',
        description: 'Failed to load health data',
        variant: 'destructive',
      });
      setIsLoading(false);
    }
  };

  const loadHealthData = async () => {
    try {
      // Get data using ApiService (will try backend first, then fall back to local)
      const heartRateResponse = await ApiService.getHealthMetrics('heart_rate');
      const stepsResponse = await ApiService.getHealthMetrics('steps');
      const temperatureResponse = await ApiService.getHealthMetrics('temperature');
      
      // Set data from API responses
      setHeartRateData(heartRateResponse.data || []);
      setStepsData(stepsResponse.data || []);
      setTemperatureData(temperatureResponse.data || []);
      
      // Get last sync time from database service
      const lastSyncTime = await DatabaseService.getLastSyncTime();
      setLastSync(lastSyncTime || new Date());
      
      // Check for health risks
      if (heartRateResponse.data?.length && temperatureResponse.data?.length) {
        checkHealthRisks(heartRateResponse.data, temperatureResponse.data);
      } else {
        setRiskStatus('Insufficient data for risk assessment');
      }
      
      // If no data is available at all, consider generating mock data
      if (
        (!heartRateResponse.data || heartRateResponse.data.length === 0) &&
        (!stepsResponse.data || stepsResponse.data.length === 0) &&
        (!temperatureResponse.data || temperatureResponse.data.length === 0)
      ) {
        toast({
          title: 'No Data Available',
          description: 'No health data found. You can sync or generate sample data.',
        });
      }
      
      // If there was an error (but data was retrieved from local storage)
      if (heartRateResponse.error || stepsResponse.error || temperatureResponse.error) {
        toast({
          title: 'Using Local Data',
          description: 'Could not connect to backend, using locally stored data',
          variant: 'default',
        });
      }
    } catch (error) {
      console.error('Error loading health data:', error);
      toast({
        title: 'Error',
        description: 'Failed to load health data',
        variant: 'destructive',
      });
    }
  };

  const syncHealthData = async () => {
    try {
      setIsLoading(true);
      
      // Check backend connection first
      const isConnected = await ConnectionService.checkConnection();
      setBackendConnected(isConnected);
      
      if (isConnected) {
        // If connected to backend, try to load data from there
        await loadHealthData();
        toast({
          title: 'Sync Complete',
          description: 'Your health data has been updated from the backend',
        });
      } else {
        // If not connected and no data, generate some mock data
        if (heartRateData.length === 0 && stepsData.length === 0 && temperatureData.length === 0) {
          // Generate and save mock data
          const mockData = generateMockHealthData();
          
          // Save locally since we're not connected to backend
          await DatabaseService.saveHealthMetrics(mockData.heartRate);
          await DatabaseService.saveHealthMetrics(mockData.steps);
          await DatabaseService.saveHealthMetrics(mockData.temperature);
          
          // Update state
          setHeartRateData(mockData.heartRate);
          setStepsData(mockData.steps);
          setTemperatureData(mockData.temperature);
          
          // Check for health risks with mock data
          checkHealthRisks(mockData.heartRate, mockData.temperature);
          
          toast({
            title: 'Using Sample Data',
            description: 'Generated sample health data (backend unavailable)',
            variant: 'default',
          });
        } else {
          toast({
            title: 'Sync Failed',
            description: 'Backend unavailable, using existing data',
            variant: 'default',
          });
        }
      }
      
      const now = new Date();
      await DatabaseService.updateLastSyncTime(now);
      setLastSync(now);
      
      setIsLoading(false);
    } catch (error) {
      console.error('Error syncing data:', error);
      toast({
        title: 'Sync Failed',
        description: 'Could not sync health data',
        variant: 'destructive',
      });
      setIsLoading(false);
    }
  };

  const checkHealthRisks = (heartRateData: HealthMetric[], temperatureData: HealthMetric[]) => {
    // Simple risk assessment logic (in a real app, this would call the ML backend)
    const recentHeartRate = heartRateData.length > 0 ? 
      heartRateData[heartRateData.length - 1].value : 0;
    
    const recentTemperature = temperatureData.length > 0 ? 
      temperatureData[temperatureData.length - 1].value : 0;
    
    if (recentHeartRate > 120) {
      setRiskStatus('Warning: Elevated heart rate detected');
      toast({
        title: 'Health Alert',
        description: 'Your heart rate is above normal range',
        variant: 'destructive',
      });
    } else if (recentTemperature > 38) {
      setRiskStatus('Warning: Elevated temperature detected');
      toast({
        title: 'Health Alert',
        description: 'Your temperature is above normal range',
        variant: 'destructive',
      });
    } else if (recentHeartRate === 0 || recentTemperature === 0) {
      setRiskStatus('Insufficient data for risk assessment');
    } else {
      setRiskStatus('No risks detected');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-50 to-blue-100 p-4">
      <Header title="Dashboard" />
      
      <main className="max-w-4xl mx-auto mt-6">
        <div className="mb-4 flex justify-between items-center">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => navigate('/')}
          >
            <ArrowLeft className="h-4 w-4 mr-2" /> Back
          </Button>
          
          <div className="flex items-center gap-2">
            <ConnectionStatus onConnectionChange={setBackendConnected} />
            
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={syncHealthData}
                disabled={isLoading}
              >
                <Plus className="h-4 w-4 mr-1" /> Sync Now
              </Button>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => navigate('/export')}
              >
                <Download className="h-4 w-4 mr-1" /> Export
              </Button>
            </div>
          </div>
        </div>

        {/* Status Card */}
        <Card className="mb-6 shadow-md">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-500">Last Sync</p>
                <p className="font-medium">
                  {lastSync ? new Intl.DateTimeFormat('en-US', {
                    dateStyle: 'short',
                    timeStyle: 'short'
                  }).format(lastSync) : 'Never'}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Risk Assessment</p>
                <p className={`font-medium ${
                  riskStatus?.includes('Warning') 
                    ? 'text-red-500' 
                    : riskStatus?.includes('Insufficient') 
                      ? 'text-amber-500' 
                      : 'text-green-500'
                }`}>
                  {riskStatus || 'Analyzing...'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Heart Rate Chart */}
        <Card className="mb-6 shadow-md">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Heart Rate</CardTitle>
            <CardDescription>BPM over time</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="h-60 flex items-center justify-center">
                <p>Loading data...</p>
              </div>
            ) : (
              <div className="h-60">
                <HealthChart 
                  data={heartRateData} 
                  metricType="heart_rate"
                  thresholdValue={120}
                  thresholdLabel="High BPM"
                />
              </div>
            )}
          </CardContent>
        </Card>

        {/* Steps Chart */}
        <Card className="mb-6 shadow-md">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Steps</CardTitle>
            <CardDescription>Daily step count</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="h-60 flex items-center justify-center">
                <p>Loading data...</p>
              </div>
            ) : (
              <div className="h-60">
                <HealthChart 
                  data={stepsData} 
                  metricType="steps"
                />
              </div>
            )}
          </CardContent>
        </Card>

        {/* Temperature Chart */}
        <Card className="mb-6 shadow-md">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Temperature</CardTitle>
            <CardDescription>Body temperature (°C)</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="h-60 flex items-center justify-center">
                <p>Loading data...</p>
              </div>
            ) : (
              <div className="h-60">
                <HealthChart 
                  data={temperatureData} 
                  metricType="temperature"
                  thresholdValue={38}
                  thresholdLabel="Fever"
                />
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default Dashboard;
