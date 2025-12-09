
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/use-toast';

interface HeaderProps {
  title: string;
}

const Header: React.FC<HeaderProps> = ({ title }) => {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('healthApp_auth');
    toast({
      title: "Logged out",
      description: "You've been logged out successfully"
    });
    navigate('/');
  };

  return (
    <header className="w-full py-4 flex justify-between items-center">
      <h1 className="text-2xl font-bold text-sky-800">{title}</h1>
      <Button variant="outline" size="sm" onClick={handleLogout}>
        Logout
      </Button>
    </header>
  );
};

export default Header;
