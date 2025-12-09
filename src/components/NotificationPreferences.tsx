
import React, { useState, useEffect } from 'react';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { AlertService } from '@/services/AlertService';

const NotificationPreferences = () => {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  
  // Notification preference states
  const [emailEnabled, setEmailEnabled] = useState(false);
  const [smsEnabled, setSmsEnabled] = useState(false);
  const [pushEnabled, setPushEnabled] = useState(true);
  const [emailAddress, setEmailAddress] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  
  // Risk threshold states
  const [heartRateThreshold, setHeartRateThreshold] = useState('100');
  const [temperatureThreshold, setTemperatureThreshold] = useState('37.5');
  const [highRiskNotify, setHighRiskNotify] = useState(true);
  const [moderateRiskNotify, setModerateRiskNotify] = useState(true);
  
  // Load saved preferences
  useEffect(() => {
    const prefs = AlertService.getPreferences();
    if (prefs) {
      setEmailEnabled(prefs.channels.email.enabled);
      setSmsEnabled(prefs.channels.sms.enabled);
      setPushEnabled(prefs.channels.push.enabled);
      setEmailAddress(prefs.channels.email.address);
      setPhoneNumber(prefs.channels.sms.phoneNumber);
      setHeartRateThreshold(prefs.thresholds.heartRate.toString());
      setTemperatureThreshold(prefs.thresholds.temperature.toString());
      setHighRiskNotify(prefs.thresholds.notifyOnHighRisk);
      setModerateRiskNotify(prefs.thresholds.notifyOnModerateRisk);
    }
  }, []);
  
  const handleSavePreferences = async () => {
    setIsLoading(true);
    
    try {
      // Validate inputs
      if (emailEnabled && !emailAddress) {
        toast({
          title: "Missing email",
          description: "Please enter an email address or disable email notifications",
          variant: "destructive"
        });
        setIsLoading(false);
        return;
      }
      
      if (smsEnabled && !phoneNumber) {
        toast({
          title: "Missing phone number",
          description: "Please enter a phone number or disable SMS notifications",
          variant: "destructive"
        });
        setIsLoading(false);
        return;
      }
      
      // Prepare notification preferences
      const preferences = {
        channels: {
          email: {
            enabled: emailEnabled,
            address: emailAddress
          },
          sms: {
            enabled: smsEnabled,
            phoneNumber: phoneNumber
          },
          push: {
            enabled: pushEnabled
          }
        },
        thresholds: {
          heartRate: parseInt(heartRateThreshold),
          temperature: parseFloat(temperatureThreshold),
          notifyOnHighRisk: highRiskNotify,
          notifyOnModerateRisk: moderateRiskNotify
        }
      };
      
      // Save preferences to AlertService
      AlertService.setPreferences(preferences);
      
      console.log("Saving notification preferences:", preferences);
      
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      toast({
        title: "Preferences saved",
        description: "Your notification preferences have been updated"
      });
      
    } catch (error) {
      console.error("Error saving preferences:", error);
      toast({
        title: "Error saving preferences",
        description: "Please try again later",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleRequestNotificationPermission = async () => {
    try {
      if (!('Notification' in window)) {
        toast({
          title: "Notifications not supported",
          description: "Your browser doesn't support push notifications",
          variant: "destructive"
        });
        return;
      }
      
      const permission = await Notification.requestPermission();
      
      if (permission === 'granted') {
        toast({
          title: "Notifications enabled",
          description: "You will now receive push notifications"
        });
        setPushEnabled(true);
      } else {
        toast({
          title: "Notifications disabled",
          description: "Push notifications have been denied",
          variant: "destructive"
        });
        setPushEnabled(false);
      }
    } catch (error) {
      console.error("Error requesting notification permission:", error);
    }
  };
  
  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <h3 className="text-lg font-medium">Notification Channels</h3>
        
        <div className="grid gap-5">
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="email-notifications" className="font-medium">Email Notifications</Label>
              <p className="text-sm text-gray-500">Receive health alerts via email</p>
            </div>
            <Switch 
              id="email-notifications"
              checked={emailEnabled}
              onCheckedChange={setEmailEnabled}
            />
          </div>
          
          {emailEnabled && (
            <div className="ml-6">
              <Label htmlFor="email-address">Email Address</Label>
              <Input 
                id="email-address" 
                type="email" 
                placeholder="Enter your email address" 
                value={emailAddress} 
                onChange={(e) => setEmailAddress(e.target.value)} 
                className="mt-1"
              />
            </div>
          )}
          
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="sms-notifications" className="font-medium">SMS Notifications</Label>
              <p className="text-sm text-gray-500">Receive health alerts via text message</p>
            </div>
            <Switch 
              id="sms-notifications"
              checked={smsEnabled}
              onCheckedChange={setSmsEnabled}
            />
          </div>
          
          {smsEnabled && (
            <div className="ml-6">
              <Label htmlFor="phone-number">Phone Number</Label>
              <Input 
                id="phone-number" 
                type="tel" 
                placeholder="Enter your phone number" 
                value={phoneNumber} 
                onChange={(e) => setPhoneNumber(e.target.value)} 
                className="mt-1"
              />
            </div>
          )}
          
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="push-notifications" className="font-medium">Push Notifications</Label>
              <p className="text-sm text-gray-500">Receive alerts on this device</p>
            </div>
            <div className="flex items-center gap-2">
              <Switch 
                id="push-notifications"
                checked={pushEnabled}
                onCheckedChange={setPushEnabled}
              />
              <Button 
                variant="outline" 
                size="sm"
                onClick={handleRequestNotificationPermission}
              >
                Request Permission
              </Button>
            </div>
          </div>
        </div>
      </div>
      
      <Separator />
      
      <div className="space-y-3">
        <h3 className="text-lg font-medium">Alert Thresholds</h3>
        
        <div className="grid gap-5">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="heart-rate-threshold">Heart Rate Threshold (bpm)</Label>
              <Input 
                id="heart-rate-threshold" 
                type="number" 
                value={heartRateThreshold} 
                onChange={(e) => setHeartRateThreshold(e.target.value)} 
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="temperature-threshold">Temperature Threshold (°C)</Label>
              <Input 
                id="temperature-threshold" 
                type="number" 
                step="0.1" 
                value={temperatureThreshold} 
                onChange={(e) => setTemperatureThreshold(e.target.value)} 
                className="mt-1"
              />
            </div>
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="notify-high-risk" className="font-medium">Notify on High Risk</Label>
              <p className="text-sm text-gray-500">Get alerts when risk level is high</p>
            </div>
            <Switch 
              id="notify-high-risk"
              checked={highRiskNotify}
              onCheckedChange={setHighRiskNotify}
            />
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="notify-moderate-risk" className="font-medium">Notify on Moderate Risk</Label>
              <p className="text-sm text-gray-500">Get alerts when risk level is moderate</p>
            </div>
            <Switch 
              id="notify-moderate-risk"
              checked={moderateRiskNotify}
              onCheckedChange={setModerateRiskNotify}
            />
          </div>
        </div>
      </div>
      
      <div className="flex justify-end pt-4">
        <Button 
          onClick={handleSavePreferences}
          disabled={isLoading}
        >
          {isLoading ? "Saving..." : "Save Preferences"}
        </Button>
      </div>
    </div>
  );
};

export default NotificationPreferences;
