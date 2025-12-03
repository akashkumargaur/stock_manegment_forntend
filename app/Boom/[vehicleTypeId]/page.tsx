"use client";

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation'; // Use hooks from next/navigation
import Dashboard from '../../dashboard/Dashboard'; // Adjust path to your Dashboard layout
import { useGlobalContext } from '@/app/contexts/GlobalProvider'; // Adjust path
import ProductSelectionModal from '@/components/ProductSelectionModal'; // Adjust path
import { toast } from 'react-hot-toast';
import { getVehicletypeinfo,updateVehicletype } from '@/app/api/LoginApi';
import Cookies from 'js-cookie'; // For handling cookies

// Interfaces matching the data structure used in the component state
interface Item {
  id: string;         // Corresponds to productTypeId
  name: string;
  productCode?: string; // Optional product code
  quantity: number;
  _vehicleTypePartId?: string; // Optional: Actual ID of the join table record
}

interface VehicleTypeData {
    id: string;
    name: string;
    model: string;
    description: string | null;
}

interface Product {
    id: string;
    name: string;
    productcode: string;
}


const EditVehicleTypePage = () => {
    const params = useParams(); // Get route parameters
    const router = useRouter(); // For navigation
    const { vehicleTypeId } = params; // Extract the ID from the URL

    const { products } = useGlobalContext(); // Get available products for the modal

    // console.log("Available Products:", products); // Debugging line

    const [vehicleTypeData, setVehicleTypeData] = useState<VehicleTypeData | null>(null);
    const [items, setItems] = useState<Item[]>([]); // Editable list of parts
    const [originalItems, setOriginalItems] = useState<Item[]>([]); // Store initially fetched items for comparison
    const [loading, setLoading] = useState(true); // Start loading initially
    const [isSaving, setIsSaving] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [error, setError] = useState<string | null>(null);

    console.log("Vehicle Type ID:", originalItems); // Debugging line

    // --- Data Fetching ---
     // Dependency: refetch if ID changes

    useEffect(() => {
        console.log("Vehicle Type ID:", vehicleTypeId); // Debugging line
        if (!vehicleTypeId) {
            toast.error("Vehicle Type ID is missing.");
        }
            // Handle
        const fetchVehicleTypeDetails = async () => {
            console.log("Fetching vehicle type details for ID:", vehicleTypeId); // Debugging line
            if (!vehicleTypeId || typeof vehicleTypeId !== 'string') {
                 setError("Invalid Vehicle Type ID.");
                 setLoading(false);
                 return;
            }
            setLoading(true);
            setError(null);
            try {
                const token = Cookies.get('token');
                if (!token) {
                   throw new Error('Authentication token not found. Please login again.');
                }
    
                // Assume getVehicletypeinfo returns the PARSED JSON object or null
                const result = await getVehicletypeinfo(vehicleTypeId, token);
    
                // Check the result directly
                if (!result || !result.success) {
                     // Use message from result if available, otherwise a generic one
                    throw new Error(result?.message || 'Failed to fetch vehicle type details or API returned unsuccessful status.');
                }
    
                // Check if vehicleType exists in the result
                if (!result.vehicleType) {
                    throw new Error('Vehicle type data not found in the API response.');
                }
    
                // --- Set State using the 'result' object ---
                setVehicleTypeData({
                    id: result.vehicleType.id,
                    name: result.vehicleType.name,
                    model: result.vehicleType.model,
                    description: result.vehicleType.description,
                });
    
                // Ensure items exist and map them
                const fetchedItems = (result.vehicleType.items || []).map((item: Item) => ({
                    id: item.id,
                    name: item.name,
                    productCode: item.productCode,
                    quantity: item.quantity,
                    _vehicleTypePartId: item._vehicleTypePartId
                }));
                setItems(fetchedItems);
                setOriginalItems(fetchedItems); // Store the original list
    
            } catch (err) { // Catch any error from token check, API call, or result processing
                console.error("Failed to fetch vehicle type details:", err);
                const errorMessage =  'An unexpected error occurred while loading data.';
                setError(errorMessage);
                toast.error(errorMessage);
            } finally {
                setLoading(false); // Ensure loading is set to false regardless of success/failure
            }
        };
    
        fetchVehicleTypeDetails();

    }, [vehicleTypeId]); // Run fetch on mount and when fetch function changes

    // --- Item Management Handlers ---
    const handleQuantityChange = (id: string, change: number) => {
        setItems(currentItems =>
            currentItems.map(item => {
                if (item.id === id) {
                    const newQuantity = Math.max(1, item.quantity + change);
                    return { ...item, quantity: newQuantity };
                }
                return item;
            })
        );
    };

    const handleRemoveItem = (id: string) => {
        setItems(currentItems => currentItems.filter(item => item.id !== id));
         toast.success('Item marked for removal. Save changes to confirm.');
    };

    const handleAddProductsFromModal = (selectedProducts: Product[]) => {
        const newItems: Item[] = selectedProducts
            .filter(product => !items.some(existingItem => existingItem.id === product.id))
            .map(product => ({
                id: product.id,
                name: product.name,
                productCode: product.productcode,
                quantity: 1, // Default quantity
            }));

        if (newItems.length > 0) {
            setItems(prevItems => [...prevItems, ...newItems]);
             toast.success(`${newItems.length} new item(s) added. Save changes to confirm.`);
        } else {
            toast.error('Selected products are already in the list.');
        }
    };

     // --- Save Changes Handler ---
    const handleSaveChanges = async () => {
        if (!vehicleTypeId) return;
        if (!vehicleTypeData) {
            toast.error("Vehicle data not loaded yet.");
            return;
        }
         if (items.length === 0) {
            if (window.confirm("Warning: You are about to save with no parts. This will remove all parts associated with this model. Continue?")) {
                 // Allow saving with zero items after confirmation
            } else {
                return; // User cancelled
            }
        }
        const token = Cookies.get('token');
        if (!token) {
            throw new Error('Authentication token not found. Please login again.');
        }

        // Optional: Check if items actually changed (more complex, skipped for simplicity here)
        const hasChanges = JSON.stringify(items) !== JSON.stringify(originalItems);
        if (!hasChanges) {
            toast.error("No changes detected.");
            return;
        }

        // Prepare payload for Controller 3
        const payload = {
            items: items.map(item => ({
                productTypeId: item.id, // 'id' in state is productTypeId
                quantityNeeded: item.quantity,
            })),
        };

        setIsSaving(true);
        try {
            const response = await updateVehicletype(vehicleTypeId, payload, token); // Pass the vehicle

            // const result = await response.json();

            if ( !response.success) {
                throw new Error(response.message || `Error ${response.status}`);
            }

            toast.success(response.message || 'Parts updated successfully!');
            // Update originalItems state to reflect the saved state
            setOriginalItems(items);
             // Optionally refetch data to be absolutely sure, or trust the response
            // fetchVehicleTypeDetails();

        } catch (error) {
            console.error("Failed to save changes:", error);
            toast.error(`Save failed: ${error || 'An unknown error occurred.'}`);
        } finally {
            setIsSaving(false);
        }
    };

    // --- Render Logic ---
    if (loading) {
        return <Dashboard><div>Loading Vehicle Type Details...</div></Dashboard>;
    }

    if (error) {
        return <Dashboard><div className="text-red-600">Error: {error} <button  className="text-blue-500 underline ml-2">Retry</button></div></Dashboard>;
    }

     if (!vehicleTypeData) {
         // Should be caught by error state, but as a fallback
         return <Dashboard><div>Vehicle type not found or failed to load.</div></Dashboard>;
     }

    return (
        <Dashboard>
            <div className="p-6 mx-auto">
                {/* Display Vehicle Type Info */}
                <h1 className="text-center text-2xl font-bold mb-2">Edit Vehicle Model Configuration</h1>
                <h2 className="text-center text-xl font-semibold text-gray-700 mb-6">{vehicleTypeData.name}</h2>
                 {/* Optionally display model name if different/needed */}
                {/* <p className="text-center text-gray-600 mb-4">Model: {vehicleTypeData.model}</p> */}
                 {vehicleTypeData.description && <p className="text-center text-gray-600 mb-6">{vehicleTypeData.description}</p>}


                <div className="space-y-4">
                     {/* Button to Add Items */}
                    <button
                        onClick={() => setIsModalOpen(true)}
                        className="w-full bg-[#9DC53E] text-white p-2 rounded text-center hover:bg-opacity-90 focus:outline-none focus:ring-2 focus:ring-[#7ca531]"
                        disabled={isSaving}
                    >
                        Add/Select Parts Required for this Model +
                    </button>

                     {/* Table of Items */}
                    <div className="bg-white rounded-lg shadow overflow-x-auto">
                        <table className="w-full min-w-[600px]">
                            <thead>
                                <tr className="border-b bg-gray-50">
                                    <th className="p-3 text-left font-semibold text-gray-600 w-12">S.No</th>
                                     <th className="p-3 text-left font-semibold text-gray-600">Product Name</th>
                                     <th className="p-3 text-left font-semibold text-gray-600">Product Code</th>
                                     <th className="p-3 text-left font-semibold text-gray-600">Quantity Required</th>
                                     <th className="p-3 text-left font-semibold text-gray-600">Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {items.length > 0 ? (
                                    items.map((item, index) => (
                                        <tr key={`${item.id}-${index}`} className="border-b hover:bg-gray-50"> {/* Ensure key is unique if IDs could repeat during editing */}
                                            <td className="p-3 text-gray-700">{index + 1}</td>
                                            <td className="p-3 text-gray-700">{item.name}</td>
                                            <td className="p-3 text-gray-500">{item.productCode || 'N/A'}</td>
                                            <td className="p-3">
                                                <div className="flex items-center gap-2">
                                                    <button
                                                        onClick={() => handleQuantityChange(item.id, -1)}
                                                        disabled={item.quantity <= 1 || isSaving}
                                                        className="bg-gray-200 px-2 py-0.5 rounded text-lg font-bold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-300"
                                                    > - </button>
                                                    <span className="font-medium w-8 text-center">{item.quantity}</span>
                                                    <button
                                                        onClick={() => handleQuantityChange(item.id, 1)}
                                                        disabled={isSaving}
                                                        className="bg-gray-200 px-2 py-0.5 rounded text-lg font-bold hover:bg-gray-300"
                                                    > + </button>
                                                </div>
                                            </td>
                                            <td className="p-3">
                                                <button
                                                    onClick={() => handleRemoveItem(item.id)}
                                                    className="text-red-500 hover:text-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
                                                    title="Remove Item"
                                                    disabled={isSaving}
                                                > ✗ </button>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={5} className="p-4 text-center text-gray-500">
                                            No parts selected for this model. Click the button above to add parts.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-col sm:flex-row justify-between gap-4 pt-4">
                        <button
                            onClick={handleSaveChanges}
                            disabled={isSaving || loading} // Disable if loading initial data or saving
                            className="bg-[#4CAF50] text-white px-8 py-2 rounded hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-400 disabled:opacity-50 disabled:cursor-wait"
                        >
                            {isSaving ? 'Saving...' : 'Save Changes'}
                        </button>
                         <button
                            onClick={() => router.back()} // Go back to previous page
                            className="bg-gray-500 text-white px-8 py-2 rounded hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-gray-400"
                             disabled={isSaving}
                        >
                             Cancel / Back
                        </button>
                         {/* Optional: Reset changes button */}
                         {/* <button
                              onClick={() => setItems(originalItems)}
                              className="bg-yellow-500 text-white px-8 py-2 rounded hover:bg-yellow-600 focus:outline-none focus:ring-2 focus:ring-yellow-400"
                              disabled={isSaving || JSON.stringify(items) === JSON.stringify(originalItems)}
                         >
                              Reset Changes
                         </button> */}
                    </div>
                </div>
            </div>

            {/* Render the Modal */}
            <ProductSelectionModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onAddProducts={handleAddProductsFromModal}
                // Ensure availableProducts is an array even if context is loading
                availableProducts={products || []}
                // Pass current item IDs so modal can indicate already selected items
                existingItemIds={items.map(item => item.id)}
            />
        </Dashboard>
    );
};

export default EditVehicleTypePage;