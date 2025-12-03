// app/admin/dashboard/page.tsx (or your preferred path)
"use client";

import React, { useEffect, useState, useMemo, FormEvent, ChangeEvent } from 'react';
// import { useRouter } from 'next/navigation';
import Cookies from 'js-cookie';
import { toast } from 'react-hot-toast';
import Dashboard from '../dashboard/Dashboard'; // Adjust path to your Dashboard layout
import {  Home, Users, PlusCircle, KeyRound, Filter, X, AlertTriangle } from 'lucide-react'; // Icons
import { getAllWarehousesApi, getAllUsersApi, createUserApi, updateUserPasswordApi } from '../api/LoginApi'; // Adjust path

// Simplified interfaces for frontend use (adjust based on exact API response)
interface WarehouseData {
    id: string;
    name: string;
    location: string;
    // Add other fields if needed for display
}

interface UserData {
    id: string;
    userId: string; // This seems to be the username/login ID
    name: string;
    email?: string | null;
    contactNumber?: string | null;
    role: UserRole;
    // Add other fields if needed
}

// Define the UserRole enum matching your schema
enum UserRole {
    ADMIN = "ADMIN",
    WAREHOUSE_ADMIN = "WAREHOUSE_ADMIN",
    INWARDING = "INWARDING",
    STORE = "STORE",
    PRODUCTION = "PRODUCTION",
    PDI_LINE = "PDI_LINE",
    PRODUCT_MASTER = "product_Master", // Ensure exact match with backend enum value
    DEALER = "Dealer",
}

