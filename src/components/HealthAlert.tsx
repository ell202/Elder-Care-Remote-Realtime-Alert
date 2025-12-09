
import React from 'react';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Bell } from 'lucide-react';

interface HealthAlertProps {
  title: string;
  message: string;
  type?: 'info' | 'warning' | 'critical';
  onDismiss?: () => void;
}

const HealthAlert: React.FC<HealthAlertProps> = ({ 
  title, 
  message, 
  type = 'info',
  onDismiss 
}) => {
  const getVariant = () => {
    return type === 'critical' ? 'destructive' : 'default';
  };
  
  return (
    <Alert variant={getVariant()} className="mb-4">
      <Bell className="h-4 w-4" />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  );
};

export default HealthAlert;
