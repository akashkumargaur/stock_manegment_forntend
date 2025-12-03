"use client";
import React, { useEffect, useState, useMemo, useCallback } from 'react';
import Dashboard from '@/app/dashboard/Dashboard';
import Cookies from 'js-cookie';
import { useRouter } from 'next/navigation';
import { toast } from 'react-hot-toast';
import { Trash2 } from 'lucide-react'; // Import delete icon

// --- Assume these functions are in your API file ---
// You should move these to your actual api/LoginApi.ts file
// and import them from there.
import {
    getAllVendors,
    getAllProducts,
    deleteVendorApi,  // These will be defined below for completeness
    deleteProductApi
} from '@/app/api/LoginApi'; // Adjust path

// --- API Helper Functions for Deletion ---
// NOTE: For a real application, these should be in your `api/LoginApi.ts` file.
// const deleteVendorApi = async (vendorId: string, token: string): Promise<{ success: boolean; message: string; }> => {
//     const response = await fetch(`/api/vendors/${vendorId}`, { // REPLACE WITH YOUR ACTUAL API ENDPOINT
//         method: 'DELETE',
//         headers: {
//             'Authorization': `Bearer ${token}`,
//             'Content-Type': 'application/json',
//         },
//     });
//     if (!response.ok) {
//         const errorData = await response.json().catch(() => ({ message: 'An unknown server error occurred.' }));
//         throw new Error(errorData.message || `HTTP error! Status: ${response.status}`);
//     }
//     return response.json();
// };

// const deleteProductApi = async (productId: string, token: string): Promise<{ success: boolean; message: string; }> => {
//     const response = await fetch(`/api/products/${productId}`, { // REPLACE WITH YOUR ACTUAL API ENDPOINT
//         method: 'DELETE',
//         headers: {
//             'Authorization': `Bearer ${token}`,
//             'Content-Type': 'application/json',
//         },
//     });
//     if (!response.ok) {
//         const errorData = await response.json().catch(() => ({ message: 'An unknown server error occurred.' }));
//         throw new Error(errorData.message || `HTTP error! Status: ${response.status}`);
//     }
//     return response.json();
// };
// --- End of API Helper Functions ---


// --- Define interfaces for Vendor and Product ---
interface Vendor {
    id: string;
    vendorName: string;
    vendorCode: string;
    vendorGST?: string;
    vendorAddress?: string;
    createdAt: string;
}

interface Product {
    id: string;
    name: string;
    productcode: string;
    minStockLevel: string;
    category?: string;
    unit?: string;
    createdAt: string;
}

// --- State for deletion confirmation ---
interface DeletionState {
    id: string | null;
    name: string | null;
    type: 'vendor' | 'product' | null;
}

