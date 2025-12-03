// app/mrp/page.tsx
"use client";

import React, { useState, useEffect } from 'react';
import Dashboard from '../dashboard/Dashboard'; // Adjust path
import { toast } from 'react-hot-toast';
import Cookies from 'js-cookie';
// --- FIX 1: Use your existing API functions ---
import { getAllVehicle, calculateMrp } from '../api/LoginApi';

// --- FIX 2: Define interfaces that match your EXISTING API response ---
interface VehicleType {
  id: string;
  name: string; // e.g., "2 Wheeler - XAPA"
}

interface ProductionPlan {
  [modelId: string]: number;
}

interface MrpReportItem {
  productTypeId: string;
  productTypeName: string;
  productTypeCode: string;
  unit: string;
  required: number;
  inStock: number;
  shortfall: number;
  suppliers: {
    vendor: {
      vendorName: string;
      email: string | null;
    }
  }[];
}

const MrpPage = () => {
  // --- FIX 3: Rename state to reflect the data being fetched ---
  const [vehicleTypes, setVehicleTypes] = useState<VehicleType[]>([]);
  const [productionPlan, setProductionPlan] = useState<ProductionPlan>({});
  const [mrpReport, setMrpReport] = useState<MrpReportItem[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [calculating, setCalculating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch all vehicle types on page load
  useEffect(() => {
    const fetchModels = async () => {
      try {
        setLoading(true);
        setError(null);
        const token = Cookies.get('token');
        if (!token) throw new Error('Authentication token not found.');
        
        // --- FIX 4: Call the correct, existing API function ---
        const result = await getAllVehicle(token); 
        
        if (!result || !result.success) {
          throw new Error(result?.message || 'Failed to fetch vehicle types.');
        }
        
        // --- FIX 5: Use the correct data key from your API response ---
        setVehicleTypes(result.vehicleTypes || []);
        
      } catch (erR) {
        // setError(err.message);
        toast.error('An error occurred while fetching vehicle types.');
      } finally {
        setLoading(false);
      }
    };
    fetchModels();
  }, []);

  const handleQuantityChange = (modelId: string, quantity: string) => {
    const numQuantity = parseInt(quantity, 10);
    setProductionPlan(prevPlan => ({
      ...prevPlan,
      [modelId]: isNaN(numQuantity) || numQuantity < 0 ? 0 : numQuantity,
    }));
  };

  const handleCalculateMrp = async () => {
    const finalPlan = Object.entries(productionPlan)
      .filter(([, qty]) => qty > 0)
      .reduce((obj, [id, qty]) => ({ ...obj, [id]: qty }), {});

    if (Object.keys(finalPlan).length === 0) {
      toast.error("Please enter a quantity for at least one vehicle.");
      return;
    }

    setCalculating(true);
    setMrpReport(null);
    setError(null);
    try {
      const token = Cookies.get('token');
      if (!token) throw new Error('Authentication token not found.');
      
      // --- FIX 6: The backend needs to know we are using VehicleType IDs ---
      const result = await calculateMrp(token, finalPlan);
      
      if (!result.success) {
        throw new Error(result.message || 'MRP calculation failed.');
      }
      setMrpReport(result.mrpReport);
      toast.success("MRP Report generated successfully!");

    } catch (err) {
    //   setError(err.messa
      toast.error( 'An error occurred while calculating MRP.');
    } finally {
      setCalculating(false);
    }
  };

  return (
    <Dashboard>
      <div className="p-6 mx-auto bg-white rounded-lg shadow space-y-8">
        <h1 className="text-center text-2xl font-bold text-gray-800">Material Requirements Planning (MRP)</h1>

        {/* Step 1: Production Plan */}
        <div className="p-6 border rounded-lg">
          <h2 className="text-xl font-semibold mb-4 text-gray-700">1. Create Production Plan</h2>
          <p className="text-sm text-gray-500 mb-6">Enter the quantity of each vehicle you plan to produce.</p>
          {loading && <p>Loading vehicle models...</p>}
          {error && <p className="text-red-500">{error}</p>}
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* --- FIX 7: Map over the correctly named state variable --- */}
            {vehicleTypes.map(model => (
              <div key={model.id} className="flex items-center space-x-4">
                <label htmlFor={model.id} className="font-medium text-gray-700 flex-1">{model.name}</label>
                <input
                  type="number"
                  id={model.id}
                  min="0"
                  value={productionPlan[model.id] || ''}
                  onChange={(e) => handleQuantityChange(model.id, e.target.value)}
                  className="w-24 p-2 border border-gray-300 rounded-md shadow-sm focus:ring-lime-500 focus:border-lime-500"
                  placeholder="e.g., 10"
                />
              </div>
            ))}
          </div>
          <div className="mt-8 text-center">
            <button
              onClick={handleCalculateMrp}
              disabled={calculating}
              className="bg-[#9DC53E] text-white font-bold py-2 px-6 rounded-lg hover:bg-opacity-90 disabled:bg-gray-400 transition-all text-lg"
            >
              {calculating ? 'Calculating...' : 'Calculate Requirements'}
            </button>
          </div>
        </div>

        {/* Step 2: MRP Report (No changes needed here) */}
        {calculating && <p className="text-center mt-8">Generating report, please wait...</p>}
        {mrpReport && (
          // ... The report table remains the same ...
          <div className="p-6 border rounded-lg mt-8">
            <h2 className="text-xl font-semibold mb-4 text-gray-700">2. Material Requirements Report</h2>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Part Name</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Required</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">In Stock</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Shortfall</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Recommended Vendors</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {mrpReport.map(item => (
                    <tr key={item.productTypeId} className={item.shortfall > 0 ? 'bg-red-50' : ''}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">{item.productTypeName}</div>
                        <div className="text-xs text-gray-500">{item.productTypeCode}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{item.required} {item.unit}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{item.inStock} {item.unit}</td>
                      <td className={`px-6 py-4 whitespace-nowrap text-sm font-bold ${item.shortfall > 0 ? 'text-red-600' : 'text-green-600'}`}>
                        {item.shortfall} {item.unit}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {item.shortfall <= 0 ? (
                           <span className="text-green-600">Sufficient Stock</span>
                        ) : item.suppliers.length > 0 ? (
                          <ul className="list-disc list-inside">
                            {item.suppliers.map(sup => (
                              <li key={sup.vendor.vendorName}>{sup.vendor.vendorName}</li>
                            ))}
                          </ul>
                        ) : (
                          <span className="text-orange-500">No vendors found</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </Dashboard>
  );
};

export default MrpPage;