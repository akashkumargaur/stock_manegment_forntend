"use client"
import React, { useEffect } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import logo from '@/Assets/icons/Logo2.png';
import { useGlobalContext } from './contexts/GlobalProvider';
// import { Loader } from '@/components/ui/loader';

// interface HomePageProps {
//   loading?: boolean;
// }

const Home: React.FC = () => {
  
  const router = useRouter();

  const { isLogged,loading } = useGlobalContext();

  useEffect(() => {
    if (isLogged) {
      // console.log('hello');
      router.push('/dashboard');
    }

  }

  , [isLogged, router]);
  

  


  const handleNext = () => {
    router.push('/login');
    // Add your navigation logic here
  };

  return (
    <div className="min-h-screen bg-gray-700 text-white flex flex-col items-center justify-center">
      {loading && <button type="button" className="bg-indigo-500 ..." disabled>
        <svg className="animate-spin h-5 w-5 mr-3 ..." viewBox="0 0 24 24">
          
        </svg>
        Processing...
      </button>}
      
      <div className="h-screen overflow-y-auto">
        <div className="flex flex-col items-center justify-center h-full px-4 max-w-md mx-auto">
          <div className="relative w-full max-w-[380px] h-[298px]">
            <Image
              src={logo} // Update with your actual image path
              alt="Welcome illustration"
              layout="fill"
              objectFit="contain"
              priority
            />
          </div>
          <div className="mt-5 text-center">
            <h1 className="text-2xl font-bold">
              Organised Record of Your<br />Class Statistics.
            </h1>
          </div>

          <p className="mt-7 text-sm font-bold text-gray-200 tracking-wide text-left">
            Maruti Agri tech Stock Management System is a<br />
            comprehensive solution for managing stock<br />
            efficiently. It offers features like real-time<br />
            tracking, inventory management, and reporting<br />
            tools to help businesses optimize their stock<br />
            levels and reduce costs. With its user-friendly<br />
            interface and customizable options, it is suitable<br />
            for businesses of all sizes. The system also<br />
            provides insights into stock trends and<br />
            performance, enabling better decision-making.<br />
          </p>

          <div className="w-full mt-4">
            <p className="text-base text-gray-200 text-center mb-2 mt-4">
              Already have an account?{' '}
              <button 
                onClick={() => router.push('/login')}
                className="font-bold text-white hover:underline focus:outline-none"
              >
                Login
              </button>
            </p>
          </div>

          <button
            onClick={handleNext}
            className="w-full mt-7 bg-white py-3 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <span className="text-[#161622] font-bold text-xl">Turn Up</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default Home;