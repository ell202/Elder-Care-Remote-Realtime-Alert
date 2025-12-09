
import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Patient } from '@/types/health';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';

interface PatientCardProps {
  patient: Patient;
  isSelected: boolean;
  onClick: () => void;
}

const PatientCard: React.FC<PatientCardProps> = ({ patient, isSelected, onClick }) => {
  const getRiskBadgeColor = (risk: 'low' | 'moderate' | 'high') => {
    switch (risk) {
      case 'low':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'moderate':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'high':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };
  
  const formatTimeAgo = (date: Date) => {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMins / 60);
    
    if (diffMins < 60) {
      return `${diffMins}m ago`;
    } else {
      return `${diffHours}h ago`;
    }
  };

  return (
    <Card 
      className={`cursor-pointer transition-all hover:shadow-md ${
        isSelected ? 'ring-2 ring-sky-500 shadow-md' : 'hover:border-sky-200'
      }`}
      onClick={onClick}
    >
      <CardContent className="p-4">
        <div className="flex items-center gap-4">
          <Avatar className="h-16 w-16 border">
            <AvatarImage src={patient.imageUrl} />
            <AvatarFallback>{patient.name.substring(0, 2).toUpperCase()}</AvatarFallback>
          </Avatar>
          
          <div className="flex-1">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-semibold text-lg">{patient.name}</h3>
                <p className="text-sm text-gray-600">
                  {patient.age} years, {patient.gender} • ID: #{patient.id}
                </p>
              </div>
              <Badge variant="outline" className={getRiskBadgeColor(patient.riskLevel)}>
                {patient.riskLevel.charAt(0).toUpperCase() + patient.riskLevel.slice(1)} Risk
              </Badge>
            </div>
            <div className="mt-2 text-xs text-gray-500">
              Last updated: {formatTimeAgo(patient.lastUpdated)}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default PatientCard;
