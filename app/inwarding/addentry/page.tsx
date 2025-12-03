// Suggested Path: src/app/pages/inwarding/add/page.tsx

'use client'
import React, { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Dashboard from '@/app/dashboard/Dashboard';
import { FileText } from 'lucide-react';
import { useGlobalContext } from '@/app/contexts/GlobalProvider';
import { toast } from 'react-hot-toast';
import Cookies from 'js-cookie';
import { getpurchaseorder as getGroupedPurchaseOrders, createinventry as createInwardingEntry } from '@/app/api/LoginApi';


// For the vendor search dropdown
interface VendorSuggestion {
    id: number;
    code: string;
    name: string;
}

// For the top vendor details form section
interface VendorDetails {
    vendorId: number | null;
    vendorName: string;
    vendorCode: string;
    lotNumber: string;
    billNumber: string;
    billDate: string;
}

// Describes a single item as it comes from the API
interface PoItemDetailsFromApi {
    poId: string;
    productId: string;
    productName: string;
    productCode: string;
    expectedQuantity: number;
    price: number | null;
    gst: number | null;
    cgst: number | null;
}

// Describes a full Purchase Order group from the API
interface PurchaseOrderGroupFromApi {
    poIdentifier: string;
    arrivalDate: string;
    items: PoItemDetailsFromApi[];
}

// Describes a single item being handled in the frontend state for the form
interface ProductReceivingItem {
    // Data from PO
    poId: string;
    productId: string;
    productName: string;
    productCode: string;
    expectedQuantity: number;
    gst: number | null;
    cgst: number | null;
    // Form fields (inputs)
    price: string; // Editable, so it's a string
    receivedQuantity: string;
    manufacturingDate: string;
    expiryDate: string;
    serialNumber: string;
}

// =================================================================
// 2. THE COMPONENT
// =================================================================

const AddEntryPage = () => {
    const router = useRouter();
    const { vendors } = useGlobalContext();

    // --- State Management ---
    const [vendorDetails, setVendorDetails] = useState<VendorDetails>({
        vendorId: null,
        vendorName: '',
        vendorCode: '',
        lotNumber: '',
        billNumber: '',
        billDate: '',
    });
    const [vendorSuggestions, setVendorSuggestions] = useState<VendorSuggestion[]>([]);
    const [showVendorSuggestions, setShowVendorSuggestions] = useState(false);
    
    const [availablePOs, setAvailablePOs] = useState<PurchaseOrderGroupFromApi[]>([]);
    const [selectedPo, setSelectedPo] = useState<PurchaseOrderGroupFromApi | null>(null);
    const [productsToReceive, setProductsToReceive] = useState<ProductReceivingItem[]>([]);

    const [loading, setLoading] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // --- Vendor Search Logic ---
    const handleVendorSearch = useCallback((value: string) => {
        if (value.length > 0 && vendors) {
            const filtered = vendors
                .filter(vendor =>
                    vendor.vendorCode.toLowerCase().includes(value.toLowerCase()) ||
                    vendor.vendorName.toLowerCase().includes(value.toLowerCase())
                )
                .map((vendor): VendorSuggestion => ({ // Explicitly type the return
                    id: Number(vendor.id),
                    code: vendor.vendorCode,
                    name: vendor.vendorName
                }));
            setVendorSuggestions(filtered);
            setShowVendorSuggestions(true);
        } else {
            setShowVendorSuggestions(false);
        }
    }, [vendors]);

    const handleVendorInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { value } = e.target;
        setVendorDetails(prev => ({ ...prev, vendorCode: value, vendorId: null, vendorName: '' }));
        setSelectedPo(null);
        setAvailablePOs([]);
        setProductsToReceive([]);
        handleVendorSearch(value);
    };

    // --- Fetch Grouped POs on Vendor Selection ---
    const handleVendorSelect = async (suggestion: VendorSuggestion) => {
        setVendorDetails(prev => ({ ...prev, vendorId: suggestion.id, vendorCode: suggestion.code, vendorName: suggestion.name }));
        setShowVendorSuggestions(false);
        setAvailablePOs([]);
        setSelectedPo(null);
        setProductsToReceive([]);

        setLoading(true);
        const token = Cookies.get('token');
        if (!token) { toast.error("Token not found."); setLoading(false); return; }

        try {
            // Type the response from the API call
            const response: { success: boolean; message?: string; pendingPurchaseOrders?: PurchaseOrderGroupFromApi[] } = await getGroupedPurchaseOrders(suggestion.id, token);
            if (response.success && response.pendingPurchaseOrders) {
                if (response.pendingPurchaseOrders.length > 0) {
                    setAvailablePOs(response.pendingPurchaseOrders);
                    toast.success(`Found ${response.pendingPurchaseOrders.length} pending purchase order(s).`);
                } else {
                    toast.error("No pending purchase orders found for this vendor.");
                }
            } else {
                toast.error(response.message || "Could not fetch POs.");
            }
        } catch (error) {
            toast.error("Error fetching purchase orders.");
        } finally {
            setLoading(false);
        }
    };
    
    // --- Populate Form on PO Selection ---
    const handlePoSelect = (poGroup: PurchaseOrderGroupFromApi) => {
        setSelectedPo(poGroup);
        // Map data from API type to our frontend state type
        const initialProducts = poGroup.items.map((item: PoItemDetailsFromApi): ProductReceivingItem => ({
            poId: item.poId,
            productId: item.productId,
            productName: item.productName,
            productCode: item.productCode,
            expectedQuantity: item.expectedQuantity,
            gst: item.gst,
            cgst: item.cgst,
            price: item.price?.toString() ?? '0', // Convert price to string for input
            receivedQuantity: item.expectedQuantity.toString(),
            manufacturingDate: '',
            expiryDate: '',
            serialNumber: ''
        }));
        setProductsToReceive(initialProducts);
    };

    // --- Handle Input Changes for Product Items ---
    const handleProductInputChange = (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        const updatedProducts = [...productsToReceive];
        const currentProduct = updatedProducts[index];
        // Type-safe property update
        switch (name) {
            case "price":
            case "receivedQuantity":
            case "manufacturingDate":
            case "expiryDate":
            case "serialNumber":
                currentProduct[name] = value;
                break;
            default:
                // Do nothing or handle unexpected property
                break;
        }
        setProductsToReceive(updatedProducts);
    };
    
    // --- Form Submission ---
    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setIsSubmitting(true);

        if (!vendorDetails.vendorId || !selectedPo) {
            toast.error("Please select a vendor and a purchase order.");
            setIsSubmitting(false);
            return;
        }

        for (const product of productsToReceive) {
            const qty = parseInt(product.receivedQuantity, 10);
            if (isNaN(qty) || qty <= 0) {
                toast.error(`Enter a valid received quantity for ${product.productName}.`);
                setIsSubmitting(false); return;
            }
            const price = parseFloat(product.price);
            if (isNaN(price) || price < 0) {
                toast.error(`Enter a valid, non-negative price for ${product.productName}.`);
                setIsSubmitting(false); return;
            }
        }

        const inwardingData = {
            vendorId: vendorDetails.vendorId,
            lotNumber: vendorDetails.lotNumber,
            billNumber: vendorDetails.billNumber,
            billDate: vendorDetails.billDate,
            items: productsToReceive.map(p => ({
                productTypeId: p.productId,
                poId: p.poId,
                quantity: (p.expectedQuantity, 10),
                price: parseFloat(p.price), // Convert back to number for API
                manufacturingDate: p.manufacturingDate || null,
                expiryDate: p.expiryDate || null,
                serialNumber: p.serialNumber || null
            })),
        };
        
        try {
            const token = Cookies.get('token');
            if (!token) throw new Error("Authentication token not found.");
            const response = await createInwardingEntry(inwardingData, token);
            if (!response.success) throw new Error(response.message || "Failed to save entry.");
            toast.success(response.message);
            router.push('/inwarding'); // Navigate to a relevant list page
        } catch (error) {
            const err = error as Error;
            toast.error(`Error: ${err.message}`);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Dashboard>
            <div className="p-6 max-w-7xl mx-auto">
                <h1 className="text-2xl font-bold mb-6">Add Inventory Entry (From Purchase Order)</h1>
                <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Step 1: Vendor Details */}
                    <div className="bg-white rounded-lg shadow p-6">
                        <h2 className="text-xl font-semibold mb-4">Step 1: Select Vendor & Fill Details</h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            <div className="relative">
                                <label className="block text-sm font-medium text-gray-700">Vendor Code/Name*</label>
                                <input type="text" value={vendorDetails.vendorCode} onChange={handleVendorInputChange} className="mt-1 block w-full input-form" required autoComplete="off" />
                                {showVendorSuggestions && vendorSuggestions.length > 0 && (
                                    <div className="absolute z-20 w-full bg-white mt-1 rounded-md shadow-lg max-h-60 overflow-auto border">
                                        {vendorSuggestions.map((s) => (
                                            <div key={s.id} className="px-4 py-2 hover:bg-gray-100 cursor-pointer" onClick={() => handleVendorSelect(s)}>
                                                <div className="font-medium">{s.code}</div>
                                                <div className="text-sm text-gray-600">{s.name}</div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                            <div><label className="block text-sm font-medium text-gray-700">Vendor Name</label><input type="text" value={vendorDetails.vendorName} className="mt-1 block w-full input-readonly" readOnly /></div>
                            <div><label className="block text-sm font-medium text-gray-700">Lot Number*</label><input type="text" name="lotNumber" value={vendorDetails.lotNumber} onChange={(e) => setVendorDetails(prev => ({ ...prev, lotNumber: e.target.value }))} className="mt-1 block w-full input-form" required /></div>
                            <div><label className="block text-sm font-medium text-gray-700">Bill Number*</label><input type="text" name="billNumber" value={vendorDetails.billNumber} onChange={(e) => setVendorDetails(prev => ({ ...prev, billNumber: e.target.value }))} className="mt-1 block w-full input-form" required /></div>
                            <div><label className="block text-sm font-medium text-gray-700">Bill Date*</label><input type="date" name="billDate" value={vendorDetails.billDate} onChange={(e) => setVendorDetails(prev => ({ ...prev, billDate: e.target.value }))} className="mt-1 block w-full input-form" required /></div>
                        </div>
                    </div>

                    {/* Step 2: PO Selection */}
                    {vendorDetails.vendorId && (
                        <div className="bg-white rounded-lg shadow p-6">
                            <h2 className="text-xl font-semibold mb-4">Step 2: Select a Purchase Order</h2>
                            {loading && <p className="text-center text-gray-500 animate-pulse">Loading POs...</p>}
                            {!loading && availablePOs.length === 0 && <p className="text-center text-gray-500">No pending POs found for this vendor.</p>}
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {availablePOs.map((po, index) => (
                                    <button type="button" key={index} onClick={() => handlePoSelect(po)}
                                        className={`p-4 border rounded-lg text-left hover:border-indigo-500 transition-all ${selectedPo?.poIdentifier === po.poIdentifier ? 'bg-indigo-50 border-2 border-indigo-600 shadow-md' : 'bg-gray-50'}`}>
                                        <div className="font-bold flex items-center gap-2"><FileText size={16} /> {po.poIdentifier}</div>
                                        <div className="text-sm text-gray-600">Items: {po.items.length}</div>
                                        <div className="text-sm text-gray-600">Expected Arrival: {new Date(po.arrivalDate).toLocaleDateString()}</div>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                    
                    {/* Step 3: Product Details */}
                    {selectedPo && (
                        <div className="bg-white rounded-lg shadow p-6">
                            <h2 className="text-xl font-semibold mb-4">Step 3: Confirm Received Items for  {selectedPo.poIdentifier}</h2>
                            <div className="space-y-4">
                                {productsToReceive.map((product, index) => (
                                    <div key={product.poId} className="p-4 border rounded-lg bg-gray-50 grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-x-6 gap-y-4">
                                        <div className="lg:col-span-5"><h3 className="font-bold text-gray-800">{product.productName}</h3><p className="text-xs text-gray-500">{product.productCode} | Expected Qty: {product.expectedQuantity}</p></div>
                                        <div><label  className="block text-sm font-medium text-gray-700">Price/Unit*</label><input type="number" name="price" value={product.price}  className="mt-1 block w-full input-form input-readonly" readOnly required min="0" step="0.01"/></div>
                                        <div><label className="block text-xs font-medium text-gray-500">GST % (from PO)</label><input type="text" value={product.gst ?? 'N/A'} className="mt-1 block w-full input-readonly" readOnly/></div>
                                        <div><label className="block text-xs font-medium text-gray-500">CGST % (from PO)</label><input type="text" value={product.cgst ?? 'N/A'} className="mt-1 block w-full input-readonly" readOnly/></div>
                                        <div><label className="block text-sm font-medium text-gray-700">Received Qty*</label><input
                                                type="text"
                                                name="receivedQuantity"
                                                value={product.receivedQuantity}
                                                className="mt-1 block w-full input-readonly"
                                                readOnly
                                            /></div>
                                        <div><label className="block text-sm font-medium text-gray-700">Mfg. Date</label><input type="date" name="manufacturingDate" value={product.manufacturingDate} onChange={(e) => handleProductInputChange(index, e)} className="mt-1 block w-full input-form"/></div>
                                        <div><label className="block text-sm font-medium text-gray-700">Exp. Date</label><input type="date" name="expiryDate" value={product.expiryDate} onChange={(e) => handleProductInputChange(index, e)} className="mt-1 block w-full input-form"/></div>
                                        <div className="md:col-span-2 lg:col-span-5"><label className="block text-sm font-medium text-gray-700">Serial No(s)</label><input type="text" name="serialNumber" value={product.serialNumber} onChange={(e) => handleProductInputChange(index, e)} className="mt-1 block w-full input-form" placeholder="e.g., SN001, SN002..."/></div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex justify-end space-x-4 pt-4 border-t">
                        <button type="button" onClick={() => router.back()} className="px-6 py-2 border rounded-lg text-gray-700 hover:bg-gray-50" disabled={isSubmitting}>Cancel</button>
                        <button type="submit" className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-wait" disabled={isSubmitting || loading || !selectedPo}>
                            {isSubmitting ? 'Saving...' : 'Save Entry'}
                        </button>
                    </div>
                </form>
            </div>
        </Dashboard>
    );
};

export default AddEntryPage;

/* 
  Helper CSS classes to add to your global CSS file (e.g., src/app/globals.css)
  for better input styling:

  .input-form {
    @apply block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm;
  }
  .input-readonly {
    @apply block w-full rounded-md border-gray-300 bg-gray-100 shadow-sm sm:text-sm cursor-not-allowed;
  }
*/