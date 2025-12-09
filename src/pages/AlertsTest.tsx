
import React from 'react';
import Layout from '@/components/Layout';
import AlertTester from '@/components/AlertTester';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

const AlertsTest: React.FC = () => {
  const { toast } = useToast();
  
  const handleSimulateHealthAlert = () => {
    toast({
      title: 'Simulated Health Alert',
      description: 'A simulated high heart rate event was triggered',
      variant: 'destructive',
    });
  };
  
  return (
    <Layout>
      <div className="container mx-auto py-6 space-y-8">
        <h1 className="text-3xl font-bold">Alert System Test</h1>
        <p className="text-gray-600">
          Use this page to test the alert system functionality.
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <AlertTester />
          
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Simulated Health Events</CardTitle>
                <CardDescription>
                  Test alerts by simulating health events
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Button 
                    onClick={handleSimulateHealthAlert}
                    variant="destructive"
                    className="mr-2"
                  >
                    Simulate High Heart Rate
                  </Button>
                  <Button 
                    onClick={() => {
                      toast({
                        title: 'Simulated Health Alert',
                        description: 'A simulated high temperature event was triggered',
                        variant: 'destructive',
                      });
                    }}
                    variant="destructive"
                  >
                    Simulate High Temperature
                  </Button>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>How Alerts Work</CardTitle>
              </CardHeader>
              <CardContent>
                <p>
                  The alert system monitors your health metrics and sends notifications
                  when values exceed your defined thresholds. Alerts can be sent through:
                </p>
                <ul className="list-disc pl-5 mt-2 space-y-1">
                  <li>In-app notifications (toasts)</li>
                  <li>Browser push notifications</li>
                  <li>Email notifications</li>
                  <li>SMS messages</li>
                </ul>
                <p className="mt-4">
                  Configure your notification preferences to control which alerts you receive
                  and through which channels.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default AlertsTest;
