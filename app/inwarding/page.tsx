"use client";
import React, { useEffect, useState } from 'react';
import Dashboard from '@/app/dashboard/Dashboard'; // Adjust path if needed
import Cookies from 'js-cookie';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast'; // Assuming you're using react-toastify for notifications
import { getAllInwarding ,changeStatus} from '@/app/api/LoginApi'; // Assuming this fetches the data structure provided
import ConfirmationPopup from '@/components/ConfirmationPopup'; // Adjust path if needed
import { AddPastProductModal } from '@/components/AddPastProductModal'; // Import the new modal

// --- Define Interface matching the actual data structure ---
interface InwardingProductItem {
  id: string; // Product ID (the inwarded item record ID)
  createdAt: string; // Date the Product record was created (inwarding date)
  productTypeId: string | null;
  pruchaseOrderId: string;
  serialNumber: string | null;
  quantity: number; // This is the ACTUALLY received quantity stored in Product table
  rackId: string | null;
  userId: string;
  status: string; // e.g., "INWARDING"
  manufacturingDate: string | null; // Date string or null
  expiryDate: string | null; // Date string or null
  price: number | null; // Price stored on the Product record (we won't display)
  updatedAt: string;
  // Included Relations
  productType: {
    id: string;
    name: string;
    productcode: string;
    // Add other productType fields if needed
  } | null; // ProductType might be optional based on schema `?`
  pruchaseOrder: {
    id: string; // ProductPurchaseOrder ID
    productId: string;
    vendorId: number;
    purchaseDate: string; // Date string
    quantity: number; // This is the quantity ordered on the PO ("Bill QTY")
    price: number | null;
    totalValue: number | null;
    status: string; // e.g., "PENDING"
    ArrivalDate: string; // Date string
    createdAt: string;
    updatedAt: string;
    // Nested Vendor relation
    vendor: {
      id: number;
      vendorName: string;
      vendorCode: string;
      // Add other vendor fields if needed
    } | null; // Vendor might be nullable if relation fails? Check schema/query
  } | null; // Purchase order might be nullable? Check schema/query
  // Add user and rack relations if needed
}