const AdminDashboard: React.FC = () => {
    // const router = useRouter();
    const [warehouses, setWarehouses] = useState<WarehouseData[]>([]);
    const [users, setUsers] = useState<UserData[]>([]);
    const [loadingWarehouses, setLoadingWarehouses] = useState<boolean>(true);
    const [loadingUsers, setLoadingUsers] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const [roleFilter, setRoleFilter] = useState<string>(''); // Store selected role filter

    // State for Modals
    const [isCreateUserModalOpen, setIsCreateUserModalOpen] = useState(false);
    const [isEditUserModalOpen, setIsEditUserModalOpen] = useState(false);
    const [selectedUserForEdit, setSelectedUserForEdit] = useState<UserData | null>(null);

    // State for Forms
    const [newUserFormData, setNewUserFormData] = useState({
        userId: '',
        name: '',
        email: '',
        contactNumber: '',
        password: '',
        role: UserRole.WAREHOUSE_ADMIN, // Default role
    });
    const [editUserPassword, setEditUserPassword] = useState('');

    const token = Cookies.get('token');

    // --- Data Fetching ---
    const fetchWarehouses = async () => {
        if (!token) {
             setError("Authentication token not found.");
             toast.error("Authentication failed.");
             setLoadingWarehouses(false);
             return;
         }
        setLoadingWarehouses(true);
        setError(null);
        try {
            const response = await getAllWarehousesApi(token);
            if (response && response.success) {
                setWarehouses(response.warehouses || []);
            } else {
                throw new Error(response?.message || "Failed to load warehouses.");
            }
        } catch (err) {
            console.error("Warehouse fetch error:", err);
            // setError(err, "Could not load warehouses.");
            toast.error( "Could not load warehouses.");
        } finally {
            setLoadingWarehouses(false);
        }
    };

    const fetchUsers = async (filterRole: string = '') => {
         if (!token) {
             if (!error) setError("Authentication token not found.");
             setLoadingUsers(false);
             return;
         }
        setLoadingUsers(true);
        if (!error) setError(null); // Clear previous error if any
        try {
            const response = await getAllUsersApi(token, filterRole || undefined);
            if (response && response.success) {
                setUsers(response.users || []);
            } else {
                throw new Error(response?.message || "Failed to load users.");
            }
        } catch (err) {
            console.error("User fetch error:", err);
            if (!error) { // Avoid overwriting warehouse error
                // setError(err.message || "Could not load users.");
                toast.error( "Could not load users.");
            }
        } finally {
            setLoadingUsers(false);
        }
    };

    useEffect(() => {
        fetchWarehouses();
        fetchUsers(); // Initial fetch
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        // Fetch users only when filter changes *after* initial load
        if (!loadingUsers && !loadingWarehouses) { // Prevent fetch during initial load cycle
            fetchUsers(roleFilter);
        }
         // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [roleFilter]);

    // --- Event Handlers ---
    // const handleWarehouseClick = (warehouseId: string) => {
    //     router.push(`/admin/warehouse/${warehouseId}`);
    // };

    const handleCreateUserInputChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setNewUserFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleCreateUserSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (!token) return toast.error("Authentication token missing.");
        if (!newUserFormData.userId || !newUserFormData.name || !newUserFormData.password) {
            return toast.error("User ID, Name, and Password are required.");
        }

        const toastId = toast.loading("Creating user...");
        try {
            const response = await createUserApi(token, newUserFormData);
            if (response && response.success) {
                toast.success("User created successfully!", { id: toastId });
                setIsCreateUserModalOpen(false);
                setNewUserFormData({ // Reset form
                     userId: '', name: '', email: '', contactNumber: '', password: '', role: UserRole.WAREHOUSE_ADMIN
                 });
                fetchUsers(roleFilter); // Refresh list
            } else {
                throw new Error(response?.message || "Failed to create user.");
            }
        } catch (err) {
            console.error("Create user error:", err);
            toast.error( "Could not create user.", { id: toastId });
        }
    };

    const handleOpenEditModal = (user: UserData) => {
        setSelectedUserForEdit(user);
        setEditUserPassword(''); // Clear password field
        setIsEditUserModalOpen(true);
    };

    const handleEditPasswordSubmit = async (e: FormEvent) => {
        e.preventDefault();
         if (!token || !selectedUserForEdit) return toast.error("Cannot update password.");
        if (!editUserPassword) return toast.error("Please enter a new password.");

        const toastId = toast.loading(`Updating password for ${selectedUserForEdit.userId}...`);
        try {
            const response = await updateUserPasswordApi(token, selectedUserForEdit.id, editUserPassword);
            if (response && response.success) {
                toast.success("Password updated successfully!", { id: toastId });
                setIsEditUserModalOpen(false);
                setSelectedUserForEdit(null);
                 setEditUserPassword('');
            } else {
                throw new Error(response?.message || "Failed to update password.");
            }
        } catch (err) {
            // console.error("Update password error:", err);
            toast.error("Could not update password.", { id: toastId });
        }
    };

    const handleFilterChange = (e: ChangeEvent<HTMLSelectElement>) => {
        setRoleFilter(e.target.value);
    };

    // Memoize user roles for the Select dropdown
    const userRoles = useMemo(() => Object.values(UserRole), []);

    // --- Rendering ---
    return (
        <Dashboard>
            <div className="p-4 md:p-6 space-y-6 md:space-y-8 bg-gray-50 dark:bg-gray-900 min-h-screen">
                <h1 className="text-2xl md:text-3xl font-bold text-center text-gray-800 dark:text-white">
                    Admin Dashboard
                </h1>

                {/* Error Display */}
                 {error && !loadingWarehouses && !loadingUsers && (
                     <div className="border border-red-300 dark:border-red-700 bg-red-50 dark:bg-red-900/30 p-4 rounded-lg shadow-sm">
                         <h3 className="text-lg font-semibold text-red-700 dark:text-red-400 flex items-center mb-2">
                             <AlertTriangle className="h-5 w-5 mr-2 flex-shrink-0" /> Error Loading Data
                         </h3>
                         <p className="text-red-600 dark:text-red-300">{error}</p>
                     </div>
                 )}

                {/* Warehouse Section */}
                <div className="bg-white dark:bg-gray-800 shadow-md rounded-lg overflow-hidden">
                    <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                        <h2 className="text-xl font-semibold text-gray-700 dark:text-gray-200 flex items-center">
                            <Home className="h-5 w-5 mr-2" />
                            Manage Warehouses
                        </h2>
                    </div>
                    <div className="p-4">
                        {loadingWarehouses ? (
                            <p className="text-center text-gray-500 dark:text-gray-400 py-4">Loading warehouses...</p>
                        ) : warehouses.length > 0 ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                {warehouses.map((wh) => (
                                    <button
                                        key={wh.id}
                                        // onClick={() => handleWarehouseClick(wh.id)}
                                        className="w-full text-left p-4 border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50 transition duration-150 ease-in-out"
                                    >
                                        <span className="block font-semibold text-base text-gray-800 dark:text-gray-100">{wh.name}</span>
                                        <span className="block text-sm text-gray-500 dark:text-gray-400">{wh.location}</span>
                                    </button>
                                ))}
                            </div>
                        ) : (
                           !error && <p className="text-center text-gray-500 dark:text-gray-400 py-4">No warehouses found.</p>
                        )}
                    </div>
                </div>

                {/* User Management Section */}
                <div className="bg-white dark:bg-gray-800 shadow-md rounded-lg overflow-hidden">
                    <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between flex-wrap gap-4">
                        <h2 className="text-xl font-semibold text-gray-700 dark:text-gray-200 flex items-center">
                            <Users className="h-5 w-5 mr-2" />
                            Manage Users
                        </h2>
                        {/* Create User Button */}
                        <button
                            onClick={() => setIsCreateUserModalOpen(true)}
                            className="inline-flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 dark:focus:ring-offset-gray-800"
                        >
                            <PlusCircle className="h-4 w-4 mr-2" /> Create User
                        </button>
                    </div>

                     {/* Filter Controls */}
                     <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                        <label htmlFor="roleFilter" className="flex items-center space-x-2 text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            <Filter className="h-4 w-4 text-gray-500 dark:text-gray-400" />
                            <span>Filter by Role:</span>
                        </label>
                         <div className="flex items-center space-x-2">
                             <select
                                 id="roleFilter"
                                 value={roleFilter}
                                 onChange={handleFilterChange}
                                 className="block w-full sm:w-60 border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-sm"
                             >
                                 <option value="">All Roles</option>
                                 {userRoles.map(role => (
                                     <option key={role} value={role}>
                                         {role.replace("_", " ")} {/* Nicer display */}
                                     </option>
                                 ))}
                             </select>
                             {roleFilter && (
                                 <button
                                     onClick={() => setRoleFilter('')}
                                     className="px-3 py-2 text-sm text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-600 rounded-md"
                                     title="Clear Filter"
                                >
                                     <X className="h-4 w-4" />
                                </button>
                             )}
                         </div>
                     </div>

                    <div className="p-0 md:p-4 overflow-x-auto">
                        {loadingUsers ? (
                            <p className="text-center text-gray-500 dark:text-gray-400 py-8">Loading users...</p>
                        ) : (
                            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                                <thead className="bg-gray-50 dark:bg-gray-700">
                                    <tr>
                                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">User ID</th>
                                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Name</th>
                                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Contact</th>
                                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Role</th>
                                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                                    {users.length > 0 ? (
                                        users.map((user) => (
                                            <tr key={user.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-gray-100">{user.userId}</td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-300">{user.name}</td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-300">{user.email || user.contactNumber || 'N/A'}</td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-300">{user.role.replace("_", " ")}</td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                                                    <button
                                                        onClick={() => handleOpenEditModal(user)}
                                                        title="Edit User / Reset Password"
                                                        className="p-1 text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 focus:outline-none"
                                                    >
                                                        <KeyRound className="h-5 w-5" />
                                                    </button>
                                                    {/* Add other action buttons here if needed */}
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan={5} className="px-6 py-12 text-center text-sm text-gray-500 dark:text-gray-400">
                                                No users found{roleFilter ? ` with role ${roleFilter.replace("_", " ")}` : ''}.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        )}
                    </div>
                </div>
            </div>

             {/* --- Modals --- */}

            {/* Create User Modal */}
            {isCreateUserModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm">
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 w-full max-w-md m-4 relative">
                        <button
                            onClick={() => setIsCreateUserModalOpen(false)}
                            className="absolute top-3 right-3 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                        >
                            <X className="h-5 w-5" />
                        </button>
                        <h3 className="text-lg font-medium leading-6 text-gray-900 dark:text-white mb-4">Create New User</h3>
                        <form onSubmit={handleCreateUserSubmit} className="space-y-4">
                            <div>
                                <label htmlFor="create-userId" className="block text-sm font-medium text-gray-700 dark:text-gray-300">User ID (Login)</label>
                                <input
                                    type="text"
                                    name="userId"
                                    id="create-userId"
                                    required
                                    value={newUserFormData.userId}
                                    onChange={handleCreateUserInputChange}
                                    className="mt-1 block w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                                />
                            </div>
                             <div>
                                <label htmlFor="create-name" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Name</label>
                                <input
                                    type="text"
                                    name="name"
                                    id="create-name"
                                    required
                                    value={newUserFormData.name}
                                    onChange={handleCreateUserInputChange}
                                    className="mt-1 block w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                                />
                            </div>
                            <div>
                                <label htmlFor="create-email" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Email (Optional)</label>
                                <input
                                    type="email"
                                    name="email"
                                    id="create-email"
                                    value={newUserFormData.email}
                                    onChange={handleCreateUserInputChange}
                                    className="mt-1 block w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                                />
                            </div>
                             <div>
                                <label htmlFor="create-contactNumber" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Contact No (Optional)</label>
                                <input
                                    type="text"
                                    name="contactNumber"
                                    id="create-contactNumber"
                                    value={newUserFormData.contactNumber}
                                    onChange={handleCreateUserInputChange}
                                    className="mt-1 block w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                                />
                            </div>
                            <div>
                                <label htmlFor="create-password" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Password</label>
                                <input
                                    type="password"
                                    name="password"
                                    id="create-password"
                                    required
                                    value={newUserFormData.password}
                                    onChange={handleCreateUserInputChange}
                                    className="mt-1 block w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                                />
                            </div>
                             <div>
                                <label htmlFor="create-role" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Role</label>
                                 <select
                                     id="create-role"
                                     name="role"
                                     value={newUserFormData.role}
                                     onChange={handleCreateUserInputChange}
                                     className="mt-1 block w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                                 >
                                     {userRoles.map(role => (
                                        <option key={role} value={role}>
                                             {role.replace("_", " ")}
                                         </option>
                                     ))}
                                 </select>
                            </div>
                            <div className="flex justify-end space-x-3 mt-6">
                                <button
                                    type="button"
                                    onClick={() => setIsCreateUserModalOpen(false)}
                                    className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 dark:focus:ring-offset-gray-800"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 dark:focus:ring-offset-gray-800"
                                >
                                    Create User
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

             {/* Edit User / Reset Password Modal */}
            {isEditUserModalOpen && selectedUserForEdit && (
                 <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm">
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 w-full max-w-md m-4 relative">
                        <button
                             onClick={() => { setIsEditUserModalOpen(false); setSelectedUserForEdit(null); }}
                            className="absolute top-3 right-3 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                        >
                            <X className="h-5 w-5" />
                        </button>
                        <h3 className="text-lg font-medium leading-6 text-gray-900 dark:text-white mb-1">Edit User: {selectedUserForEdit.name}</h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">User ID: {selectedUserForEdit.userId}</p>
                        <form onSubmit={handleEditPasswordSubmit} className="space-y-4">
                             <div>
                                <label htmlFor="edit-password" className="block text-sm font-medium text-gray-700 dark:text-gray-300">New Password</label>
                                <input
                                     type="password"
                                     name="password"
                                     id="edit-password"
                                     placeholder="Enter new password to reset"
                                     value={editUserPassword}
                                     onChange={(e) => setEditUserPassword(e.target.value)}
                                     className="mt-1 block w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                                 />
                            </div>
                             {/* Add other fields here for editing if needed (e.g., role) */}
                             <div className="flex justify-end space-x-3 mt-6">
                                 <button
                                     type="button"
                                     onClick={() => { setIsEditUserModalOpen(false); setSelectedUserForEdit(null); }}
                                     className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 dark:focus:ring-offset-gray-800"
                                 >
                                     Cancel
                                 </button>
                                 <button
                                     type="submit"
                                     className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 dark:focus:ring-offset-gray-800"
                                 >
                                     Update Password
                                 </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

        </Dashboard>
    );
};

export default AdminDashboard;