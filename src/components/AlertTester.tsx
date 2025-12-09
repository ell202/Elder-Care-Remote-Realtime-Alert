
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { AlertService } from '@/services/AlertService';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const AlertTester: React.FC = () => {
  const [title, setTitle] = useState('Test Alert');
  const [message, setMessage] = useState('This is a test alert message');
  const [severity, setSeverity] = useState<'info' | 'warning' | 'critical'>('info');
  
  const handleSendAlert = async () => {
    await AlertService.sendAlert(title, message, severity);
  };
  
  return (
    <Card>
      <CardHeader>
        <CardTitle>Test Alert System</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="alert-title">Alert Title</Label>
          <Input
            id="alert-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="alert-message">Alert Message</Label>
          <Input
            id="alert-message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
        </div>
        
        <div className="space-y-2">
          <Label>Severity</Label>
          <RadioGroup
            value={severity}
            onValueChange={(val) => setSeverity(val as any)}
            className="flex flex-col space-y-1"
          >
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="info" id="severity-info" />
              <Label htmlFor="severity-info">Info</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="warning" id="severity-warning" />
              <Label htmlFor="severity-warning">Warning</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="critical" id="severity-critical" />
              <Label htmlFor="severity-critical">Critical</Label>
            </div>
          </RadioGroup>
        </div>
        
        <Button onClick={handleSendAlert}>Send Test Alert</Button>
      </CardContent>
    </Card>
  );
};

export default AlertTester;
