
import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { KotlinBridgeService } from '@/services/KotlinBridgeService';
import { toast } from 'sonner';

const KotlinModuleSetup: React.FC = () => {
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [isConnecting, setIsConnecting] = useState<boolean>(false);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [isMonitoring, setIsMonitoring] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [qrCode, setQrCode] = useState<string>('');
  
  useEffect(() => {
    // Check if the Kotlin module is already connected
    const connected = KotlinBridgeService.isModuleConnected();
    setIsConnected(connected);
    
    // Generate QR code payload
    if (connected) {
      setQrCode(KotlinBridgeService.generatePairingQRCode());
    }
  }, []);
  
  // Connect to the Kotlin module
  const handleConnect = async () => {
    setIsConnecting(true);
    
    // Start progress animation
    let progressVal = 0;
    const interval = setInterval(() => {
      progressVal += 5;
      setProgress(Math.min(progressVal, 95)); // Cap at 95% until complete
      if (progressVal >= 100) clearInterval(interval);
    }, 150);
    
    try {
      const result = await KotlinBridgeService.connectModule();
      
      if (result.success) {
        setIsConnected(true);
        setQrCode(KotlinBridgeService.generatePairingQRCode());
        toast.success('Kotlin module connected successfully!');
        setProgress(100);
      } else {
        toast.error(`Failed to connect: ${result.error}`);
        setProgress(0);
      }
    } catch (error) {
      toast.error('An error occurred while connecting to the Kotlin module');
      setProgress(0);
    } finally {
      setIsConnecting(false);
      clearInterval(interval);
    }
  };
  
  // Start scanning for devices
  const handleStartScan = async () => {
    if (!isConnected) {
      toast.error('Kotlin module is not connected. Please connect it first.');
      return;
    }
    
    setIsScanning(true);
    
    try {
      const result = await KotlinBridgeService.startScan({
        deviceTypes: ['mi_band', 'watch'],
        timeout: 30000
      });
      
      if (result.success) {
        toast.success('Started scanning for devices');
        
        // Simulate finding a device after 2 seconds
        setTimeout(() => {
          toast.info('Found a new device: Mi Band 6');
          setTimeout(() => {
            simulateDeviceConnection();
          }, 1000);
        }, 2000);
      } else {
        toast.error(`Failed to start scan: ${result.error}`);
      }
    } catch (error) {
      toast.error('An error occurred while scanning for devices');
    }
  };
  
  // Simulate connecting to a found device
  const simulateDeviceConnection = async () => {
    try {
      const deviceId = 'miband-' + Math.floor(Math.random() * 10000);
      const result = await KotlinBridgeService.connectToDevice(deviceId);
      
      if (result.success) {
        toast.success(`Connected to device: ${result.data?.model}`);
        setIsScanning(false);
      }
    } catch (error) {
      toast.error('An error occurred while connecting to device');
    }
  };
  
  // Toggle real-time monitoring
  const toggleMonitoring = async () => {
    if (isMonitoring) {
      // Stop monitoring
      try {
        const result = await KotlinBridgeService.stopMonitoring();
        
        if (result.success) {
          setIsMonitoring(false);
          toast.success('Stopped real-time monitoring');
        } else {
          toast.error(`Failed to stop monitoring: ${result.error}`);
        }
      } catch (error) {
        toast.error('An error occurred while stopping monitoring');
      }
    } else {
      // Start monitoring
      try {
        const result = await KotlinBridgeService.startMonitoring({
          metrics: ['heart_rate', 'steps', 'temperature'],
          interval: 60000
        });
        
        if (result.success) {
          setIsMonitoring(true);
          toast.success('Started real-time monitoring');
          
          // Simulate receiving data every 10 seconds
          simulateDataReceived();
        } else {
          toast.error(`Failed to start monitoring: ${result.error}`);
        }
      } catch (error) {
        toast.error('An error occurred while starting monitoring');
      }
    }
  };
  
  // Simulate receiving data from the watch
  const simulateDataReceived = () => {
    if (!isMonitoring) return;
    
    // Generate random health data
    const heartRate = Math.floor(Math.random() * 40) + 60; // 60-100 bpm
    
    // Show a notification with the data
    toast.info(`Received heart rate data: ${heartRate} bpm`, {
      duration: 3000
    });
    
    // Schedule next data simulation if still monitoring
    setTimeout(() => {
      if (isMonitoring) {
        simulateDataReceived();
      }
    }, 10000);
  };
  
  // Manually sync data
  const handleSync = async () => {
    try {
      const result = await KotlinBridgeService.syncData();
      
      if (result.success) {
        toast.success(`Synced ${result.data?.metrics_added} metrics`);
      } else {
        toast.error(`Failed to sync data: ${result.error}`);
      }
    } catch (error) {
      toast.error('An error occurred while syncing data');
    }
  };
  
  // Disconnect the Kotlin module
  const handleDisconnect = () => {
    KotlinBridgeService.disconnectModule();
    setIsConnected(false);
    setIsScanning(false);
    setIsMonitoring(false);
    setQrCode('');
    toast.success('Disconnected from Kotlin module');
  };
  
  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          Kotlin Watch Module
          {isConnected && (
            <Badge variant="success" className="bg-green-500">
              Connected
            </Badge>
          )}
        </CardTitle>
        <CardDescription>
          Connect to the native Kotlin module for enhanced watch integration
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!isConnected ? (
          <>
            <Alert>
              <AlertTitle>Native functionality</AlertTitle>
              <AlertDescription>
                The Kotlin module provides enhanced watch connectivity with background 
                sync, improved battery life, and more device compatibility.
              </AlertDescription>
            </Alert>
            
            {isConnecting && (
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Connecting to module...</span>
                  <span>{progress}%</span>
                </div>
                <Progress value={progress} className="h-2" />
              </div>
            )}
          </>
        ) : (
          <div className="space-y-4">
            <Alert>
              <AlertTitle>Module connected!</AlertTitle>
              <AlertDescription>
                The Kotlin module is now ready to use. You can scan for devices or start real-time monitoring.
                Scan the QR code on your Android device to pair with the web app.
              </AlertDescription>
            </Alert>
            
            <div className="border border-gray-200 dark:border-gray-800 rounded-md p-4 bg-gray-50 dark:bg-gray-900">
              <div className="text-center mb-2 text-sm text-gray-500">
                Scan this QR code with the Android app
              </div>
              
              {/* This would be a real QR code in production */}
              <div className="w-48 h-48 mx-auto bg-white dark:bg-black border-2 border-gray-300 dark:border-gray-700 flex items-center justify-center">
                <span className="text-xs text-center text-gray-400">
                  [QR Code Placeholder]<br />
                  {qrCode ? `Payload: ${qrCode.substring(0, 20)}...` : 'Loading...'}
                </span>
              </div>
            </div>
            
            <Separator />
            
            <div className="space-y-2">
              <h4 className="font-medium text-sm">Device Actions</h4>
              <div className="flex flex-wrap gap-2">
                <Button 
                  variant="outline" 
                  onClick={handleStartScan}
                  disabled={isScanning}
                >
                  {isScanning ? 'Scanning...' : 'Scan for Devices'}
                </Button>
                
                <Button
                  variant={isMonitoring ? "destructive" : "outline"}
                  onClick={toggleMonitoring}
                >
                  {isMonitoring ? 'Stop Monitoring' : 'Start Monitoring'}
                </Button>
                
                <Button 
                  variant="outline"
                  onClick={handleSync}
                >
                  Sync Data Now
                </Button>
              </div>
            </div>
          </div>
        )}
      </CardContent>
      <CardFooter className="flex justify-between">
        {!isConnected ? (
          <Button onClick={handleConnect} disabled={isConnecting}>
            {isConnecting ? 'Connecting...' : 'Connect Kotlin Module'}
          </Button>
        ) : (
          <Button variant="outline" onClick={handleDisconnect}>
            Disconnect Module
          </Button>
        )}
      </CardFooter>
    </Card>
  );
};

export default KotlinModuleSetup;
