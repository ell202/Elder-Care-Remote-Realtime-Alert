
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Patient } from '@/types/health';

interface PatientsListProps {
  onSelectPatient?: (patient: Patient) => void;
  selectedPatientId?: string | null;
}

const mockPatients: Patient[] = [
  {
    id: '1',
    name: 'John Doe',
    age: 42,
    gender: 'Male',
    riskLevel: 'low',
    lastUpdated: new Date(Date.now() - 1000 * 60 * 60 * 2), // 2 hours ago
    imageUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=John'
  },
  {
    id: '2',
    name: 'Jane Smith',
    age: 68,
    gender: 'Female',
    riskLevel: 'moderate',
    lastUpdated: new Date(Date.now() - 1000 * 60 * 35), // 35 minutes ago
    imageUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Jane'
  },
  {
    id: '3',
    name: 'Robert Johnson',
    age: 73,
    gender: 'Male',
    riskLevel: 'high',
    lastUpdated: new Date(Date.now() - 1000 * 60 * 5), // 5 minutes ago
    imageUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Robert'
  },
  {
    id: '4',
    name: 'Emily Davis',
    age: 35,
    gender: 'Female',
    riskLevel: 'low',
    lastUpdated: new Date(Date.now() - 1000 * 60 * 60 * 12), // 12 hours ago
    imageUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Emily'
  },
  {
    id: '5',
    name: 'Michael Wilson',
    age: 59,
    gender: 'Male',
    riskLevel: 'moderate',
    lastUpdated: new Date(Date.now() - 1000 * 60 * 60 * 1), // 1 hour ago
    imageUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Michael'
  }
];

const PatientsList: React.FC<PatientsListProps> = ({ onSelectPatient, selectedPatientId }) => {
  const [patients, setPatients] = useState<Patient[]>(mockPatients);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRisk, setFilterRisk] = useState<'all' | 'low' | 'moderate' | 'high'>('all');
  
  // Filter patients based on search term and risk level
  const filteredPatients = patients.filter(patient => {
    const matchesSearch = patient.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRisk = filterRisk === 'all' || patient.riskLevel === filterRisk;
    return matchesSearch && matchesRisk;
  });
  
  const getRiskBadgeColor = (risk: 'low' | 'moderate' | 'high') => {
    switch (risk) {
      case 'low':
        return 'bg-green-100 text-green-800';
      case 'moderate':
        return 'bg-yellow-100 text-yellow-800';
      case 'high':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };
  
  const formatTimeAgo = (date: Date) => {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);
    
    if (diffMins < 60) {
      return `${diffMins}m ago`;
    } else if (diffHours < 24) {
      return `${diffHours}h ago`;
    } else {
      return `${diffDays}d ago`;
    }
  };

  const handlePatientClick = (patient: Patient) => {
    if (onSelectPatient) {
      onSelectPatient(patient);
    }
  };

  return (
    <div>
      <div className="p-4 border-b">
        <Input 
          placeholder="Search patients..." 
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="mb-3"
        />
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
          <Button 
            variant={filterRisk === 'all' ? 'default' : 'outline'} 
            size="sm"
            onClick={() => setFilterRisk('all')}
            className="w-full sm:w-auto"
          >
            All
          </Button>
          <Button 
            variant={filterRisk === 'low' ? 'default' : 'outline'} 
            size="sm" 
            className={`w-full sm:w-auto ${filterRisk === 'low' ? 'bg-green-600 hover:bg-green-700' : ''}`}
            onClick={() => setFilterRisk('low')}
          >
            Low Risk
          </Button>
          <Button 
            variant={filterRisk === 'moderate' ? 'default' : 'outline'} 
            size="sm" 
            className={`w-full sm:w-auto ${filterRisk === 'moderate' ? 'bg-yellow-600 hover:bg-yellow-700' : ''}`}
            onClick={() => setFilterRisk('moderate')}
          >
            Moderate
          </Button>
          <Button 
            variant={filterRisk === 'high' ? 'default' : 'outline'} 
            size="sm" 
            className={`w-full sm:w-auto ${filterRisk === 'high' ? 'bg-red-600 hover:bg-red-700' : ''}`}
            onClick={() => setFilterRisk('high')}
          >
            High Risk
          </Button>
        </div>
      </div>
      
      <div className="space-y-1 max-h-[500px] overflow-y-auto">
        {filteredPatients.length > 0 ? (
          filteredPatients.map(patient => (
            <div 
              key={patient.id} 
              className={`flex items-center justify-between p-4 hover:bg-gray-100 transition-colors cursor-pointer border-b ${selectedPatientId === patient.id ? 'bg-sky-50 border-l-4 border-l-sky-500' : ''}`}
              onClick={() => handlePatientClick(patient)}
            >
              <div className="flex items-center gap-3">
                <Avatar className="h-10 w-10">
                  <AvatarImage src={patient.imageUrl} />
                  <AvatarFallback>{patient.name.substring(0, 2).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="font-medium">{patient.name}</h3>
                  <p className="text-sm text-gray-500">{patient.age} years, {patient.gender}</p>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row items-end sm:items-center gap-2 text-sm">
                <Badge variant="outline" className={getRiskBadgeColor(patient.riskLevel)}>
                  {patient.riskLevel === 'low' ? 'Low Risk' : 
                   patient.riskLevel === 'moderate' ? 'Moderate Risk' : 'High Risk'}
                </Badge>
                <span className="text-gray-500 text-xs sm:ml-2">
                  {formatTimeAgo(patient.lastUpdated)}
                </span>
              </div>
            </div>
          ))
        ) : (
          <div className="py-8 text-center text-gray-500">
            <p>No patients match your search criteria</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default PatientsList;
