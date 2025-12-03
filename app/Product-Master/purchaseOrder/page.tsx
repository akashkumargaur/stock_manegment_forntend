// Suggested Path: src/app/pages/orders/page.tsx

"use client";
import React, { useEffect, useState, useMemo } from 'react';
import Dashboard from '@/app/dashboard/Dashboard';
import Cookies from 'js-cookie';
import { useRouter } from 'next/navigation';
import { getAllPurchaseOrders, getAllInvoices } from '@/app/api/LoginApi'; // Import new functions
import { FileText, Receipt, Search } from 'lucide-react';

// --- Define new interfaces for Purchase Order and Invoice ---
// These should match the data structure returned by your API (including nested data)
interface PurchaseOrder {
    id: string;
    status: 'PENDING' | 'PARTIAL' | 'COMPLETED' | 'CANCELLED';
    quantity: number;
    totalValue: number;
    ArrivalDate: string;
    createdAt: string;
    vendor: {
        vendorName: string;
    };
    productType: {
        name: string;
        productcode: string;
    };
}

interface Invoice {
    id: string;
    invoiceNumber: string;
    status: 'DRAFT' | 'UNPAID' | 'PAID' | 'PARTIALLY_PAID' | 'OVERDUE' | 'VOID';
    totalAmount: number;
    issueDate: string;
    dueDate: string;
    vendor: {
        vendorName: string;
    };
}

// A small helper component for colored status badges
const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
    const statusStyles: { [key: string]: string } = {
        PENDING: 'bg-yellow-100 text-yellow-800',
        UNPAID: 'bg-yellow-100 text-yellow-800',
        OVERDUE: 'bg-red-100 text-red-800',
        COMPLETED: 'bg-green-100 text-green-800',
        PAID: 'bg-green-100 text-green-800',
        PARTIAL: 'bg-blue-100 text-blue-800',
        CANCELLED: 'bg-gray-100 text-gray-800',
        VOID: 'bg-gray-100 text-gray-800',
    };
    const style = statusStyles[status] || 'bg-gray-200 text-gray-800';
    return <span className={`px-2 py-1 text-xs font-medium rounded-full ${style}`}>{status}</span>;
};


