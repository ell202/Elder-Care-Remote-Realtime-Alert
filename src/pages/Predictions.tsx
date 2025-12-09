import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { MLService } from '@/services/MLService';
import { DatabaseService } from '@/services/DatabaseService';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import Layout from '@/components/Layout';
import { HealthMetric, HealthRiskAssessment } from '@/types/health';
import RiskLevelIndicator from '@/components/RiskLevelIndicator';
import RiskTrendChart from '@/components/RiskTrendChart';
import PredictionChart from '@/components/PredictionChart';
import NotificationPreferences from '@/components/NotificationPreferences';

const Predictions = () => {
  const { toast } = useToast();
  const [showNotificationSettings, setShowNotificationSettings] = useState(false);
  
  // Fetch recent health metrics
  const { data: heartRateData } = useQuery({
    queryKey: ['heartRate'],
    queryFn: () => DatabaseService.getHealthMetrics('heart_rate'),
  });
  
  const { data: temperatureData } = useQuery({
    queryKey: ['temperature'],
    queryFn: () => DatabaseService.getHealthMetrics('temperature'),
  });
  
  const { data: stepsData } = useQuery({
    queryKey: ['steps'],
    queryFn: () => DatabaseService.getHealthMetrics('steps'),
  });
  
  // Fetch risk assessments
  const { data: riskAssessments, isLoading, refetch } = useQuery({
    queryKey: ['riskAssessments'],
    queryFn: () => MLService.getAllRiskAssessments(),
  });
  
  // Generate a new risk assessment
  const generateRiskAssessment = async () => {
    try {
      if (!heartRateData || !temperatureData || !stepsData) {
        toast({
          title: "Insufficient data",
          description: "Please ensure you have heart rate and temperature data available.",
          variant: "destructive"
        });
        return;
      }
      
      const assessment = await MLService.getHealthRiskAssessment(
        heartRateData, 
        temperatureData, 
        stepsData
      );
      
      toast({
        title: "Risk Assessment Generated",
        description: `Current risk level: ${assessment.risk_level}`
      });
      
      // Refresh risk assessment data
      refetch();
      
    } catch (error) {
      console.error("Error generating risk assessment:", error);
      toast({
        title: "Error",
        description: "Failed to generate risk assessment",
        variant: "destructive"
      });
    }
  };
  
  // Get the most recent risk assessment
  const latestRiskAssessment = riskAssessments && riskAssessments.length > 0 
    ? riskAssessments[0] 
    : null;
  
  return (
    <Layout>
      <div className="container mx-auto py-6 space-y-8 max-w-6xl">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold text-sky-800">Health Predictions</h1>
            <p className="text-gray-600">Analyze your health risks and future trends</p>
          </div>
          <div className="flex gap-3">
            <Button 
              onClick={generateRiskAssessment} 
              className="bg-sky-600 hover:bg-sky-700"
            >
              Generate New Assessment
            </Button>
            <Button 
              variant="outline"
              onClick={() => setShowNotificationSettings(!showNotificationSettings)}
            >
              Notification Settings
            </Button>
          </div>
        </div>
        
        {showNotificationSettings && (
          <Card className="mb-8 animate-fade-in">
            <CardHeader>
              <CardTitle>Notification Preferences</CardTitle>
              <CardDescription>
                Configure how you want to be notified about health risks
              </CardDescription>
            </CardHeader>
            <CardContent>
              <NotificationPreferences />
            </CardContent>
          </Card>
        )}
        
        <Tabs defaultValue="current" className="w-full">
          <TabsList className="grid grid-cols-3 w-full max-w-md mx-auto mb-6">
            <TabsTrigger value="current">Current Status</TabsTrigger>
            <TabsTrigger value="trends">Risk Trends</TabsTrigger>
            <TabsTrigger value="predictions">Predictions</TabsTrigger>
          </TabsList>
          
          <TabsContent value="current" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Current Health Risk Assessment</CardTitle>
                <CardDescription>
                  Based on your latest health metrics
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {latestRiskAssessment ? (
                  <>
                    <div className="flex flex-col md:flex-row gap-6 items-center">
                      <RiskLevelIndicator riskLevel={latestRiskAssessment.risk_level} />
                      <div className="flex-1">
                        <h3 className="font-semibold text-xl">Risk Summary</h3>
                        <p className="text-gray-700 mt-2">{latestRiskAssessment.message}</p>
                        <p className="text-gray-500 text-sm mt-4">
                          Assessment generated at: {new Date(latestRiskAssessment.timestamp).toLocaleString()}
                        </p>
                      </div>
                    </div>
                    
                    {latestRiskAssessment.specific_risks && (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t">
                        <div className="p-4 bg-gray-50 rounded-lg">
                          <h4 className="font-medium text-gray-900">Heart Rhythm</h4>
                          <div className="flex items-center gap-2 mt-2">
                            <div 
                              className={`h-3 w-3 rounded-full ${
                                latestRiskAssessment.specific_risks.arrhythmia && 
                                latestRiskAssessment.specific_risks.arrhythmia > 0.7 
                                  ? 'bg-red-500' 
                                  : latestRiskAssessment.specific_risks.arrhythmia && 
                                    latestRiskAssessment.specific_risks.arrhythmia > 0.3 
                                    ? 'bg-yellow-500' 
                                    : 'bg-green-500'
                              }`}
                            ></div>
                            <span>
                              {latestRiskAssessment.specific_risks.arrhythmia 
                                ? `${Math.round(latestRiskAssessment.specific_risks.arrhythmia * 100)}% risk`
                                : 'No data'}
                            </span>
                          </div>
                        </div>
                        
                        <div className="p-4 bg-gray-50 rounded-lg">
                          <h4 className="font-medium text-gray-900">Temperature</h4>
                          <div className="flex items-center gap-2 mt-2">
                            <div 
                              className={`h-3 w-3 rounded-full ${
                                latestRiskAssessment.specific_risks.fever && 
                                latestRiskAssessment.specific_risks.fever > 0.7 
                                  ? 'bg-red-500' 
                                  : latestRiskAssessment.specific_risks.fever && 
                                    latestRiskAssessment.specific_risks.fever > 0.3 
                                    ? 'bg-yellow-500' 
                                    : 'bg-green-500'
                              }`}
                            ></div>
                            <span>
                              {latestRiskAssessment.specific_risks.fever 
                                ? `${Math.round(latestRiskAssessment.specific_risks.fever * 100)}% risk`
                                : 'No data'}
                            </span>
                          </div>
                        </div>
                        
                        <div className="p-4 bg-gray-50 rounded-lg">
                          <h4 className="font-medium text-gray-900">Activity</h4>
                          <div className="flex items-center gap-2 mt-2">
                            <div 
                              className={`h-3 w-3 rounded-full ${
                                latestRiskAssessment.specific_risks.inactivity && 
                                latestRiskAssessment.specific_risks.inactivity > 0.7 
                                  ? 'bg-red-500' 
                                  : latestRiskAssessment.specific_risks.inactivity && 
                                    latestRiskAssessment.specific_risks.inactivity > 0.3 
                                    ? 'bg-yellow-500' 
                                    : 'bg-green-500'
                              }`}
                            ></div>
                            <span>
                              {latestRiskAssessment.specific_risks.inactivity 
                                ? `${Math.round(latestRiskAssessment.specific_risks.inactivity * 100)}% risk`
                                : 'No data'}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="text-center py-12">
                    <p className="text-gray-500">
                      {isLoading ? 'Loading risk assessment data...' : 'No risk assessment data available'}
                    </p>
                    {!isLoading && (
                      <Button 
                        onClick={generateRiskAssessment} 
                        variant="outline" 
                        className="mt-4"
                      >
                        Generate Risk Assessment
                      </Button>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="trends" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Health Risk Trends</CardTitle>
                <CardDescription>
                  Track how your health risks have changed over time
                </CardDescription>
              </CardHeader>
              <CardContent className="h-96">
                {riskAssessments && riskAssessments.length > 1 ? (
                  <RiskTrendChart riskData={riskAssessments} />
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <p className="text-gray-500">Insufficient data to display trends</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="predictions" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Future Health Predictions</CardTitle>
                <CardDescription>
                  Projected health metrics based on your historical data
                </CardDescription>
              </CardHeader>
              <CardContent className="h-96">
                {heartRateData && heartRateData.length > 0 ? (
                  <PredictionChart 
                    heartRateData={heartRateData} 
                    temperatureData={temperatureData || []} 
                    stepsData={stepsData || []} 
                  />
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <p className="text-gray-500">Insufficient data to make predictions</p>
                  </div>
                )}
              </CardContent>
              <CardFooter>
                <p className="text-xs text-gray-500">
                  Predictions are estimates based on your historical data patterns and should not replace medical advice
                </p>
              </CardFooter>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
};

export default Predictions;
