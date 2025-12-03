"use client";
import React, { useEffect, useState, useCallback } from 'react';
import Dashboard from '@/app/dashboard/Dashboard'; // Adjust path if needed
import Cookies from 'js-cookie';
// import { useRouter } from 'next/navigation';
// Import the NEW API helper function (adjust path)
import { getProductsByStatusApi, updateProductsStatusApi } from '@/app/api/LoginApi';
import ConfirmationPopup from '@/components/ConfirmationPopup'; // Adjust path if needed
import { toast } from 'react-hot-toast'; // Import toast

// Re-use or define the interface for the Product items
interface ProductItem {
  id: string;
  createdAt: string;
  productTypeId: string | null;
  pruchaseOrderId: string;
  serialNumber: string | null;
  quantity: number;
  rackId: string | null;
  userId: string;
  status: string; // Status will be "Pre_QUALITY_CONTROL" here
  manufacturingDate: string | null;
  expiryDate: string | null;
  price: number | null; // Still present in data, just not displayed
  updatedAt: string;
  productType: {
    id: string;
    name: string;
    productcode: string;
  } | null;
  pruchaseOrder: {
    id: string;
    productId: string;
    vendorId: number;
    purchaseDate: string;
    quantity: number;
    price: number | null;
    totalValue: number | null;
    status: string;
    ArrivalDate: string;
    createdAt: string;
    updatedAt: string;
    vendor: {
      id: number;
      vendorName: string;
      vendorCode: string;
    } | null;
  } | null;
}

// Define the target Status enum value as a constant (or import shared enum)
const TARGET_STATUS_ON_MOVE = "PRODUCTION";
const CURRENT_PAGE_STATUS = "STORE";