const ProductMasterPage: React.FC = () => {
    const [activeTab, setActiveTab] = useState<'vendor' | 'product'>('vendor');
    const [searchTerm, setSearchTerm] = useState('');
    const [vendors, setVendors] = useState<Vendor[]>([]);
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [limit, setLimit] = useState(10);
    const router = useRouter();

    // --- State for confirmation modal and deletion process ---
    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
    const [itemToDelete, setItemToDelete] = useState<DeletionState>({ id: null, name: null, type: null });
    const [isDeleting, setIsDeleting] = useState(false);

    const loadData = useCallback(async () => {
        setLoading(true);
        const token = Cookies.get('token');
        if (!token) {
            router.push('/login');
            return;
        }
        try {
            const [vendorData, productData] = await Promise.all([
                getAllVendors(token),
                getAllProducts(token)
            ]);
            setVendors(vendorData.vendors);
            setProducts(productData.products);
        } catch (error) {
            console.error('Error fetching master data:', error);
            toast.error("Failed to load master data.");
        } finally {
            setLoading(false);
        }
    }, [router]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    // --- Handlers for the deletion process ---
    const handleOpenConfirmModal = (id: string, name: string, type: 'vendor' | 'product') => {
        setItemToDelete({ id, name, type });
        setIsConfirmModalOpen(true);
    };

    const handleCloseConfirmModal = () => {
        if (isDeleting) return; // Prevent closing while deletion is in progress
        setIsConfirmModalOpen(false);
        // Reset after a short delay to allow the modal to fade out
        setTimeout(() => setItemToDelete({ id: null, name: null, type: null }), 300);
    };

    const handleConfirmDelete = useCallback(async () => {
        if (!itemToDelete.id || !itemToDelete.type) {
            toast.error("Deletion target not specified.");
            return;
        }

        setIsDeleting(true);
        const token = Cookies.get('token');
        if (!token) {
            toast.error("Authentication session has expired. Please log in again.");
            setIsDeleting(false);
            return;
        }

        try {
            let response;
            if (itemToDelete.type === 'vendor') {
                response = await deleteVendorApi(itemToDelete.id, token);
                if (response.success) {
                    // Update state to reflect the deletion instantly
                    setVendors(prev => prev.filter(v => v.id !== itemToDelete.id));
                }
            } else { // type is 'product'
                response = await deleteProductApi(itemToDelete.id, token);
                if (response.success) {
                    setProducts(prev => prev.filter(p => p.id !== itemToDelete.id));
                }
            }

            if (response.success) {
                toast.success(response.message || `${itemToDelete.name} deleted successfully!`);
            } else {
                toast.error(`Failed to delete: ${response.message}`);
                throw new Error(response.message || 'An unknown error occurred during deletion.');
            }

        } catch (error) {
            
            console.error('Deletion error:', error);
        } finally {
            setIsDeleting(false);
            handleCloseConfirmModal();
        }
    }, [itemToDelete]);


    const filteredVendors = useMemo(() => {
        if (!searchTerm) return vendors;
        const lowerSearchTerm = searchTerm.toLowerCase();
        return vendors.filter(vendor =>
            vendor.vendorName.toLowerCase().includes(lowerSearchTerm) ||
            vendor.vendorCode.toLowerCase().includes(lowerSearchTerm) ||
            vendor.vendorGST?.toLowerCase().includes(lowerSearchTerm) ||
            vendor.vendorAddress?.toLowerCase().includes(lowerSearchTerm)
        );
    }, [vendors, searchTerm]);

    const filteredProducts = useMemo(() => {
        if (!searchTerm) return products;
        const lowerSearchTerm = searchTerm.toLowerCase();
        return products.filter(product =>
            product.name.toLowerCase().includes(lowerSearchTerm) ||
            product.productcode.toLowerCase().includes(lowerSearchTerm)
        );
    }, [products, searchTerm]);

    const currentData = activeTab === 'vendor' ? filteredVendors : filteredProducts;
    const totalItems = currentData.length;
    const paginatedData = currentData.slice(0, limit);

    const renderVendorTable = () => (
        <table className="w-full">
            <thead>
                <tr className="bg-gray-100">
                    <th className="px-4 py-2 text-left">S.No</th>
                    <th className="px-4 py-2 text-left">Vendor Name</th>
                    <th className="px-4 py-2 text-left">Vendor Code</th>
                    <th className="px-4 py-2 text-left">GST No.</th>
                    <th className="px-4 py-2 text-left">Address</th>
                    <th className="px-4 py-2 text-left">Action</th>
                </tr>
            </thead>
            <tbody>
                {paginatedData.map((item, index) => {
                    const vendor = item as Vendor;
                    return (
                        <tr key={vendor.id} className="border-b hover:bg-gray-50">
                            <td className="px-4 py-2">{index + 1}</td>
                            <td className="px-4 py-2 font-medium">{vendor.vendorName}</td>
                            <td className="px-4 py-2">{vendor.vendorCode}</td>
                            <td className="px-4 py-2">{vendor.vendorGST || '-'}</td>
                            <td className="px-4 py-2 text-sm text-gray-600">{vendor.vendorAddress || '-'}</td>
                            <td className="px-4 py-2">
                                <div className="flex items-center space-x-4">
                                    <button onClick={() => router.push(`/Product-Master/editvendor/${vendor.id}`)} className="text-blue-500 hover:underline">
                                        View
                                    </button>
                                    <button
                                        onClick={() => handleOpenConfirmModal(vendor.id, vendor.vendorName, 'vendor')}
                                        className="text-red-500 hover:text-red-700"
                                        title={`Delete ${vendor.vendorName}`}
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            </td>
                        </tr>
                    );
                })}
            </tbody>
        </table>
    );

    const renderProductTable = () => (
        <table className="w-full">
            <thead>
                <tr className="bg-gray-100">
                    <th className="px-4 py-2 text-left">S.No</th>
                    <th className="px-4 py-2 text-left">Product Name</th>
                    <th className="px-4 py-2 text-left">Product Code</th>
                    <th className="px-4 py-2 text-left">Min Stock</th>
                    <th className="px-4 py-2 text-left">Category</th>
                    <th className="px-4 py-2 text-left">Unit</th>
                    <th className="px-4 py-2 text-left">Action</th>
                </tr>
            </thead>
            <tbody>
                {paginatedData.map((item, index) => {
                    const product = item as Product;
                    return (
                        <tr key={product.id} className="border-b hover:bg-gray-50">
                            <td className="px-4 py-2">{index + 1}</td>
                            <td className="px-4 py-2 font-medium">{product.name}</td>
                            <td className="px-4 py-2">{product.productcode}</td>
                            <td className="px-4 py-2 text-center">{product.minStockLevel || '-'}</td>
                            <td className="px-4 py-2">{product.category || '-'}</td>
                            <td className="px-4 py-2">{product.unit || '-'}</td>
                            <td className="px-4 py-2">
                                <div className="flex items-center space-x-4">
                                    <button onClick={() => router.push(`/Product-Master/editproduct/${product.id}`)} className="text-blue-500 hover:underline">
                                        Edit/View
                                    </button>
                                    <button
                                        onClick={() => handleOpenConfirmModal(product.id, product.name, 'product')}
                                        className="text-red-500 hover:text-red-700"
                                        title={`Delete ${product.name}`}
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            </td>
                        </tr>
                    );
                })}
            </tbody>
        </table>
    );

    return (
        <Dashboard>
            <div className="p-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row justify-between sm:items-center mb-6 gap-4">
                    <div>
                        <h1 className="text-2xl font-bold">Product Master</h1>
                        <p className="text-gray-600">
                            Total {activeTab === 'vendor' ? 'Vendors' : 'Products'}: {totalItems}
                        </p>
                    </div>
                    <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-4">
                        <button onClick={() => router.push('/Product-Master/addvendor')} className="px-4 py-2 bg-[#9DC53E] text-white rounded hover:bg-[#8AB430] transition duration-200">
                           + Add Vendor
                        </button>
                        <button onClick={() => router.push('/Product-Master/addDealer')} className="px-4 py-2 bg-[#9DC53E] text-white rounded hover:bg-[#8AB430] transition duration-200">
                           + Add Dealer
                        </button>
                        <button onClick={() => router.push('/Product-Master/addproduct')} className="px-4 py-2 bg-[#9DC53E] text-white rounded hover:bg-[#8AB430] transition duration-200">
                           + Add Product
                        </button>
                        <button onClick={() => router.push('/Product-Master/purchaseOrder')} className="px-4 py-2 bg-[#9DC53E] text-white rounded hover:bg-[#8AB430] transition duration-200">
                           Purchase Order
                        </button>
                    </div>
                </div>

                {/* Tabs and Search */}
                <div className="mb-4 flex flex-col sm:flex-row justify-between items-center gap-4">
                    <div className="flex border-b">
                        <button
                            onClick={() => setActiveTab('vendor')}
                            className={`py-2 px-4 text-sm font-medium ${activeTab === 'vendor' ? 'border-b-2 border-[#FF8000] text-[#FF8000]' : 'text-gray-500 hover:text-gray-700'}`}
                        >
                            Vendors
                        </button>
                        <button
                            onClick={() => setActiveTab('product')}
                            className={`py-2 px-4 text-sm font-medium ${activeTab === 'product' ? 'border-b-2 border-[#FF8000] text-[#FF8000]' : 'text-gray-500 hover:text-gray-700'}`}
                        >
                            Products
                        </button>
                    </div>
                    <div className="w-full sm:w-auto">
                        <input
                            type="text"
                            placeholder={`Search ${activeTab === 'vendor' ? 'Vendors' : 'Products'}...`}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="px-4 py-2 border rounded w-full sm:w-64 focus:outline-none focus:ring-2 focus:ring-[#FFCE99]"
                        />
                    </div>
                </div>

                {/* Table Area */}
                <div className="bg-white rounded-lg shadow overflow-x-auto">
                    {loading ? (
                        <div className="p-6 text-center text-gray-500">Loading Data...</div>
                    ) : totalItems === 0 ? (
                        <div className="p-6 text-center">
                            <h2 className="text-xl font-semibold text-gray-700">
                                No {activeTab === 'vendor' ? 'Vendors' : 'Products'} Found
                                {searchTerm && ' matching your search'}
                            </h2>
                            {!searchTerm && activeTab === 'vendor' && (
                                <button onClick={() => router.push('/Product-Master/addvendor')} className="mt-4 px-4 py-2 bg-[#9DC53E] text-white rounded hover:bg-[#8AB430] transition duration-200">
                                  Add First Vendor
                                </button>
                            )}
                            {!searchTerm && activeTab === 'product' && (
                                <button onClick={() => router.push('/Product-Master/addproduct')} className="mt-4 px-4 py-2 bg-[#9DC53E] text-white rounded hover:bg-[#8AB430] transition duration-200">
                                  Add First Product
                                </button>
                            )}
                        </div>
                    ) : (
                        activeTab === 'vendor' ? renderVendorTable() : renderProductTable()
                    )}
                </div>

                {/* Pagination Controls */}
                {!loading && totalItems > 0 && (
                    <div className="mt-4 flex justify-between items-center">
                        <div>
                            <select
                               value={limit}
                               onChange={(e) => setLimit(Number(e.target.value))}
                               className="px-2 py-1 border-[#9DC53E] border-2 font-bold focus:border-[#9DC53E] text-[#9DC53E] rounded-[10px] focus:outline-none bg-white "
                            >
                               <option value={10}>10 Per Page</option>
                               <option value={20}>20 Per Page</option>
                               <option value={50}>50 Per Page</option>
                               <option value={totalItems}>All</option>
                            </select>
                        </div>
                        <div>
                          <span className="text-sm text-gray-600">
                            Showing {paginatedData.length} of {totalItems} {activeTab === 'vendor' ? 'Vendors' : 'Products'}
                          </span>
                        </div>
                    </div>
                )}
            </div>

            {/* --- Confirmation Modal --- */}
            {isConfirmModalOpen && (
                <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 transition-opacity duration-300">
                    <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md m-4 transform transition-all duration-300 scale-100">
                        <h2 className="text-xl font-bold mb-4 text-gray-800">Confirm Deletion</h2>
                        <p className="text-gray-600 mb-6">
                            Are you sure you want to permanently delete <strong className="text-red-600">{itemToDelete.name}</strong>? This action cannot be undone.
                        </p>
                        <div className="flex justify-end space-x-4">
                            <button
                                onClick={handleCloseConfirmModal}
                                disabled={isDeleting}
                                className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleConfirmDelete}
                                disabled={isDeleting}
                                className="px-4 py-2 border border-transparent rounded-md text-sm font-medium text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50"
                            >
                                {isDeleting ? 'Deleting...' : 'Delete'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </Dashboard>
    );
};

export default ProductMasterPage;