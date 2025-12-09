
import React, { useState, useEffect } from 'react';
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Wifi, WifiOff } from "lucide-react";
import { ConnectionService } from '@/services/ConnectionService';

interface ConnectionStatusProps {
  onConnectionChange?: (isConnected: boolean) => void;
}

const ConnectionStatus: React.FC<ConnectionStatusProps> = ({ onConnectionChange }) => {
  const [isConnected, setIsConnected] = useState<boolean | null>(null);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);

  useEffect(() => {
    checkConnection();
    
    // Check connection every 30 seconds
    const interval = setInterval(() => {
      checkConnection();
    }, 30000);
    
    return () => clearInterval(interval);
  }, []);

  const checkConnection = async () => {
    const connected = await ConnectionService.checkConnection();
    setIsConnected(connected);
    setLastChecked(new Date());
    
    if (onConnectionChange) {
      onConnectionChange(connected);
    }
  };

  const handleRetry = async () => {
    setIsConnected(null); // Show loading state
    await checkConnection();
  };

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Badge 
            variant={isConnected === null ? "outline" : isConnected ? "default" : "destructive"}
            className="cursor-pointer flex items-center gap-1"
            onClick={handleRetry}
          >
            {isConnected === null ? (
              <div className="flex items-center gap-1">
                <span className="animate-pulse">Checking</span>
              </div>
            ) : isConnected ? (
              <div className="flex items-center gap-1">
                <Wifi className="h-3 w-3" />
                <span>Backend Connected</span>
              </div>
            ) : (
              <div className="flex items-center gap-1">
                <WifiOff className="h-3 w-3" />
                <span>Using Local Data</span>
              </div>
            )}
          </Badge>
        </TooltipTrigger>
        <TooltipContent>
          <div className="text-xs">
            {isConnected === null ? 
              "Checking backend connection..." : 
              isConnected ? 
                "Connected to backend server" :
                "Using local data (backend unavailable)"
            }
            {lastChecked && (
              <div className="mt-1 text-gray-400">
                Last checked: {lastChecked.toLocaleTimeString()}
              </div>
            )}
            <div className="mt-1">Click to check again</div>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

export default ConnectionStatus;
