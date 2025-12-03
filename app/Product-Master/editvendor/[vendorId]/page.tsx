"use client";
import React, { useEffect, useState, useCallback } from 'react';
import Dashboard from '@/app/dashboard/Dashboard'; // Adjust path
import { useParams, useRouter } from 'next/navigation';
import Cookies from 'js-cookie';
import {
    getVendorDetailsApi,
    getVendorPurchaseHistoryApi,
    updateVendorApi,
    // Import the new helper functions
    getSuppliedProducts,
    getAllProductTypes,
    updateSuppliedProducts,
} from '@/app/api/LoginApi'; // Adjust path
import { toast } from 'react-hot-toast';
import { Save, Edit, X, PlusCircle } from 'lucide-react'; // Icons

// --- Interfaces ---
interface VendorData {
    id: number;
    vendorName: string;
    vendorCode: string;
    vendorGST: string | null;
    vendorAddress: string | null;
    email: string | null;
    contactNumber: string | null;
    accountNumber: string | null;
    bankName: string | null;
    ifscCode: string | null;
    createdAt: string;
    updatedAt: string;
}

interface PurchaseHistoryItem {
    id: string;
    createdAt: string;
    purchaseDate: string;
    ArrivalDate: string;
    quantity: number;
    status: string;
    productType: { id: string; name: string; productcode: string; } | null;
}

interface SuppliedProduct {
    productType: {
        id: string;
        name: string;
        productcode: string;
    }
}

interface ProductType {
    id: string;
    name: string;
    productcode: string;
}

