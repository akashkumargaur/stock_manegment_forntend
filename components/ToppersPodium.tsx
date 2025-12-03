import React from 'react';
import Image, { StaticImageData } from 'next/image';
import medal1 from '../Assets/icons/medal1.png';
import medal2 from '../Assets/icons/medal2.png';
import medal3 from '../Assets/icons/medal3.png';

interface Scorer {
  id: number;
  position: number;
  avatar: StaticImageData;
}

interface TopScorersProps {
  title?: string;
  scorers: Scorer[];
}

const TopScorers = ({ title = "Top Scorers", scorers = [] }: TopScorersProps) => {
  const positionColors = {
    1: 'bg-orange-500',
    2: 'bg-orange-200',
    3: 'bg-orange-100'
  };

  const positionHeights = {
    1: 'h-32',
    2: 'h-24',
    3: 'h-20'
  };

  return (
    <div className="w-full max-w-md mx-auto ">
      <h2 className="text-center text-xl font-semibold text-gray-700 mb-8">{title}</h2>
      
      <div className="relative h-48 flex items-end justify-center gap-4">
        {/* Second Place */}
        <div className="flex flex-col items-center">
          {scorers.find(s => s.position === 2) && (
            <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-gray-200 mb-2 relative">
              <Image 
                src={scorers.find(s => s.position === 2)?.avatar || ''}
                alt="Second place"
                fill
                className="object-cover"
                sizes="64px"
              />
            </div>
          )}
          <div className={`w-20 ${positionHeights[2]} ${positionColors[2]} rounded-t-lg relative`}>
            <div className="absolute -top-8 left-1/2 transform -translate-x-1/2 bg-white rounded-full w-8 h-8 flex items-center justify-center border-2 border-orange-200">
              <span className="text-orange-500 font-bold">2</span>
            </div>
            <Image 
                src={medal2}
                alt="First place"
                
                className="object-cover"
                sizes="54px"
              />
          </div>
        </div>

        {/* First Place */}
        <div className="flex flex-col items-center">
          {scorers.find(s => s.position === 1) && (
            <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-gray-200 mb-2 relative">
              <Image 
                src={scorers.find(s => s.position === 1)?.avatar || ''}
                alt="First place"
                fill
                className="object-cover"
                sizes="64px"
              />
            </div>
          )}
          <div className={`w-20 ${positionHeights[1]} ${positionColors[1]} rounded-t-lg relative`}>
            <div className="absolute -top-8 left-1/2 transform -translate-x-1/2 bg-white rounded-full w-8 h-8 flex items-center justify-center border-2 border-orange-500">
              <span className="text-orange-500 font-bold">1</span>
            </div>
            <Image 
                src={medal1}
                alt="First place"
                className="object-cover pt-4"
                sizes="54px"
              />
          </div>
        </div>

        {/* Third Place */}
        <div className="flex flex-col items-center">
          {scorers.find(s => s.position === 3) && (
            <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-gray-200 mb-2 relative">
              <Image 
                src={scorers.find(s => s.position === 3)?.avatar || ''}
                alt="Third place"
                fill
                className="object-cover"
                sizes="64px"
              />
            </div>
          )}
          <div className={`w-20 ${positionHeights[3]} ${positionColors[3]} rounded-t-lg relative`}>
            <div className="absolute -top-8 left-1/2 transform -translate-x-1/2 bg-white rounded-full w-8 h-8 flex items-center justify-center border-2 border-orange-100">
              <span className="text-orange-500 font-bold">3</span>
            </div>
            <Image 
                src={medal3}
                alt="First place"
                className="object-cover"
                sizes="64px"
              />
            {/* <span>12</span> */}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TopScorers;