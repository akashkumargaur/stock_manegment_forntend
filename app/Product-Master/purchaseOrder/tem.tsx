// src/app/pages/purchase-order/create/page.tsx (or adjust path)
'use client'
import React, { useState, useCallback, useMemo } from 'react'; // Added useEffect, useCallback, useMemo
import { useRouter } from 'next/navigation';
import Dashboard from '@/app/dashboard/Dashboard'; // Adjust path
import Cookies from 'js-cookie';
import toast from 'react-hot-toast';
import { useGlobalContext } from '@/app/contexts/GlobalProvider';
import ProductSelectionModal from '@/components/ProductSelectionModal';
// Import NEW and relevant API Helpers
import {
    createPurcaseOrder,
    getVendorPurchaseHistoryApi, // To get vendor history
    findProductSuppliersApi     // To find suppliers for a product
} from '@/app/api/LoginApi';
import { Search } from 'lucide-react'; // Icons

// --- Interfaces ---
// interface Vendor { id: number; vendorName: string; vendorCode: string; } // Context Vendor
interface ProductType { id: string; name: string; productcode: string; } // Context ProductType
interface OrderItem { productTypeId: string; name: string; productCode: string; quantity: number; }
// For purchase history items
interface PurchaseHistoryItem {
    id: string; createdAt: string; purchaseDate: string; ArrivalDate: string; quantity: number; status: string;
    productType: { id: string; name: string; productcode: string; } | null;
}
// For suggested vendors based on product search
interface SuggestedSupplier { id: number; vendorName: string; vendorCode: string; }

