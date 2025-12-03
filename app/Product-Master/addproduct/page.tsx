'use client'
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Dashboard from '@/app/dashboard/Dashboard'; // Adjust path
import toast from 'react-hot-toast';
import Cookies from 'js-cookie';
import { addProductType } from '@/app/api/LoginApi'; // Adjust path
import { Save, X } from 'lucide-react'; // Icons

// Define local Enums (should ideally match/come from a shared source)
const CategoryEnum = {
  COMMON: "COMMON",
  TWO_WHEELER: "TWO_WHEELER",
  THREE_WHEELER: "THREE_WHEELER",
} as const; // Use const assertion

const UnitEnum = {
  NOS: "NOS",
  MTR: "MTR",
  MTR2: "MTR2",
  FT: "FT",
  KG: "KG",
  LTR: "LTR",
  SET: "SET",
  BOX: "BOX",
} as const; // Use const assertion

type CategoryType = typeof CategoryEnum[keyof typeof CategoryEnum];
type UnitType = typeof UnitEnum[keyof typeof UnitEnum];


// Interface for the state and API payload
// Align field names with your Prisma ProductType model
interface NewProductTypeData {
    name: string;
    productcode: string;
    description: string | ''; // Optional
    category: CategoryType | ''; // Required, use '' for initial empty select state
    unit: UnitType | '';       // Required, use '' for initial empty select state
    minStockLevel: number | null; // Optional number
    maxStockLevel: number | null; // Optional number
    reorderPoint: number | null;  // Optional number
}

