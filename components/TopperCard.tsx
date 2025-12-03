import React, { useState, useMemo } from 'react';
import Image from 'next/image';
import Trophy from '@/Assets/icons/trophy.svg';
import student from '@/Assets/icons/student.png';

interface Topper {
  name: string;
  class: string;
  photoUrl: string;
}

interface TopperCardProps {
  toppers: Topper[];
}

const TopperCard: React.FC<TopperCardProps> = ({ toppers }) => {
  const [currentIndex, setCurrentIndex] = useState<number>(0);

  // Memoize visible toppers calculation to prevent unnecessary recalculations
  const visibleToppers = useMemo(() => {
    if (!toppers || toppers.length === 0) {
      return [];
    }
    
    return [
      toppers[(currentIndex - 1 + toppers.length) % toppers.length],
      toppers[currentIndex],
      toppers[(currentIndex + 1) % toppers.length],
    ];
  }, [currentIndex, toppers]);

  const nextSlide = (): void => {
    if (toppers.length > 0) {
      setCurrentIndex((prevIndex) => (prevIndex + 1) % toppers.length);
    }
  };

  const prevSlide = (): void => {
    if (toppers.length > 0) {
      setCurrentIndex((prevIndex) => (prevIndex - 1 + toppers.length) % toppers.length);
    }
  };

  if (!toppers || toppers.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow p-6 w-full">
        <h2 className="text-2xl font-bold text-center mb-8">Class Toppers</h2>
        <p className="text-center text-gray-500">No toppers data available</p>
      </div>
    );
  }
  

  return (
    <div className="bg-white rounded-[20px] shadow p-6 w-full">
      <h2 className="text-2xl font-bold text-center mb-8">Class Toppers</h2>
      <div className="relative">
        <div className="flex items-center justify-between">
          <button 
            onClick={prevSlide} 
            className="text-orange-500 hover:text-orange-600 p-2"
            disabled={toppers.length <= 1}
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" className="w-8 h-8">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div className="flex justify-center space-x-8 overflow-hidden">
            {visibleToppers.map((topper, index) => (
              <div
                key={`${topper.name}-${index}`}
                className={`transition-all duration-300 ${
                  index === 1 ? 'scale-100 opacity-100' : 'scale-90 opacity-50'
                }`}
              >
                <div className="bg-[#FFCD9A] rounded-[10px] p-6 text-center w-48">
                  <div className="text-sm font-semibold mb-3">{topper.class.split('Class')[1]}</div>
                  <div className="relative w-30 h-30 mx-auto mb-3">
                    <Image 
                      src={Trophy} 
                      alt="Trophy" 
                      width={80} 
                      height={80} 
                      className="w-full h-full" 
                    />
                    <div className="absolute inset-0 flex items-center pb-12 justify-center">
                      <Image
                        src={student}
                        alt={topper.name}
                        width={42}
                        height={42}
                        className="rounded-full"
                      />
                    </div>
                  </div>
                  <div className="font-medium text-lg text-center items-center">{topper.name.split(' ')[0]}</div>
                </div>
              </div>
            ))}
          </div>
          <button 
            onClick={nextSlide} 
            className="text-orange-500 hover:text-orange-600 p-2"
            disabled={toppers.length <= 1}
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" className="w-8 h-8">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
};

export default TopperCard;