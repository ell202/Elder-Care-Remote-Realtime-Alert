
import React, { useState, useEffect } from 'react';
import Layout from '@/components/Layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import HealthChart from '@/components/HealthChart';
import { DatabaseService } from '@/services/DatabaseService';
import { MLService } from '@/services/MLService';
import { useQuery } from '@tanstack/react-query';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import RiskLevelIndicator from '@/components/RiskLevelIndicator';
import { Patient, HealthRiskAssessment } from '@/types/health';
import ConnectionStatus from '@/components/ConnectionStatus';
import { Heart, Thermometer, Activity, Info } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import VitalSignCard from '@/components/VitalSignCard';
import PatientCard from '@/components/PatientCard';

// Mock patients data
const mockPatients: Patient[] = [
  {
    id: '1',
    name: 'John Doe',
    age: 42,
    gender: 'Male',
    riskLevel: 'low',
    lastUpdated: new Date(Date.now() - 1000 * 60 * 60 * 2), // 2 hours ago
    imageUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=John'
  },
  {
    id: '2',
    name: 'Jane Smith',
    age: 68,
    gender: 'Female',
    riskLevel: 'moderate',
    lastUpdated: new Date(Date.now() - 1000 * 60 * 35), // 35 minutes ago
    imageUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Jane'
  },
  {
    id: '3',
    name: 'Robert Johnson',
    age: 73,
    gender: 'Male',
    riskLevel: 'high',
    lastUpdated: new Date(Date.now() - 1000 * 60 * 5), // 5 minutes ago
    imageUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Robert'
  },
  {
    id: '4',
    name: 'Emily Davis',
    age: 35,
    gender: 'Female',
    riskLevel: 'low',
    lastUpdated: new Date(Date.now() - 1000 * 60 * 60 * 12), // 12 hours ago
    imageUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Emily'
  },
  {
    id: '5',
    name: 'Michael Wilson',
    age: 59,
    gender: 'Male',
    riskLevel: 'moderate',
    lastUpdated: new Date(Date.now() - 1000 * 60 * 60 * 1), // 1 hour ago
    imageUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Michael'
  }
];

