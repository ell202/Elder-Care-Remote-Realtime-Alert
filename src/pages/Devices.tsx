import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { MiBandService } from '@/services/MiBandService';
import { DeviceInfo, BluetoothDeviceInfo } from '@/types/health';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { AlertCircle, CheckCircle, Trash2, RefreshCw, PlusCircle, Smartphone, Watch, Bluetooth } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { useToast } from '@/components/ui/use-toast';
import { ApiService } from '@/services/ApiService';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ConnectionService } from '@/services/ConnectionService';
import BluetoothDeviceConnection from '@/components/BluetoothDeviceConnection';

const Devices = () => {
  const [newDeviceId, setNewDeviceId] = useState('');
  const [newDeviceModel, setNewDeviceModel] = useState('');
  const [newWatchId, setNewWatchId] = useState('');
  const [newWatchModel, setNewWatchModel] = useState('');
  const [newWatchApiKey, setNewWatchApiKey] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [syncingDeviceId, setSyncingDeviceId] = useState<number | null>(null);
  const [isTestingConnection, setIsTestingConnection] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<string | null>(null);
  const [isBluetoothSupported, setIsBluetoothSupported] = useState<boolean>(false);
  
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  // Check authentication status and Bluetooth support when component mounts
  useEffect(() => {
    const checkAuth = async () => {
      const authResponse = await ApiService.checkAuthStatus();
      if (!authResponse.success) {
        toast({
          title: "Authentication Required",
          description: "Please log in to access this page",
          variant: "destructive"
        });
        navigate('/');
      }
    };
    
    // Check if Bluetooth is supported
    setIsBluetoothSupported(ConnectionService.isBluetoothSupported());
    
    checkAuth();
  }, [navigate, toast]);
  
  // Fetch user devices
  const { data: devicesData, isLoading, isError, error } = useQuery({
    queryKey: ['devices'],
    queryFn: () => MiBandService.getUserDevices(),
    // Don't attempt to fetch if not authenticated
    enabled: !!localStorage.getItem('healthApp_auth')
  });
  
  // Register Mi Band device mutation
  const registerMiBandMutation = useMutation({
    mutationFn: (deviceData: { device_type: 'mi_band', model?: string, device_id: string }) => {
      return MiBandService.registerDevice(deviceData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['devices'] });
      setNewDeviceId('');
      setNewDeviceModel('');
      setIsDialogOpen(false);
      toast({
        title: "Device Added",
        description: "Your Mi Band device has been successfully registered.",
        variant: "default"
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error Adding Device",
        description: error.message || "There was a problem registering your device.",
        variant: "destructive"
      });
    }
  });
  
  // Register Watch device mutation
  const registerWatchMutation = useMutation({
    mutationFn: (deviceData: { device_type: 'watch', model?: string, device_id: string, api_key: string }) => {
      return MiBandService.registerDevice(deviceData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['devices'] });
      setNewWatchId('');
      setNewWatchModel('');
      setNewWatchApiKey('');
      setIsDialogOpen(false);
      toast({
        title: "Watch Connected",
        description: "Your watch has been successfully connected.",
        variant: "default"
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error Connecting Watch",
        description: error.message || "There was a problem connecting your watch.",
        variant: "destructive"
      });
    }
  });
  
  // Remove device mutation
  const removeMutation = useMutation({
    mutationFn: (deviceId: number) => {
      return MiBandService.removeDevice(deviceId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['devices'] });
      toast({
        title: "Device Removed",
        description: "The device has been successfully removed.",
        variant: "default"
      });
    }
  });
  
  // Sync device data mutation
  const syncMutation = useMutation({
    mutationFn: ({ deviceId, days }: { deviceId: number, days: number }) => {
      return MiBandService.syncDeviceData(deviceId, days);
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['devices'] });
      queryClient.invalidateQueries({ queryKey: ['metrics'] });
      toast({
        title: "Sync Complete",
        description: `Successfully synced device data. Added ${data.data?.metrics_added || 0} new metrics.`,
        variant: "default"
      });
      setSyncingDeviceId(null);
    },
    onError: () => {
      toast({
        title: "Sync Failed",
        description: "There was a problem syncing your device data.",
        variant: "destructive"
      });
      setSyncingDeviceId(null);
    }
  });
  
  // Handle Bluetooth device added
  const handleBluetoothDeviceAdded = (device: BluetoothDeviceInfo) => {
    // Invalidate devices query to refresh the list
    queryClient.invalidateQueries({ queryKey: ['devices'] });
  };
  
  // Handle Mi Band device registration
  const handleRegisterMiBand = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDeviceId.trim()) {
      toast({
        title: "Validation Error",
        description: "Device ID is required.",
        variant: "destructive"
      });
      return;
    }
    
    registerMiBandMutation.mutate({
      device_type: 'mi_band',
      model: newDeviceModel.trim() || undefined,
      device_id: newDeviceId.trim()
    });
  };
  
  // Handle Watch connection test
  const handleTestWatchConnection = async () => {
    if (!newWatchApiKey.trim()) {
      toast({
        title: "API Key Required",
        description: "Please enter your Watch API key to test the connection.",
        variant: "destructive"
      });
      return;
    }
    
    setIsTestingConnection(true);
    setConnectionStatus(null);
    
    try {
      const { WatchDataService } = await import('@/services/WatchDataService');
      const result = await WatchDataService.testConnection(newWatchApiKey.trim());
      
      if (result.success) {
        setConnectionStatus('success');
        toast({
          title: "Connection Successful",
          description: "Successfully connected to the Watch API.",
          variant: "default"
        });
      } else {
        setConnectionStatus('error');
        toast({
          title: "Connection Failed",
          description: result.error || "Failed to connect to the Watch API.",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error("Error testing watch connection:", error);
      setConnectionStatus('error');
      toast({
        title: "Connection Error",
        description: "An unexpected error occurred while testing the connection.",
        variant: "destructive"
      });
    } finally {
      setIsTestingConnection(false);
    }
  };
  
  // Handle Watch device registration
  const handleRegisterWatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWatchId.trim() || !newWatchApiKey.trim()) {
      toast({
        title: "Validation Error",
        description: "Watch ID and API key are required.",
        variant: "destructive"
      });
      return;
    }
    
    registerWatchMutation.mutate({
      device_type: 'watch',
      model: newWatchModel.trim() || undefined,
      device_id: newWatchId.trim(),
      api_key: newWatchApiKey.trim()
    });
  };
  
  // Handle device removal
  const handleRemoveDevice = (deviceId: number) => {
    if (window.confirm('Are you sure you want to remove this device?')) {
      removeMutation.mutate(deviceId);
    }
  };
  
  // Handle device sync
  const handleSyncDevice = (deviceId: number) => {
    setSyncingDeviceId(deviceId);
    syncMutation.mutate({ deviceId, days: 7 });
  };
  
  // Function to get icon based on device type
  const getDeviceIcon = (deviceType: string) => {
    switch (deviceType) {
      case 'mi_band':
        return <Smartphone className="h-4 w-4 mr-1" />;
      case 'watch':
        return <Watch className="h-4 w-4 mr-1" />;
      case 'bluetooth_watch':
        return <Bluetooth className="h-4 w-4 mr-1" />;
      default:
        return <Smartphone className="h-4 w-4 mr-1" />;
    }
  };
  
  if (isLoading) {
    return (
      <div className="container py-8">
        <h1 className="text-2xl font-bold mb-6">Connected Devices</h1>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-gray-500">Loading devices...</p>
          </div>
        </div>
      </div>
    );
  }
  
  if (isError) {
    return (
      <div className="container py-8">
        <h1 className="text-2xl font-bold mb-6">Connected Devices</h1>
        <div className="bg-red-50 border-l-4 border-red-500 p-4 mb-6">
          <div className="flex items-start">
            <AlertCircle className="h-5 w-5 text-red-500 mr-3 mt-0.5" />
            <div>
              <h3 className="text-red-800 font-medium">Error loading devices</h3>
              <p className="text-red-700 mt-1">{error?.toString() || 'Please try again later.'}</p>
              <Button 
                variant="outline" 
                className="mt-4"
                onClick={() => queryClient.invalidateQueries({ queryKey: ['devices'] })}
              >
                Retry
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }
  
  const devices = devicesData?.data || [];
  
  return (
    <div className="container py-8">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold">Connected Devices</h1>
          <p className="text-muted-foreground mt-2">
            Manage and sync your health monitoring devices
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="mt-4 md:mt-0">
              <PlusCircle className="mr-2 h-4 w-4" />
              Add Device
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Add Health Monitoring Device</DialogTitle>
            </DialogHeader>
            <Tabs defaultValue="miband" className="w-full mt-4">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="miband">Mi Band</TabsTrigger>
                <TabsTrigger value="watch">Watch API</TabsTrigger>
                <TabsTrigger value="bluetooth" disabled={!isBluetoothSupported}>Bluetooth</TabsTrigger>
              </TabsList>
              
              <TabsContent value="miband" className="mt-4">
                <form onSubmit={handleRegisterMiBand}>
                  <div className="grid gap-4 py-2">
                    <div className="grid gap-2">
                      <Label htmlFor="deviceId">Device ID</Label>
                      <Input 
                        id="deviceId"
                        placeholder="Enter Mi Band device ID" 
                        value={newDeviceId}
                        onChange={(e) => setNewDeviceId(e.target.value)}
                        required
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="model">Model (Optional)</Label>
                      <Input 
                        id="model"
                        placeholder="e.g. Mi Band 5" 
                        value={newDeviceModel}
                        onChange={(e) => setNewDeviceModel(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-3 mt-4">
                    <Button variant="outline" type="button" onClick={() => setIsDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button 
                      type="submit" 
                      disabled={registerMiBandMutation.isPending}
                    >
                      {registerMiBandMutation.isPending ? "Registering..." : "Register Device"}
                    </Button>
                  </div>
                </form>
              </TabsContent>
              
              <TabsContent value="watch" className="mt-4">
                <form onSubmit={handleRegisterWatch}>
                  <div className="grid gap-4 py-2">
                    <div className="grid gap-2">
                      <Label htmlFor="watchId">Watch ID</Label>
                      <Input 
                        id="watchId"
                        placeholder="Enter Watch identifier" 
                        value={newWatchId}
                        onChange={(e) => setNewWatchId(e.target.value)}
                        required
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="watchModel">Model (Optional)</Label>
                      <Input 
                        id="watchModel"
                        placeholder="e.g. Apple Watch Series 6" 
                        value={newWatchModel}
                        onChange={(e) => setNewWatchModel(e.target.value)}
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="apiKey">API Key</Label>
                      <div className="flex gap-2">
                        <Input 
                          id="apiKey"
                          placeholder="Enter your Watch API key" 
                          value={newWatchApiKey}
                          onChange={(e) => setNewWatchApiKey(e.target.value)}
                          type="password"
                          required
                          className="flex-1"
                        />
                        <Button 
                          type="button" 
                          variant="outline" 
                          onClick={handleTestWatchConnection}
                          disabled={isTestingConnection || !newWatchApiKey.trim()}
                        >
                          {isTestingConnection ? "Testing..." : "Test"}
                        </Button>
                      </div>
                      {connectionStatus === 'success' && (
                        <p className="text-sm text-green-600 flex items-center mt-1">
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Connection successful
                        </p>
                      )}
                      {connectionStatus === 'error' && (
                        <p className="text-sm text-red-600 flex items-center mt-1">
                          <AlertCircle className="h-3 w-3 mr-1" />
                          Connection failed. Check your API key.
                        </p>
                      )}
                      <p className="text-xs text-gray-500 mt-1">
                        Connect to the hcgateway.shuchir.dev API to retrieve your watch data
                      </p>
                    </div>
                  </div>
                  <div className="flex justify-end gap-3 mt-4">
                    <Button variant="outline" type="button" onClick={() => setIsDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button 
                      type="submit" 
                      disabled={registerWatchMutation.isPending}
                    >
                      {registerWatchMutation.isPending ? "Connecting..." : "Connect Watch"}
                    </Button>
                  </div>
                </form>
              </TabsContent>
              
              <TabsContent value="bluetooth" className="mt-4">
                <p className="text-sm text-muted-foreground mb-4">
                  Connect directly to your health device using Bluetooth. This allows your device to sync data without requiring any third-party apps or services.
                </p>
                {isBluetoothSupported ? (
                  <div className="flex justify-center">
                    <Button 
                      onClick={() => setIsDialogOpen(false)}
                      className="w-full"
                    >
                      <Bluetooth className="mr-2 h-4 w-4" />
                      Open Bluetooth Connection Panel
                    </Button>
                  </div>
                ) : (
                  <div className="bg-yellow-50 border-l-4 border-yellow-500 p-4">
                    <div className="flex items-start">
                      <AlertCircle className="h-5 w-5 text-yellow-500 mr-3 mt-0.5" />
                      <div>
                        <h3 className="text-yellow-800 font-medium">Bluetooth Not Supported</h3>
                        <p className="text-yellow-700 mt-1">
                          Your browser does not support the Web Bluetooth API. Please use Chrome or Edge.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </DialogContent>
        </Dialog>
      </div>
      
      <Tabs defaultValue="registered">
        <TabsList className="mb-6">
          <TabsTrigger value="registered">Registered Devices</TabsTrigger>
          <TabsTrigger value="bluetooth" disabled={!isBluetoothSupported}>Bluetooth Devices</TabsTrigger>
        </TabsList>
        
        <TabsContent value="registered">
          {devices.length === 0 ? (
            <div className="text-center py-16 bg-muted/20 rounded-lg border border-dashed">
              <h3 className="text-xl font-medium mb-2">No devices connected</h3>
              <p className="text-muted-foreground mb-6">
                Add a health monitoring device to start syncing your health data
              </p>
              <Button onClick={() => setIsDialogOpen(true)}>
                <PlusCircle className="mr-2 h-4 w-4" />
                Add Device
              </Button>
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {devices.map((device: DeviceInfo) => (
                <Card key={device.id} className="overflow-hidden">
                  <CardHeader className="relative">
                    <div className="flex justify-between items-center mb-1">
                      <Badge variant={device.is_active ? "default" : "outline"} className="flex items-center">
                        {getDeviceIcon(device.device_type)}
                        {device.device_type === 'watch' ? 'Watch' : 
                         device.device_type === 'bluetooth_watch' ? 'Bluetooth Watch' : 
                         device.device_type.replace('_', ' ')}
                      </Badge>
                      {device.is_active && (
                        <div className="flex items-center text-green-600">
                          <CheckCircle className="h-4 w-4 mr-1" />
                          <span className="text-xs">Active</span>
                        </div>
                      )}
                    </div>
                    <CardTitle>
                      {device.model || (device.device_type === 'watch' ? "Watch Device" : 
                                       device.device_type === 'bluetooth_watch' ? "Bluetooth Device" : 
                                       "Mi Band Device")}
                    </CardTitle>
                    <CardDescription>
                      ID: {device.device_id.substring(0, 8)}...
                      {device.last_sync && (
                        <div className="mt-1">
                          Last synced: {new Date(device.last_sync).toLocaleString()}
                        </div>
                      )}
                    </CardDescription>
                  </CardHeader>
                  <Separator />
                  <CardFooter className="pt-4">
                    <div className="flex justify-between w-full">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleRemoveDevice(device.id!)}
                        disabled={removeMutation.isPending}
                      >
                        <Trash2 className="h-4 w-4 mr-1" />
                        Remove
                      </Button>
                      <Button 
                        size="sm"
                        onClick={() => handleSyncDevice(device.id!)}
                        disabled={syncingDeviceId === device.id}
                      >
                        {syncingDeviceId === device.id ? (
                          <>
                            <div className="animate-spin rounded-full h-4 w-4 border-2 border-b-0 border-white mr-2"></div>
                            Syncing...
                          </>
                        ) : (
                          <>
                            <RefreshCw className="h-4 w-4 mr-1" />
                            Sync Data
                          </>
                        )}
                      </Button>
                    </div>
                  </CardFooter>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
        
        <TabsContent value="bluetooth">
          <BluetoothDeviceConnection onDeviceAdded={handleBluetoothDeviceAdded} />
        </TabsContent>
      </Tabs>
      
      <div className="mt-8">
        <h2 className="text-xl font-bold mb-4">How to connect your devices</h2>
        <div className="bg-muted/20 p-6 rounded-lg">
          <Tabs defaultValue="miband">
            <TabsList>
              <TabsTrigger value="miband">Mi Band</TabsTrigger>
              <TabsTrigger value="watch">Watch API</TabsTrigger>
              <TabsTrigger value="bluetooth" disabled={!isBluetoothSupported}>Bluetooth</TabsTrigger>
            </TabsList>
            
            <TabsContent value="miband" className="mt-4">
              <ol className="list-decimal list-inside space-y-3">
                <li>Make sure your Mi Band is charged and within Bluetooth range.</li>
                <li>Find your Mi Band device ID in the Mi Fit app settings.</li>
                <li>Click "Add Device" and enter the device ID.</li>
                <li>Once connected, click "Sync Data" to import your health metrics.</li>
                <li>Your heart rate, steps, and temperature data will be available in the dashboard.</li>
              </ol>
            </TabsContent>
            
            <TabsContent value="watch" className="mt-4">
              <ol className="list-decimal list-inside space-y-3">
                <li>Ensure your watch is set up to work with the hcgateway.shuchir.dev API.</li>
                <li>Obtain your unique API key from the Watch API portal.</li>
                <li>Click "Add Device", select the Watch tab, and enter your device information.</li>
                <li>Test the connection to make sure your API key is valid.</li>
                <li>Once connected, click "Sync Data" to import your health metrics.</li>
              </ol>
            </TabsContent>
            
            <TabsContent value="bluetooth" className="mt-4">
              <ol className="list-decimal list-inside space-y-3">
                <li>Make sure your Bluetooth health device is turned on and in pairing mode.</li>
                <li>Go to the Bluetooth Devices tab and click "Scan for Bluetooth Devices".</li>
                <li>Select your device from the list of available devices.</li>
                <li>Grant permission when prompted by your browser to connect to the device.</li>
                <li>Once connected, click "Sync Data" to read health metrics directly from your device.</li>
                <li>Note: This feature requires a browser that supports the Web Bluetooth API (Chrome, Edge, etc.).</li>
              </ol>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
};

export default Devices;