// --- Component ---
const CreatePurchaseOrderPage = () => {
    const router = useRouter();
    const [submitLoading, setSubmitLoading] = useState(false);
    const [historyLoading, setHistoryLoading] = useState(false); // Loading state for vendor history
    const [supplierLoading, setSupplierLoading] = useState(false); // Loading state for product suppliers

    // Data from Context
    const { vendors: vendorsFromContext, products: productTypesFromContext } = useGlobalContext();
    const vendors = useMemo(() => vendorsFromContext || [], [vendorsFromContext]);
    const availableProductTypes = useMemo(() => productTypesFromContext || [], [productTypesFromContext]);

    // Form State
    const [selectedVendorId, setSelectedVendorId] = useState<string>(''); // Store as string from select value
    const [expectedArrivalDate, setExpectedArrivalDate] = useState<string>('');
    const [orderItems, setOrderItems] = useState<OrderItem[]>([]);

    // State for suggested items/vendors
    const [suggestedItemsFromHistory, setSuggestedItemsFromHistory] = useState<ProductType[]>([]);
    const [searchedProductTypeId, setSearchedProductTypeId] = useState<string>(''); // Product being searched when no vendor
    const [suggestedSuppliers, setSuggestedSuppliers] = useState<SuggestedSupplier[]>([]);

    // Modal State
    const [isProductModalOpen, setIsProductModalOpen] = useState(false);

    // --- Helper: Get Today's Date ---
    // const getTodayDate = () => { /* ... same as before ... */
    //     const today = new Date();
    //     const day = String(today.getDate()).padStart(2, '0');
    //     const month = String(today.getMonth() + 1).padStart(2, '0'); // Month is 0-indexed
    //     const year = today.getFullYear();
    //     return `${year}-${month}-${day}`;
    // };

    // --- Fetch Vendor Purchase History ---
    const fetchAndSuggestItems = useCallback(async (vendorIdStr: string) => {
        if (!vendorIdStr) {
            setSuggestedItemsFromHistory([]);
            setOrderItems([]); // Clear items if vendor is deselected
            return;
        }
        const vendorIdNum = parseInt(vendorIdStr, 10);
        if (isNaN(vendorIdNum)) return;

        setHistoryLoading(true);
        setSuggestedItemsFromHistory([]);
        const token = Cookies.get('token');
        if (!token) { toast.error("Auth Token missing."); setHistoryLoading(false); return; }

        try {
            const response = await getVendorPurchaseHistoryApi(vendorIdNum, token);
            if (response.success && Array.isArray(response.purchaseHistory)) {
                // Extract unique product types from history
                const uniqueProductTypes = new Map<string, ProductType>();
                response.purchaseHistory.forEach((item: PurchaseHistoryItem) => {
                    if (item.productType && !uniqueProductTypes.has(item.productType.id)) {
                        uniqueProductTypes.set(item.productType.id, {
                            id: item.productType.id,
                            name: item.productType.name,
                            productcode: item.productType.productcode,
                        });
                    }
                });
                const suggestions = Array.from(uniqueProductTypes.values());
                setSuggestedItemsFromHistory(suggestions);
                 if (suggestions.length > 0) {
                      toast.success(`Found ${suggestions.length} previously ordered item(s) for this vendor.`);
                 } else {
                      toast("No previous order history found for this vendor.");
                 }
                // Decide whether to auto-add items or just suggest
                 // setOrderItems(suggestions.map(pt => ({...pt, quantity: 1}))); // Option: auto-add
            } else {
                toast.error(response.message || "Could not fetch vendor history.");
            }
        } catch (error) {
            toast.error( "Error fetching history.");
        } finally {
            setHistoryLoading(false);
        }
    }, []);

    // --- Find Suppliers for a Product ---
    const findSuppliers = useCallback(async (productTypeId: string) => {
         if (!productTypeId) {
             setSuggestedSuppliers([]);
             return;
         }
         setSupplierLoading(true);
         setSuggestedSuppliers([]);
         const token = Cookies.get('token');
         if (!token) { toast.error("Auth Token missing."); setSupplierLoading(false); return; }

         try {
             const response = await findProductSuppliersApi(productTypeId, token);
             if (response.success && Array.isArray(response.suppliers)) {
                 setSuggestedSuppliers(response.suppliers);
                  if (response.suppliers.length > 0) {
                     toast.success(`Found ${response.suppliers.length} potential supplier(s).`);
                 } else {
                     toast(`No past suppliers found for this product in PO history.`);
                 }
             } else {
                 toast.error(response.message || "Could not find suppliers.");
             }
         } catch (error) { toast.error( "Error finding suppliers."); }
         finally { setSupplierLoading(false); }
     }, []);

    // --- Event Handlers ---
    // const handleVendorChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    //     const newVendorId = e.target.value;
    //     setSelectedVendorId(newVendorId);
    //     setSearchedProductTypeId(''); // Clear product search if vendor changes
    //     setSuggestedSuppliers([]);
    //     fetchAndSuggestItems(newVendorId); // Fetch history for the selected vendor
    // };

    const handleProductSearchChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
         const newProductTypeId = e.target.value;
         setSearchedProductTypeId(newProductTypeId);
         setSelectedVendorId(''); // Clear vendor if product search changes
         setSuggestedItemsFromHistory([]);
         setOrderItems([]); // Clear order items
         findSuppliers(newProductTypeId); // Find suppliers for this product
    };

    // Add item from Vendor History suggestion
    const addSuggestedItem = (productType: ProductType) => {
        if (!orderItems.some(item => item.productTypeId === productType.id)) {
            setOrderItems(prev => [...prev, {
                productTypeId: productType.id,
                name: productType.name,
                productCode: productType.productcode,
                quantity: 1,
            }]);
        } else {
             toast.error(`${productType.name} is already in the order.`);
        }
    };

    // Select a suggested supplier and potentially add the searched product
    const selectSuggestedSupplier = (vendorId: number) => {
         setSelectedVendorId(vendorId.toString());
         setSuggestedSuppliers([]); // Clear suggestions
         // Optionally auto-add the searched product if it's not already added
         const searchedProduct = availableProductTypes.find(p => p.id === searchedProductTypeId);
         if (searchedProduct && !orderItems.some(item => item.productTypeId === searchedProduct.id)) {
             setOrderItems([{
                 productTypeId: searchedProduct.id,
                 name: searchedProduct.name,
                 productCode: searchedProduct.productcode,
                 quantity: 1,
             }]);
         }
         // Fetch history for this newly selected vendor
         fetchAndSuggestItems(vendorId.toString());
    };


    const handleAddProductsFromModal = (selectedProducts: ProductType[]) => {
        const newItems: OrderItem[] = selectedProducts
            .filter(pt => !orderItems.some(existingItem => existingItem.productTypeId === pt.id))
             // Ensure pt.name and pt.productcode match fields from context 'products'
            .map(pt => ({
                productTypeId: pt.id,
                name: pt.name,
                productCode: pt.productcode,
                quantity: 1,
            }));

        setOrderItems(prevItems => [...prevItems, ...newItems]);
        toast.success(`${newItems.length} item(s) added.`);
    };

    const handleQuantityChange = (productTypeId: string, changeOrValue: number, isDirectInput = false) => {
        setOrderItems(currentItems =>
            currentItems.map(item => {
                if (item.productTypeId === productTypeId) {
                    let newQuantity;
                    if (isDirectInput) {
                        newQuantity = Math.max(1, Math.floor(changeOrValue) || 1);
                    } else {
                        newQuantity = Math.max(1, item.quantity + changeOrValue);
                    }
                    return { ...item, quantity: newQuantity };
                }
                return item;
            })
        );
    };

    const handleRemoveItem = (productTypeId: string) => {
        setOrderItems(currentItems => currentItems.filter(item => item.productTypeId !== productTypeId));
        toast.success("Item removed.");
    };

     const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setExpectedArrivalDate(e.target.value);
    };

     const handleVendorChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        setSelectedVendorId(e.target.value);
    };

    // --- Submit Handler ---
    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setSubmitLoading(true); // Use specific state
        const token = Cookies.get('token');
        if (!token) { /* ... */ setSubmitLoading(false); return; }

        // Validation
        if (!selectedVendorId) { toast.error('Please select a vendor.'); setSubmitLoading(false); return; }
        if (!expectedArrivalDate) { toast.error('Please select an expected arrival date.'); setSubmitLoading(false); return; }
        if (orderItems.length === 0) { toast.error('Please add at least one product.'); setSubmitLoading(false); return; }

        const purchaseOrderData = {
            vendorId: parseInt(selectedVendorId, 10),
            expectedArrivalDate: expectedArrivalDate, // Send as string, backend handles Date conversion
            items: orderItems.map(item => ({ productTypeId: item.productTypeId, quantity: item.quantity })),
        };

        try {
             const response = await createPurcaseOrder(purchaseOrderData, token);
             if (response.success) {
                 toast.success('Purchase Order submitted successfully!');
                 // Reset form state
                 setSelectedVendorId('');
                 setExpectedArrivalDate('');
                 setOrderItems([]);
                 setSuggestedItemsFromHistory([]);
                 setSearchedProductTypeId('');
                 setSuggestedSuppliers([]);
                 // Optionally navigate away or show a success message
                 // router.push('/purchase-orders');
             } else {
                 throw new Error(response.message || 'Failed to submit Purchase Order.');
             }
        } catch (error) {
             toast.error(`Submission failed: `);
        } finally {
             setSubmitLoading(false);
        }
    };


    // --- JSX ---
    return (
        <>
            {/* Toaster */}
            <Dashboard>
                 <div className="p-6 max-w-7xl mx-auto">
                    <h1 className="text-2xl font-bold mb-6">Create Purchase Order</h1>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        {/* --- PO Header & Selection Logic --- */}
                        <div className="bg-white rounded-lg shadow p-6">
                             <h2 className="text-xl font-semibold mb-4 border-b pb-2">Order Details & Selection</h2>
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-4">
                                 {/* Vendor Selection */}
                                 <div>
                                     <label htmlFor="vendor" className="block text-sm font-medium text-gray-700 mb-1">Select Vendor</label>
                                     <select id="vendor" name="vendor" value={selectedVendorId} onChange={handleVendorChange}
                                         className="mt-1 block w-full..." disabled={vendors.length === 0 || supplierLoading}>
                                         <option value="" disabled>-- Select Vendor (or search product below) --</option>
                                         {vendors.map((v) => <option key={v.id} value={v.id}>{v.vendorName} ({v.vendorCode})</option>)}
                                     </select>
                                 </div>
                                 {/* OR Product Search */}
                                 <div>
                                      <label htmlFor="productSearch" className="block text-sm font-medium text-gray-700 mb-1">Search by Product (to find suppliers)</label>
                                      <div className="relative">
                                          <select id="productSearch" name="productSearch" value={searchedProductTypeId} onChange={handleProductSearchChange}
                                             className="mt-1 block w-full..." disabled={availableProductTypes.length === 0 || historyLoading}>
                                             <option value="">-- Select Product to Find Suppliers --</option>
                                              {availableProductTypes.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.productcode})</option>)}
                                          </select>
                                          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                                      </div>
                                 </div>
                             </div>
                             {/* Expected Arrival Date (Common) */}
                             <div>
                                  <label htmlFor="arrivalDate" className="block text-sm font-medium text-gray-700 mb-1">Expected Arrival Date <span className="text-red-500">*</span></label>
                                  <input type="date" id="arrivalDate" name="arrivalDate" value={expectedArrivalDate} onChange={handleDateChange}  required className="mt-1 block w-full..." />
                             </div>
                        </div>

                         {/* --- Suggestions Area (Conditional) --- */}
                         {/* Vendor History Suggestions */}
                         {historyLoading && <div className="text-center p-4 text-gray-500">Loading vendor history...</div>}
                         {!historyLoading && selectedVendorId && suggestedItemsFromHistory.length > 0 && (
                              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                                 <h3 className="text-lg font-semibold mb-2 text-blue-800">Previously Ordered Items</h3>
                                 <div className="flex flex-wrap gap-2">
                                     {suggestedItemsFromHistory.map(item => (
                                         <button type="button" key={item.id} onClick={() => addSuggestedItem(item)} className="bg-blue-100 text-blue-700 text-xs px-3 py-1 rounded-full hover:bg-blue-200">
                                             {item.name} ({item.productcode}) +
                                         </button>
                                     ))}
                                 </div>
                             </div>
                         )}
                          {/* Product Supplier Suggestions */}
                         {supplierLoading && <div className="text-center p-4 text-gray-500">Searching for suppliers...</div>}
                         {!supplierLoading && searchedProductTypeId && (
                              <div className={`p-4 border rounded-lg ${suggestedSuppliers.length > 0 ? 'bg-green-50 border-green-200' : 'bg-yellow-50 border-yellow-200'}`}>
                                 <h3 className={`text-lg font-semibold mb-2 ${suggestedSuppliers.length > 0 ? 'text-green-800' : 'text-yellow-800'}`}>
                                     {suggestedSuppliers.length > 0 ? 'Suggested Suppliers (based on past POs)' : 'No Past Suppliers Found'}
                                 </h3>
                                 {suggestedSuppliers.length > 0 ? (
                                     <div className="flex flex-wrap gap-2">
                                         {suggestedSuppliers.map(sup => (
                                             <button type="button" key={sup.id} onClick={() => selectSuggestedSupplier(sup.id)} className="bg-green-100 text-green-700 text-xs px-3 py-1 rounded-full hover:bg-green-200">
                                                 Select: {sup.vendorName} ({sup.vendorCode})
                                             </button>
                                         ))}
                                     </div>
                                 ) : (
                                     <p className="text-sm text-yellow-700">No vendors found in purchase history for this product. You can still select a vendor manually from the top dropdown.</p>
                                 )}
                             </div>
                         )}


                        {/* --- PO Items Table --- */}
                        <div className="bg-white rounded-lg shadow p-6">
                            <div className="flex justify-between items-center mb-4">
                                <h2 className="text-xl font-semibold">Order Items {orderItems.length > 0 ? `(${orderItems.length})` : ''}</h2>
                                <button type="button" onClick={() => setIsProductModalOpen(true)} disabled={availableProductTypes.length === 0} className="bg-[#8dbb35]..."> Add Products + </button>
                            </div>
                            {/* Items Table */}
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[600px]">
                                     {/* ... table head ... */}
                                      <thead>
                                        <tr className="border-b bg-gray-50">
                                            <th className="p-3 text-left font-semibold text-gray-600 text-sm">Product Name</th>
                                            <th className="p-3 text-left font-semibold text-gray-600 text-sm">Product Code</th>
                                            <th className="p-3 text-left font-semibold text-gray-600 text-sm w-40">Quantity</th>
                                            <th className="p-3 text-center font-semibold text-gray-600 text-sm w-20">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {/* Table body mapping over orderItems state */}
                                        {orderItems.length > 0 ? (
                                            orderItems.map((item) => (
                                                 <tr key={item.productTypeId} className="border-b hover:bg-gray-50">
                                                    <td className="p-3 text-gray-700">{item.name}</td>
                                                    <td className="p-3 text-gray-500 text-sm">{item.productCode}</td>
                                                    <td className="p-3"> {/* Quantity controls */}
                                                        <div className="flex items-center gap-2">
                                                            <button type="button" onClick={() => handleQuantityChange(item.productTypeId, -1)} disabled={item.quantity <= 1} title="Decrease quantity" className="bg-gray-200 px-2 py-0.5 rounded text-lg font-bold hover:bg-gray-300 disabled:opacity-50"> - </button>
                                                            <input type="number" min="1" value={item.quantity} onChange={(e) => handleQuantityChange(item.productTypeId, parseInt(e.target.value), true)} aria-label={`Quantity for ${item.name}`} className="font-medium w-12 text-center border rounded px-1 py-0.5 focus:ring-green-500 focus:border-green-500" />
                                                            <button type="button" onClick={() => handleQuantityChange(item.productTypeId, 1)} title="Increase quantity" className="bg-gray-200 px-2 py-0.5 rounded text-lg font-bold hover:bg-gray-300"> + </button>
                                                        </div>
                                                    </td>
                                                    <td className="p-3 text-center"> {/* Action button */}
                                                        <button type="button" onClick={() => handleRemoveItem(item.productTypeId)} className="text-red-500 hover:text-red-700 text-xl" title="Remove Item"> × </button>
                                                    </td>
                                                </tr>
                                            ))
                                        ) : ( /* Empty state row */
                                            <tr> <td colSpan={4} className="p-4 text-center text-gray-500"> No products added to the order yet. </td> </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* --- Form Actions --- */}
                        <div className="flex justify-end space-x-4 pt-4 border-t">
                            <button type="button" onClick={() => router.back()} className="..." disabled={submitLoading}> Cancel </button>
                            <button type="submit" className="..." disabled={submitLoading || orderItems.length === 0 || !selectedVendorId || !expectedArrivalDate }> {submitLoading ? 'Submitting...' : 'Create Purchase Order'} </button>
                        </div>
                    </form>
                </div>

                {/* --- Product Selection Modal --- */}
                {isProductModalOpen && ( <ProductSelectionModal isOpen={isProductModalOpen} onClose={() => setIsProductModalOpen(false)} onAddProducts={handleAddProductsFromModal} availableProducts={availableProductTypes} existingItemIds={orderItems.map(item => item.productTypeId)} /> )}
            </Dashboard>
        </>
    );
};

export default CreatePurchaseOrderPage;