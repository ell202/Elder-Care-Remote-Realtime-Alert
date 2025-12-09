
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/use-toast';
import { ApiService } from '@/services/ApiService';
import GoogleAuthButton from '@/components/GoogleAuthButton';
import { ConnectionService } from '@/services/ConnectionService';

interface LoginFormProps {
  onLoginSuccess: () => void;
}

const LoginForm: React.FC<LoginFormProps> = ({ onLoginSuccess }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { toast } = useToast();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      // Check if this is a demo login
      const isDemo = email === 'demo@example.com' && password === 'demo123';
      
      // If it's a demo login, check connection status first
      if (isDemo) {
        const isConnected = await ConnectionService.getConnectionStatus();
        if (!isConnected) {
          // For demo login when offline, bypass regular login flow
          // Create a demo user token and store it
          localStorage.setItem('healthApp_auth', 'demo_offline_token');
          
          toast({
            title: "Demo login successful",
            description: "Using offline mode (backend unavailable)",
          });
          
          setIsLoading(false);
          onLoginSuccess();
          return;
        }
      }
      
      // Normal login flow (for both demo and regular accounts)
      const response = await ApiService.login(email, password);
      
      if (response.success) {
        toast({
          title: "Logged in successfully",
          description: response.error ? "Using offline mode" : "Welcome to Health Monitor!"
        });
        onLoginSuccess();
      } else {
        toast({
          title: "Login failed",
          description: response.error || "Please check your credentials",
          variant: "destructive"
        });
      }
    } catch (error) {
      // Handle network errors
      if ((error as Error).message === 'Failed to fetch') {
        // If it's the demo account, we can still log in offline
        if (email === 'demo@example.com' && password === 'demo123') {
          localStorage.setItem('healthApp_auth', 'demo_offline_token');
          
          toast({
            title: "Demo login successful",
            description: "Using offline mode (backend unavailable)",
          });
          
          onLoginSuccess();
        } else {
          toast({
            title: "Connection error",
            description: "Cannot reach the server. Try the demo account for offline access.",
            variant: "destructive"
          });
        }
      } else {
        toast({
          title: "Login error",
          description: "An unexpected error occurred",
          variant: "destructive"
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoLogin = () => {
    // For demo purposes, we'll use a predefined demo account
    setEmail('demo@example.com');
    setPassword('demo123');
    
    // Submit the form after setting the demo credentials
    setTimeout(() => {
      document.getElementById('login-form')?.dispatchEvent(
        new Event('submit', { cancelable: true, bubbles: true })
      );
    }, 100);
  };

  return (
    <div className="w-full">
      <form id="login-form" onSubmit={handleLogin} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input 
            id="email" 
            type="email" 
            placeholder="your@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input 
            id="password" 
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        <Button 
          type="submit" 
          className="w-full bg-sky-600 hover:bg-sky-700"
          disabled={isLoading}
        >
          {isLoading ? "Signing in..." : "Sign In"}
        </Button>
      </form>
      
      <div className="relative my-4">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t border-gray-300"></span>
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-white px-2 text-gray-500">Or</span>
        </div>
      </div>
      
      <div className="flex flex-col gap-3">
        <GoogleAuthButton 
          className="w-full flex justify-center" 
          onSuccess={onLoginSuccess} 
        />
        
        <Button 
          className="w-full bg-white text-gray-800 border border-gray-300 hover:bg-gray-100"
          onClick={handleDemoLogin}
        >
          <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
            <path
              fill="currentColor"
              d="M12.545,12.151L12.545,12.151c0,1.054,0.855,1.909,1.909,1.909h3.536c-0.354,1.027-0.961,1.954-1.756,2.749 c-1.401,1.402-3.313,2.139-5.234,2.139c-1.921,0-3.833-0.737-5.234-2.139c-2.883-2.883-2.883-7.585,0-10.468 c1.401-1.402,3.313-2.139,5.234-2.139c1.921,0,3.833,0.737,5.234,2.139c0.464,0.463,0.85,0.979,1.151,1.537h-3.13 c-1.054,0-1.909,0.855-1.909,1.909V12.151z"
            />
            <path
              fill="currentColor"
              d="M12.545,10.242L12.545,10.242c0-0.437,0.191-0.829,0.494-1.097c-0.155-0.03-0.315-0.046-0.476-0.046 c-1.366,0-2.481,1.114-2.481,2.48c0,1.366,1.115,2.481,2.481,2.481c1.365,0,2.48-1.115,2.48-2.481c0-0.161-0.017-0.321-0.046-0.476 C13.374,10.051,12.982,10.242,12.545,10.242z"
            />
          </svg>
          Demo Login
        </Button>
      </div>

      <p className="text-xs text-gray-500 text-center mt-4">
        For testing purposes, you can use the demo login, Google sign-in, or any email/password.
        <br />
        <span className="font-medium">Note: Demo login works even when offline.</span>
      </p>
    </div>
  );
};

export default LoginForm;
