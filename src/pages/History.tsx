
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { ArrowLeft } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from '@/components/ui/use-toast';
import Header from '@/components/Header';
import { ApiService } from '@/services/ApiService';
import ConnectionStatus from '@/components/ConnectionStatus';
import { HealthMetric } from '@/types/health';
import { formatDate } from '@/utils/dateUtils';

const History = () => {
  const navigate = useNavigate();
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [metrics, setMetrics] = useState<{
    heartRate: HealthMetric[],
    steps: HealthMetric[],
    temperature: HealthMetric[]
  }>({
    heartRate: [],
    steps: [],
    temperature: []
  });
  const [stats, setStats] = useState<{
    heartRate: { min: number, max: number, avg: number },
    steps: { total: number },
    temperature: { min: number, max: number, avg: number }
  }>({
    heartRate: { min: 0, max: 0, avg: 0 },
    steps: { total: 0 },
    temperature: { min: 0, max: 0, avg: 0 }
  });
  const [isLoading, setIsLoading] = useState(true);
  const [dataSource, setDataSource] = useState<'backend' | 'local' | null>(null);

  useEffect(() => {
    // Check authentication
    const auth = localStorage.getItem('healthApp_auth');
    if (!auth) {
      navigate('/');
      return;
    }

    loadDataForDate(selectedDate);
  }, [navigate]);

  const loadDataForDate = async (date: Date) => {
    setIsLoading(true);
    try {
      // Get start/end of the selected date
      const startOfDay = new Date(new Date(date).setHours(0, 0, 0, 0));
      const endOfDay = new Date(new Date(date).setHours(23, 59, 59, 999));
      
      // Fetch data from the API (which will try backend first, then local storage)
      const heartRateResponse = await ApiService.getHealthMetricsByDateRange('heart_rate', startOfDay, endOfDay);
      const stepsResponse = await ApiService.getHealthMetricsByDateRange('steps', startOfDay, endOfDay);
      const tempResponse = await ApiService.getHealthMetricsByDateRange('temperature', startOfDay, endOfDay);
      
      // If any response has an error, it means we're using local storage data
      if (heartRateResponse.error || stepsResponse.error || tempResponse.error) {
        setDataSource('local');
        
        if (heartRateResponse.data?.length === 0 && stepsResponse.data?.length === 0 && tempResponse.data?.length === 0) {
          toast({
            title: 'No Data Available',
            description: `No health data found for ${formatDate(date)}`,
          });
        } else {
          toast({
            title: 'Using Local Data',
            description: 'Backend unavailable, using locally stored data',
          });
        }
      } else {
        setDataSource('backend');
      }
      
      // Set the metrics data
      setMetrics({
        heartRate: heartRateResponse.data || [],
        steps: stepsResponse.data || [],
        temperature: tempResponse.data || []
      });
      
      // Calculate statistics
      calculateStats(
        heartRateResponse.data || [], 
        stepsResponse.data || [], 
        tempResponse.data || []
      );
      
      setIsLoading(false);
    } catch (error) {
      console.error('Error loading historical data:', error);
      toast({
        title: 'Error',
        description: 'Failed to load historical data',
        variant: 'destructive',
      });
      setIsLoading(false);
    }
  };

  const calculateStats = (
    heartRateData: HealthMetric[],
    stepsData: HealthMetric[],
    temperatureData: HealthMetric[]
  ) => {
    // Heart rate stats
    const hrValues = heartRateData.map(m => m.value);
    const hrMin = hrValues.length ? Math.min(...hrValues) : 0;
    const hrMax = hrValues.length ? Math.max(...hrValues) : 0;
    const hrAvg = hrValues.length 
      ? Math.round(hrValues.reduce((sum, val) => sum + val, 0) / hrValues.length)
      : 0;
    
    // Steps - just need total
    const stepsTotal = stepsData.length ? stepsData.reduce((sum, m) => sum + m.value, 0) : 0;
    
    // Temperature stats
    const tempValues = temperatureData.map(m => m.value);
    const tempMin = tempValues.length ? Math.min(...tempValues) : 0;
    const tempMax = tempValues.length ? Math.max(...tempValues) : 0;
    const tempAvg = tempValues.length 
      ? parseFloat((tempValues.reduce((sum, val) => sum + val, 0) / tempValues.length).toFixed(1))
      : 0;
    
    setStats({
      heartRate: { min: hrMin, max: hrMax, avg: hrAvg },
      steps: { total: stepsTotal },
      temperature: { min: tempMin, max: tempMax, avg: tempAvg }
    });
  };

  const handleDateSelect = (date: Date | undefined) => {
    if (date) {
      setSelectedDate(date);
      loadDataForDate(date);
    }
  };

  // Helper function to render "No data" message
  const renderNoDataMessage = (metricType: string) => (
    <p className="text-center py-8 text-gray-500">
      No {metricType} data available for {formatDate(selectedDate)}
    </p>
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-50 to-blue-100 p-4">
      <Header title="Historical Data" />
      
      <main className="max-w-4xl mx-auto mt-6">
        <div className="mb-4 flex justify-between items-center">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => navigate('/dashboard')}
          >
            <ArrowLeft className="h-4 w-4 mr-2" /> Back to Dashboard
          </Button>
          
          <ConnectionStatus onConnectionChange={(connected) => {
            if (connected) {
              setDataSource('backend');
            } else {
              setDataSource('local');
            }
            // Reload data for current date when connection status changes
            loadDataForDate(selectedDate);
          }} />
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Calendar */}
          <Card className="md:col-span-1 shadow-md">
            <CardHeader>
              <CardTitle className="text-lg">Select Date</CardTitle>
            </CardHeader>
            <CardContent>
              <Calendar
                mode="single"
                selected={selectedDate}
                onSelect={handleDateSelect}
                className="border rounded-md p-2"
              />
              <div className="mt-4 text-center">
                <p className="font-medium">Selected: {formatDate(selectedDate)}</p>
                {dataSource && (
                  <p className="text-xs text-gray-500 mt-1">
                    Data source: {dataSource === 'backend' ? 'Backend server' : 'Local storage'}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
          
          {/* Metrics */}
          <Card className="md:col-span-2 shadow-md">
            <CardHeader>
              <CardTitle className="text-lg">
                Health Metrics for {formatDate(selectedDate)}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="py-8 text-center">Loading data...</div>
              ) : (
                <Tabs defaultValue="heart_rate" className="w-full">
                  <TabsList className="w-full mb-4">
                    <TabsTrigger value="heart_rate" className="flex-1">Heart Rate</TabsTrigger>
                    <TabsTrigger value="steps" className="flex-1">Steps</TabsTrigger>
                    <TabsTrigger value="temperature" className="flex-1">Temperature</TabsTrigger>
                  </TabsList>
                  
                  {/* Heart Rate Tab */}
                  <TabsContent value="heart_rate">
                    {metrics.heartRate.length > 0 ? (
                      <div className="space-y-4">
                        <div className="grid grid-cols-3 gap-4 mb-4">
                          <div className="p-3 bg-blue-50 rounded-md text-center">
                            <p className="text-sm text-gray-500">Average</p>
                            <p className="font-bold text-xl">{stats.heartRate.avg} <span className="text-sm font-normal">bpm</span></p>
                          </div>
                          <div className="p-3 bg-green-50 rounded-md text-center">
                            <p className="text-sm text-gray-500">Minimum</p>
                            <p className="font-bold text-xl">{stats.heartRate.min} <span className="text-sm font-normal">bpm</span></p>
                          </div>
                          <div className="p-3 bg-red-50 rounded-md text-center">
                            <p className="text-sm text-gray-500">Maximum</p>
                            <p className="font-bold text-xl">{stats.heartRate.max} <span className="text-sm font-normal">bpm</span></p>
                          </div>
                        </div>
                        
                        <div className="border rounded-md p-2 max-h-80 overflow-y-auto">
                          <table className="min-w-full">
                            <thead>
                              <tr>
                                <th className="px-4 py-2 text-left">Time</th>
                                <th className="px-4 py-2 text-right">Value (bpm)</th>
                              </tr>
                            </thead>
                            <tbody>
                              {metrics.heartRate.map((metric, index) => (
                                <tr key={index} className={index % 2 === 0 ? 'bg-gray-50' : ''}>
                                  <td className="px-4 py-2">
                                    {new Date(metric.timestamp).toLocaleTimeString([], { 
                                      hour: '2-digit', 
                                      minute: '2-digit'
                                    })}
                                  </td>
                                  <td className={`px-4 py-2 text-right ${metric.value > 120 ? 'text-red-500 font-medium' : ''}`}>
                                    {metric.value}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ) : renderNoDataMessage("heart rate")}
                  </TabsContent>
                  
                  {/* Steps Tab */}
                  <TabsContent value="steps">
                    {metrics.steps.length > 0 ? (
                      <div className="space-y-4">
                        <div className="p-4 bg-blue-50 rounded-md text-center mb-4">
                          <p className="text-sm text-gray-500">Total Steps</p>
                          <p className="font-bold text-2xl">{stats.steps.total.toLocaleString()}</p>
                        </div>
                        
                        <div className="border rounded-md p-2 max-h-80 overflow-y-auto">
                          <table className="min-w-full">
                            <thead>
                              <tr>
                                <th className="px-4 py-2 text-left">Time</th>
                                <th className="px-4 py-2 text-right">Steps</th>
                              </tr>
                            </thead>
                            <tbody>
                              {metrics.steps.map((metric, index) => (
                                <tr key={index} className={index % 2 === 0 ? 'bg-gray-50' : ''}>
                                  <td className="px-4 py-2">
                                    {new Date(metric.timestamp).toLocaleTimeString([], { 
                                      hour: '2-digit', 
                                      minute: '2-digit'
                                    })}
                                  </td>
                                  <td className="px-4 py-2 text-right">
                                    {metric.value}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ) : renderNoDataMessage("step")}
                  </TabsContent>
                  
                  {/* Temperature Tab */}
                  <TabsContent value="temperature">
                    {metrics.temperature.length > 0 ? (
                      <div className="space-y-4">
                        <div className="grid grid-cols-3 gap-4 mb-4">
                          <div className="p-3 bg-blue-50 rounded-md text-center">
                            <p className="text-sm text-gray-500">Average</p>
                            <p className="font-bold text-xl">{stats.temperature.avg} <span className="text-sm font-normal">°C</span></p>
                          </div>
                          <div className="p-3 bg-green-50 rounded-md text-center">
                            <p className="text-sm text-gray-500">Minimum</p>
                            <p className="font-bold text-xl">{stats.temperature.min} <span className="text-sm font-normal">°C</span></p>
                          </div>
                          <div className="p-3 bg-red-50 rounded-md text-center">
                            <p className="text-sm text-gray-500">Maximum</p>
                            <p className="font-bold text-xl">{stats.temperature.max} <span className="text-sm font-normal">°C</span></p>
                          </div>
                        </div>
                        
                        <div className="border rounded-md p-2 max-h-80 overflow-y-auto">
                          <table className="min-w-full">
                            <thead>
                              <tr>
                                <th className="px-4 py-2 text-left">Time</th>
                                <th className="px-4 py-2 text-right">Value (°C)</th>
                              </tr>
                            </thead>
                            <tbody>
                              {metrics.temperature.map((metric, index) => (
                                <tr key={index} className={index % 2 === 0 ? 'bg-gray-50' : ''}>
                                  <td className="px-4 py-2">
                                    {new Date(metric.timestamp).toLocaleTimeString([], { 
                                      hour: '2-digit', 
                                      minute: '2-digit'
                                    })}
                                  </td>
                                  <td className={`px-4 py-2 text-right ${metric.value > 38 ? 'text-red-500 font-medium' : ''}`}>
                                    {metric.value}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ) : renderNoDataMessage("temperature")}
                  </TabsContent>
                </Tabs>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default History;
