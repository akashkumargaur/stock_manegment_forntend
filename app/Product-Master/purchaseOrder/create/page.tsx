'use client'
import React, { useState, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Dashboard from '@/app/dashboard/Dashboard';
import Cookies from 'js-cookie';
import toast from 'react-hot-toast';
import { useGlobalContext } from '@/app/contexts/GlobalProvider';
import ProductSelectionModal from '@/components/ProductSelectionModal';
import {
    createPurcaseOrder,
    findProductSuppliersApi,
    createInvoiceApi,
    // --- NEW: Import the function to get supplied products ---
    getSuppliedProducts,
} from '@/app/api/LoginApi';
import { Search, PackagePlus, FileText, Clock, Sparkles } from 'lucide-react';

// --- Interfaces ---
interface ProductType { id: string; name: string; productcode: string; }
interface OrderItem {
    productTypeId: string;
    name: string;
    productCode: string;
    quantity: number;
    price: number;
    gstPercentage: number;
    cgstPercentage: number;
}
// interface PurchaseHistoryItem { id: string; createdAt: string; purchaseDate: string; ArrivalDate: string; quantity: number; status: string; productType: { id: string; name: string; productcode: string; } | null; }
interface SuggestedSupplier { id: number; vendorName: string; vendorCode: string; }
// --- NEW ---: Define the shape of the data from the getSuppliedProducts API
interface SuppliedProductData {
    productType: { id: string; name: string; productcode: string; }
}


// --- Component ---
const CreatePurchaseOrderPage = () => {
    const router = useRouter();
    const [submitLoading, setSubmitLoading] = useState(false);
    const [historyLoading, setHistoryLoading] = useState(false); // Now used for supplied products
    const [supplierLoading, setSupplierLoading] = useState(false);
    const [isConfirmationModalOpen, setIsConfirmationModalOpen] = useState(false);
    const [invoiceLoading, setInvoiceLoading] = useState(false);

    const { vendors: vendorsFromContext, products: productTypesFromContext } = useGlobalContext();
    const vendors = useMemo(() => vendorsFromContext || [], [vendorsFromContext]);
    const availableProductTypes = useMemo(() => productTypesFromContext || [], [productTypesFromContext]);

    const [selectedVendorId, setSelectedVendorId] = useState<string>('');
    const [expectedArrivalDate, setExpectedArrivalDate] = useState<string>('');
    const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
    const [searchedProductTypeId, setSearchedProductTypeId] = useState<string>('');
    const [suggestedSuppliers, setSuggestedSuppliers] = useState<SuggestedSupplier[]>([]);
    const [isProductModalOpen, setIsProductModalOpen] = useState(false);

    const getTodayDate = () => {
        const today = new Date();
        const day = String(today.getDate()).padStart(2, '0');
        const month = String(today.getMonth() + 1).padStart(2, '0');
        const year = today.getFullYear();
        return `${year}-${month}-${day}`;
    };

    // --- MODIFIED: Combined Vendor Change and Auto-Add Products ---
    const handleVendorChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
        const newVendorId = e.target.value;
        setSelectedVendorId(newVendorId);

        // Reset everything when vendor changes
        setSearchedProductTypeId('');
        setSuggestedSuppliers([]);
        setOrderItems([]); // Clear the current order list

        if (!newVendorId) return; // Exit if user selects "-- Select Vendor --"

        const vendorIdNum = parseInt(newVendorId, 10);
        if (isNaN(vendorIdNum)) return;

        setHistoryLoading(true); // Reuse this loading state for feedback
        const token = Cookies.get('token');
        if (!token) { toast.error("Auth Token missing."); setHistoryLoading(false); return; }

        try {
            // --- THIS IS THE NEW LOGIC ---
            // Fetch the products this vendor is linked to supply
            const response = await getSuppliedProducts(token, vendorIdNum);

            if (response && response.success && Array.isArray(response.suppliedProducts)) {
                const suppliedProductsData: SuppliedProductData[] = response.suppliedProducts;

                // If products are found, auto-add them to the order
                if (suppliedProductsData.length > 0) {
                    const newOrderItems = suppliedProductsData.map(item => ({
                        productTypeId: item.productType.id,
                        name: item.productType.name,
                        productCode: item.productType.productcode,
                        quantity: 1, // Default quantity
                        price: 0,
                        gstPercentage: 0,
                        cgstPercentage: 0,
                    }));
                    setOrderItems(newOrderItems);
                    toast.success(`${suppliedProductsData.length} item(s) automatically added for this vendor.`);
                } else {
                    toast("This vendor is not linked to any products yet. You can add products manually.", { icon: 'ℹ️' });
                }
            } else {
                // Handle cases where the API call fails or returns no data
                toast.error(response?.message || "Could not fetch vendor's product list.");
            }
        } catch (error) {
            toast.error("Error fetching vendor's products.");
            console.error(error);
        } finally {
            setHistoryLoading(false);
        }
    };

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

    // --- Handle Product Search Selection ---
    const handleProductSearchChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
         const newProductTypeId = e.target.value;
         setSearchedProductTypeId(newProductTypeId);
         setSelectedVendorId('');
         setOrderItems([]);
         findSuppliers(newProductTypeId);
    };
    
    // --- Select a suggested supplier (after product search) ---
    const selectSuggestedSupplier = (vendor: SuggestedSupplier) => {
        setSelectedVendorId(vendor.id.toString());
        setSuggestedSuppliers([]);
        setSearchedProductTypeId('');

        handleVendorChange({ target: { value: vendor.id.toString() } } as React.ChangeEvent<HTMLSelectElement>);

        if (searchedProductTypeId) {
            const searchedProduct = availableProductTypes.find(p => p.id === searchedProductTypeId);
            if (searchedProduct && !orderItems.some(item => item.productTypeId === searchedProduct.id)) {
               setOrderItems([{
                   productTypeId: searchedProduct.id, name: searchedProduct.name,
                   productCode: searchedProduct.productcode, quantity: 1,
                   price: 0, gstPercentage: 0, cgstPercentage: 0
               }]);
               toast.success(`${searchedProduct.name} added to order for ${vendor.vendorName}.`);
           }
       }
   };

    // --- Other Handlers (Quantity, Remove, Date, Modal Add) ---
    const handleAddProductsFromModal = (selectedProducts: ProductType[]) => {
        const newItems: OrderItem[] = selectedProducts
            .filter(pt => !orderItems.some(existingItem => existingItem.productTypeId === pt.id))
            .map(pt => ({
                productTypeId: pt.id,
                name: pt.name,
                productCode: pt.productcode,
                quantity: 1,
                price: 0,
                gstPercentage: 0,
                cgstPercentage: 0,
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

    const handleItemFinancialChange = (productTypeId: string, field: 'price' | 'gstPercentage' | 'cgstPercentage', value: string) => {
        setOrderItems(currentItems =>
            currentItems.map(item => {
                if (item.productTypeId === productTypeId) {
                    const numericValue = parseFloat(value) || 0;
                    return { ...item, [field]: Math.max(0, numericValue) };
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

    // --- Reset Form ---
    const resetForm = () => {
        setSelectedVendorId('');
        setExpectedArrivalDate('');
        setOrderItems([]);
        setSearchedProductTypeId('');
        setSuggestedSuppliers([]);
    };

    // --- Submit Handler ---
    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!selectedVendorId) { toast.error('Please select a vendor.'); return; }
        if (!expectedArrivalDate) { toast.error('Please select an expected arrival date.'); return; }
        if (orderItems.length === 0) { toast.error('Please add at least one product.'); return; }
        if (orderItems.some(item => item.price <= 0)) {
            toast.error('Please enter a valid price for all items.');
            return;
        }
        setIsConfirmationModalOpen(true);
    };

    // --- Create PO Only ---
    const handleCreatePoOnly = async () => {
        setSubmitLoading(true);
        const token = Cookies.get('token');
        if (!token) { toast.error('Auth Token missing.'); setSubmitLoading(false); return; }

        const purchaseOrderData = {
            vendorId: parseInt(selectedVendorId, 10),
            expectedArrivalDate,
            items: orderItems.map(item => ({
                productTypeId: item.productTypeId,
                quantity: item.quantity,
                price: item.price,
                gst: item.gstPercentage,
                cgst: item.cgstPercentage
            })),
        };

        try {
            const response = await createPurcaseOrder(purchaseOrderData, token);
            if (response.success) {
                toast.success('Purchase Order submitted successfully!');
                resetForm();
                setIsConfirmationModalOpen(false);
            } else {
                throw new Error(response.message || 'Failed to submit Purchase Order.');
            }
        } catch (error) {
            toast.error(`Submission failed: ${(error as Error).message}`);
        } finally {
            setSubmitLoading(false);
        }
    };

    // --- Create PO and Invoice ---
    const handleCreatePoAndInvoice = async () => {
        setSubmitLoading(true);
        const token = Cookies.get('token');
        if (!token) { toast.error('Auth Token missing.'); setSubmitLoading(false); return; }

        const purchaseOrderData = {
            vendorId: parseInt(selectedVendorId, 10),
            expectedArrivalDate,
            items: orderItems.map(item => ({
                productTypeId: item.productTypeId,
                quantity: item.quantity,
                price: item.price,
                gst: item.gstPercentage,
                cgst: item.cgstPercentage
            })),
        };

        try {
            const poResponse = await createPurcaseOrder(purchaseOrderData, token);
            if (!poResponse.success || !poResponse.purchaseOrders) {
                throw new Error(poResponse.message || 'Failed to create Purchase Order.');
            }
            toast.success('Purchase Order created. Now creating invoice...');
            setInvoiceLoading(true);
            const createdPoIds = poResponse.purchaseOrders.map((po: { id: string }) => po.id);
            const invoicePayload = {
                vendorId: parseInt(selectedVendorId, 10),
                invoiceNumber: `INV-${Date.now()}`,
                issueDate: new Date().toISOString().slice(0, 10),
                dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
                purchaseOrderIds: createdPoIds,
            };

            const invoiceResponse = await createInvoiceApi(invoicePayload, token);
            if (invoiceResponse.success) {
                toast.success('Invoice created successfully!');
                resetForm();
                setIsConfirmationModalOpen(false);
            } else {
                throw new Error(invoiceResponse.message || 'Failed to create invoice.');
            }
        } catch (error) {
            toast.error(`An error occurred: ${(error as Error).message}`);
            resetForm();
            setIsConfirmationModalOpen(false);
        } finally {
            setSubmitLoading(false);
            setInvoiceLoading(false);
        }
    };

    const grandTotal = useMemo(() => {
        return orderItems.reduce((total, item) => {
            const basePrice = item.price * item.quantity;
            const gstAmount = basePrice * (item.gstPercentage / 100);
            const cgstAmount = basePrice * (item.cgstPercentage / 100);
            return total + basePrice + gstAmount + cgstAmount;
        }, 0);
    }, [orderItems]);

    return (
        <>
            <Dashboard>
                <div className="p-6 max-w-7xl mx-auto">
                    <h1 className="text-2xl font-bold mb-6">Create Purchase Order</h1>
                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="bg-white rounded-lg shadow p-6">
                            <h2 className="text-xl font-semibold mb-4 border-b pb-2">Order Details & Selection</h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-4">
                                <div>
                                    <label htmlFor="vendor" className="block text-sm font-medium text-gray-700 mb-1">Select Vendor</label>
                                    <select id="vendor" name="vendor" value={selectedVendorId} onChange={handleVendorChange}
                                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm disabled:opacity-70"
                                        disabled={vendors.length === 0 || supplierLoading}>
                                        <option value="">-- Select Vendor --</option>
                                        {vendors.map((v) => <option key={v.id} value={v.id}>{v.vendorName} ({v.vendorCode})</option>)}
                                    </select>
                                    <div className="mt-3 min-h-[6rem]">
                                        {historyLoading && <div className="text-xs text-gray-500 animate-pulse">Fetching vendors products...</div>}
                                        {!historyLoading && selectedVendorId && orderItems.length > 0 && (
                                            <div className="mt-2 text-xs text-gray-500 p-2 border rounded border-gray-200 bg-gray-50 flex items-center">
                                                <Sparkles size={14} className='mr-1.5 text-yellow-500'/>
                                                Vendors standard products have been added to the order below.
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <div>
                                    <label htmlFor="productSearch" className="block text-sm font-medium text-gray-700 mb-1">Search by Product (to find suppliers)</label>
                                    <div className="relative">
                                        <select id="productSearch" name="productSearch" value={searchedProductTypeId} onChange={handleProductSearchChange}
                                            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm disabled:opacity-70 appearance-none pr-8 bg-white"
                                            disabled={availableProductTypes.length === 0 || historyLoading}
                                        >
                                            <option value="">-- Select Product --</option>
                                            {availableProductTypes.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.productcode})</option>)}
                                        </select>
                                        <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
                                    </div>
                                    <div className="mt-3 min-h-[6rem]">
                                        {supplierLoading && <div className="text-xs text-gray-500 animate-pulse">Searching for suppliers...</div>}
                                        {!supplierLoading && searchedProductTypeId && (
                                            <div className={`p-3 border rounded-lg text-xs ${suggestedSuppliers.length > 0 ? 'bg-green-50 border-green-200' : 'bg-yellow-50 border-yellow-200'}`}>
                                                <h3 className={`font-semibold mb-2 ${suggestedSuppliers.length > 0 ? 'text-green-800' : 'text-yellow-800'}`}>
                                                    {suggestedSuppliers.length > 0 ? 'Potential Suppliers (Past POs):' : 'No Past Suppliers Found'}
                                                </h3>
                                                {suggestedSuppliers.length > 0 ? (
                                                    <div className="flex flex-wrap gap-1.5">
                                                        {suggestedSuppliers.map(sup => (
                                                            <button type="button" key={sup.id} onClick={() => selectSuggestedSupplier(sup)} title={`Select ${sup.vendorName}`} className="bg-green-100 text-green-700 px-2 py-0.5 rounded-full hover:bg-green-200 text-[11px]">
                                                                {sup.vendorName} ({sup.vendorCode})
                                                            </button>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    <p className="text-yellow-700">No vendors found in history for this product. Select vendor manually.</p>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                            <div className='mt-4'>
                                <label htmlFor="arrivalDate" className="block text-sm font-medium text-gray-700 mb-1">Expected Arrival Date <span className="text-red-500">*</span></label>
                                <input type="date" id="arrivalDate" name="arrivalDate" value={expectedArrivalDate} onChange={handleDateChange} min={getTodayDate()} required className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm" />
                            </div>
                        </div>

                        <div className="bg-white rounded-lg shadow p-6">
                            <div className="flex justify-between items-center mb-4">
                                <h2 className="text-xl font-semibold">Order Items {orderItems.length > 0 ? `(${orderItems.length})` : ''}</h2>
                                <button type="button" onClick={() => setIsProductModalOpen(true)} disabled={availableProductTypes.length === 0} className="inline-flex items-center bg-[#8dbb35] text-white px-3 py-1.5 rounded text-sm hover:bg-[#7ca531] focus:outline-none focus:ring-2 focus:ring-[#7ca531] disabled:opacity-50 disabled:cursor-not-allowed">
                                    <PackagePlus size={16} className='mr-1.5' /> Add Products
                                </button>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[900px]">
                                    <thead>
                                        <tr className="border-b bg-gray-50">
                                            <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Product</th>
                                            <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-40">Quantity</th>
                                            <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-32">Price/Unit</th>
                                            <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-24">GST %</th>
                                            <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-24">CGST %</th>
                                            <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-32">Final Price/Unit</th>
                                            <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-32">Total Price</th>
                                            <th className="p-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider w-20">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-200">
                                        {orderItems.length > 0 ? (
                                            orderItems.map((item) => {
                                                const finalPricePerUnit = item.price * (1 + (item.gstPercentage / 100) + (item.cgstPercentage / 100));
                                                const totalPriceForItem = finalPricePerUnit * item.quantity;
                                                return (
                                                    <tr key={item.productTypeId} className="hover:bg-gray-50">
                                                        <td className="p-2 text-sm text-gray-900">
                                                            <div>{item.name}</div>
                                                            <div className="text-xs text-gray-500">{item.productCode}</div>
                                                        </td>
                                                        <td className="p-2">
                                                            <div className="flex items-center gap-2">
                                                                <button type="button" onClick={() => handleQuantityChange(item.productTypeId, -1)} disabled={item.quantity <= 1} className="bg-gray-200 px-2 py-0.5 rounded text-lg font-bold hover:bg-gray-300 disabled:opacity-50"> - </button>
                                                                <input type="number" min="1" value={item.quantity} onChange={(e) => handleQuantityChange(item.productTypeId, parseInt(e.target.value), true)} className="font-medium w-12 text-center border rounded border-gray-300 px-1 py-0.5" />
                                                                <button type="button" onClick={() => handleQuantityChange(item.productTypeId, 1)} className="bg-gray-200 px-2 py-0.5 rounded text-lg font-bold hover:bg-gray-300"> + </button>
                                                            </div>
                                                        </td>
                                                        <td className="p-2">
                                                            <input type="number" min="0" step="0.01" value={item.price} onChange={(e) => handleItemFinancialChange(item.productTypeId, 'price', e.target.value)} className="w-full border rounded border-gray-300 px-2 py-1 sm:text-sm" placeholder="e.g. 150.50" />
                                                        </td>
                                                        <td className="p-2">
                                                            <input type="number" min="0" step="0.1" value={item.gstPercentage} onChange={(e) => handleItemFinancialChange(item.productTypeId, 'gstPercentage', e.target.value)} className="w-full border rounded border-gray-300 px-2 py-1 sm:text-sm" placeholder="e.g. 9" />
                                                        </td>
                                                        <td className="p-2">
                                                            <input type="number" min="0" step="0.1" value={item.cgstPercentage} onChange={(e) => handleItemFinancialChange(item.productTypeId, 'cgstPercentage', e.target.value)} className="w-full border rounded border-gray-300 px-2 py-1 sm:text-sm" placeholder="e.g. 9" />
                                                        </td>
                                                        <td className="p-2 text-sm font-medium text-gray-800">
                                                            ₹{finalPricePerUnit.toFixed(2)}
                                                        </td>
                                                        <td className="p-2 text-sm font-medium text-gray-800">
                                                            ₹{totalPriceForItem.toFixed(2)}
                                                        </td>
                                                        <td className="p-2 text-center">
                                                            <button type="button" onClick={() => handleRemoveItem(item.productTypeId)} className="text-red-500 hover:text-red-700 text-xl" title="Remove Item"> × </button>
                                                        </td>
                                                    </tr>
                                                )
                                            })
                                        ) : (
                                            <tr> <td colSpan={8} className="p-4 text-center text-gray-500 text-sm">No products in order. Add products to get started.</td> </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                            {orderItems.length > 0 && (
                                <div className="mt-4 flex justify-end">
                                    <div className="w-full max-w-sm p-3 bg-gray-100 rounded-lg">
                                        <div className="flex justify-between text-lg font-bold text-gray-800">
                                            <span>Grand Total</span>
                                            <span>₹{grandTotal.toFixed(2)}</span>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="flex justify-end space-x-4 pt-4 border-t border-gray-200">
                            <button type="button" onClick={() => router.back()} className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500" disabled={submitLoading}> Cancel </button>
                            <button type="submit" className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50" disabled={submitLoading || orderItems.length === 0 || !selectedVendorId || !expectedArrivalDate }> {submitLoading ? 'Submitting...' : 'Create Purchase Order'} </button>
                        </div>
                    </form>
                </div>

                {isProductModalOpen && (<ProductSelectionModal isOpen={isProductModalOpen} onClose={() => setIsProductModalOpen(false)} onAddProducts={handleAddProductsFromModal} availableProducts={availableProductTypes} existingItemIds={orderItems.map(item => item.productTypeId)} />)}

                {isConfirmationModalOpen && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                        <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md">
                            <h2 className="text-xl font-bold mb-4">Finalize Order</h2>
                            <p className="text-gray-600 mb-6">Your Purchase Order is ready. Do you want to create a corresponding invoice for it now?</p>
                            <div className="space-y-4">
                                <button
                                    onClick={handleCreatePoAndInvoice}
                                    disabled={submitLoading || invoiceLoading}
                                    className="w-full inline-flex justify-center items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
                                >
                                    <FileText size={16} className="mr-2" />
                                    {submitLoading || invoiceLoading ? 'Processing...' : 'Yes, Create Invoice Now'}
                                </button>
                                <button
                                    onClick={handleCreatePoOnly}
                                    disabled={submitLoading || invoiceLoading}
                                    className="w-full inline-flex justify-center items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-gray-600 hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 disabled:opacity-50"
                                >
                                    <Clock size={16} className="mr-2" />
                                    {submitLoading ? 'Creating PO...' : 'No, Create Invoice Later'}
                                </button>
                            </div>
                            <div className="mt-6 text-center">
                                <button
                                    onClick={() => setIsConfirmationModalOpen(false)}
                                    disabled={submitLoading || invoiceLoading}
                                    className="text-sm text-gray-500 hover:text-gray-700 disabled:opacity-50"
                                >
                                    Cancel
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </Dashboard>
        </>
    );
};

export default CreatePurchaseOrderPage;