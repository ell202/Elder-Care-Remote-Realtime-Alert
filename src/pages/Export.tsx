
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Calendar as CalendarIcon, Download } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from '@/components/ui/use-toast';
import Header from '@/components/Header';
import { DatabaseService } from '@/services/DatabaseService';
import { HealthMetric } from '@/types/health';
import { exportToCSV } from '@/utils/exportUtils';
import { formatDate } from '@/utils/dateUtils';

const Export = () => {
  const navigate = useNavigate();
  const [startDate, setStartDate] = useState<Date>(new Date());
  const [endDate, setEndDate] = useState<Date>(new Date());
  const [metricType, setMetricType] = useState('heart_rate');
  const [threshold, setThreshold] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const [dataPreview, setDataPreview] = useState<HealthMetric[]>([]);
  
  useEffect(() => {
    // Check authentication
    const auth = localStorage.getItem('healthApp_auth');
    if (!auth) {
      navigate('/');
      return;
    }

    // Initialize database
    DatabaseService.initialize().then(() => {
      // Set default date range to today
      const today = new Date();
      const startOfToday = new Date(today);
      startOfToday.setHours(0, 0, 0, 0);
      
      setStartDate(startOfToday);
      setEndDate(today);
      
      // Load preview with default settings
      loadDataPreview(startOfToday, today, 'heart_rate', '');
    });
  }, [navigate]);

  const loadDataPreview = async (
    start: Date,
    end: Date,
    metric: string,
    thresholdValue: string
  ) => {
    try {
      let data = await DatabaseService.getHealthMetricsByDateRange(
        metric as 'heart_rate' | 'steps' | 'temperature',
        start, 
        end
      );
      
      // Apply threshold filter if specified
      if (thresholdValue) {
        const threshold = parseFloat(thresholdValue);
        if (!isNaN(threshold)) {
          data = data.filter(item => item.value > threshold);
        }
      }
      
      // Limit preview to 5 items
      setDataPreview(data.slice(0, 5));
      
      return data;
    } catch (error) {
      console.error('Error loading data preview:', error);
      return [];
    }
  };

  const handleExport = async () => {
    try {
      setIsExporting(true);
      
      // Get all data based on filters
      const data = await loadDataPreview(
        startDate,
        endDate,
        metricType as 'heart_rate' | 'steps' | 'temperature',
        threshold
      );
      
      if (data.length === 0) {
        toast({
          title: 'No Data',
          description: 'No data found matching your criteria',
          variant: 'destructive',
        });
        setIsExporting(false);
        return;
      }
      
      // Export to CSV
      const filename = `health_data_${metricType}_${formatDate(startDate)}_to_${formatDate(endDate)}`;
      await exportToCSV(data, filename);
      
      toast({
        title: 'Export Complete',
        description: `${data.length} records exported to CSV`,
      });
      
      setIsExporting(false);
    } catch (error) {
      console.error('Error exporting data:', error);
      toast({
        title: 'Export Failed',
        description: 'Could not export data to CSV',
        variant: 'destructive',
      });
      setIsExporting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-50 to-blue-100 p-4">
      <Header title="Export Data" />
      
      <main className="max-w-4xl mx-auto mt-6">
        <div className="mb-4">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => navigate('/dashboard')}
          >
            <ArrowLeft className="h-4 w-4 mr-2" /> Back to Dashboard
          </Button>
        </div>
        
        <Card className="shadow-md">
          <CardHeader>
            <CardTitle>Export Health Data</CardTitle>
            <CardDescription>
              Select a date range and metric type to export
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {/* Date Range */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Start Date</label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className="w-full justify-start text-left">
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {formatDate(startDate)}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={startDate}
                        onSelect={(date) => {
                          if (date) {
                            const newStartDate = new Date(date);
                            newStartDate.setHours(0, 0, 0, 0);
                            setStartDate(newStartDate);
                            loadDataPreview(newStartDate, endDate, metricType, threshold);
                          }
                        }}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-2">End Date</label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className="w-full justify-start text-left">
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {formatDate(endDate)}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={endDate}
                        onSelect={(date) => {
                          if (date) {
                            const newEndDate = new Date(date);
                            newEndDate.setHours(23, 59, 59, 999);
                            setEndDate(newEndDate);
                            loadDataPreview(startDate, newEndDate, metricType, threshold);
                          }
                        }}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              </div>
              
              {/* Metric Type */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Metric Type</label>
                  <Select 
                    value={metricType}
                    onValueChange={(value) => {
                      setMetricType(value);
                      loadDataPreview(startDate, endDate, value, threshold);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select metric" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="heart_rate">Heart Rate</SelectItem>
                      <SelectItem value="steps">Steps</SelectItem>
                      <SelectItem value="temperature">Temperature</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-2">
                    {metricType === 'heart_rate'
                      ? 'Filter: Heart Rate > (optional)'
                      : metricType === 'temperature'
                      ? 'Filter: Temperature > (optional)'
                      : 'Filter: Steps > (optional)'
                    }
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      className="w-full p-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Enter threshold value"
                      value={threshold}
                      onChange={(e) => {
                        const value = e.target.value;
                        setThreshold(value);
                        loadDataPreview(startDate, endDate, metricType, value);
                      }}
                    />
                    <div className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400">
                      {metricType === 'heart_rate' ? 'bpm' : metricType === 'temperature' ? '°C' : ''}
                    </div>
                  </div>
                </div>
              </div>
              
              {/* Data Preview */}
              <div>
                <h3 className="text-sm font-medium mb-2">Data Preview</h3>
                <div className="border rounded-md p-2 max-h-60 overflow-y-auto">
                  {dataPreview.length > 0 ? (
                    <table className="min-w-full">
                      <thead>
                        <tr>
                          <th className="px-4 py-2 text-left">Date & Time</th>
                          <th className="px-4 py-2 text-right">Value</th>
                        </tr>
                      </thead>
                      <tbody>
                        {dataPreview.map((item, index) => (
                          <tr key={index} className={index % 2 === 0 ? 'bg-gray-50' : ''}>
                            <td className="px-4 py-2">
                              {new Date(item.timestamp).toLocaleString()}
                            </td>
                            <td className="px-4 py-2 text-right">
                              {item.value}
                              {metricType === 'heart_rate' ? ' bpm' : metricType === 'temperature' ? ' °C' : ''}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <p className="text-center py-4 text-gray-500">No data matching your criteria</p>
                  )}
                  {dataPreview.length > 0 && (
                    <p className="text-gray-500 text-sm text-center mt-2">
                      Showing {dataPreview.length} of {dataPreview.length >= 5 ? '5+' : dataPreview.length} records
                    </p>
                  )}
                </div>
              </div>
              
              {/* Export Button */}
              <div className="pt-2">
                <Button
                  className="w-full bg-sky-600 hover:bg-sky-700"
                  onClick={handleExport}
                  disabled={isExporting}
                >
                  <Download className="mr-2 h-4 w-4" />
                  {isExporting ? 'Exporting...' : 'Export Data to CSV'}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default Export;
