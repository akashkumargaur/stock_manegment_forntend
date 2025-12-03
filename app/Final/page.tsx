"use client";
import React, { useEffect, useState, useCallback } from 'react';
import Dashboard from '@/app/dashboard/Dashboard'; // Adjust path
import Cookies from 'js-cookie';
import { getVehiclesByStatusApi } from '@/app/api/LoginApi'; // Adjust path
import { toast } from 'react-hot-toast';
import { RefreshCw } from 'lucide-react'; // Import icons

// Interface for items listed on this page (Completed Vehicles)
interface CompletedVehicleItem {
  id: string; // Vehicle ID
  chassisNumber: string;
  engineNumber: string | null;
  status: string; // Will always be "COMPLETED"
  createdAt: string; // When assembly started
  updatedAt: string; // When it was marked as COMPLETED
  vehicleType: {
    id: string;
    name: string;
    model: string;
  } | null;
  user: {
    id: string;
    name: string | null;
  } | null;
}

// The only status this page will ever display
const CURRENT_PAGE_STATUS = "COMPLETED";

// --- Component ---
const CompletedVehiclesPage: React.FC = () => {
  const [vehicles, setVehicles] = useState<CompletedVehicleItem[] | null>(null);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(true);
  const [limit, setLimit] = useState(10); // Pagination state

  // Fetch Vehicles with the "COMPLETED" status
  const fetchVehicles = useCallback(async (showToast = false) => {
    setLoading(true);
    const token = Cookies.get('token');
    if (!token) {
      toast.error("Authentication token not found.");
      setLoading(false);
      return;
    }
    try {
      const response = await getVehiclesByStatusApi(CURRENT_PAGE_STATUS, token);

      if (response && response.success && Array.isArray(response.vehicles)) {
        setVehicles(response.vehicles);
        setTotalItems(response.count ?? response.vehicles.length);
        if (showToast) toast.success("Refreshed vehicle list.");
      } else {
        if (showToast) toast.error(response?.message || "Failed to load completed vehicles.");
        setVehicles([]);
        setTotalItems(0);
      }
    } catch (error) {
      console.error("Error fetching completed vehicles:", error);
      toast.error("An error occurred while fetching vehicles.");
      setVehicles([]);
      setTotalItems(0);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchVehicles();
  }, [fetchVehicles]);

  // Helper to format dates
  const formatDate = (dateString: string | null | undefined) => {
    if (!dateString) return 'N/A';
    try {
      return new Date(dateString).toLocaleDateString();
    } catch (e) {
      return 'Invalid Date';
    }
  };

  return (
    <Dashboard>
      <div className="p-6 max-w-full mx-auto">
        {/* Header Section */}
        <div className="flex flex-wrap justify-between items-center mb-6 gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Completed Vehicles</h1>
            <p className="text-gray-600">Displays all vehicles that have passed final checks and are ready for dispatch.</p>
            <p className="text-sm text-gray-500 mt-1">Total Completed Vehicles: {totalItems}</p>
          </div>
          <div className="flex space-x-3">
            <button
              onClick={() => fetchVehicles(true)}
              disabled={loading}
              className="p-2 text-gray-500 hover:text-blue-600 disabled:opacity-50" title="Refresh List"
            >
              <RefreshCw size={18} className={`${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Table Section */}
        <div className="bg-white rounded-lg shadow overflow-x-auto">
          {loading ? (
            <div className="p-10 text-center text-gray-500">Loading Completed Vehicles...</div>
          ) : !vehicles || vehicles.length === 0 ? (
            <div className="p-10 text-center text-gray-500">
              <h2 className="text-xl font-semibold">No Completed Vehicles Found</h2>
              <p className="mt-1">Vehicles will appear here after they pass all quality checks.</p>
            </div>
          ) : (
            <table className="w-full min-w-[1000px] divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th scope="col" className="px-4 py-3 w-16 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">S.No</th>
                  <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Chassis No.</th>
                  <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Engine No.</th>
                  <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Vehicle Type</th>
                  <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Assembly Date</th>
                  <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Completion Date</th>
                  <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Assembled By</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {vehicles.map((vehicle, index) => (
                  <tr key={vehicle.id} className="hover:bg-gray-50">
                    <td className="px-4 py-2 text-sm text-gray-500">{index + 1}</td>
                    <td className="px-4 py-2 text-sm font-medium text-gray-900 whitespace-nowrap">{vehicle.chassisNumber}</td>
                    <td className="px-4 py-2 text-sm text-gray-500 whitespace-nowrap">{vehicle.engineNumber ?? 'N/A'}</td>
                    <td className="px-4 py-2 text-sm text-gray-700 whitespace-nowrap">{vehicle.vehicleType?.name ?? 'N/A'}</td>
                    <td className="px-4 py-2 text-sm text-gray-500 whitespace-nowrap">{formatDate(vehicle.createdAt)}</td>
                    <td className="px-4 py-2 text-sm text-gray-500 whitespace-nowrap">{formatDate(vehicle.updatedAt)}</td>
                    <td className="px-4 py-2 text-sm text-gray-500 whitespace-nowrap">{vehicle.user?.name ?? 'N/A'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination Controls */}
        <div className="mt-4 flex justify-between items-center">
          <div>
            <select
              value={limit}
              onChange={(e) => setLimit(Number(e.target.value))}
              className="px-2 py-1 border rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
              disabled={loading}
            >
              <option value={10}>10 Per Page</option>
              <option value={20}>20 Per Page</option>
              <option value={50}>50 Per Page</option>
              <option value={totalItems}>All</option>
            </select>
          </div>
          {/* Add actual pagination UI here if needed */}
          <div>
             <span className="text-sm text-gray-600">
                Showing {vehicles?.length || 0} of {totalItems} vehicles
             </span>
          </div>
        </div>
      </div>
    </Dashboard>
  );
};

export default CompletedVehiclesPage;