const OrderManagementPage: React.FC = () => {
    const [activeTab, setActiveTab] = useState<'purchaseOrder' | 'invoice'>('purchaseOrder');
    const [searchTerm, setSearchTerm] = useState('');
    const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([]);
    const [invoices, setInvoices] = useState<Invoice[]>([]);
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    useEffect(() => {
        const loadData = async () => {
            setLoading(true);
            const token = Cookies.get('token');
            if (!token) {
                router.push('/login');
                return;
            }
            try {
                const [poData, invoiceData] = await Promise.all([
                    getAllPurchaseOrders(token),
                    getAllInvoices(token)
                ]);

                // Ensure the data is an array before setting state
                setPurchaseOrders(poData?.purchaseOrders || []);
                setInvoices(invoiceData?.invoices || []);

            } catch (error) {
                console.error('Error fetching order management data:', error);
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, [router]);

    // Memoize filtered data for performance
    const filteredPurchaseOrders = useMemo(() => {
        if (!searchTerm) return purchaseOrders;
        const lowerSearch = searchTerm.toLowerCase();
        return purchaseOrders.filter(po =>
            po.productType.name.toLowerCase().includes(lowerSearch) ||
            po.vendor.vendorName.toLowerCase().includes(lowerSearch) ||
            po.status.toLowerCase().includes(lowerSearch)
        );
    }, [purchaseOrders, searchTerm]);

    const filteredInvoices = useMemo(() => {
        if (!searchTerm) return invoices;
        const lowerSearch = searchTerm.toLowerCase();
        return invoices.filter(invoice =>
            invoice.invoiceNumber.toLowerCase().includes(lowerSearch) ||
            invoice.vendor.vendorName.toLowerCase().includes(lowerSearch) ||
            invoice.status.toLowerCase().includes(lowerSearch)
        );
    }, [invoices, searchTerm]);

    const renderPurchaseOrderTable = () => (
        <table className="w-full min-w-[800px]">
            <thead>
                <tr className="bg-gray-50 border-b">
                    <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">Product</th>
                    <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">Vendor</th>
                    <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                    <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">Total Value</th>
                    <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">Arrival Date</th>
                    {/* <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">Action</th> */}
                </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
                {filteredPurchaseOrders.map((po) => (
                    <tr key={po.id} className="hover:bg-gray-50">
                        <td className="p-3 text-sm text-gray-900">{po.productType?.name || 'N/A'}</td>
                        <td className="p-3 text-sm text-gray-500">{po.vendor?.vendorName || 'N/A'}</td>
                        <td className="p-3"><StatusBadge status={po.status} /></td>
                        <td className="p-3 text-sm font-medium text-gray-900">₹{po.totalValue.toFixed(2)}</td>
                        <td className="p-3 text-sm text-gray-500">{new Date(po.ArrivalDate).toLocaleDateString()}</td>
                        {/* <td className="p-3">
                            <button onClick={() => router.push(`/pages/purchase-order/view/${po.id}`)} className="text-blue-600 hover:underline text-sm">
                                View Details
                            </button>
                        </td> */}
                    </tr>
                ))}
            </tbody>
        </table>
    );

    const renderInvoiceTable = () => (
        <table className="w-full min-w-[800px]">
            <thead>
                <tr className="bg-gray-50 border-b">
                    <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">Invoice #</th>
                    <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">Vendor</th>
                    <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                    <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">Total Amount</th>
                    <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">Issue Date</th>
                    <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">Due Date</th>
                    {/* <th className="p-3 text-left text-xs font-medium text-gray-500 uppercase">Action</th> */}
                </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
                {filteredInvoices.map((invoice) => (
                    <tr key={invoice.id} className="hover:bg-gray-50">
                        <td className="p-3 text-sm font-medium text-blue-600">{invoice.invoiceNumber}</td>
                        <td className="p-3 text-sm text-gray-500">{invoice.vendor?.vendorName || 'N/A'}</td>
                        <td className="p-3"><StatusBadge status={invoice.status} /></td>
                        <td className="p-3 text-sm font-medium text-gray-900">₹{invoice.totalAmount.toFixed(2)}</td>
                        <td className="p-3 text-sm text-gray-500">{new Date(invoice.issueDate).toLocaleDateString()}</td>
                        <td className="p-3 text-sm text-gray-500">{new Date(invoice.dueDate).toLocaleDateString()}</td>
                        {/* <td className="p-3">
                            <button onClick={() => router.push(`/pages/invoices/view/${invoice.id}`)} className="text-blue-600 hover:underline text-sm">
                                View Details
                            </button>
                        </td> */}
                    </tr>
                ))}
            </tbody>
        </table>
    );

    const currentData = activeTab === 'purchaseOrder' ? filteredPurchaseOrders : filteredInvoices;

    return (
        <Dashboard>
            <div className="p-6">
                <div className="flex flex-col sm:flex-row justify-between sm:items-center mb-6 gap-4">
                    <div>
                        <h1 className="text-2xl font-bold">Order Management</h1>
                        <p className="text-gray-600">
                            View and manage all purchase orders and invoices.
                        </p>
                    </div>
                    <div>
                         <button onClick={() => router.push('/Product-Master/purchaseOrder/create')} className="px-4 py-2 bg-[#8dbb35] text-white rounded-md hover:bg-[#7ca531] transition duration-200 shadow-sm">
                           + Create Purchase Order
                         </button>
                    </div>
                </div>

                <div className="mb-4 bg-white p-4 rounded-lg shadow">
                    <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
                        <div className="flex border-b">
                            <button
                                onClick={() => setActiveTab('purchaseOrder')}
                                className={`flex items-center gap-2 py-2 px-4 text-sm font-medium ${activeTab === 'purchaseOrder' ? 'border-b-2 border-indigo-500 text-indigo-600' : 'text-gray-500 hover:text-gray-700'}`}
                            >
                                <FileText size={16} /> Purchase Orders ({purchaseOrders.length})
                            </button>
                            <button
                                onClick={() => setActiveTab('invoice')}
                                className={`flex items-center gap-2 py-2 px-4 text-sm font-medium ${activeTab === 'invoice' ? 'border-b-2 border-indigo-500 text-indigo-600' : 'text-gray-500 hover:text-gray-700'}`}
                            >
                                <Receipt size={16} /> Invoices ({invoices.length})
                            </button>
                        </div>

                        <div className="relative w-full sm:w-auto">
                             <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                             <input
                                 type="text"
                                 placeholder={`Search ${activeTab === 'purchaseOrder' ? 'POs' : 'Invoices'}...`}
                                 value={searchTerm}
                                 onChange={(e) => setSearchTerm(e.target.value)}
                                 className="pl-10 pr-4 py-2 border rounded-md w-full sm:w-64 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                             />
                        </div>
                    </div>
                </div>

                <div className="bg-white rounded-lg shadow overflow-x-auto">
                    {loading ? (
                        <div className="p-10 text-center text-gray-500">Loading data...</div>
                    ) : currentData.length === 0 ? (
                        <div className="p-10 text-center">
                            <h2 className="text-xl font-semibold text-gray-700">
                                No {activeTab === 'purchaseOrder' ? 'Purchase Orders' : 'Invoices'} Found
                                {searchTerm && ' matching your search.'}
                            </h2>
                            {!searchTerm && (
                                <p className="text-gray-500 mt-2">
                                    {activeTab === 'purchaseOrder' ? 'Create a new purchase order to get started.' : 'Invoices will appear here once they are created.'}
                                </p>
                            )}
                        </div>
                    ) : (
                        activeTab === 'purchaseOrder' ? renderPurchaseOrderTable() : renderInvoiceTable()
                    )}
                </div>
            </div>
        </Dashboard>
    );
};

export default OrderManagementPage;