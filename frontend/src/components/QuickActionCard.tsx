import React from 'react';
import { useNavigate } from 'react-router-dom';

interface Props {
  title: string;
  description: string;
  icon: JSX.Element;
  path: string;
  color?: string;
}

export const QuickActionCard: React.FC<Props> = ({ 
  title, 
  description, 
  icon, 
  path,
  color = 'indigo'
}) => {
  const navigate = useNavigate();

  const colorMap: Record<string, { bg: string, text: string, hover: string, iconBg: string }> = {
    indigo: {
      bg: 'bg-indigo-50',
      text: 'text-indigo-700',
      hover: 'hover:bg-indigo-100',
      iconBg: 'bg-indigo-100'
    },
    green: {
      bg: 'bg-green-50',
      text: 'text-green-700',
      hover: 'hover:bg-green-100',
      iconBg: 'bg-green-100'
    },
    amber: {
      bg: 'bg-amber-50',
      text: 'text-amber-700',
      hover: 'hover:bg-amber-100',
      iconBg: 'bg-amber-100'
    },
    purple: {
      bg: 'bg-purple-50',
      text: 'text-purple-700',
      hover: 'hover:bg-purple-100',
      iconBg: 'bg-purple-100'
    },
    blue: {
      bg: 'bg-blue-50',
      text: 'text-blue-700',
      hover: 'hover:bg-blue-100',
      iconBg: 'bg-blue-100'
    },
  };

  const colorStyle = colorMap[color] || colorMap.indigo;

  return (
    <div 
      onClick={() => navigate(path)}
      className={`${colorStyle.bg} ${colorStyle.hover} rounded-lg p-5 cursor-pointer transition-colors duration-200`}
    >
      <div className="flex items-start">
        <div className={`${colorStyle.iconBg} rounded-full p-2 mr-4`}>
          <div className={colorStyle.text}>
            {icon}
          </div>
        </div>
        <div>
          <h3 className="font-semibold text-gray-800 mb-1">{title}</h3>
          <p className="text-sm text-gray-600">{description}</p>
        </div>
      </div>
    </div>
  );
};