const InwardingPage: React.FC = () => {
  // Use the corrected interface for state
  const [inwarding, setInwarding] = useState<InwardingProductItem[] | null>(null);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(true);
  const [limit, setLimit] = useState(10); // Keep pagination state
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isPastProductModalOpen, setIsPastProductModalOpen] = useState(false);
  const router = useRouter();

  const fetchInventory = async () => {
    setLoading(true);
    const token = Cookies.get('token');
    if (!token) {
      console.error("Authentication token not found.");
      setLoading(false); // Stop loading if no token
      return;
    }
    try {
      // Assume getAllInwarding returns an object like { success: boolean, inventories: InwardingProductItem[] }
      const response = await getAllInwarding(token);

      // Check if response is valid and has the data array
      if (response && response.success && Array.isArray(response.inventories)) {
        console.log('Inwarding data received:', response.inventories);
        setInwarding(response.inventories);
        setTotalItems(response.inventories.length); // Or use a total count from API if paginated
      } else {
        // Handle cases where API call succeeds but returns no data or unexpected format
        console.warn('No inwarding data found or unexpected format:', response);
        setInwarding([]); // Set to empty array to show "No Inwarding Found"
        setTotalItems(0);
      }
    } catch (error) {
      console.error('Error fetching inwarding:', error);
      setInwarding([]); // Set empty on error
      setTotalItems(0);
      // Optionally show a toast error message to the user
      // toast.error("Failed to fetch inwarding data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInventory();
  }, []); // Fetch data on component mount

  const handleSelectItem = (id: string) => {
    setSelectedItems(prev => {
      if (prev.includes(id)) {
        return prev.filter(item => item !== id);
      }
      return [...prev, id];
    });
  };

  const handleMoveToPreQuality = () => {
    if (selectedItems.length === 0) return; // Don't open if nothing selected
    setIsDialogOpen(true);
  };

    // In InwardingPage.tsx

    const confirmMove = async () => { // Make the function async
      if (selectedItems.length === 0) {
          console.warn("No items selected to move.");
          setIsDialogOpen(false);
          return;
      }
  
      setIsDialogOpen(false); // Close dialog immediately for responsiveness
      // Optional: Add a loading indicator specific to this action
  
      const token = Cookies.get('token');
      if (!token) {
          toast.error("Authentication error. Please login again.");
          return;
      }
  
      // --- Prepare data for the backend ---
      const payload = {
          productIds: selectedItems, // Array of selected Product IDs
          newStatus: "Pre_QUALITY_CONTROL"// Or whatever your target status enum value is called
          // Make sure 'Status.PRE_QUALITY' matches the actual enum value string expected by backend
          // You might need to import the Status enum from your Prisma client types on the frontend
          // or just use the correct string value directly e.g., newStatus: "PRE_QUALITY"
      };
  
      console.log('Attempting to move items:', payload);
  
      try {
          // --- Call the new API Endpoint ---
          const response = await changeStatus( payload, token); // Adjust API call as per your backend setup
  
          // const result = await response.json();
  
          if (!response.success) {
               // Use message from backend if available
              throw new Error(response.message || `Failed to move items (Status: ${response.status})`);
          }
  
          // --- Success ---
          toast.success(response.message || `${response.count} item(s) moved successfully!`);
  
          // --- Update UI ---
          // 1. Clear selection
          setSelectedItems([]);
  
          // 2. Remove items from the *current* view (or refetch)
          // Option A: Optimistic Update (Faster UI feedback)
           if (inwarding) {
               const updatedInwarding = inwarding.filter(item => !selectedItems.includes(item.id));
               setInwarding(updatedInwarding);
               setTotalItems(updatedInwarding.length); // Adjust total count
           }
          // Option B: Refetch Data (More robust, ensures consistency)
          // await fetchInventory(); // Uncomment this and potentially remove Option A if you prefer refetching
  
  
      } catch (error) {
          console.error('Error moving items to pre-quality:', error);
          toast.error(`Error: 'Could not move items.'}`);
          // If the API call fails, the optimistic update won't reflect reality.
          // Consider refetching data on error as well to ensure UI is consistent.
          // fetchInventory();
      } finally {
          // Optional: Stop loading indicator for this action
      }
    };
  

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
            <h1 className="text-2xl font-bold">Inwarding</h1>
            <p className="text-gray-600">Total Inwarding Product Count: {totalItems}</p>
          </div>
          <div className="flex space-x-4">
            {selectedItems.length > 0 && (
              <button
                onClick={handleMoveToPreQuality}
                className="px-4 py-2 bg-[#9DC53E] text-white rounded hover:bg-green-600"
              >
                Move to Pre-quality ({selectedItems.length})
              </button>
            )}
            {/* --- NEW BUTTON --- */}
            <button
              onClick={() => setIsPastProductModalOpen(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
              title="Add historical inventory data"
            >
              Add Past Product +
            </button>
            <button
              onClick={() => router.push('/inwarding/addentry')}
              className="px-4 py-2 bg-[#9DC53E] text-white rounded"
            >
              Add Entry from PO +
            </button>
          </div>
        </div>

        {/* Table Section */}
        <div className="bg-white rounded-lg shadow overflow-x-auto">
          {loading ? (
            <div className="p-6 text-center text-gray-500">Loading Inwarding Data...</div>
          ) : (
            <>
              {/* Check if inwarding is loaded and empty */}
              {!inwarding || inwarding.length === 0 ? (
                <div className="p-6 text-center text-gray-500">
                  <h2 className="text-xl font-semibold">No Inwarding Records Found</h2>
                  <p className="mt-2">Click Add Entry + to create a new inwarding record.</p>
                </div>
              ) : (
                // Render table if data exists
                <table className="w-full min-w-[1200px]"> {/* Added min-width for better responsiveness */}
                  <thead>
                    <tr className="bg-gray-100 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      <th className="px-4 py-3">Select</th>
                      <th className="px-4 py-3">S.No</th>
                      <th className="px-4 py-3">Inward Date</th> {/* Changed from Date */}
                      <th className="px-4 py-3">Vendor Name</th>
                      <th className="px-4 py-3">Vendor Code</th>
                      <th className="px-4 py-3">PO Date</th> {/* Changed from Bill Date */}
                      {/* <th className="px-4 py-3">Bill Number</th> Removed as data not available */}
                      <th className="px-4 py-3">Product Code</th>
                      <th className="px-4 py-3">Product Name</th>
                      <th className="px-4 py-3">PO QTY</th> {/* Changed from Bill QTY */}
                      <th className="px-4 py-3">Received QTY</th> {/* Changed from Actual QTY */}
                      {/* <th className="px-4 py-3">Action</th> */}
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {inwarding.map((item, index) => (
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
                        {/* Use optional chaining for nested data */}
                        <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900">{item.pruchaseOrder?.vendor?.vendorName ?? 'N/A'}</td>
                        <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">{item.pruchaseOrder?.vendor?.vendorCode ?? 'N/A'}</td>
                        <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">{formatDate(item.pruchaseOrder?.purchaseDate)}</td>
                        {/* <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">{item.inventory.billNumber}</td> Removed */}
                        <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500">{item.productType?.productcode ?? 'N/A'}</td>
                        <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900">{item.productType?.name ?? 'N/A'}</td>
                        <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-500 text-center">{item.pruchaseOrder?.quantity ?? 'N/A'}</td>
                        <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900 text-center">{item.quantity}</td>
                        <td className="px-4 py-2 whitespace-nowrap text-sm font-medium">
                          {/* <button
                            // TODO: Define navigation target for viewing details of a specific Product (inwarded item) record
                            onClick={() => router.push(`/inventory/${item.id}`)} // Example target path
                            className="text-indigo-600 hover:text-indigo-900"
                          >
                            View Details
                          </button> */}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </>
          )}
        </div>

        {/* Pagination Controls (Kept from original) */}
        <div className="mt-4 flex justify-between items-center">
          <div>
            <select
              value={limit}
              onChange={(e) => setLimit(Number(e.target.value))}
              className="px-2 py-1 border-[#9DC53E] border-2 font-bold focus:border-[#9DC53E] text-[#9DC53E] rounded-[10px] focus:outline-none"
              disabled={loading} // Disable during loading
            >
              <option value={10}>10 Per Page</option>
              <option value={20}>20 Per Page</option>
              <option value={50}>50 Per Page</option>
              {/* Add more options if needed */}
            </select>
          </div>
          {/* Add actual pagination components here if needed (e.g., Next/Previous buttons) */}
        </div>

        {/* Confirmation Dialog */}
        <ConfirmationPopup
          isOpen={isDialogOpen}
          onClose={() => setIsDialogOpen(false)}
          onConfirm={confirmMove}
          title="Move to Pre-quality"
          message={`Are you sure you want to move ${selectedItems.length} item${selectedItems.length !== 1 ? 's' : ''} to Pre-quality check? This action cannot be undone.`}
          confirmButtonText="Move Items"
          cancelButtonText="Cancel"
        />

        {/* Add Past Product Modal */}
        <AddPastProductModal
          isOpen={isPastProductModalOpen}
          onClose={() => setIsPastProductModalOpen(false)}
          onSuccess={() => {
            // Handle confirm action for adding past product
            setIsPastProductModalOpen(false);
            // Optionally, refresh the inventory data or handle optimistic update
          }}
        />
      </div>
    </Dashboard>
  );
};

export default InwardingPage;