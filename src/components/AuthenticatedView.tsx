
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { CalendarArrowDown, Heart, Activity, Database, MonitorSpeaker, HeartPulse, User } from 'lucide-react';

interface AuthenticatedViewProps {
  onLogout: () => void;
}

const AuthenticatedView: React.FC<AuthenticatedViewProps> = ({ onLogout }) => {
  const navigate = useNavigate();
  const [userName, setUserName] = useState('');
  
  useEffect(() => {
    // Get user data from localStorage
    const userData = localStorage.getItem('userData');
    if (userData) {
      try {
        const parsedData = JSON.parse(userData);
        setUserName(parsedData.name || 'User');
      } catch (e) {
        console.error('Error parsing user data', e);
      }
    }
  }, []);
  
  const menuItems = [
    {
      title: 'Dashboard',
      description: 'View your health metrics and summary',
      icon: <Activity className="h-6 w-6 text-sky-600" />,
      path: '/dashboard'
    },
    {
      title: 'History',
      description: 'Track and analyze historical data',
      icon: <CalendarArrowDown className="h-6 w-6 text-indigo-600" />,
      path: '/history'
    },
    {
      title: 'Predictions',
      description: 'Health risk assessments and predictions',
      icon: <HeartPulse className="h-6 w-6 text-purple-600" />,
      path: '/predictions',
      featured: true
    },
    {
      title: 'Patient Monitoring',
      description: 'Monitor multiple patients',
      icon: <User className="h-6 w-6 text-pink-600" />,
      path: '/patients',
      featured: true
    },
    {
      title: 'Connect Devices',
      description: 'Manage connected health devices',
      icon: <MonitorSpeaker className="h-6 w-6 text-teal-600" />,
      path: '/devices'
    },
    {
      title: 'Export Data',
      description: 'Download or share your health data',
      icon: <Database className="h-6 w-6 text-orange-600" />,
      path: '/export'
    }
  ];

  return (
    <div className="w-full max-w-4xl">
      <Card className="shadow-md w-full">
        <CardHeader>
          <CardTitle className="text-2xl">Welcome, {userName}!</CardTitle>
          <CardDescription>
            Access your health monitoring tools and data
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {menuItems.map((item, index) => (
              <div
                key={index}
                className={`
                  p-5 rounded-lg border transition-all cursor-pointer
                  ${item.featured 
                    ? 'bg-gradient-to-br from-sky-50 to-blue-100 border-sky-200 hover:shadow-md' 
                    : 'hover:bg-gray-50 hover:border-gray-300'
                  }
                `}
                onClick={() => navigate(item.path)}
              >
                <div className="flex items-center gap-4">
                  {item.icon}
                  <div>
                    <h3 className="font-semibold">{item.title}</h3>
                    <p className="text-sm text-gray-500">{item.description}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 flex justify-end">
            <Button onClick={onLogout} variant="outline">
              Sign Out
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AuthenticatedView;