// --- COMPONENT START ---
// Rename component for clarity
const AddProductTypePage = () => {
    const router = useRouter();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [productDetails, setProductDetails] = useState<Omit<NewProductTypeData, 'minStockLevel' | 'maxStockLevel' | 'reorderPoint'> & { minStockLevel: string; maxStockLevel: string; reorderPoint: string }>({ // Use string for number inputs in state
        name: '',
        productcode: '',
        description: '', // Initialize optional text fields as empty strings
        category: '',      // Initialize selects as empty strings
        unit: '',
        minStockLevel: '', // Initialize number inputs as empty strings
        maxStockLevel: '',
        reorderPoint: ''
    });

    // Handle changes for text, textarea, and select elements
    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setProductDetails(prev => ({
            ...prev,
            [name]: value
        }));
    };

    // Helper to parse numeric input strings from state
    const parseNumericInput = (value: string): number | null => {
        if (value === '' || value === null || value === undefined) {
            return null;
        }
        const num = Number(value);
        // Ensure it's a valid, non-negative integer (adjust if floats are needed)
        if (isNaN(num) || !isFinite(num) || num < 0 || !Number.isInteger(num)) {
             // Return null or maybe throw error/show toast here? For now, return null.
             console.warn(`Invalid numeric input detected: '${value}'`);
             return null; // Indicate invalid input, let backend potentially handle strict validation
        }
        return num;
    };


    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setIsSubmitting(true);
        const loadingToastId = toast.loading('Adding product type...');

        const token = Cookies.get('token');
        if (!token) {
            toast.error('Authentication token not found.', { id: loadingToastId });
            setIsSubmitting(false);
            return;
        }

        // --- Frontend Validation ---
        if (!productDetails.name.trim() || !productDetails.productcode.trim()) {
            toast.error('Product Name and Product Code are required.', { id: loadingToastId });
            setIsSubmitting(false);
            return;
        }
        if (!productDetails.category) { // Check if category is selected
            toast.error('Product Category is required.', { id: loadingToastId });
            setIsSubmitting(false);
            return;
        }
        if (!productDetails.unit) { // Check if unit is selected
            toast.error('Unit of Measurement is required.', { id: loadingToastId });
            setIsSubmitting(false);
            return;
        }

        // Validate numeric inputs (check if they are valid numbers *if* entered)
        const minStockNum = parseNumericInput(productDetails.minStockLevel);
        const maxStockNum = parseNumericInput(productDetails.maxStockLevel);
        const reorderPointNum = parseNumericInput(productDetails.reorderPoint);

        if (productDetails.minStockLevel && minStockNum === null) {
             toast.error('Min Stock Level must be a valid non-negative whole number if entered.', { id: loadingToastId }); setIsSubmitting(false); return;
        }
         if (productDetails.maxStockLevel && maxStockNum === null) {
             toast.error('Max Stock Level must be a valid non-negative whole number if entered.', { id: loadingToastId }); setIsSubmitting(false); return;
        }
         if (productDetails.reorderPoint && reorderPointNum === null) {
             toast.error('Re-Order Point must be a valid non-negative whole number if entered.', { id: loadingToastId }); setIsSubmitting(false); return;
        }
         // Optional: Validate min <= reorder <= max if all are entered
         if (minStockNum !== null && maxStockNum !== null && minStockNum > maxStockNum) {
              toast.error('Max Stock Level cannot be less than Min Stock Level.', { id: loadingToastId }); setIsSubmitting(false); return;
         }
         if (reorderPointNum !== null && minStockNum !== null && reorderPointNum < minStockNum) {
              toast.error('Re-Order Point cannot be less than Min Stock Level.', { id: loadingToastId }); setIsSubmitting(false); return;
         }
         if (reorderPointNum !== null && maxStockNum !== null && reorderPointNum > maxStockNum) {
              toast.error('Re-Order Point cannot be greater than Max Stock Level.', { id: loadingToastId }); setIsSubmitting(false); return;
         }


        // Prepare data for API
        const apiPayload: NewProductTypeData = {
            name: productDetails.name.trim(),
            productcode: productDetails.productcode.trim(),
            description: productDetails.description.trim(), // Use trimmed string or null
            category: productDetails.category as CategoryType, // Cast because we validated it's not ''
            unit: productDetails.unit as UnitType,          // Cast because we validated it's not ''
            minStockLevel: minStockNum, // Use parsed number or null
            maxStockLevel: maxStockNum, // Use parsed number or null
            reorderPoint: reorderPointNum // Use parsed number or null
        };

        console.log('Submitting Product Type Data:', apiPayload);

        try {
            // Call your API function
            const response = await addProductType(apiPayload, token); // Ensure addProductType accepts this payload

            if (response && response.success) {
                toast.success(response.message || 'Product type added successfully!', { id: loadingToastId });
                router.push('/Product-Master'); // Navigate on success
            } else {
                throw new Error(response?.message || 'Failed to add product type.');
            }
        } catch (error) {
            console.error('Error adding product type:', error);
            toast.error(`Error: ${error || 'An unexpected error occurred.'}`, { id: loadingToastId });
            setIsSubmitting(false); // Keep form populated on error
        }
        // Removed finally block for submission state handling
    };

    const handleCancel = () => {
        router.push('/Product-Master'); // Navigate back
    };

    return (
        <>
            {/* Toaster should ideally be at Layout level */}
            {/* <Toaster position="top-right" reverseOrder={false} /> */}
            <Dashboard>
                <div className="p-4 md:p-6 max-w-4xl mx-auto"> {/* Adjusted max-width */}
                    <div className="mb-6">
                        <h1 className="text-2xl font-bold text-gray-800">Add New Product Type</h1>
                        <p className="text-gray-600 mt-1">Define a new type of product for inventory.</p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="bg-white rounded-lg shadow-md p-6">
                            <h2 className="text-xl font-semibold mb-5 text-gray-700 border-b pb-2">Product Details</h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                                {/* Product Code (Required) */}
                                <div>
                                    <label htmlFor="productcode" className="block text-sm font-medium text-gray-700">Product Code *</label>
                                    <input
                                        type="text"
                                        name="productcode"
                                        id="productcode"
                                        value={productDetails.productcode}
                                        onChange={handleChange}
                                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                                        required
                                    />
                                </div>

                                {/* Product Name (Required) */}
                                <div>
                                    <label htmlFor="name" className="block text-sm font-medium text-gray-700">Product Name *</label>
                                    <input
                                        type="text"
                                        name="name" // Match state key 'name' if changed
                                        id="name"
                                        value={productDetails.name} // Use 'name' state key
                                        onChange={handleChange}
                                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                                        required
                                    />
                                </div>

                                {/* Product Category (Required Dropdown) */}
                                <div>
                                    <label htmlFor="category" className="block text-sm font-medium text-gray-700">Category *</label>
                                    <select
                                        name="category" // Match state key 'category'
                                        id="category"
                                        value={productDetails.category} // Use 'category' state key
                                        onChange={handleChange}
                                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm bg-white py-2 px-3" // Added bg-white for select
                                        required
                                    >
                                        <option value="" disabled>-- Select Category --</option>
                                        {Object.entries(CategoryEnum).map(([key, value]) => (
                                             <option key={key} value={value}>{key.replace(/_/g, ' ')}</option> // Display formatted key
                                         ))}
                                    </select>
                                </div>

                                 {/* Unit of Measurement (Required Dropdown) */}
                                 <div>
                                     <label htmlFor="unit" className="block text-sm font-medium text-gray-700">Unit of Measurement *</label>
                                     <select
                                         name="unit" // Match state key 'unit'
                                         id="unit"
                                         value={productDetails.unit} // Use 'unit' state key
                                         onChange={handleChange}
                                         className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm bg-white py-2 px-3" // Added bg-white for select
                                         required
                                     >
                                         <option value="" disabled>-- Select Unit --</option>
                                          {Object.entries(UnitEnum).map(([key, value]) => (
                                             <option key={key} value={value}>{value}</option> // Display value (e.g., NOS)
                                         ))}
                                     </select>
                                 </div>

                                {/* Description (Optional) */}
                                <div className="md:col-span-2">
                                    <label htmlFor="description" className="block text-sm font-medium text-gray-700">Description</label>
                                    <textarea
                                        name="description"
                                        id="description"
                                        rows={3}
                                        value={productDetails.description??''} // Ensure it's a string
                                        onChange={handleChange}
                                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                                    />
                                </div>

                                {/* Min Stock Level (Optional Number) */}
                                <div>
                                    <label htmlFor="minStockLevel" className="block text-sm font-medium text-gray-700">Min Stock Level</label>
                                    <input
                                        type="number" // Use type="number"
                                        name="minStockLevel"
                                        id="minStockLevel"
                                        required={true} // Optional field, no need for required
                                        value={productDetails.minStockLevel}
                                        onChange={handleChange}
                                        min="0" // Prevent negative numbers in browser
                                        step="1" // Allow only whole numbers if applicable
                                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                                        placeholder="Optional minimum quantity"
                                    />
                                </div>

                                {/* Max Stock Level (Optional Number) */}
                                <div>
                                    <label htmlFor="maxStockLevel" className="block text-sm font-medium text-gray-700">Max Stock Level</label>
                                    <input
                                        type="number" // Use type="number"
                                        name="maxStockLevel"
                                        id="maxStockLevel"
                                        value={productDetails.maxStockLevel}
                                        onChange={handleChange}
                                        min="0"
                                        step="1"
                                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                                        placeholder="Optional maximum quantity"
                                    />
                                </div>

                                {/* Re-Order Point (Optional Number) */}
                                <div>
                                    <label htmlFor="reorderPoint" className="block text-sm font-medium text-gray-700">Re-Order Point</label>
                                    <input
                                        type="number" // Use type="number"
                                        name="reorderPoint" // Match state key
                                        id="reorderPoint"
                                        value={productDetails.reorderPoint} // Use state key
                                        onChange={handleChange}
                                        min="0"
                                        step="1"
                                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                                        placeholder="Optional reorder trigger quantity"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex justify-end space-x-4 pt-4">
                            <button
                                type="button"
                                onClick={handleCancel}
                                className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                            >
                                <X className="h-4 w-4 mr-2" />
                                Cancel
                            </button>
                            <button
                                type="submit"
                                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50"
                                disabled={isSubmitting}
                            >
                                <Save className={`h-4 w-4 mr-2 ${isSubmitting ? 'animate-spin' : ''}`} />
                                {isSubmitting ? 'Saving...' : 'Add Product Type'}
                            </button>
                        </div>
                    </form>
                </div>
            </Dashboard>
        </>
    );
};

// Rename the export
export default AddProductTypePage;