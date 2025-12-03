"use client";
import React, { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip, Cell } from 'recharts'; // Added ResponsiveContainer, Tooltip, Cell
import Dashboard from './Dashboard'; // Adjust path
import Cookies from 'js-cookie';
import { getDashboardSummaryApi } from '@/app/api/LoginApi'; // Import the new helper
import { toast } from 'react-hot-toast';
import { PackageCheck, Truck, AlertTriangle, CalendarDays } from 'lucide-react'; // Example icons
import { useRouter } from 'next/navigation';

// Interface for the dashboard data state
interface DashboardData {
    availableVehiclesCount: number;
    materialAvailability: {
        buildableTwoWheelers: number;
        buildableThreeWheelers: number;
    };
    shortageItemsCount: number;
    monthlyProduction: { month: string; value: number }[];
}

const ShubhmarutiDashboard = () => {
    const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const router = useRouter();

    // Fetch data on mount
    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            setError(null);
            const token = Cookies.get('token');
            if (!token) {
                setError("Authentication token not found.");
                setLoading(false);
                toast.error("Authentication failed.");
                // Optionally redirect to login: router.push('/login');
                return;
            }

            try {
                const response = await getDashboardSummaryApi(token);
                if (response && response.success && response.summary) {
                    setDashboardData(response.summary);
                } else {
                    throw new Error(response?.message || "Failed to load dashboard data.");
                }
            } catch (err  ) {
                console.error("Dashboard fetch error:", err);
                // setError(err || "Could not load dashboard summary.");
                // toast.error(err || "Could not load dashboard summary.");
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []); // Empty dependency array runs once on mount

    // Chart colors (example - can customize)
    const chartColors = ['#8884d8', '#82ca9d', '#ffc658', '#ff7300', '#d0ed57', '#a4de6c', '#8dd1e1', '#83a6ed', '#8b4513', '#ff8042', '#00C49F', '#FFBB28'];

    return (
        <Dashboard>
            <div className="p-4 md:p-6 bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-white min-h-screen">
                <h1 className="text-center text-2xl md:text-3xl font-bold mb-8 md:mb-12">SHUBHMARUTI Dashboard</h1>
                <button onClick={() => router.push('/mrp')} className="px-4 py-4 mb-4 bg-[#9DC53E] text-black rounded hover:bg-[#8AB430] transition duration-200">
                    Material Requirements Planning
                </button>
                {/* Loading State */}
                {loading && (
                     <div className="text-center py-20">
                         <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
                         <p className="mt-4 text-gray-500">Loading Dashboard Data...</p>
                     </div>
                )}

                 {/* Error State */}
                 {error && !loading && (
                     <div className="text-center py-20 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30 rounded-lg p-6">
                         <AlertTriangle className="mx-auto h-12 w-12 text-red-500" />
                         <h2 className="mt-2 text-xl font-semibold text-red-700 dark:text-red-400">Error Loading Dashboard</h2>
                         <p className="mt-1 text-red-600 dark:text-red-300">{error}</p>
                         {/* Optionally add a retry button */}
                     </div>
                 )}

                {/* Dashboard Content - Show only if data loaded and no error */}
                {!loading && !error && dashboardData && (
                    <>
                        {/* KPI Cards Section */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6 mb-8 md:mb-12">
                            {/* Available Vehicles Card */}
                            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4 md:p-6 flex items-center space-x-4 transition hover:shadow-lg">
                                <div className="bg-green-100 dark:bg-green-900/50 p-3 rounded-full">
                                    <Truck className="h-6 w-6 text-green-600 dark:text-green-400" />
                                </div>
                                <div>
                                    <h2 className="text-sm font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Available Vehicles</h2>
                                    <p className="text-3xl font-bold text-gray-800 dark:text-white">{dashboardData.availableVehiclesCount ?? 'N/A'}</p>
                                </div>
                            </div>

                            {/* Material Available Card */}
                            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4 md:p-6 flex items-center space-x-4 transition hover:shadow-lg">
                                 <div className="bg-blue-100 dark:bg-blue-900/50 p-3 rounded-full">
                                     <PackageCheck className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                                 </div>
                                 <div>
                                     <h2 className="text-sm font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Materials Available For</h2>
                                     <div className="space-y-1 mt-1">
                                         <p className="text-lg font-semibold text-gray-800 dark:text-white">{dashboardData.materialAvailability?.buildableTwoWheelers ?? 'N/A'} <span className="text-xs font-normal text-gray-500">Two Wheelers</span></p>
                                         <p className="text-lg font-semibold text-gray-800 dark:text-white">{dashboardData.materialAvailability?.buildableThreeWheelers ?? 'N/A'} <span className="text-xs font-normal text-gray-500">Three Wheelers</span></p>
                                     </div>
                                 </div>
                            </div>

                            {/* Shortage Items Card */}
                            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4 md:p-6 flex items-center space-x-4 transition hover:shadow-lg">
                                 <div className="bg-red-100 dark:bg-red-900/50 p-3 rounded-full">
                                     <AlertTriangle className="h-6 w-6 text-red-600 dark:text-red-400" />
                                 </div>
                                 <div>
                                     <h2 className="text-sm font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Item Types Below Min Stock</h2>
                                     <p className="text-3xl font-bold text-gray-800 dark:text-white">{dashboardData.shortageItemsCount ?? 'N/A'}</p>
                                 </div>
                            </div>
                        </div>

                        {/* Chart Section */}
                        <div className="bg-white dark:bg-gray-800 p-4 md:p-6 rounded-lg shadow-md">
                             <h2 className="text-lg font-semibold mb-4 text-gray-700 dark:text-gray-300 flex items-center">
                                <CalendarDays className="h-5 w-5 mr-2 text-gray-500" />
                                Monthly Vehicle Production (This Year)
                             </h2>
                             {/* Responsive Container makes chart adapt */}
                            <div className="h-72 w-full"> {/* Set height, width will be 100% */}
                                {dashboardData.monthlyProduction && dashboardData.monthlyProduction.length > 0 ? (
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={dashboardData.monthlyProduction} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}> {/* Adjusted margins */}
                                            <CartesianGrid strokeDasharray="3 3" stroke="#4B5563" /> {/* Darker grid for contrast */}
                                            <XAxis dataKey="month" stroke="#9CA3AF" fontSize={12} tickLine={false} axisLine={false}/>
                                            <YAxis stroke="#9CA3AF" fontSize={12} tickLine={false} axisLine={false}/>
                                            <Tooltip
                                                cursor={{ fill: 'rgba(75, 85, 99, 0.1)' }} // Use gray-600 equivalent
                                                contentStyle={{ backgroundColor: 'rgba(17, 24, 39, 0.8)', border: '1px solid #374151', borderRadius: '0.5rem' }} // Dark background, gray-700 border
                                                labelStyle={{ color: '#D1D5DB' }} // Gray-300 label
                                                itemStyle={{ color: '#9CA3AF' }} // Gray-400 item text
                                            />
                                            <Bar dataKey="value" name="Vehicles Produced" barSize={25}>
                                                {dashboardData.monthlyProduction.map((entry, index) => (
                                                    <Cell key={`cell-${index}`} fill={chartColors[index % chartColors.length]} />
                                                ))}
                                            </Bar>
                                        </BarChart>
                                    </ResponsiveContainer>
                                ) : (
                                    <div className="flex items-center justify-center h-full text-gray-500">No production data available for this year.</div>
                                )}
                            </div>
                        </div>
                    </>
                )}
            </div>
        </Dashboard>
    );
};

export default ShubhmarutiDashboard;