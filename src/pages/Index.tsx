
import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ApiService } from '@/services/ApiService';
import Layout from '@/components/Layout';
import AuthenticatedView from '@/components/AuthenticatedView';
import LoginForm from '@/components/LoginForm';

const Index = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  
  useEffect(() => {
    // Check if user is authenticated
    const checkAuth = async () => {
      const authResponse = await ApiService.checkAuthStatus();
      setIsAuthenticated(authResponse.success);
    };
    
    checkAuth();
  }, []);
  
  return (
    <Layout>
      {isAuthenticated ? (
        <AuthenticatedView onLogout={() => setIsAuthenticated(false)} />
      ) : (
        <Card className="w-full shadow-md">
          <CardHeader>
            <CardTitle>Welcome to Health Monitor</CardTitle>
            <CardDescription>Sign in to access your health data</CardDescription>
          </CardHeader>
          <CardContent>
            <LoginForm onLoginSuccess={() => setIsAuthenticated(true)} />
          </CardContent>
        </Card>
      )}
    </Layout>
  );
};

export default Index;
