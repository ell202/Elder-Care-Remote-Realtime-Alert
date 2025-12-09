
import React from 'react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface RiskLevelIndicatorProps {
  riskLevel: 'low' | 'moderate' | 'high';
  showTooltip?: boolean;
  tooltipContent?: React.ReactNode;
}

const RiskLevelIndicator: React.FC<RiskLevelIndicatorProps> = ({ 
  riskLevel, 
  showTooltip = false, 
  tooltipContent 
}) => {
  const getColorClass = () => {
    switch (riskLevel) {
      case 'low':
        return 'bg-green-500';
      case 'moderate':
        return 'bg-yellow-500';
      case 'high':
        return 'bg-red-500';
      default:
        return 'bg-gray-300';
    }
  };
  
  const getLabelText = () => {
    switch (riskLevel) {
      case 'low':
        return 'Low Risk';
      case 'moderate':
        return 'Moderate Risk';
      case 'high':
        return 'High Risk';
      default:
        return 'Unknown Risk';
    }
  };

  const riskIndicator = (
    <div className="flex flex-col items-center justify-center">
      <div className={`h-32 w-32 rounded-full flex items-center justify-center ${getColorClass()}`}>
        <div className="h-24 w-24 rounded-full bg-white flex items-center justify-center">
          <div className={`h-20 w-20 rounded-full ${getColorClass()} flex items-center justify-center`}>
            <span className="text-white font-bold text-xl uppercase">{riskLevel}</span>
          </div>
        </div>
      </div>
      <span className="mt-4 font-semibold text-lg">{getLabelText()}</span>
    </div>
  );

  if (showTooltip && tooltipContent) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          {riskIndicator}
        </TooltipTrigger>
        <TooltipContent>
          {tooltipContent}
        </TooltipContent>
      </Tooltip>
    );
  }

  return riskIndicator;
};

export default RiskLevelIndicator;
