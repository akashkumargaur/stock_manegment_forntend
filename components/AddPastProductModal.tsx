// src/components/AddPastProductModal.tsx

'use client';
import React, { useState } from 'react';
import { useGlobalContext } from '@/app/contexts/GlobalProvider';
import { toast } from 'react-hot-toast';
import Cookies from 'js-cookie';
import { createHistoricalEntryApi } from '@/app/api/LoginApi'; // You'll need to add this to LoginApi.ts

// You need to define this somewhere your components can access it, maybe in a types file.
// This should match your Prisma Status enum.
enum ProductStatus {
    INWARDING = "INWARDING",
  Pre_QUALITY_CONTROL = "Pre_QUALITY_CONTROL",
  STORE = "STORE",
  PRODUCTION = "PRODUCTION",
  PDI_LINE = "PDI_LINE",
  COMPLETED = "COMPLETED",
  Post_QUALITY_CONTROL = "Post_QUALITY_CONTROL",
  REJECTED = "REJECTED"
    // Do NOT include INWARDING or Pre_QUALITY_CONTROL here
}

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void; // To refetch data on the parent page
}

export const AddPastProductModal: React.FC<ModalProps> = ({ isOpen, onClose, onSuccess }) => {
    const { products: productTypes } = useGlobalContext();
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Form State
    const [productTypeId, setProductTypeId] = useState('');
    const [inwardDate, setInwardDate] = useState('');
    const [status, setStatus] = useState<ProductStatus>(ProductStatus.INWARDING);
    const [quantity, setQuantity] = useState('');
    const [price, setPrice] = useState('');
    const [serialNumber, setSerialNumber] = useState('');
    const [mfgDate, setMfgDate] = useState('');
    const [expDate, setExpDate] = useState('');

    const resetForm = () => {
        setProductTypeId('');
        setInwardDate('');
        // ... reset all other fields
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);

        const payload = {
            productTypeId,
            inwardDate,
            status,
            quantity: parseInt(quantity, 10),
            price: parseFloat(price),
            serialNumber: serialNumber || null,
            manufacturingDate: mfgDate || null,
            expiryDate: expDate || null,
        };

        try {
            const token = Cookies.get('token');
            if (!token) throw new Error("Authentication token not found.");

            // You need to create this API helper function
            const response = await createHistoricalEntryApi(payload, token);
            if (!response.success) throw new Error(response.message || "Failed to add entry.");
            
            toast.success(response.message);
            resetForm();
            onSuccess(); // Call parent's success handler
            onClose();

        } catch (error) {
            const err = error as Error;
            toast.error(`Error: ${err.message}`);
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-lg">
                <h2 className="text-xl font-bold mb-4">Add Past Product Entry</h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label>Product*</label>
                            <select value={productTypeId} onChange={e => setProductTypeId(e.target.value)} className="input-form w-full" required>
                                <option value="">-- Select Product --</option>
                                {productTypes?.map(pt => (
                                    <option key={pt.id} value={pt.id}>{pt.name} ({pt.productcode})</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label>Past Inward Date*</label>
                            <input type="date" value={inwardDate} onChange={e => setInwardDate(e.target.value)} className="input-form w-full" required />
                        </div>
                        <div>
                            <label>Status*</label>
                            <select value={status} onChange={e => setStatus(e.target.value as ProductStatus)} className="input-form w-full" required>
                                {Object.values(ProductStatus).map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                            </select>
                        </div>
                        <div>
                            <label>Quantity*</label>
                            <input type="number" min="1" value={quantity} onChange={e => setQuantity(e.target.value)} className="input-form w-full" required />
                        </div>
                        <div>
                            <label>Price/Unit*</label>
                            <input type="number" min="0" step="0.01" value={price} onChange={e => setPrice(e.target.value)} className="input-form w-full" required />
                        </div>
                         <div>
                            <label>Serial Number</label>
                            <input type="text" value={serialNumber} onChange={e => setSerialNumber(e.target.value)} className="input-form w-full" />
                        </div>
                         <div>
                            <label>Manufacturing Date</label>
                            <input type="date" value={mfgDate} onChange={e => setMfgDate(e.target.value)} className="input-form w-full" />
                        </div>
                         <div>
                            <label>Expiry Date</label>
                            <input type="date" value={expDate} onChange={e => setExpDate(e.target.value)} className="input-form w-full" />
                        </div>
                    </div>
                    <div className="flex justify-end space-x-4 pt-4 border-t">
                        <button type="button" onClick={onClose} className="px-4 py-2 border rounded-md" disabled={isSubmitting}>Cancel</button>
                        <button type="submit" className="px-4 py-2 bg-green-600 text-white rounded-md disabled:opacity-50" disabled={isSubmitting}>
                            {isSubmitting ? 'Saving...' : 'Add Entry'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};