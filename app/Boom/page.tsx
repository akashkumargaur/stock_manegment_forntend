"use client";

import React, { useState, useEffect } from 'react';
import Dashboard from '../dashboard/Dashboard'; // Adjust path if needed
import vehicleIcon from '@/Assets/images/vehicle.svg'; // Use a consistent name
import Image from 'next/image';
import { useRouter } from 'next/navigation'; // Correct import for App Router
import { toast } from 'react-hot-toast'; // For error notifications
import Cookies from 'js-cookie'; // For handling cookies
import { getAllVehicle } from '../api/LoginApi'; // Your API helper

// Define the expected structure of the fetched data items
interface VehicleTypeSummary {
  id: string;
  name: string; // e.g., "2 Wheeler - XAPA" or "3 Wheeler - GEO LINE DLX"
  model: string; // e.g., "XAPA" or "GEO LINE DLX"
  partsCount: number;
}

const ShubhmarutiDashboard = () => {
  const router = useRouter();
  const [vehicleTypes, setVehicleTypes] = useState<VehicleTypeSummary[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // --- Data Fetching ---
  useEffect(() => {
    const fetchVehicleData = async () => {
      setLoading(true);
      setError(null);
      try {
        const token = Cookies.get('token');
        if (!token) {
          throw new Error('Authentication token not found. Please login again.'); // Throw error to be caught below
        }

        // Assume getAllVehicle returns the PARSED JSON directly
        const result = await getAllVehicle(token);

        // Now, check the structure of the 'result' directly
        if (!result || !result.success) {
           // Use the message from the result if available, otherwise a generic one
          throw new Error(result?.message || 'API call failed or returned unsuccessful status.');
        }

        // Set the fetched data into state using the 'result' object
        setVehicleTypes(result.vehicleTypes || []); // Ensure it's an array

      } catch (err) { // Catch any error thrown above or inside getAllVehicle
        console.error("Failed to fetch vehicle types:", err);
        // Use the actual error message caught for better feedback
        const errorMessage = "Failed to load vehicle data.";
        setError(errorMessage);
        toast.error(errorMessage); // Show specific error toast
      } finally {
        setLoading(false);
      }
    };

    fetchVehicleData();
  }, []); // Empty dependency array ensures this runs once on mount

  // --- Filtering Data ---
  // Filter based on the 'name' field convention established earlier
  const twoWheelers = vehicleTypes.filter(vt => vt.name.toLowerCase().startsWith('2 wheeler'));
  const threeWheelers = vehicleTypes.filter(vt => vt.name.toLowerCase().startsWith('3 wheeler'));
  const totalVehicleTypes = vehicleTypes.length;

  // --- Navigation Handler ---
  const handleVehicleClick = (vehicleTypeId: string) => {
    router.push(`/Boom/${vehicleTypeId}`); // Navigate to the dynamic edit page
  };

  // --- Render Logic ---
  return (
    <Dashboard>
      {/* Button to add new remains the same */}
      <div className="flex justify-center items-center">
        <button
          onClick={() => router.push('/Boom/addBoom')} // Navigate to the creation page
          className='bg-[#9DC53E] text-white p-2 m-2 rounded-md hover:bg-opacity-90 focus:outline-none focus:ring-2 focus:ring-[#7ca531]'
        >
          Add New Vehicle Model
        </button>
      </div>

      <div className="p-6 mx-auto bg-white rounded-lg shadow">
        <h1 className="text-center text-xl sm:text-2xl font-bold mb-8">SHUBHMARUTI VEHICLE MODELS</h1>

        {/* Loading State */}
        {loading && <div className="text-center text-gray-600">Loading available vehicles...</div>}

        {/* Error State */}
        {error && <div className="text-center text-red-600">Error: {error}</div>}

        {/* Content Area - Render only when not loading and no error */}
        {!loading && !error && (
          <div className="space-y-6">
            {/* Summary Section */}
            <div className="flex flex-col sm:flex-row justify-center items-center gap-4 sm:gap-6">
              <p className="text-sm text-gray-600 order-2 sm:order-1">Available Vehicle Models</p>
              <div className="relative order-1 sm:order-2">
                <Image src={vehicleIcon} alt="Vehicle Types" className="w-32 h-24 sm:w-40 sm:h-32" />
                {/* Display dynamic total count */}
                <span className="absolute -top-1 -right-1 bg-lime-500 text-white text-xs font-semibold px-2 py-1 rounded-full shadow">
                  {totalVehicleTypes}
                </span>
              </div>
            </div>

             {/* Display sections only if there are vehicles */}
             {vehicleTypes.length > 0 ? (
               <>
                 {/* 3 Wheeler Section */}
                 {threeWheelers.length > 0 && (
                   <div>
                     <h2 className="text-lg font-semibold text-gray-700 mb-3 border-b pb-1">3 Wheeler Models</h2>
                     <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                       {threeWheelers.map(vehicle => (
                         <button
                           key={vehicle.id}
                           onClick={() => handleVehicleClick(vehicle.id)}
                           className="bg-[#9DC53E] p-3 rounded-lg shadow hover:shadow-md transition-shadow focus:outline-none focus:ring-2 focus:ring-[#7ca531] focus:ring-offset-1 text-left flex flex-col justify-between min-h-[100px]" // Make it a button for accessibility
                           aria-label={`Edit ${vehicle.model}`}
                         >
                           {/* Use model name, handle potential long names */}
                           <h3 className="text-sm sm:text-base font-semibold text-white line-clamp-2">{vehicle.model}</h3>
                           <div>
                             <p className="text-xl font-bold text-white">{vehicle.partsCount}</p>
                             <p className="text-[10px] text-white uppercase tracking-wide">items</p>
                           </div>
                         </button>
                       ))}
                     </div>
                   </div>
                 )}

                 {/* 2 Wheeler Section */}
                 {twoWheelers.length > 0 && (
                   <div>
                     <h2 className="text-lg font-semibold text-gray-700 mb-3 border-b pb-1">2 Wheeler Models</h2>
                     <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                       {twoWheelers.map(vehicle => (
                          <button
                           key={vehicle.id}
                           onClick={() => handleVehicleClick(vehicle.id)}
                           className="bg-[#9DC53E] p-3 rounded-lg shadow hover:shadow-md transition-shadow focus:outline-none focus:ring-2 focus:ring-[#7ca531] focus:ring-offset-1 text-left flex flex-col justify-between min-h-[100px]"
                           aria-label={`Edit ${vehicle.model}`}
                         >
                            <h3 className="text-sm sm:text-base font-semibold text-white line-clamp-2">{vehicle.model}</h3>
                            <div>
                             <p className="text-xl font-bold text-white">{vehicle.partsCount}</p>
                             <p className="text-[10px] text-white uppercase tracking-wide">items</p>
                            </div>
                         </button>
                       ))}
                     </div>
                   </div>
                 )}
               </>
             ) : (
                /* Placeholder if no vehicles at all */
                <p className="text-center text-gray-500 mt-6">No vehicle models have been configured yet. Click Add New Vehicle Model to start.</p>
             )}
          </div>
        )}
      </div>
    </Dashboard>
  );
};

export default ShubhmarutiDashboard;