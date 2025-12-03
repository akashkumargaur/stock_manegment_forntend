'use client'
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Dashboard from '@/app/dashboard/Dashboard'; // Adjust path if needed
import Cookies from 'js-cookie';
import toast, { Toaster } from 'react-hot-toast';
import { addDealer } from '@/app/api/LoginApi'; // *** UPDATED Import ***
import { Save, X } from 'lucide-react'; // Icons

// Interface matching the expected structure for the addDealer API h call
// Align field names with your Prisma Dealer model
interface NewDealerData {
    dealerName: string;
    dealerCode: string;
    dealerGST: string | null;
    dendorAddress: string | null; // *** MATCHES your provided model field name ***
    accountNumber: string | null;
    bankName: string | null;
    ifscCode: string | null;
}

const AddDealerPage = () => { // *** RENAMED Component ***
    const router = useRouter();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [dealerDetails, setDealerDetails] = useState<NewDealerData>({ // *** RENAMED State ***
        dealerName: '',
        dealerCode: '',
        dealerGST: '',
        dendorAddress: '', // *** MATCHES your provided model field name ***
        accountNumber: '',
        bankName: '',
        ifscCode: '',
    });

    const handleDealerChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => { // *** RENAMED Handler ***
        const { name, value } = e.target;
        setDealerDetails(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setIsSubmitting(true);
        const loadingToastId = toast.loading('Adding dealer...'); // *** UPDATED Text ***

        const token = Cookies.get('token');
        if (!token) {
            toast.error('Authentication token not found. Please login again.', { id: loadingToastId });
            router.push('/login'); // Redirect to login if no token
            setIsSubmitting(false);
            return;
        }

        // Basic frontend validation
        if (!dealerDetails.dealerName.trim() || !dealerDetails.dealerCode.trim()) {
             toast.error('Dealer Name and Dealer Code are required.', { id: loadingToastId }); // *** UPDATED Text ***
             setIsSubmitting(false);
             return;
        }
         // Optional: Add validation for GST format, IFSC code etc. if needed

        // Prepare data for API, converting empty strings to null for optional fields
        const apiPayload: NewDealerData = {
            dealerName: dealerDetails.dealerName.trim(),
            dealerCode: dealerDetails.dealerCode.trim(),
            dealerGST: dealerDetails.dealerGST?.trim() || null,
            dendorAddress: dealerDetails.dendorAddress?.trim() || null, // *** MATCHES your provided model field name ***
            accountNumber: dealerDetails.accountNumber?.trim() || null,
            bankName: dealerDetails.bankName?.trim() || null,
            ifscCode: dealerDetails.ifscCode?.trim() || null,
        };

        console.log('Submitting Dealer Data:', apiPayload);

        try {
            // Call your API function
            const response = await addDealer(apiPayload, token); // *** UPDATED API call ***

            if (response && response.success) {
                toast.success(response.message || 'Dealer added successfully!', { id: loadingToastId }); // *** UPDATED Text ***
                // TODO: Update '/Dealers' to your actual dealer list route
                router.push('/Dealers'); // *** UPDATED Redirect path ***
            } else {
                throw new Error(response?.message || 'Failed to add dealer. Please check details.'); // *** UPDATED Text ***
            }
        } catch (error) { // Catch specifically any type
            console.error('Error adding dealer:', error); // *** UPDATED Text ***
            const errorMessage = error || 'An unexpected error occurred.';
            toast.error(`Error: ${errorMessage}`, { id: loadingToastId });
            setIsSubmitting(false); // Keep form populated on error
        }
    };

    const handleCancel = () => {
        // TODO: Update '/Dealers' to your actual dealer list route
        router.push('/Dealers'); // *** UPDATED Redirect path ***
    };

    return (
        <>
            <Toaster position="top-right" reverseOrder={false} />
            <Dashboard>
                <div className="p-4 md:p-6 max-w-4xl mx-auto">
                    <div className="mb-6">
                        <h1 className="text-2xl font-bold text-gray-800">Add New Dealer</h1> {/* *** UPDATED Text *** */}
                        <p className="text-gray-600 mt-1">Enter the details for the new dealer.</p> {/* *** UPDATED Text *** */}
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="bg-white rounded-lg shadow-md p-6">
                            <h2 className="text-xl font-semibold mb-5 text-gray-700 border-b pb-2">Dealer Information</h2> {/* *** UPDATED Text *** */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                                {/* Dealer Name (Required) */}
                                <div>
                                    <label htmlFor="dealerName" className="block text-sm font-medium text-gray-700">Dealer Name *</label> {/* *** UPDATED Label *** */}
                                    <input
                                        type="text"
                                        name="dealerName" // *** UPDATED name ***
                                        id="dealerName"   // *** UPDATED id ***
                                        value={dealerDetails.dealerName}
                                        onChange={handleDealerChange}
                                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                                        required
                                    />
                                </div>

                                {/* Dealer Code (Required) */}
                                <div>
                                    <label htmlFor="dealerCode" className="block text-sm font-medium text-gray-700">Dealer Code *</label> {/* *** UPDATED Label *** */}
                                    <input
                                        type="text"
                                        name="dealerCode" // *** UPDATED name ***
                                        id="dealerCode"   // *** UPDATED id ***
                                        value={dealerDetails.dealerCode}
                                        onChange={handleDealerChange}
                                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                                        required
                                    />
                                </div>

                                {/* Dealer GST (Optional) */}
                                <div>
                                    <label htmlFor="dealerGST" className="block text-sm font-medium text-gray-700">Dealer GST Number</label> {/* *** UPDATED Label *** */}
                                    <input
                                        type="text"
                                        name="dealerGST" // *** UPDATED name ***
                                        id="dealerGST"   // *** UPDATED id ***
                                        value={dealerDetails.dealerGST ?? ''}
                                        onChange={handleDealerChange}
                                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                                    />
                                </div>

                                {/* Dealer Address (Optional) - Using 'dendorAddress' from your model */}
                                <div className="md:col-span-2">
                                     {/* *** UPDATED Label to reflect Dealer *** */}
                                    <label htmlFor="dendorAddress" className="block text-sm font-medium text-gray-700">Dealer Address</label>
                                    <textarea
                                        name="dendorAddress" // *** UPDATED name to match state/model ***
                                        id="dendorAddress"   // *** UPDATED id to match state/model ***
                                        rows={3}
                                        value={dealerDetails.dendorAddress?? ''}
                                        onChange={handleDealerChange}
                                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                                    />
                                </div>
                             </div>

                            {/* Optional Bank Details Section */}
                             <h2 className="text-lg font-semibold mt-6 mb-4 text-gray-600 border-b pb-2">Bank Details (Optional)</h2>
                             <div className="grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-4">
                                {/* Account Number */}
                                <div>
                                    <label htmlFor="accountNumber" className="block text-sm font-medium text-gray-700">Account Number</label>
                                    <input
                                        type="text"
                                        name="accountNumber"
                                        id="accountNumber"
                                        value={dealerDetails.accountNumber?? ''}
                                        onChange={handleDealerChange}
                                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                                    />
                                </div>
                                 {/* Bank Name */}
                                <div>
                                    <label htmlFor="bankName" className="block text-sm font-medium text-gray-700">Bank Name</label>
                                    <input
                                        type="text"
                                        name="bankName"
                                        id="bankName"
                                        value={dealerDetails.bankName?? ''}
                                        onChange={handleDealerChange}
                                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm" // Corrected border color
                                    />
                                </div>
                                 {/* IFSC Code */}
                                <div>
                                    <label htmlFor="ifscCode" className="block text-sm font-medium text-gray-700">IFSC Code</label>
                                    <input
                                        type="text"
                                        name="ifscCode"
                                        id="ifscCode"
                                        value={dealerDetails.ifscCode?? ''}
                                        onChange={handleDealerChange}
                                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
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
                                {/* *** UPDATED Button Text *** */}
                                {isSubmitting ? 'Saving...' : 'Add Dealer'}
                            </button>
                        </div>
                    </form>
                </div>
            </Dashboard>
        </>
    );
};

export default AddDealerPage; // *** RENAMED Export ***