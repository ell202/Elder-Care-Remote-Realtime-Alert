
import React, { useEffect } from 'react';
import { useToast } from '@/components/ui/use-toast';
import { ApiService } from '@/services/ApiService';

interface GoogleAuthButtonProps {
  onSuccess?: () => void;
  className?: string;
}

// This component will handle Google authentication using the Google Identity Services API
const GoogleAuthButton: React.FC<GoogleAuthButtonProps> = ({ onSuccess, className }) => {
  const { toast } = useToast();

  useEffect(() => {
    // Load the Google Identity Services API script
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    document.body.appendChild(script);

    return () => {
      document.body.removeChild(script);
    };
  }, []);

  // Function to initialize the Google Sign-In button
  const initializeGoogleSignIn = () => {
    if (window.google) {
      window.google.accounts.id.initialize({
        client_id: '153388507580-8qiv247jquktl2kdurpjgfat126uebkn.apps.googleusercontent.com',
        callback: handleCredentialResponse,
      });
      
      window.google.accounts.id.renderButton(
        document.getElementById('google-signin-button')!,
        { theme: 'outline', size: 'large', width: 250 }
      );
    } else {
      setTimeout(initializeGoogleSignIn, 100); // Try again if Google API is not yet loaded
    }
  };

  useEffect(() => {
    // Initialize Google Sign-In once the script has loaded
    const googleScriptLoaded = setInterval(() => {
      if (window.google) {
        clearInterval(googleScriptLoaded);
        initializeGoogleSignIn();
      }
    }, 100);

    return () => {
      clearInterval(googleScriptLoaded);
    };
  }, []);

  const handleCredentialResponse = async (response: any) => {
    try {
      const result = await ApiService.googleLogin(response.credential);
      
      if (result.success) {
        toast({
          title: "Logged in with Google",
          description: "Welcome to Health Monitor!"
        });
        
        if (onSuccess) {
          onSuccess();
        }
      } else {
        toast({
          title: "Google login failed",
          description: result.error || "Please try again",
          variant: "destructive"
        });
      }
    } catch (error) {
      toast({
        title: "Login error",
        description: "An unexpected error occurred",
        variant: "destructive"
      });
      console.error("Google login error:", error);
    }
  };

  // Render a container for the Google Sign-In button
  return (
    <div 
      id="google-signin-button" 
      className={className}
      aria-label="Sign in with Google"
    ></div>
  );
};

export default GoogleAuthButton;