// --- Main Component ---
const EditVendorPage: React.FC = () => {
    const params = useParams();
    const router = useRouter();
    const vendorId = params.vendorId as string;
    const vendorIdNum = parseInt(vendorId, 10);

    // State for vendor details and purchase history
    const [vendorData, setVendorData] = useState<VendorData | null>(null);
    const [purchaseHistory, setPurchaseHistory] = useState<PurchaseHistoryItem[]>([]);
    const [initialData, setInitialData] = useState<VendorData | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isHistoryLoading, setIsHistoryLoading] = useState(true);
    const [isEditing, setIsEditing] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    // State for the new Supplied Products feature
    const [suppliedProducts, setSuppliedProducts] = useState<SuppliedProduct[]>([]);
    const [isProductsLoading, setIsProductsLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [allProductTypes, setAllProductTypes] = useState<ProductType[]>([]);
    const [selectedProducts, setSelectedProducts] = useState<Set<string>>(new Set());
    const [isSavingProducts, setIsSavingProducts] = useState(false);

    // --- Data Fetching Callbacks ---
    const fetchVendorData = useCallback(async () => {
        if (isNaN(vendorIdNum)) {
            toast.error("Invalid Vendor ID.");
            setIsLoading(false); return;
        }
        setIsLoading(true);
        const token = Cookies.get('token');
        if (!token) { setIsLoading(false); return; }

        try {
            const response = await getVendorDetailsApi(vendorIdNum, token);
            if (response.success && response.vendor) {
                setVendorData(response.vendor);
                setInitialData(response.vendor);
            } else {
                toast.error(response.message || "Failed to load vendor details.");
                router.push('/Product-Master'); // Or your vendor list page
            }
        } catch (error) {
            console.error("Fetch vendor error:", error);
        } finally {
            setIsLoading(false);
        }
    }, [vendorIdNum, router]);

    const fetchPurchaseHistory = useCallback(async () => {
        if (isNaN(vendorIdNum)) return;
        setIsHistoryLoading(true);
        const token = Cookies.get('token');
        if (!token) { setIsHistoryLoading(false); return; }

        try {
            const response = await getVendorPurchaseHistoryApi(vendorIdNum, token);
            if (response.success && Array.isArray(response.purchaseHistory)) {
                setPurchaseHistory(response.purchaseHistory);
            } else {
                console.warn("Could not load purchase history:", response.message);
                setPurchaseHistory([]);
            }
        } catch (error) {
            console.error("Fetch history error:", error);
            setPurchaseHistory([]);
        } finally {
            setIsHistoryLoading(false);
        }
    }, [vendorIdNum]);

    const fetchSuppliedProducts = useCallback(async () => {
        if (isNaN(vendorIdNum)) return;
        setIsProductsLoading(true);
        const token = Cookies.get('token');
        if (!token) { setIsProductsLoading(false); return; }

        try {
            const response = await getSuppliedProducts(token, vendorIdNum);
            if (response && response.success && Array.isArray(response.suppliedProducts)) {
                const suppliedData: SuppliedProduct[] = response.suppliedProducts;

                const validProductIds = suppliedData
                    .filter((p): p is SuppliedProduct & { productType: { id: string } } =>
                        p && p.productType && typeof p.productType.id === 'string'
                    )
                    .map(p => p.productType.id);

                const initialSelected = new Set(validProductIds);

                setSelectedProducts(initialSelected);
                setSuppliedProducts(suppliedData);
            } else {
                toast.error("Could not load supplied products.");
                setSuppliedProducts([]);
                setSelectedProducts(new Set());
            }
        } catch (error) {
            console.error("Fetch supplied products error:", error);
            toast.error("Error fetching supplied products.");
            setSuppliedProducts([]);
            setSelectedProducts(new Set());
        } finally {
            setIsProductsLoading(false);
        }
    }, [vendorIdNum]);

    useEffect(() => {
        if (!isNaN(vendorIdNum)) {
            fetchVendorData();
            fetchPurchaseHistory();
            fetchSuppliedProducts();
        }
    }, [vendorIdNum, fetchVendorData, fetchPurchaseHistory, fetchSuppliedProducts]);

    // --- Modal Management ---
    const handleOpenModal = async () => {
        const token = Cookies.get('token');
        if (!token) { toast.error("Authentication required."); return; }

        try {
            const response = await getAllProductTypes(token);
            if (response && response.productTypes) {
                setAllProductTypes(response.productTypes);
                setIsModalOpen(true);
            } else {
                toast.error("Could not fetch list of available products.");
            }
        } catch (error) {
            toast.error("Failed to fetch product list.");
        }
    };

    const handleProductSelectionChange = (productTypeId: string) => {
        setSelectedProducts(prev => {
            const newSet = new Set(prev);
            if (newSet.has(productTypeId)) newSet.delete(productTypeId);
            else newSet.add(productTypeId);
            return newSet;
        });
    };

    const handleSaveProductRelations = async () => {
        setIsSavingProducts(true);
        const token = Cookies.get('token');
        if (!token) { toast.error("Authentication Error"); setIsSavingProducts(false); return; }

        try {
            const productIdsToSave = Array.from(selectedProducts);
            const response = await updateSuppliedProducts(token, vendorIdNum, productIdsToSave);

            if (response && response.success) {
                toast.success(response.message || "Product links updated!");
                setIsModalOpen(false);
                fetchSuppliedProducts(); // Refresh the list
            } else {
                toast.error(response?.message || "Failed to save product links.");
            }
        } catch (error) {
            toast.error(`Save failed`);
        } finally {
            setIsSavingProducts(false);
        }
    };

    // --- Existing Handlers ---
    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        if (!vendorData) return;
        const { name, value } = e.target;
        setVendorData({ ...vendorData, [name]: value === '' ? null : value });
    };

    const handleSave = async () => {
        if (!vendorData || !initialData || isSaving) return;
        if (JSON.stringify(vendorData) === JSON.stringify(initialData)) {
            toast.success("No changes detected.");
            setIsEditing(false);
            return;
        }
        if (!vendorData.vendorName || !vendorData.vendorCode) {
            toast.error("Vendor Name and Code are required.");
            return;
        }
        setIsSaving(true);
        const token = Cookies.get('token');
        if (!token) { toast.error("Authentication error."); setIsSaving(false); return; }

        const updatePayload = {
            vendorName: vendorData.vendorName,
            vendorCode: vendorData.vendorCode,
            vendorGST: vendorData.vendorGST,
            email: vendorData.email,
            contactNumber: vendorData.contactNumber,
            vendorAddress: vendorData.vendorAddress,
            accountNumber: vendorData.accountNumber,
            bankName: vendorData.bankName,
            ifscCode: vendorData.ifscCode,
        };

        try {
            const response = await updateVendorApi(vendorIdNum, updatePayload, token);
            if (response.success && response.vendor) {
                setVendorData(response.vendor);
                setInitialData(response.vendor);
                setIsEditing(false);
                toast.success(response.message || "Vendor updated!");
            } else {
                toast.error(` ${response.message || "Unknown error"}`);
                throw new Error(response.message || "Failed to update vendor.");
            }
        } catch (error) {
            toast.error(`Update failed`);
            console.error("Update vendor error:", error);
        } finally {
            setIsSaving(false);
        }
    };

    const handleCancel = () => {
        setVendorData(initialData);
        setIsEditing(false);
    };

    const formatDate = (dateString: string | null | undefined) => {
        if (!dateString) return 'N/A';
        try { return new Date(dateString).toLocaleDateString(); }
        catch (e) { return 'Invalid Date'; }
    };

    if (isLoading) return <Dashboard><div className="p-6 text-center">Loading Vendor Details...</div></Dashboard>;
    if (!vendorData) return <Dashboard><div className="p-6 text-center">Vendor not found.</div></Dashboard>;

    return (
        <Dashboard>
            <div className="p-4 md:p-6 max-w-6xl mx-auto space-y-8">
                {/* Header and Edit Toggle */}
                <div className="flex flex-wrap justify-between items-center gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-800">Vendor Details</h1>
                        <p className="text-sm text-gray-500">Vendor Code: {initialData?.vendorCode}</p>
                    </div>
                    <div>
                        {!isEditing ? (
                            <button
                                onClick={() => setIsEditing(true)}
                                className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                            >
                                <Edit className="h-4 w-4 mr-2" /> Edit Details
                            </button>
                        ) : (
                            <div className="flex space-x-3">
                                <button
                                    onClick={handleCancel}
                                    disabled={isSaving}
                                    className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
                                >
                                    <X className="h-4 w-4 mr-2" /> Cancel
                                </button>
                                <button
                                    onClick={handleSave}
                                    disabled={isSaving}
                                    className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50"
                                >
                                    <Save className={`h-4 w-4 mr-2 ${isSaving ? 'animate-spin' : ''}`} /> {isSaving ? 'Saving...' : 'Save Changes'}
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                {/* --- Vendor Details Form/Display --- CORRECTED SECTION BELOW --- */}
                <div className="bg-white shadow-md rounded-lg p-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                        {/* Vendor Name */}
                        <div>
                            <label className="block text-sm font-medium text-gray-500">Vendor Name</label>
                            {isEditing ? <input type="text" name="vendorName" value={vendorData.vendorName || ''} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm sm:text-sm focus:border-indigo-500 focus:ring-indigo-500" /> : <p className="mt-1 text-sm text-gray-900 font-medium">{vendorData.vendorName}</p>}
                        </div>
                        {/* Email */}
                        <div>
                            <label className="block text-sm font-medium text-gray-500">Email</label>
                            {isEditing ? <input type="email" name="email" value={vendorData.email || ''} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm sm:text-sm focus:border-indigo-500 focus:ring-indigo-500" /> : <p className="mt-1 text-sm text-gray-900">{vendorData.email || '-'}</p>}
                        </div>
                        {/* Contact Number - THIS WAS THE BROKEN PART, NOW FIXED */}
                        <div>
                            <label className="block text-sm font-medium text-gray-500">Contact Number</label>
                            {isEditing ? <input type="tel" name="contactNumber" value={vendorData.contactNumber || ''} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm sm:text-sm focus:border-indigo-500 focus:ring-indigo-500" /> : <p className="mt-1 text-sm text-gray-900">{vendorData.contactNumber || '-'}</p>}
                        </div>
                        {/* Vendor Code */}
                        <div>
                            <label className="block text-sm font-medium text-gray-500">Vendor Code</label>
                            {isEditing ? <input type="text" name="vendorCode" value={vendorData.vendorCode || ''} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm sm:text-sm focus:border-indigo-500 focus:ring-indigo-500" /> : <p className="mt-1 text-sm text-gray-900">{vendorData.vendorCode}</p>}
                        </div>
                        {/* GST No. */}
                        <div>
                            <label className="block text-sm font-medium text-gray-500">GST No.</label>
                            {isEditing ? <input type="text" name="vendorGST" value={vendorData.vendorGST || ''} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm sm:text-sm focus:border-indigo-500 focus:ring-indigo-500" /> : <p className="mt-1 text-sm text-gray-900">{vendorData.vendorGST || '-'}</p>}
                        </div>
                        {/* Address */}
                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-gray-500">Address</label>
                            {isEditing ? <textarea name="vendorAddress" rows={2} value={vendorData.vendorAddress || ''} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm sm:text-sm focus:border-indigo-500 focus:ring-indigo-500" /> : <p className="mt-1 text-sm text-gray-900 whitespace-pre-wrap">{vendorData.vendorAddress || '-'}</p>}
                        </div>
                        {/* Account Number */}
                        <div>
                            <label className="block text-sm font-medium text-gray-500">Account Number</label>
                            {isEditing ? <input type="text" name="accountNumber" value={vendorData.accountNumber || ''} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm sm:text-sm focus:border-indigo-500 focus:ring-indigo-500" /> : <p className="mt-1 text-sm text-gray-900">{vendorData.accountNumber || '-'}</p>}
                        </div>
                        {/* Bank Name */}
                        <div>
                            <label className="block text-sm font-medium text-gray-500">Bank Name</label>
                            {isEditing ? <input type="text" name="bankName" value={vendorData.bankName || ''} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm sm:text-sm focus:border-indigo-500 focus:ring-indigo-500" /> : <p className="mt-1 text-sm text-gray-900">{vendorData.bankName || '-'}</p>}
                        </div>
                        {/* IFSC Code */}
                        <div>
                            <label className="block text-sm font-medium text-gray-500">IFSC Code</label>
                            {isEditing ? <input type="text" name="ifscCode" value={vendorData.ifscCode || ''} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm sm:text-sm focus:border-indigo-500 focus:ring-indigo-500" /> : <p className="mt-1 text-sm text-gray-900">{vendorData.ifscCode || '-'}</p>}
                        </div>
                        {/* Timestamps */}
                        <div className="md:col-span-2 mt-2 border-t pt-4">
                            <p className="text-xs text-gray-400">Created: {new Date(vendorData.createdAt).toLocaleString()} | Last Updated: {new Date(vendorData.updatedAt).toLocaleString()}</p>
                        </div>
                    </div>
                </div>
                {/* --- END OF CORRECTED SECTION --- */}


                {/* --- NEW SECTION: Supplied Products --- */}
                <div className="bg-white shadow-md rounded-lg p-6">
                    <div className="flex justify-between items-center mb-4">
                        <h2 className="text-xl font-semibold text-gray-700">Supplied Products</h2>
                        <button onClick={handleOpenModal} className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500">
                            <Edit className="h-4 w-4 mr-2" /> Manage Products
                        </button>
                    </div>
                    {isProductsLoading ? (
                        <p className="text-center text-gray-500">Loading supplied products...</p>
                    ) : suppliedProducts.length === 0 ? (
                        <div className="text-center py-8 px-4 border-2 border-dashed border-gray-300 rounded-lg">
                            <PlusCircle className="mx-auto h-12 w-12 text-gray-400" />
                            <h3 className="mt-2 text-sm font-medium text-gray-900">No Linked Products</h3>
                            <p className="mt-1 text-sm text-gray-500">This vendor is not yet linked to any products.</p>
                        </div>
                    ) : (
                        <div className="border rounded-md">
                            <ul className="divide-y divide-gray-200">
                                {suppliedProducts.map(({ productType }) => (
                                    <li key={productType.id} className="px-4 py-3 flex justify-between items-center">
                                        <div>
                                            <p className="text-sm font-medium text-gray-900">{productType.name}</p>
                                            <p className="text-sm text-gray-500">{productType.productcode}</p>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>

                {/* Purchase History Section */}
                <div className="bg-white shadow-md rounded-lg p-6">
                    <h2 className="text-xl font-semibold mb-4 text-gray-700">Purchase History</h2>
                    {isHistoryLoading ? (
                        <p className="text-center text-gray-500">Loading purchase history...</p>
                    ) : purchaseHistory.length === 0 ? (
                        <p className="text-center text-gray-500">No purchase order history found for this vendor.</p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[600px]">
                                <thead>
                                    <tr className="bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        <th className="px-3 py-2">PO Date</th>
                                        <th className="px-3 py-2">Product Code</th>
                                        <th className="px-3 py-2">Product Name</th>
                                        <th className="px-3 py-2">Ordered Qty</th>
                                        <th className="px-3 py-2">Exp. Arrival</th>
                                        <th className="px-3 py-2">Status</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200">
                                    {purchaseHistory.map(item => (
                                        <tr key={item.id} className="hover:bg-gray-50">
                                            <td className="px-3 py-2 text-sm">{formatDate(item.purchaseDate)}</td>
                                            <td className="px-3 py-2 text-sm font-medium">{item.productType?.productcode ?? 'N/A'}</td>
                                            <td className="px-3 py-2 text-sm">{item.productType?.name ?? 'N/A'}</td>
                                            <td className="px-3 py-2 text-sm text-center">{item.quantity}</td>
                                            <td className="px-3 py-2 text-sm">{formatDate(item.ArrivalDate)}</td>
                                            <td className="px-3 py-2 text-sm">
                                                <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${item.status === 'PENDING' ? 'bg-yellow-100 text-yellow-800' : item.status === 'COMPLETED' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                                                    {item.status}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>

            {/* --- NEW: Product Management Modal --- */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-gray-600 bg-opacity-75 flex justify-center items-center z-50 p-4">
                    <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col">
                        <div className="p-6 border-b">
                            <h2 className="text-xl font-bold">Manage Products for {vendorData.vendorName}</h2>
                            <p className="text-sm text-gray-500">Select the products this vendor can supply.</p>
                        </div>
                        <div className="p-6 flex-grow overflow-y-auto">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                                {allProductTypes.length > 0 ? allProductTypes.map(pt => (
                                    <label key={pt.id} htmlFor={`product-${pt.id}`} className="flex items-center p-2 rounded-md hover:bg-gray-100 cursor-pointer">
                                        <input
                                            id={`product-${pt.id}`}
                                            type="checkbox"
                                            checked={selectedProducts.has(pt.id)}
                                            onChange={() => handleProductSelectionChange(pt.id)}
                                            className="h-4 w-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
                                        />
                                        <div className="ml-3">
                                            <span className="block text-sm font-medium text-gray-800">{pt.name}</span>
                                            <span className="block text-xs text-gray-500">{pt.productcode}</span>
                                        </div>
                                    </label>
                                )) : <p>Loading products...</p>}
                            </div>
                        </div>
                        <div className="p-4 bg-gray-50 border-t flex justify-end space-x-3">
                            <button onClick={() => setIsModalOpen(false)} disabled={isSavingProducts} className="px-4 py-2 border rounded-md text-sm font-medium bg-white hover:bg-gray-50">Cancel</button>
                            <button onClick={handleSaveProductRelations} disabled={isSavingProducts} className="px-4 py-2 bg-green-600 text-white rounded-md text-sm font-medium disabled:bg-gray-400">
                                {isSavingProducts ? 'Saving...' : 'Save Changes'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </Dashboard>
    );
};

export default EditVendorPage;