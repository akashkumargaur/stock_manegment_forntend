"use client";
import React, { useEffect, useState, useCallback } from 'react';
import Dashboard from '@/app/dashboard/Dashboard'; // Adjust path
import Cookies from 'js-cookie';
// import { useRouter } from 'next/navigation';
// Import the NEW vehicle-specific API helpers
import { getVehiclesByStatusApi, updateVehiclesStatusApi } from '@/app/api/LoginApi'; // Adjust path
import ConfirmationPopup from '@/components/ConfirmationPopup'; // Adjust path
import { toast } from 'react-hot-toast';
import { RefreshCw } from 'lucide-react'; // Import icons

// Interface for items listed on this page (Vehicles)
interface PostQCVehicleItem {
  id: string; // Vehicle ID
  chassisNumber: string;
  engineNumber: string | null;
  status: string; // Should be PDI_COMPLETED initially
  createdAt: string; // Or assemblyStarted/assemblyCompleted date?
  updatedAt: string;
  vehicleType: { // Basic info
    id: string;
    name: string;
    model: string;
  } | null;
  user: { // User who created/assembled
    id: string;
    name: string | null; // Assuming name field exists on User
  } | null;
  // Add other fields relevant for display if needed
}

// Define Status enum values used on this page
const Status = {
  PDI_COMPLETED: "PDI_COMPLETED", // Fetch vehicles with this status
  COMPLETED: "COMPLETED"          // Move selected vehicles to this status
} as const;
type StatusType = typeof Status[keyof typeof Status];

const CURRENT_PAGE_STATUS: StatusType = Status.PDI_COMPLETED;
const TARGET_STATUS_ON_MOVE: StatusType = Status.COMPLETED;

