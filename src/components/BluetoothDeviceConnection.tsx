
import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/components/ui/use-toast';
import { BluetoothService } from '@/services/BluetoothService';
import { BluetoothDeviceInfo } from '@/types/health';
import { Bluetooth, BluetoothOff, BluetoothConnected, BluetoothSearching, RefreshCw, Trash2 } from 'lucide-react';

interface BluetoothDeviceConnectionProps {
  onDeviceAdded?: (deviceInfo: BluetoothDeviceInfo) => void;
}

const BluetoothDeviceConnection: React.FC<BluetoothDeviceConnectionProps> = ({ onDeviceAdded }) => {
  const [isSupported, setIsSupported] = useState<boolean>(false);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [pairedDevices, setPairedDevices] = useState<BluetoothDeviceInfo[]>([]);
  const [syncingDeviceId, setSyncingDeviceId] = useState<string | null>(null);
  const { toast } = useToast();

  // Check for Web Bluetooth API support and load paired devices
  useEffect(() => {
    setIsSupported(BluetoothService.isSupported());
    refreshPairedDevices();
  }, []);

  // Refresh the list of paired devices from localStorage
  const refreshPairedDevices = () => {
    const devices = BluetoothService.getPairedDevices();
    setPairedDevices(devices);
  };

  // Handle scanning for new devices
  const handleScan = async () => {
    if (!isSupported) {
      toast({
        title: "Bluetooth Not Supported",
        description: "Your browser does not support the Web Bluetooth API. Try using Chrome or Edge.",
        variant: "destructive"
      });
      return;
    }

    setIsScanning(true);
    
    try {
      const response = await BluetoothService.requestDevice();
      
      if (response.success && response.data) {
        toast({
          title: "Device Connected",
          description: `Successfully connected to ${response.data.name}`,
          variant: "default"
        });
        
        // Register the device in the system
        const registerResponse = await BluetoothService.registerDevice(response.data);
        
        if (registerResponse.success && registerResponse.data && onDeviceAdded) {
          onDeviceAdded(response.data);
        }
        
        refreshPairedDevices();
      } else {
        toast({
          title: "Connection Failed",
          description: response.error || "Failed to connect to device",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Error scanning for devices:', error);
      toast({
        title: "Scan Error",
        description: (error as Error).message || "An error occurred while scanning for devices",
        variant: "destructive"
      });
    } finally {
      setIsScanning(false);
    }
  };

  // Handle connecting to a previously paired device
  const handleConnect = async (deviceId: string) => {
    try {
      const response = await BluetoothService.connectToDevice(deviceId);
      
      if (response.success) {
        toast({
          title: "Device Connected",
          description: `Successfully connected to ${response.data?.name || 'device'}`,
          variant: "default"
        });
        
        refreshPairedDevices();
      } else {
        toast({
          title: "Connection Failed",
          description: response.error || "Failed to connect to device",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Error connecting to device:', error);
      toast({
        title: "Connection Error",
        description: (error as Error).message || "An error occurred while connecting to the device",
        variant: "destructive"
      });
    }
  };

  // Handle syncing data from a device
  const handleSync = async (deviceId: string) => {
    setSyncingDeviceId(deviceId);
    
    try {
      const response = await BluetoothService.syncData(deviceId);
      
      if (response.success) {
        toast({
          title: "Sync Completed",
          description: `Successfully synced ${response.data?.metrics_added || 0} metrics from device`,
          variant: "default"
        });
        
        refreshPairedDevices();
      } else {
        toast({
          title: "Sync Failed",
          description: response.error || "Failed to sync data from device",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Error syncing data:', error);
      toast({
        title: "Sync Error",
        description: (error as Error).message || "An error occurred while syncing data",
        variant: "destructive"
      });
    } finally {
      setSyncingDeviceId(null);
    }
  };

  // Handle removing a paired device
  const handleRemove = (deviceId: string) => {
    try {
      BluetoothService.removePairedDevice(deviceId);
      toast({
        title: "Device Removed",
        description: "Device has been removed from paired devices",
        variant: "default"
      });
      refreshPairedDevices();
    } catch (error) {
      console.error('Error removing device:', error);
      toast({
        title: "Remove Error",
        description: "An error occurred while removing the device",
        variant: "destructive"
      });
    }
  };

  // Get connection status icon
  const getConnectionIcon = (device: BluetoothDeviceInfo) => {
    if (device.connected) {
      return <BluetoothConnected className="h-4 w-4 mr-1" />;
    }
    return <Bluetooth className="h-4 w-4 mr-1" />;
  };

  return (
    <div className="space-y-4">
      {!isSupported && (
        <div className="bg-yellow-50 border-l-4 border-yellow-500 p-4 mb-6">
          <div className="flex items-start">
            <BluetoothOff className="h-5 w-5 text-yellow-500 mr-3 mt-0.5" />
            <div>
              <h3 className="text-yellow-800 font-medium">Bluetooth API not supported</h3>
              <p className="text-yellow-700 mt-1">
                Your browser does not support the Web Bluetooth API. 
                Please use Chrome, Edge, or another browser that supports this feature.
              </p>
            </div>
          </div>
        </div>
      )}
      
      <div className="flex justify-center mb-6">
        <Button 
          onClick={handleScan}
          disabled={isScanning || !isSupported}
          size="lg"
          className="gap-2"
        >
          {isScanning ? (
            <>
              <BluetoothSearching className="animate-pulse h-5 w-5" />
              Scanning...
            </>
          ) : (
            <>
              <BluetoothSearching className="h-5 w-5" />
              Scan for Bluetooth Devices
            </>
          )}
        </Button>
      </div>
      
      {pairedDevices.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {pairedDevices.map((device) => (
            <Card key={device.id} className="overflow-hidden">
              <CardHeader>
                <div className="flex justify-between items-center mb-1">
                  <Badge variant={device.connected ? "default" : "outline"} className="flex items-center">
                    {getConnectionIcon(device)}
                    Bluetooth Device
                  </Badge>
                  {device.services.length > 0 && (
                    <div className="flex items-center text-green-600 text-xs">
                      {device.services.length} services
                    </div>
                  )}
                </div>
                <CardTitle>{device.name}</CardTitle>
                <CardDescription>
                  ID: {device.deviceId.substring(0, 8)}...
                  {device.lastConnected && (
                    <div className="mt-1">
                      Last connected: {new Date(device.lastConnected).toLocaleString()}
                    </div>
                  )}
                </CardDescription>
              </CardHeader>
              
              {device.services.length > 0 && (
                <CardContent className="pt-0">
                  <div className="flex flex-wrap gap-1">
                    {device.services.includes('heart_rate') && (
                      <Badge variant="outline" className="bg-red-50">Heart Rate</Badge>
                    )}
                    {device.services.includes('health_thermometer') && (
                      <Badge variant="outline" className="bg-blue-50">Temperature</Badge>
                    )}
                    {device.services.includes('fitness') && (
                      <Badge variant="outline" className="bg-green-50">Steps</Badge>
                    )}
                  </div>
                </CardContent>
              )}
              
              <Separator />
              
              <CardFooter className="pt-4">
                <div className="flex justify-between w-full">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleRemove(device.id)}
                  >
                    <Trash2 className="h-4 w-4 mr-1" />
                    Remove
                  </Button>
                  <Button 
                    size="sm"
                    onClick={() => device.connected ? handleSync(device.id) : handleConnect(device.id)}
                    disabled={syncingDeviceId === device.id}
                  >
                    {syncingDeviceId === device.id ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-2 border-b-0 border-white mr-2"></div>
                        Syncing...
                      </>
                    ) : device.connected ? (
                      <>
                        <RefreshCw className="h-4 w-4 mr-1" />
                        Sync Data
                      </>
                    ) : (
                      <>
                        <BluetoothConnected className="h-4 w-4 mr-1" />
                        Connect
                      </>
                    )}
                  </Button>
                </div>
              </CardFooter>
            </Card>
          ))}
        </div>
      ) : (
        <div className="text-center py-16 bg-muted/20 rounded-lg border border-dashed">
          <BluetoothOff className="h-12 w-12 mx-auto text-muted-foreground" />
          <h3 className="text-xl font-medium mt-4 mb-2">No Bluetooth devices paired</h3>
          <p className="text-muted-foreground mb-6">
            Scan for Bluetooth devices to connect and sync health data directly
          </p>
        </div>
      )}
      
      <div className="bg-muted/20 p-6 rounded-lg mt-6">
        <h3 className="text-lg font-medium mb-3">About Bluetooth Device Connection</h3>
        <p className="mb-3 text-sm text-muted-foreground">
          The Web Bluetooth API allows your browser to connect directly to Bluetooth Low Energy (BLE) devices. 
          This means your health data is transferred directly from your device to your browser without going through a third-party service.
        </p>
        <div className="text-sm text-muted-foreground space-y-2">
          <p><strong>Supported Devices:</strong> Compatible with most Bluetooth health devices that implement standard GATT services for heart rate, steps, and temperature.</p>
          <p><strong>Privacy:</strong> Your data is processed locally in your browser. When connected to our backend, data can be securely stored in your account.</p>
          <p><strong>Limitations:</strong> Web Bluetooth API is not supported in all browsers. For best results, use Chrome or Edge.</p>
        </div>
      </div>
    </div>
  );
};

export default BluetoothDeviceConnection;
