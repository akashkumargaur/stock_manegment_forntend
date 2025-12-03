'use client'
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Dashboard from '@/app/dashboard/Dashboard'; // Adjust path if needed
import Cookies from 'js-cookie';
import toast from 'react-hot-toast';
import { addVendor } from '@/app/api/LoginApi'; // Adjust path if needed
import { Save, X } from 'lucide-react'; // Icons

// Interface matching the expected structure for the addVendor API call
// Align field names with your Prisma Vendor model
interface NewVendorData {
    vendorName: string;
    vendorCode: string;
    vendorGST: string | null; // Use null for optional text fields if empty
    vendorAddress: string | null;
    accountNumber: string | null;
    bankName: string | null;
    ifscCode: string | null;
}

const AddVendorPage = () => {
    const router = useRouter();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [vendorDetails, setVendorDetails] = useState<NewVendorData>({
        vendorName: '',
        vendorCode: '',
        vendorGST: '', // Initialize optional fields as empty strings for controlled inputs
        vendorAddress: '',
        accountNumber: '',
        bankName: '',
        ifscCode: '',
    });

    const handleVendorChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setVendorDetails(prev => ({
            ...prev,
            [name]: value // Keep storing as string from input
        }));
    };

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setIsSubmitting(true);
        const loadingToastId = toast.loading('Adding vendor...');

        const token = Cookies.get('token');
        if (!token) {
            toast.error('Authentication token not found. Please login again.', { id: loadingToastId });
            setIsSubmitting(false);
            return;
        }

        // Basic frontend validation
        if (!vendorDetails.vendorName.trim() || !vendorDetails.vendorCode.trim()) {
             toast.error('Vendor Name and Vendor Code are required.', { id: loadingToastId });
             setIsSubmitting(false);
             return;
        }
         // Optional: Add validation for GST format, IFSC code etc. if needed
         // if (vendorDetails.vendorGST && !isValidGST(vendorDetails.vendorGST)) { ... }

        // Prepare data for API, converting empty strings to null for optional fields
        const apiPayload: NewVendorData = {
            vendorName: vendorDetails.vendorName.trim(),
            vendorCode: vendorDetails.vendorCode.trim(),
            vendorGST: vendorDetails.vendorGST?.trim() || null,
            vendorAddress: vendorDetails.vendorAddress?.trim() || null,
            accountNumber: vendorDetails.accountNumber?.trim() || null,
            bankName: vendorDetails.bankName?.trim() || null,
            ifscCode: vendorDetails.ifscCode?.trim() || null,
        };

        console.log('Submitting Vendor Data:', apiPayload);

        try {
            // Call your API function
            const response = await addVendor(apiPayload, token); // Ensure addVendor accepts this payload structure

            if (response && response.success) { // Check for success flag from API response
                toast.success(response.message || 'Vendor added successfully!', { id: loadingToastId });
                // Clear form or redirect
                // setVendorDetails({ vendorName: '', vendorCode: '', vendorGST: '', vendorAddress: '', accountNumber:'', bankName: '', ifscCode: ''});
                router.push('/Product-Master'); // Navigate to master list page
            } else {
                // Throw error if API indicates failure
                throw new Error(response?.message || 'Failed to add vendor. Please check details.');
            }
        } catch (error) {
            console.error('Error adding vendor:', error);
            toast.error(`Error: ${error || 'An unexpected error occurred.'}`, { id: loadingToastId });
            setIsSubmitting(false); // Keep form populated on error
        }
        // finally { // Removed finally block - only set false on error or completion in try
        //    // setIsSubmitting(false); // This would happen too soon before navigation
        // }
    };

    const handleCancel = () => {
        // Navigate back to the previous page or master list
        router.push('/Product-Master');
    };

    return (
        <>
            {/* Toaster should ideally be at a higher level (e.g., Layout) but keep here if needed */}
            {/* <Toaster position="top-right" reverseOrder={false} /> */}
            <Dashboard>
                <div className="p-4 md:p-6 max-w-4xl mx-auto"> {/* Adjusted max-width */}
                    <div className="mb-6">
                        <h1 className="text-2xl font-bold text-gray-800">Add New Vendor</h1>
                        <p className="text-gray-600 mt-1">Enter the details for the new vendor.</p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="bg-white rounded-lg shadow-md p-6">
                            <h2 className="text-xl font-semibold mb-5 text-gray-700 border-b pb-2">Vendor Information</h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                                {/* Vendor Name (Required) */}
                                <div>
                                    <label htmlFor="vendorName" className="block text-sm font-medium text-gray-700">Vendor Name *</label>
                                    <input
                                        type="text"
                                        name="vendorName"
                                        id="vendorName"
                                        value={vendorDetails.vendorName}
                                        onChange={handleVendorChange}
                                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                                        required
                                    />
                                </div>

                                {/* Vendor Code (Required) */}
                                <div>
                                    <label htmlFor="vendorCode" className="block text-sm font-medium text-gray-700">Vendor Code *</label>
                                    <input
                                        type="text"
                                        name="vendorCode"
                                        id="vendorCode"
                                        value={vendorDetails.vendorCode}
                                        onChange={handleVendorChange}
                                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                                        required
                                    />
                                </div>

                                {/* Vendor GST (Optional) */}
                                <div>
                                    <label htmlFor="vendorGST" className="block text-sm font-medium text-gray-700">Vendor GST Number</label>
                                    <input
                                        type="text"
                                        name="vendorGST" // Match state key
                                        id="vendorGST"
                                        value={vendorDetails.vendorGST ?? ''}
                                        onChange={handleVendorChange}
                                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                                        // Add pattern validation if needed: pattern="[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}"
                                    />
                                </div>

                                {/* Vendor Address (Optional) */}
                                <div className="md:col-span-2">
                                    <label htmlFor="vendorAddress" className="block text-sm font-medium text-gray-700">Vendor Address</label>
                                    <textarea
                                        name="vendorAddress"
                                        id="vendorAddress"
                                        rows={3}
                                        value={vendorDetails.vendorAddress?? ''}
                                        onChange={handleVendorChange}
                                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                                    />
                                </div>
                             </div>

                            {/* Optional Bank Details Section */}
                             <h2 className="text-lg font-semibold mt-6 mb-4 text-gray-600 border-b pb-2">Bank Details (Optional)</h2>
                             <div className="grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-4">
                                <div>
                                    <label htmlFor="accountNumber" className="block text-sm font-medium text-gray-700">Account Number</label>
                                    <input
                                        type="text"
                                        name="accountNumber"
                                        id="accountNumber"
                                        value={vendorDetails.accountNumber?? ''}
                                        onChange={handleVendorChange}
                                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                                    />
                                </div>
                                 <div>
                                    <label htmlFor="bankName" className="block text-sm font-medium text-gray-700">Bank Name</label>
                                    <input
                                        type="text"
                                        name="bankName"
                                        id="bankName"
                                        value={vendorDetails.bankName?? ''}
                                        onChange={handleVendorChange}
                                        className="mt-1 block w-full rounded-md border-gray-800 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                                    />
                                </div>
                                 <div>
                                    <label htmlFor="ifscCode" className="block text-sm font-medium text-gray-700">IFSC Code</label>
                                    <input
                                        type="text"
                                        name="ifscCode"
                                        id="ifscCode"
                                        value={vendorDetails.ifscCode?? ''}
                                        onChange={handleVendorChange}
                                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                                        // Add pattern validation if needed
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
                                {isSubmitting ? 'Saving...' : 'Add Vendor'}
                            </button>
                        </div>
                    </form>
                </div>
            </Dashboard>
        </>
    );
};

export default AddVendorPage;