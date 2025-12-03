"use client";
import React, { useEffect, useState, useCallback } from 'react';
import Dashboard from '@/app/dashboard/Dashboard'; // Adjust path
import { useParams, useRouter } from 'next/navigation';
import Cookies from 'js-cookie';
import { getProductTypeDetailsApi, updateProductTypeApi } from '@/app/api/LoginApi'; // Adjust path
import { toast } from 'react-hot-toast';
import { Save, Edit, X } from 'lucide-react'; // Icons

// Interface for Product Type Data (matching Prisma model)
interface ProductTypeData {
    id: string;
    name: string;
    productcode: string;
    description: string | null;
    category: string; // Use string if backend expects enum string
    unit: string; // Use string if backend expects enum string
    minStockLevel: number | null;
    maxStockLevel: number | null;
    reorderPoint: number | null;
    createdAt: string;
    updatedAt: string;
}

// If using shared enums:
// import { Category, Unit } from '@/shared/enums';

const EditProductTypePage: React.FC = () => {
    const params = useParams();
    const router = useRouter();
    const productTypeId = params.productId as string; // Get ID from route (string/UUID)

    const [productTypeData, setProductTypeData] = useState<ProductTypeData | null>(null);
    const [initialData, setInitialData] = useState<ProductTypeData | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isEditing, setIsEditing] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    // --- Fetch Product Type Details ---
    const fetchProductTypeData = useCallback(async () => {
        if (!productTypeId) {
            toast.error("Invalid Product Type ID.");
            setIsLoading(false); return;
        }
        setIsLoading(true);
        const token = Cookies.get('token');
        if (!token) { /* ... handle missing token ... */ setIsLoading(false); return; }

        try {
            const response = await getProductTypeDetailsApi(productTypeId, token);
            if (response.success && response.productType) {
                // Convert potentially null numeric fields from DB to empty strings for controlled inputs
                const data = response.productType;
                const formattedData = {
                     ...data,
                     minStockLevel: data.minStockLevel ?? '', // Use '' for null
                     maxStockLevel: data.maxStockLevel ?? '',
                     reorderPoint: data.reorderPoint ?? '',
                };
                setProductTypeData(formattedData ); // Cast needed due to number vs string for inputs
                setInitialData(formattedData );
            } else {
                toast.error(response.message || "Failed to load product type details.");
                router.push('/Product-Master'); // Redirect if not found
            }
        } catch (error) {
            toast.error( "Error fetching product type.");
            console.error("Fetch product type error:", error);
        } finally {
            setIsLoading(false);
        }
    }, [productTypeId, router]);

    useEffect(() => {
        fetchProductTypeData();
    }, [fetchProductTypeData]);

    // --- Handle Input Changes ---
    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        if (!productTypeData) return;
        const { name, value } = e.target;
        setProductTypeData({ ...productTypeData, [name]: value });
    };

    // --- Handle Save ---
    const handleSave = async () => {
        if (!productTypeData || !initialData || isSaving) return;
        if (JSON.stringify(productTypeData) === JSON.stringify(initialData)) {
            toast.success("No changes detected."); setIsEditing(false); return;
        }

        // Basic validation
        if (!productTypeData.name || !productTypeData.productcode || !productTypeData.category || !productTypeData.unit) {
            toast.error("Name, Code, Category, and Unit are required."); return;
        }
        // Add validation for numeric fields if needed

        setIsSaving(true);
        const token = Cookies.get('token');
        if (!token) { /* ... */ setIsSaving(false); return; }

        const parseNumericInput = (value: string | number | null | undefined): number | null => {
            // Handles empty string, null, undefined, and converts valid number strings
            if (value === '' || value === null || value === undefined) {
                return null;
            }
            const num = Number(value); // Use Number() which handles both string and number input
            return isNaN(num) || !isFinite(num) ? null : num; // Return null if not a valid finite number
        };

        const updatePayload = {
             name: productTypeData.name,
             productcode: productTypeData.productcode,
             description: productTypeData.description || null, // Keep this as is
             category: productTypeData.category,
             unit: productTypeData.unit,
             // Use the helper function
             minStockLevel: parseNumericInput(productTypeData.minStockLevel),
             maxStockLevel: parseNumericInput(productTypeData.maxStockLevel),
             reorderPoint: parseNumericInput(productTypeData.reorderPoint),
        };

        try {
            const response = await updateProductTypeApi(productTypeId, updatePayload, token);
            if (response.success && response.productType) {
                 const data = response.productType;
                 const formattedData = { ...data, minStockLevel: data.minStockLevel ?? '', maxStockLevel: data.maxStockLevel ?? '', reorderPoint: data.reorderPoint ?? '' };
                 setProductTypeData(formattedData );
                 setInitialData(formattedData );
                 setIsEditing(false);
                 toast.success(response.message || "Product Type updated!");
            } else { throw new Error(response.message || "Failed to update product type."); }
        } catch (error) { toast.error(`Update failed: ${error}`); console.error("Update product type error:", error); }
        finally { setIsSaving(false); }
    };

    // --- Handle Cancel Edit ---
    const handleCancel = () => {
        setProductTypeData(initialData); // Reset
        setIsEditing(false);
    };

     // --- Assume Category and Unit enums are available (e.g., imported from shared file or hardcoded) ---
     const categoryOptions = ["COMMON", "TWO_WHEELER", "THREE_WHEELER"]; // Example - Replace with actual values/import
     const unitOptions = ["NOS", "KG", "LTR", "SET", "BOX"]; // Example - Replace with actual values/import


    if (isLoading) return <Dashboard><div className="p-6 text-center">Loading Product Type Details...</div></Dashboard>;
    if (!productTypeData) return <Dashboard><div className="p-6 text-center">Product Type not found.</div></Dashboard>;

    // --- RENDER ---
    return (
        <Dashboard>
             <div className="p-4 md:p-6 max-w-4xl mx-auto"> {/* Adjusted max-width */}
                 {/* Header and Edit Toggle */}
                 <div className="flex flex-wrap justify-between items-center mb-6 gap-4">
                     <div>
                         <h1 className="text-2xl font-bold text-gray-800">Product Type Details</h1>
                         <p className="text-sm text-gray-500">Code: {initialData?.productcode}</p>
                     </div>
                     <div>
                          {/* Edit/Save/Cancel Buttons (similar to Vendor page) */}
                          {!isEditing ? ( <button onClick={() => setIsEditing(true)} className="inline-flex items-center..."><Edit className="h-4 w-4 mr-2"/> Edit Product Type</button>)
                          : (<div className="flex space-x-3"><button onClick={handleCancel} disabled={isSaving} className="..."><X className="h-4 w-4 mr-2"/> Cancel</button><button onClick={handleSave} disabled={isSaving} className="inline-flex items-center..."><Save className={`h-4 w-4 mr-2 ${isSaving ? 'animate-spin' : ''}`}/> {isSaving ? 'Saving...' : 'Save Changes'}</button></div>)}
                     </div>
                 </div>

                 {/* Product Type Details Form/Display */}
                 <div className="bg-white shadow-md rounded-lg p-6">
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                          {/* Name */}
                          <div>
                             <label className="block text-sm font-medium text-gray-500">Product Name</label>
                             {isEditing ? <input type="text" name="name" value={productTypeData.name || ''} onChange={handleChange} className="mt-1 block w-full..." required/> : <p className="mt-1 text-sm text-gray-900 font-medium">{productTypeData.name}</p>}
                         </div>
                          {/* Code */}
                          <div>
                             <label className="block text-sm font-medium text-gray-500">Product Code</label>
                             {isEditing ? <input type="text" name="productcode" value={productTypeData.productcode || ''} onChange={handleChange} className="mt-1 block w-full..." required/> : <p className="mt-1 text-sm text-gray-900">{productTypeData.productcode}</p>}
                         </div>
                         {/* Description */}
                          <div className="md:col-span-2">
                             <label className="block text-sm font-medium text-gray-500">Description</label>
                             {isEditing ? <textarea name="description" rows={3} value={productTypeData.description || ''} onChange={handleChange} className="mt-1 block w-full..." /> : <p className="mt-1 text-sm text-gray-900 whitespace-pre-wrap">{productTypeData.description || '-'}</p>}
                         </div>
                         {/* Category */}
                          <div>
                             <label className="block text-sm font-medium text-gray-500">Category</label>
                             {isEditing ? (
                                <select name="category" value={productTypeData.category || ''} onChange={handleChange} className="mt-1 block w-full..." required>
                                     <option value="" disabled>Select Category</option>
                                     {categoryOptions.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                                </select>
                             ) : <p className="mt-1 text-sm text-gray-900">{productTypeData.category}</p>}
                         </div>
                         {/* Unit */}
                          <div>
                             <label className="block text-sm font-medium text-gray-500">Unit</label>
                              {isEditing ? (
                                 <select name="unit" value={productTypeData.unit || ''} onChange={handleChange} className="mt-1 block w-full..." required>
                                      <option value="" disabled>Select Unit</option>
                                      {unitOptions.map(u => <option key={u} value={u}>{u}</option>)}
                                 </select>
                              ) : <p className="mt-1 text-sm text-gray-900">{productTypeData.unit}</p>}
                         </div>
                         {/* Min Stock */}
                          <div>
                             <label className="block text-sm font-medium text-gray-500">Min Stock Level</label>
                             {isEditing ? <input type="number" name="minStockLevel" value={productTypeData.minStockLevel ?? ''} onChange={handleChange} min="0" className="mt-1 block w-full..." placeholder="e.g., 10" /> : <p className="mt-1 text-sm text-gray-900">{productTypeData.minStockLevel ?? '-'}</p>}
                         </div>
                         {/* Max Stock */}
                          <div>
                             <label className="block text-sm font-medium text-gray-500">Max Stock Level</label>
                              {isEditing ? <input type="number" name="maxStockLevel" value={productTypeData.maxStockLevel ?? ''} onChange={handleChange} min="0" className="mt-1 block w-full..." placeholder="e.g., 100" /> : <p className="mt-1 text-sm text-gray-900">{productTypeData.maxStockLevel ?? '-'}</p>}
                         </div>
                         {/* Reorder Point */}
                          <div>
                             <label className="block text-sm font-medium text-gray-500">Reorder Point</label>
                             {isEditing ? <input type="number" name="reorderPoint" value={productTypeData.reorderPoint ?? ''} onChange={handleChange} min="0" className="mt-1 block w-full..." placeholder="e.g., 20" /> : <p className="mt-1 text-sm text-gray-900">{productTypeData.reorderPoint ?? '-'}</p>}
                         </div>

                         {/* Dates */}
                          <div className="md:col-span-2 mt-2 border-t pt-4">
                             <p className="text-xs text-gray-400">Created: {new Date(productTypeData.createdAt).toLocaleString()} | Last Updated: {new Date(productTypeData.updatedAt).toLocaleString()}</p>
                         </div>
                     </div>
                 </div>

                 {/* TODO: Add section to show where this product type is currently used (e.g., BOMs, Inventory counts by status) - Requires more backend endpoints */}

             </div>
        </Dashboard>
    );
};

export default EditProductTypePage;