// --- Component ---
const PostQualityControlPage: React.FC = () => {
  const [vehicles, setVehicles] = useState<PostQCVehicleItem[] | null>(null);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selectedVehicles, setSelectedVehicles] = useState<string[]>([]); // Store selected Vehicle IDs
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isMoving, setIsMoving] = useState(false); // Loading state for the move action
  const [limit, setLimit] = useState(10); // Pagination state if needed
  // const router = useRouter();

  // Fetch Vehicles based on CURRENT_PAGE_STATUS
  const fetchVehicles = useCallback(async (showToast = false) => {
    setLoading(true);
    const token = Cookies.get('token');
    if (!token) { toast.error("Authentication token not found."); setLoading(false); return; }
    try {
      // Use the new API helper for vehicles
      const response = await getVehiclesByStatusApi(CURRENT_PAGE_STATUS, token);

      if (response && response.success && Array.isArray(response.vehicles)) {
        console.log('Post QC vehicles data received:', response.vehicles);
        setVehicles(response.vehicles);
        setTotalItems(response.count ?? response.vehicles.length);
        if (showToast) toast.success("Refreshed vehicle list.");
      } else {
        if (showToast) toast.error(response?.message || `Failed to load ${CURRENT_PAGE_STATUS} vehicles.`);
        setVehicles([]); setTotalItems(0);
      }
    } catch (error) {
      console.error(`Error fetching ${CURRENT_PAGE_STATUS} vehicles:`, error);
      setVehicles([]); setTotalItems(0);
    } finally {
      setLoading(false);
    }
  }, []); // Add pagination dependencies (limit, page) if implementing

  useEffect(() => {
    fetchVehicles();
  }, [fetchVehicles]);

  // Handle selecting/deselecting vehicles
  const handleSelectItem = (id: string) => {
    setSelectedVehicles(prev => prev.includes(id) ? prev.filter(vId => vId !== id) : [...prev, id]);
  };

  // Trigger confirmation dialog
  const handleTriggerMoveAction = () => {
    if (selectedVehicles.length === 0) return;
    setIsDialogOpen(true);
  };

  // Confirm and execute the status update
  const confirmMoveToCompleted = async () => {
    if (selectedVehicles.length === 0) return;

    setIsDialogOpen(false);
    setIsMoving(true); // Start loading indicator

    const token = Cookies.get('token');
    if (!token) { toast.error("Auth error."); setIsMoving(false); return; }

    const payload = {
      vehicleIds: selectedVehicles,
      newStatus: TARGET_STATUS_ON_MOVE, // Target status is COMPLETED
    };

    try {
      // Use the new API helper for updating VEHICLE status
      const response = await updateVehiclesStatusApi(payload, token);

      if (!response || !response.success) {
        throw new Error(response?.message || 'Failed to update vehicle status.');
      }

      toast.success(response.message || `${response.count} vehicle(s) marked as Completed!`);

      setSelectedVehicles([]); // Clear selection
      await fetchVehicles(); // Refetch the list (updated vehicles will disappear)

    } catch (error) {
      console.error('Error moving vehicles to Completed:', error);
      toast.error(`Error: ${error || 'Could not update vehicle status.'}`);
      // Optionally refetch even on error
      // await fetchVehicles();
    } finally {
      setIsMoving(false); // Stop loading indicator
    }
  };

  // Helper to format dates
  const formatDate = (dateString: string | null | undefined) => {
      if (!dateString) return 'N/A';
      try { return new Date(dateString).toLocaleDateString(); }
      catch (e) { return 'Invalid Date'; }
  };

  return (
    <Dashboard>
      <div className="p-6 max-w-full mx-auto">
        {/* Header Section */}
        <div className="flex flex-wrap justify-between items-center mb-6 gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Post Quality Control</h1>
            <p className="text-gray-600">Review vehicles after PDI and mark as completed.</p>
            <p className="text-sm text-gray-500 mt-1">Total Vehicles Pending Final Check: {totalItems}</p>
          </div>
          <div className="flex space-x-3">
            <button
              onClick={() => fetchVehicles(true)}
              disabled={loading || isMoving}
              className="p-2 text-gray-500 hover:text-blue-600 disabled:opacity-50" title="Refresh List"
            >
              <RefreshCw size={18} className={`${loading ? 'animate-spin' : ''}`} />
            </button>
            {selectedVehicles.length > 0 && (
              <button
                onClick={handleTriggerMoveAction}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50"
                disabled={isMoving}
              >
                {isMoving ? 'Moving...' : `Mark as Completed (${selectedVehicles.length})`}
              </button>
            )}
          </div>
        </div>

        {/* Table Section */}
        <div className="bg-white rounded-lg shadow overflow-x-auto">
          {loading ? (
            <div className="p-10 text-center text-gray-500">Loading Vehicles...</div>
          ) : (
            <>
              {!vehicles || vehicles.length === 0 ? (
                <div className="p-10 text-center text-gray-500">
                  <h2 className="text-xl font-semibold">No Vehicles Found in Post-Quality Control</h2>
                  <p className="mt-1">Vehicles will appear here after completing PDI Assembly.</p>
                </div>
              ) : (
                <table className="w-full min-w-[1000px] divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th scope="col" className="px-4 py-3 w-12 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"><span className="sr-only">Select</span></th>
                      <th scope="col" className="px-4 py-3 w-16 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">S.No</th>
                      <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Chassis No.</th>
                      <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Engine No.</th>
                      <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Vehicle Type</th>
                      <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Assembly Date</th> {/* Using createdAt for now */}
                      <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Assembled By</th>
                      {/* <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Action</th> */}
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {vehicles.map((vehicle, index) => (
                      <tr key={vehicle.id} className={`hover:bg-gray-50 ${selectedVehicles.includes(vehicle.id) ? 'bg-green-50' : ''}`}>
                        <td className="px-4 py-2">
                          <input
                            type="checkbox"
                            checked={selectedVehicles.includes(vehicle.id)}
                            onChange={() => handleSelectItem(vehicle.id)}
                            className="h-4 w-4 text-green-600 border-gray-300 rounded focus:ring-green-500"
                          />
                        </td>
                        <td className="px-4 py-2 text-sm text-gray-500">{index + 1}</td>
                        <td className="px-4 py-2 text-sm font-medium text-gray-900 whitespace-nowrap">{vehicle.chassisNumber}</td>
                        <td className="px-4 py-2 text-sm text-gray-500 whitespace-nowrap">{vehicle.engineNumber ?? 'N/A'}</td>
                        <td className="px-4 py-2 text-sm text-gray-700 whitespace-nowrap">{vehicle.vehicleType?.name ?? 'N/A'}</td>
                        <td className="px-4 py-2 text-sm text-gray-500 whitespace-nowrap">{formatDate(vehicle.createdAt)}</td> {/* Or use assemblyCompleted */}
                        <td className="px-4 py-2 text-sm text-gray-500 whitespace-nowrap">{vehicle.user?.name ?? 'N/A'}</td>
                        {/* <td className="px-4 py-2 text-sm whitespace-nowrap">
                          <button
                             // Link to a page showing full vehicle details, consumed parts, history etc.
                            onClick={() => router.push(`/vehicles/${vehicle.id}`)} // Example path
                            className="text-indigo-600 hover:text-indigo-900 font-medium"
                          >
                            View Details
                          </button>
                        </td> */}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </>
          )}
        </div>

        {/* Pagination Controls Placeholder */}
        <div className="mt-4 flex justify-between items-center">
          <div>
            <select
              value={limit}
              onChange={(e) => setLimit(Number(e.target.value))}
              className="px-2 py-1 border rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
              disabled={loading || isMoving}
            >
              <option value={10}>10 Per Page</option>
              <option value={20}>20 Per Page</option>
              <option value={50}>50 Per Page</option>
            </select>
          </div>
          {/* Add actual pagination UI here */}
        </div>

        {/* Confirmation Dialog */}
        <ConfirmationPopup
          isOpen={isDialogOpen}
          onClose={() => setIsDialogOpen(false)}
          onConfirm={confirmMoveToCompleted} // Use the correct handler
          title="Mark Vehicle(s) as Completed" // Updated title
          message={`Are you sure you want to mark ${selectedVehicles.length} vehicle(s) as COMPLETED? This signifies they have passed final checks.`} // Updated message
          confirmButtonText="Mark Completed" // Updated button text
          cancelButtonText="Cancel"
        />
      </div>
    </Dashboard>
  );
};

export default PostQualityControlPage;