const PreQualityPage: React.FC = () => {
  const [preQualityItems, setPreQualityItems] = useState<ProductItem[] | null>(null); // Renamed state
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(true);
  const [limit, setLimit] = useState(10);
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isMoving, setIsMoving] = useState(false); // Loading state for the move action
  // const router = useRouter();

  const fetchPreQualityItems = useCallback(async () => {
    setLoading(true);
    const token = Cookies.get('token');
    if (!token) {
      toast.error("Authentication token not found.");
      setLoading(false);
      return;
    }
    try {
      // Use the new API helper to get items by status
      const response = await getProductsByStatusApi(CURRENT_PAGE_STATUS, token);

      if (response && response.success && Array.isArray(response.products)) {
        console.log('Pre-Quality items data received:', response.products);
        setPreQualityItems(response.products);
        setTotalItems(response.count); // Use count from API response
      } else {
        console.warn('No Pre-Quality items found or unexpected format:', response);
        toast.error(response?.message || 'Failed to load Pre-Quality items.');
        setPreQualityItems([]);
        setTotalItems(0);
      }
    } catch (error) {
      console.error('Error fetching Pre-Quality items:', error);
      toast.error( 'An error occurred while fetching data.');
      setPreQualityItems([]);
      setTotalItems(0);
    } finally {
      setLoading(false);
    }
  }, []); // Add dependencies if needed (like limit, page number for pagination)

  useEffect(() => {
    fetchPreQualityItems();
  }, [fetchPreQualityItems]); // Fetch data on mount and when function reference changes

  const handleSelectItem = (id: string) => {
    setSelectedItems(prev => {
      if (prev.includes(id)) {
        return prev.filter(item => item !== id);
      }
      return [...prev, id];
    });
  };

  const handleTriggerMoveAction = () => { // Renamed handler
    if (selectedItems.length === 0) return;
    setIsDialogOpen(true);
  };

  const confirmMoveToStore = async () => { // Renamed and made async
    if (selectedItems.length === 0) return;

    setIsDialogOpen(false);
    setIsMoving(true); // Start loading indicator for move action

    const token = Cookies.get('token');
    if (!token) {
      toast.error("Authentication error. Please login again.");
      setIsMoving(false);
      return;
    }

    try {
      // Call the API function to update status
      const response = await updateProductsStatusApi(selectedItems, TARGET_STATUS_ON_MOVE, token);

      if (!response || !response.success) {
        throw new Error(response?.message || 'Failed to move items to Store.');
      }

      toast.success(response.message || `${response.count} item(s) moved to Store successfully!`);

      // Clear selection and refetch the list to show updated data
      setSelectedItems([]);
      await fetchPreQualityItems(); // Refetch data

    } catch (error) {
      console.error('Error moving items to store:', error);
      toast.error(`Error:| 'Could not move items.'}`);
      // Optionally refetch even on error to sync state
      // await fetchPreQualityItems();
    } finally {
      setIsMoving(false); // Stop loading indicator for move action
    }
  };

  // Helper function to safely format dates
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
      <div className="p-6">
        {/* Header Section */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold">Store</h1>
            <p className="text-gray-600">Total Products Pending QC: {totalItems}</p>
          </div>
          <div className="flex space-x-4">
            {selectedItems.length > 0 && (
              <button
                onClick={handleTriggerMoveAction}
                className="px-4 py-2 bg-[#9DC53E] text-white rounded hover:bg-green-600 disabled:opacity-50"
                disabled={isMoving} // Disable button while move is in progress
              >
                {isMoving ? 'Moving...' : `Move to Production (${selectedItems.length})`}
              </button>
            )}
            {/* Removed Add Entry button */}
          </div>
        </div>

        {/* Table Section */}
        <div className="bg-white rounded-lg shadow overflow-x-auto">
          {loading ? (
            <div className="p-6 text-center text-gray-500">Loading Pre-Quality Items...</div>
          ) : (
            <>
              {!preQualityItems || preQualityItems.length === 0 ? (
                <div className="p-6 text-center text-gray-500">
                  <h2 className="text-xl font-semibold">No Products Found in Store</h2>
                </div>
              ) : (
                <table className="w-full min-w-[1200px]">
                  <thead>
                     {/* Use the same headers as the corrected Inwarding table */}
                    <tr className="bg-gray-100 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      <th className="px-4 py-3">Select</th>
                      <th className="px-4 py-3">S.No</th>
                      <th className="px-4 py-3">Inward Date</th>
                      <th className="px-4 py-3">Vendor Name</th>
                      <th className="px-4 py-3">Vendor Code</th>
                      <th className="px-4 py-3">PO Date</th>
                      <th className="px-4 py-3">Product Code</th>
                      <th className="px-4 py-3">Product Name</th>
                      <th className="px-4 py-3">PO QTY</th>
                      <th className="px-4 py-3">Received QTY</th>
                      <th className="px-4 py-3">Serial No.</th> {/* Added Serial Number */}
                      {/* <th className="px-4 py-3">Action</th> */}
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {preQualityItems.map((item, index) => (
                      <tr key={item.id} className="hover:bg-gray-50">
                        <td className="px-4 py-2 whitespace-nowrap">
                          <input
                            type="checkbox"
                            checked={selectedItems.includes(item.id)}
                            onChange={() => handleSelectItem(item.id)}
                            className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                          />
                        </td>
                        <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900">{index + 1}</td>
                        <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">{formatDate(item.createdAt)}</td>
                        <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900">{item.pruchaseOrder?.vendor?.vendorName ?? 'N/A'}</td>
                        <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">{item.pruchaseOrder?.vendor?.vendorCode ?? 'N/A'}</td>
                        <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">{formatDate(item.pruchaseOrder?.purchaseDate)}</td>
                        <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">{item.productType?.productcode ?? 'N/A'}</td>
                        <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900">{item.productType?.name ?? 'N/A'}</td>
                        <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500 text-center">{item.pruchaseOrder?.quantity ?? 'N/A'}</td>
                        <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900 text-center">{item.quantity}</td>
                        <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">{item.serialNumber ?? 'N/A'}</td> {/* Display Serial Number */}
                        {/* <td className="px-4 py-2 whitespace-nowrap text-sm font-medium">
                          
                          <button
                            onClick={() => router.push(`/inventory/${item.id}`)} // Adjust path as needed
                            className="text-indigo-600 hover:text-indigo-900"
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

        {/* Pagination Controls */}
        <div className="mt-4 flex justify-between items-center">
          <div>
            <select
              value={limit}
              onChange={(e) => setLimit(Number(e.target.value))}
              className="px-2 py-1 border-[#FFCE99] border-2 font-bold focus:border-[#FF8000] text-orange-500 rounded-[10px] focus:outline-none"
              disabled={loading || isMoving} // Disable during loading/moving
            >
              <option value={10}>10 Per Page</option>
              <option value={20}>20 Per Page</option>
              <option value={50}>50 Per Page</option>
            </select>
          </div>
          {/* Add actual pagination components here if needed */}
        </div>

        {/* Confirmation Dialog */}
        <ConfirmationPopup
          isOpen={isDialogOpen}
          onClose={() => setIsDialogOpen(false)}
          onConfirm={confirmMoveToStore} // Use the specific handler
          title="Move Items to Production" // Updated title
          message={`Are you sure you want to move ${selectedItems.length} item${selectedItems.length !== 1 ? 's' : ''} to the Store? This indicates they have passed quality check.`} // Updated message
          confirmButtonText="Move to Store" // Updated button text
          cancelButtonText="Cancel"
        />
      </div>
    </Dashboard>
  );
};

export default PreQualityPage;