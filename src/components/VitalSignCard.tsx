
import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { LucideIcon } from 'lucide-react';

interface VitalSignCardProps {
  title: string;
  value: string | number | null;
  icon: LucideIcon;
  normalRange: string;
  bgColorClass: string;
  textColorClass: string;
  borderColorClass: string;
  iconColorClass: string;
}

const VitalSignCard: React.FC<VitalSignCardProps> = ({
  title,
  value,
  icon: Icon,
  normalRange,
  bgColorClass,
  textColorClass,
  borderColorClass,
  iconColorClass,
}) => {
  return (
    <Card className={`${bgColorClass} ${borderColorClass} shadow-sm h-full`}>
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-2">
          <div className={`h-10 w-10 rounded-full ${bgColorClass} bg-opacity-70 flex items-center justify-center`}>
            <Icon className={`h-5 w-5 ${iconColorClass}`} />
          </div>
          <p className={`${textColorClass} text-sm font-medium`}>{title}</p>
        </div>
        <div className="text-center">
          <p className="text-3xl font-bold">
            {value !== null ? value : 'N/A'}
          </p>
        </div>
        <div className={`mt-2 text-xs ${textColorClass} text-center`}>
          <span className="font-medium">Normal range:</span> {normalRange}
        </div>
      </CardContent>
    </Card>
  );
};

export default VitalSignCard;