const PatientMonitoring: React.FC = () => {
  const [activeTab, setActiveTab] = useState('heartRate');
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [riskAssessment, setRiskAssessment] = useState<HealthRiskAssessment | null>(null);
  const [patients, setPatients] = useState<Patient[]>(mockPatients);
  const { toast } = useToast();
  
  // Fetch metrics for patient view
  const { data: heartRateData, isLoading: isLoadingHeartRate, error: heartRateError } = useQuery({
    queryKey: ['heartRate', selectedPatient?.id],
    queryFn: () => DatabaseService.getHealthMetrics('heart_rate'),
  });
  
  const { data: temperatureData, isLoading: isLoadingTemp, error: tempError } = useQuery({
    queryKey: ['temperature', selectedPatient?.id],
    queryFn: () => DatabaseService.getHealthMetrics('temperature'),
  });
  
  const { data: stepsData, isLoading: isLoadingSteps, error: stepsError } = useQuery({
    queryKey: ['steps', selectedPatient?.id],
    queryFn: () => DatabaseService.getHealthMetrics('steps'),
  });

  // Handle patient selection
  const handlePatientSelect = (patient: Patient) => {
    setSelectedPatient(patient);
    toast({
      title: "Patient Selected",
      description: `Displaying data for ${patient.name}`,
    });
  };

  // Select first patient by default
  useEffect(() => {
    if (patients.length > 0 && !selectedPatient) {
      setSelectedPatient(patients[0]);
    }
  }, [patients, selectedPatient]);

  // Get risk assessment when metrics data is available
  useEffect(() => {
    if (heartRateData && temperatureData && stepsData) {
      const fetchRiskAssessment = async () => {
        try {
          const assessment = await MLService.getHealthRiskAssessment(
            heartRateData, 
            temperatureData, 
            stepsData
          );
          setRiskAssessment(assessment);
        } catch (error) {
          console.error('Error fetching risk assessment:', error);
        }
      };
      
      fetchRiskAssessment();
    }
  }, [heartRateData, temperatureData, stepsData]);

  // Format timestamp for recent updates
  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Generate recent updates based on available data
  const generateRecentUpdates = () => {
    const updates = [];
    
    if (heartRateData && heartRateData.length > 0) {
      const latestHR = heartRateData[heartRateData.length - 1];
      updates.push({
        time: new Date(latestHR.timestamp),
        event: `Heart rate measured at ${latestHR.value} bpm`,
        type: 'heart_rate'
      });
    }
    
    if (temperatureData && temperatureData.length > 0) {
      const latestTemp = temperatureData[temperatureData.length - 1];
      updates.push({
        time: new Date(latestTemp.timestamp),
        event: `Temperature measured at ${latestTemp.value}°C`,
        type: 'temperature'
      });
    }
    
    if (stepsData && stepsData.length > 0) {
      const latestSteps = stepsData[stepsData.length - 1];
      updates.push({
        time: new Date(latestSteps.timestamp),
        event: `Step count updated to ${latestSteps.value}`,
        type: 'steps'
      });
    }
    
    // Sort by most recent
    return updates.sort((a, b) => b.time.getTime() - a.time.getTime());
  };

  // Loading state for the entire page
  const isLoading = isLoadingHeartRate || isLoadingTemp || isLoadingSteps;
  const hasError = heartRateError || tempError || stepsError;
  const recentUpdates = generateRecentUpdates();

  return (
    <Layout>
      <div className="container mx-auto py-4 max-w-7xl">
        {/* Header with action buttons and connection status */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold text-sky-800">Patient Monitoring</h1>
            <p className="text-gray-600">Monitor and manage patient health data</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="self-end mb-2 sm:mb-0">
              <ConnectionStatus />
            </div>
            <div className="flex gap-2">
              <Button variant="outline">
                Export Data
              </Button>
              <Button className="bg-sky-600 hover:bg-sky-700">
                Add New Patient
              </Button>
            </div>
          </div>
        </div>
        
        {/* Patient cards - horizontally scrollable on mobile */}
        <div className="mb-8">
          <h2 className="text-xl font-semibold mb-4 text-gray-700">Patients</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 overflow-x-auto pb-2">
            {patients.map(patient => (
              <PatientCard
                key={patient.id}
                patient={patient}
                isSelected={selectedPatient?.id === patient.id}
                onClick={() => handlePatientSelect(patient)}
              />
            ))}
          </div>
        </div>
          
        {/* Patient details section */}
        <div className="space-y-6">
          {/* Display loading state if data is loading */}
          {isLoading && (
            <div className="flex items-center justify-center h-32">
              <div className="animate-pulse text-sky-600">Loading patient data...</div>
            </div>
          )}
          
          {/* Show error message if there's an error */}
          {hasError && !isLoading && (
            <Card className="bg-red-50 border-red-200">
              <CardContent className="p-6 text-center">
                <Info className="h-8 w-8 text-red-500 mx-auto mb-2" />
                <h3 className="text-lg font-medium text-red-700">Error Loading Data</h3>
                <p className="text-red-600 mt-1">There was a problem fetching patient data. Please try again.</p>
              </CardContent>
            </Card>
          )}
          
          {/* Patient information and vital signs */}
          {!isLoading && !hasError && selectedPatient && (
            <>
              {/* Vital signs row */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <VitalSignCard
                  title="Heart Rate"
                  value={heartRateData && heartRateData.length > 0 ? `${heartRateData[heartRateData.length - 1].value} bpm` : null}
                  icon={Heart}
                  normalRange="60-100 bpm"
                  bgColorClass="bg-gradient-to-br from-sky-50 to-blue-50"
                  textColorClass="text-sky-700"
                  borderColorClass="border-sky-200"
                  iconColorClass="text-sky-600"
                />
                
                <VitalSignCard
                  title="Temperature"
                  value={temperatureData && temperatureData.length > 0 ? `${temperatureData[temperatureData.length - 1].value} °C` : null}
                  icon={Thermometer}
                  normalRange="36.5-37.5 °C"
                  bgColorClass="bg-gradient-to-br from-orange-50 to-amber-50"
                  textColorClass="text-orange-700"
                  borderColorClass="border-orange-200"
                  iconColorClass="text-orange-600"
                />
                
                <VitalSignCard
                  title="Daily Steps"
                  value={stepsData && stepsData.length > 0 ? stepsData[stepsData.length - 1].value : null}
                  icon={Activity}
                  normalRange="Goal: 10,000 steps"
                  bgColorClass="bg-gradient-to-br from-green-50 to-emerald-50"
                  textColorClass="text-green-700"
                  borderColorClass="border-green-200"
                  iconColorClass="text-green-600"
                />
              </div>
              
              {/* Health metrics and risk assessment */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Health metrics chart */}
                <div className="lg:col-span-2">
                  <Card className="shadow-sm">
                    <CardHeader className="border-b pb-3">
                      <CardTitle className="text-lg">Health Metrics</CardTitle>
                    </CardHeader>
                    <CardContent className="p-0">
                      <Tabs defaultValue="heartRate" value={activeTab} onValueChange={setActiveTab} className="w-full">
                        <div className="border-b">
                          <TabsList className="w-full justify-start rounded-none bg-transparent">
                            <TabsTrigger 
                              value="heartRate" 
                              className="data-[state=active]:border-b-2 data-[state=active]:border-sky-600 data-[state=active]:text-sky-700 data-[state=active]:shadow-none rounded-none"
                            >
                              Heart Rate
                            </TabsTrigger>
                            <TabsTrigger 
                              value="temperature" 
                              className="data-[state=active]:border-b-2 data-[state=active]:border-sky-600 data-[state=active]:text-sky-700 data-[state=active]:shadow-none rounded-none"
                            >
                              Temperature
                            </TabsTrigger>
                            <TabsTrigger 
                              value="activity" 
                              className="data-[state=active]:border-b-2 data-[state=active]:border-sky-600 data-[state=active]:text-sky-700 data-[state=active]:shadow-none rounded-none"
                            >
                              Activity
                            </TabsTrigger>
                          </TabsList>
                        </div>
                        <TabsContent value="heartRate" className="p-4">
                          <div className="h-64 w-full">
                            <HealthChart 
                              data={heartRateData || []} 
                              metricType="heart_rate" 
                              thresholdValue={100}
                              thresholdLabel="High HR"
                            />
                          </div>
                        </TabsContent>
                        <TabsContent value="temperature" className="p-4">
                          <div className="h-64 w-full">
                            <HealthChart 
                              data={temperatureData || []} 
                              metricType="temperature" 
                              thresholdValue={37.5}
                              thresholdLabel="Fever"
                            />
                          </div>
                        </TabsContent>
                        <TabsContent value="activity" className="p-4">
                          <div className="h-64 w-full">
                            <HealthChart 
                              data={stepsData || []} 
                              metricType="steps" 
                              thresholdValue={5000}
                              thresholdLabel="Daily goal"
                            />
                          </div>
                        </TabsContent>
                      </Tabs>
                    </CardContent>
                  </Card>
                </div>
                
                {/* Risk Assessment and Recent Updates */}
                <div className="space-y-6">
                  {/* Risk Assessment card */}
                  <Card className="shadow-sm">
                    <CardHeader className="border-b pb-3">
                      <CardTitle className="text-lg">Risk Assessment</CardTitle>
                    </CardHeader>
                    <CardContent className="p-6 flex flex-col items-center">
                      {riskAssessment ? (
                        <RiskLevelIndicator 
                          riskLevel={riskAssessment.risk_level} 
                          showTooltip={true}
                          tooltipContent={riskAssessment.message}
                        />
                      ) : (
                        <RiskLevelIndicator 
                          riskLevel="low" 
                          showTooltip={true}
                          tooltipContent="All vital signs within normal ranges"
                        />
                      )}
                      <div className="mt-4 text-center">
                        <p className="text-sm text-gray-600">Last assessment: {riskAssessment ? 
                          new Date(riskAssessment.timestamp).toLocaleString() : 
                          "Today, 10:30 AM"}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                  
                  {/* Recent Updates card */}
                  <Card className="shadow-sm">
                    <CardHeader className="border-b pb-3">
                      <CardTitle className="text-lg">Recent Updates</CardTitle>
                    </CardHeader>
                    <CardContent className="p-0 max-h-64 overflow-y-auto">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-gray-50 hover:bg-gray-50">
                            <TableHead className="w-[100px]">Time</TableHead>
                            <TableHead>Event</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {recentUpdates.length > 0 ? (
                            recentUpdates.map((update, index) => (
                              <TableRow key={index}>
                                <TableCell className="text-xs text-gray-500">{formatTime(update.time)}</TableCell>
                                <TableCell>
                                  <div className="flex items-start gap-2">
                                    <div className={`h-2.5 w-2.5 rounded-full mt-1.5 ${
                                      update.type === 'heart_rate' ? 'bg-sky-500' : 
                                      update.type === 'temperature' ? 'bg-orange-500' : 'bg-green-500'
                                    }`}></div>
                                    <p className="text-sm">{update.event}</p>
                                  </div>
                                </TableCell>
                              </TableRow>
                            ))
                          ) : (
                            <TableRow>
                              <TableCell colSpan={2} className="text-center py-6 text-gray-500">
                                No recent updates available
                              </TableCell>
                            </TableRow>
                          )}
                        </TableBody>
                      </Table>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default PatientMonitoring;
