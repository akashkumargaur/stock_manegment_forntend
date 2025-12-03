// src/app/pdi-line/page.tsx (or your chosen path)

"use client";
import React, { useEffect, useState, useCallback, useMemo } from 'react';
import Dashboard from '@/app/dashboard/Dashboard';
import Cookies from 'js-cookie';
// import { useRouter } from 'next/navigation';
// Assume API helpers are correctly imported:
import {
    getProductsByStatusApi,
    getAllVehicle, // For listing Vehicle Types
    getVehicletypeinfo, // For getting BOM for NEW assembly display
    assembleVehicleApi, // For starting NEW assembly (partial or full)
    getAwaitingPartsVehiclesApi, // For listing vehicles needing parts
    checkPartAvailabilityApi, // For checking where missing parts are
    addPartsToVehicleApi, // For adding parts to awaiting vehicle
    getVehicleDetailsWithPartsApi // For getting details + BOM + consumed of awaiting vehicle
} from '@/app/api/LoginApi'; // Adjust path
import ConfirmationPopup from '@/components/ConfirmationPopup';
import { toast } from 'react-hot-toast';
import { AlertTriangle, CheckCircle, RefreshCw, PackageSearch } from 'lucide-react';

// --- Interfaces ---

interface VehicleBOMPartDetail {
    id: string; // VehicleTypePart record ID
    productTypeId: string;
    quantityNeeded: number;
    productType: { // Nested ProductType info
        id: string;
        name: string;
        productcode: string;
    } | null; // productType relation might be null if data is inconsistent
}

interface VehicleConsumedPartDetail {
    id: string; // ConsumedPart record ID
    productId: string; // Product Instance ID consumed
    assemblyDate: string; // Or Date if you parse it
    product: { // The specific Product instance consumed
        productTypeId: string | null; // The Type ID of the consumed instance
    } | null; // product relation might be null
}

interface DetailedBOMItem {
    productTypeId: string;
    productTypeName: string;
    productTypeCode: string;
    quantityRequired: number;
}

// Structure of items fetched for the PDI Line (status = PDI_LINE)
interface ProductItem {
    id: string; // Product instance ID
    createdAt: string;
    productTypeId: string | null;
    pruchaseOrderId: string; // PO Line Item ID
    serialNumber: string | null;
    quantity: number; // Should always be 1
    status: string;
    // Include nested ProductType for display
    productType: {
        id: string;
        name: string;
        productcode: string;
    } | null;
    // Include other fields if needed by the UI table
    // pruchaseOrder?: { vendor?: { vendorName?: string } }; // Example
}

// Structure for the Vehicle Type dropdown
interface VehicleTypeListItem {
    id: string;
    name: string;
    model: string; // Keep model if distinct from name
    partsCount: number; // Total parts in its BOM
}

// Structure for BOM items fetched via getVehicletypeinfo (for NEW assembly display)
interface NewAssemblyBOMItem {
    id: string; // productTypeId
    name: string;
    productCode?: string;
    quantity: number; // required quantity
}

// Structure for vehicles listed in the "Awaiting Parts" section
interface AwaitingVehicle {
    id: string; // Vehicle instance ID
    chassisNumber: string;
    status: string; // Should be AWAITING_PARTS
    createdAt: string;
    vehicleTypeId: string; // Need this to fetch details
    vehicleType: { // Basic info for display
        name: string;
        model: string;
    } | null;
    _count?: { consumedParts: number }; // Optional count of consumed parts
}

// Structure for the full details of a selected awaiting vehicle
interface DetailedAwaitingVehicleData {
    id: string;
    chassisNumber: string;
    status: string;
    vehicleTypeId: string;
    consumedParts: { // List of parts ALREADY consumed by this vehicle
        id: string; // ConsumedPart record ID
        productId: string; // Product Instance ID consumed
        product: {
            productTypeId: string | null; // Type ID of consumed part
        } | null;
    }[];
    vehicleType: { // BOM definition for this vehicle's type
        id: string;
        name: string;
        requiredParts: {
            id: string; // VehicleTypePart ID
            productTypeId: string;
            quantityNeeded: number;
            productType: { // Details of the required product type
                id: string;
                name: string;
                productcode: string;
            } | null;
        }[];
    } | null;
    // Include other vehicle fields if needed
}

// Structure for checking availability results
interface PartAvailability {
    name?: string;
    code?: string;
    available: number; // Total available count across specified statuses
    locations: { [status: string]: number }; // Count per status
}

// For calculating consumed counts from detailed vehicle data
interface ConsumedCountsMap {
    [productTypeId: string]: number;
}


// --- Enum Definition (Locally) ---
const Status = { INWARDING: "INWARDING", Pre_QUALITY_CONTROL: "Pre_QUALITY_CONTROL", STORE: "STORE", PRODUCTION: "PRODUCTION", PDI_LINE: "PDI_LINE", COMPLETED: "COMPLETED", Post_QUALITY_CONTROL: "Post_QUALITY_CONTROL", REJECTED: "REJECTED", AWAITING_PARTS: "AWAITING_PARTS", PDI_COMPLETED: "PDI_COMPLETED" } as const; // Added potentially missing statuses
type StatusType = typeof Status[keyof typeof Status];
const CURRENT_PAGE_STATUS: StatusType = Status.PDI_LINE;
// const AWAITING_VEHICLE_STATUS: StatusType = Status.AWAITING_PARTS;
// Statuses where parts are considered available to be pulled *from* for assembly
// const AVAILABLE_PART_STATUSES: StatusType[] = [Status.STORE, Status.Pre_QUALITY_CONTROL]; // Adjust as needed


// --- Component Definition ---
const PDILinePage: React.FC = () => {
    // const router = useRouter();

    // === STATE VARIABLES ===

    // --- PDI Line Parts ---
    const [pdiItems, setPdiItems] = useState<ProductItem[] | null>(null);
    const [loadingPDI, setLoadingPDI] = useState<boolean>(true);
    const [totalPDIItems, setTotalPDIItems] = useState<number>(0);
    const [selectedPdiParts, setSelectedPdiParts] = useState<string[]>([]); // IDs of Product records selected from table

    // --- New Assembly Configuration ---
    const [availableVehicleTypes, setAvailableVehicleTypes] = useState<VehicleTypeListItem[]>([]);
    const [selectedVehicleTypeId, setSelectedVehicleTypeId] = useState<string>(''); // For NEW assembly
    const [newAssemblyBOM, setNewAssemblyBOM] = useState<NewAssemblyBOMItem[]>([]); // BOM display for NEW assembly
    const [loadingTypes, setLoadingTypes] = useState<boolean>(true);
    const [loadingNewAssemblyBOM, setLoadingNewAssemblyBOM] = useState<boolean>(false);
    const [chassisNumber, setChassisNumber] = useState<string>('');
    const [engineNumber, setEngineNumber] = useState<string>('');
    const [assemblyNotes, setAssemblyNotes] = useState<string>('');

    // --- Awaiting Parts Vehicles ---
    const [awaitingVehicles, setAwaitingVehicles] = useState<AwaitingVehicle[]>([]);
    const [loadingAwaiting, setLoadingAwaiting] = useState<boolean>(true);
    const [selectedAwaitingVehicle, setSelectedAwaitingVehicle] = useState<DetailedAwaitingVehicleData | null>(null); // Store full details of selected awaiting vehicle
    const [loadingVehicleDetails, setLoadingVehicleDetails] = useState<boolean>(false);
    const [availabilityForMissing, setAvailabilityForMissing] = useState<{ [typeId: string]: PartAvailability }>({}); // Availability check results

    // --- UI Control State ---
    const [isAssembleDialogOpen, setIsAssembleDialogOpen] = useState<boolean>(false);
    const [isAddPartsDialogOpen, setIsAddPartsDialogOpen] = useState<boolean>(false);
    const [isAssembling, setIsAssembling] = useState<boolean>(false); // Loading state for NEW assembly
    const [isAddingParts, setIsAddingParts] = useState<boolean>(false); // Loading state for ADDING parts


    // === FETCH FUNCTIONS (using useCallback) ===

    const fetchPDILineItems = useCallback(async (showToast = false) => {
        console.log("Fetching PDI items...");
        setLoadingPDI(true);
        const token = Cookies.get('token');
        if (!token) { toast.error("Auth token missing."); setLoadingPDI(false); return; }
        try {
            const response = await getProductsByStatusApi(CURRENT_PAGE_STATUS, token);
            if (response && response.success && Array.isArray(response.products)) {
                setPdiItems(response.products);
                setTotalPDIItems(response.count ?? response.products.length);
                if (showToast) toast.success("Refreshed PDI parts list.");
            } else {
                if (showToast) toast.error(response?.message || 'Failed to refresh PDI Line items.');
                setPdiItems([]); setTotalPDIItems(0);
            }
        } catch (error) {
            if (showToast) toast.error('Error refreshing PDI items.');
            console.error("fetchPDILineItems Error:", error);
            setPdiItems([]); setTotalPDIItems(0);
        } finally {
            setLoadingPDI(false);
        }
    }, []); // Dependencies: Add pagination state vars if used (e.g., [page, limit])

    const fetchAvailableVehicleTypes = useCallback(async () => {
        console.log("Fetching vehicle types...");
        setLoadingTypes(true);
        const token = Cookies.get('token');
        if (!token) { toast.error("Auth token missing."); setLoadingTypes(false); return; }
        try {
            const response = await getAllVehicle(token); // Uses renamed helper
            if (response && response.success && Array.isArray(response.vehicleTypes)) {
                setAvailableVehicleTypes(response.vehicleTypes);
            } else {
                toast.error(response?.message || 'Failed to load vehicle types.');
                setAvailableVehicleTypes([]);
            }
        } catch (error) {
            toast.error('Error fetching vehicle types.');
            console.error("fetchAvailableVehicleTypes Error:", error);
            setAvailableVehicleTypes([]);
        } finally {
            setLoadingTypes(false);
        }
    }, []);

    const fetchAwaitingVehicles = useCallback(async (showToast = false) => {
        console.log("Fetching awaiting vehicles...");
        setLoadingAwaiting(true);
        const token = Cookies.get('token');
        if (!token) { toast.error("Auth token missing."); setLoadingAwaiting(false); return; }
        try {
            const response = await getAwaitingPartsVehiclesApi(token);
            if (response && response.success && Array.isArray(response.vehicles)) {
                setAwaitingVehicles(response.vehicles);
                if (showToast) toast.success("Refreshed awaiting vehicles list.");
            } else {
                if (showToast) toast.error(response?.message || 'Failed to load awaiting vehicles.');
                setAwaitingVehicles([]);
            }
        } catch (error) {
            if (showToast) toast.error( 'Error fetching awaiting vehicles.');
            console.error("fetchAwaitingVehicles Error:", error);
            setAwaitingVehicles([]);
        } finally {
            setLoadingAwaiting(false);
        }
    }, []);

    // --- Initial Data Fetch ---
    useEffect(() => {
        fetchPDILineItems();
        fetchAvailableVehicleTypes();
        fetchAwaitingVehicles();
    }, [fetchPDILineItems, fetchAvailableVehicleTypes, fetchAwaitingVehicles]);


    // === EVENT HANDLERS ===

    // --- Fetch BOM for NEW assembly type selection ---
    const handleVehicleTypeChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
        const typeId = e.target.value;
        setSelectedVehicleTypeId(typeId);
        setNewAssemblyBOM([]); // Clear BOM for new assembly display
        setSelectedAwaitingVehicle(null); // Clear awaiting vehicle focus
        setAvailabilityForMissing({});

        if (typeId) {
            setLoadingNewAssemblyBOM(true);
            const token = Cookies.get('token');
            if (!token) { toast.error("Auth token missing."); setLoadingNewAssemblyBOM(false); return; }
            try {
                // Use getVehicletypeinfo to get BOM for display purposes
                const response = await getVehicletypeinfo(typeId, token);
                if (response && response.success && Array.isArray(response.vehicleType?.items)) {
                    setNewAssemblyBOM(response.vehicleType.items);
                } else {
                    toast.error(response?.message || 'Failed to load BOM for selected type.');
                    setNewAssemblyBOM([]);
                }
            } catch (error) {
                toast.error('Error fetching BOM for selected type.');
                setNewAssemblyBOM([]);
            } finally {
                setLoadingNewAssemblyBOM(false);
            }
        } else {
             setLoadingNewAssemblyBOM(false); // Stop loading if no type selected
        }
     };

    // --- Select/Deselect Awaiting Vehicle & Fetch Details/Availability ---
    const handleSelectAwaitingVehicle = (vehicle: AwaitingVehicle | null) => {
        const newSelectedId = vehicle ? vehicle.id : null;
        if (newSelectedId === selectedAwaitingVehicle?.id) {
            setSelectedAwaitingVehicle(null); // Deselect
            setAvailabilityForMissing({});
        } else if (vehicle) {
            setSelectedVehicleTypeId(''); // Clear new assembly focus
            setNewAssemblyBOM([]);
            setSelectedAwaitingVehicle(null); // Clear previous details first
            fetchAndProcessVehicleDetails(vehicle.id); // Fetch full details for the new selection
        } else {
            setSelectedAwaitingVehicle(null); // Clear selection explicitly
            setAvailabilityForMissing({});
        }
    };

    // --- Helper to Fetch Full Details for an Awaiting Vehicle ---
    const fetchAndProcessVehicleDetails = async (vehicleId: string) => {
        console.log(`Fetching details for awaiting vehicle: ${vehicleId}`);
        setLoadingVehicleDetails(true);
        setAvailabilityForMissing({});
        const token = Cookies.get('token');
        if (!token) { toast.error("Auth token missing."); setLoadingVehicleDetails(false); return; }

        try {
            const detailsResponse = await getVehicleDetailsWithPartsApi(vehicleId, token);
            if (!detailsResponse.success || !detailsResponse.vehicle) {
                throw new Error(detailsResponse.message || "Failed to fetch vehicle details.");
            }
            const vehicleData = detailsResponse.vehicle;
            setSelectedAwaitingVehicle(vehicleData); // Store full details

            const bomParts = vehicleData.vehicleType?.requiredParts;
            if (!bomParts || bomParts.length === 0) {
                 toast.error(`No BOM defined for vehicle type ${vehicleData.vehicleTypeId}. Cannot check missing parts.`);
                 setLoadingVehicleDetails(false);
                 return; // Exit early if no BOM
            }

            // Calculate consumed counts from the fetched details
            const currentConsumedCounts: ConsumedCountsMap = {};
            vehicleData.consumedParts?.forEach((cp: VehicleConsumedPartDetail) => {
                if (cp.product?.productTypeId) {
                    currentConsumedCounts[cp.product.productTypeId] = (currentConsumedCounts[cp.product.productTypeId] || 0) + 1;
                }
            });

            // Calculate missing parts
            const calculatedMissingTypeIds: string[] = [];
            bomParts.forEach((bomPart: VehicleBOMPartDetail) => {
                if (bomPart.productTypeId) {
                    const consumed = currentConsumedCounts[bomPart.productTypeId] || 0;
                    if (consumed < bomPart.quantityNeeded) {
                        calculatedMissingTypeIds.push(bomPart.productTypeId);
                    }
                }
            });

            // Check availability IF parts are actually missing
            if (calculatedMissingTypeIds.length > 0) {
                console.log("Checking availability for missing types:", calculatedMissingTypeIds);
                const availabilityResponse = await checkPartAvailabilityApi(calculatedMissingTypeIds, token);
                if (availabilityResponse && availabilityResponse.success) {
                    setAvailabilityForMissing(availabilityResponse.availability);
                } else { toast.error("Could not check part availability for missing items."); }
            } else {
                console.log(`Vehicle ${vehicleData.chassisNumber} has all BOM parts according to consumed data.`);
                // toast.info(`Vehicle ${vehicleData.chassisNumber} appears to have all required parts.`);
            }
        } catch (error) {
            toast.error(`Error loading vehicle details: `);
            setSelectedAwaitingVehicle(null); // Clear selection on error
        } finally {
            setLoadingVehicleDetails(false);
        }
    };

    // --- Select/Deselect PDI Part Handler ---
    const handleSelectPdiPart = (id: string) => {
         setSelectedPdiParts(prev => prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]);
    };

    // --- Trigger Confirmation Dialogs ---
    const handleTriggerAssembleAction = () => {
         if (!selectedVehicleTypeId || !chassisNumber.trim()) { toast.error("Please choose a vehicle type and enter a chassis number."); return; }
         // Allow assembly even with 0 parts selected, backend handles AWAITING_PARTS status
         // if (selectedPdiParts.length === 0) { toast.info("No parts selected. Vehicle will be 'Awaiting Parts'."); }
         setSelectedAwaitingVehicle(null); // Ensure mode is new assembly
         setIsAssembleDialogOpen(true);
    };

    const handleTriggerAddPartsAction = () => {
         if (!selectedAwaitingVehicle || selectedPdiParts.length === 0) { toast.error("Please select an awaiting vehicle and the PDI parts to add."); return; }
         setIsAddPartsDialogOpen(true);
    };


    // --- Confirm Actions (API Calls) ---
    const confirmAssembly = async () => { // Assemble NEW vehicle
        if (!selectedVehicleTypeId || !chassisNumber.trim()) return;
        setIsAssembleDialogOpen(false); setIsAssembling(true);
        const token = Cookies.get('token');
        if (!token) { toast.error("Auth error."); setIsAssembling(false); return; }

        const payload = {
            productIds: selectedPdiParts, // Send currently selected PDI parts
            vehicleTypeId: selectedVehicleTypeId,
            chassisNumber: chassisNumber.trim(),
            engineNumber: engineNumber.trim() || null,
            notes: assemblyNotes.trim() || null,
        };

        try {
             const response = await assembleVehicleApi(payload, token);
             if (!response || !response.success) {
                return toast.error(response.message || `Vehicle assembly error`);
             }
             toast.success(response.message || `Vehicle assembly processed!`);

             // Reset form and refresh lists
             setSelectedPdiParts([]);
             setSelectedVehicleTypeId('');
             setNewAssemblyBOM([]);
             setChassisNumber('');
             setEngineNumber('');
             setAssemblyNotes('');
             await fetchPDILineItems();
             await fetchAwaitingVehicles();
         } catch (error) { toast.error(`Assembly Failed:  'Unknown error.'}`); }
         finally { setIsAssembling(false); }
    };

    const confirmAddParts = async () => { // Add parts to EXISTING awaiting vehicle
        if (!selectedAwaitingVehicle || selectedPdiParts.length === 0) return;
        setIsAddPartsDialogOpen(false); setIsAddingParts(true);
        const token = Cookies.get('token');
        if (!token) { toast.error("Auth error."); setIsAddingParts(false); return; }

        const payload = {
            vehicleId: selectedAwaitingVehicle.id, // ID of the vehicle to add to
            productIdsToAdd: selectedPdiParts, // Selected PDI parts to add
        };

        try {
            const response = await addPartsToVehicleApi(payload, token);
            if (!response || !response.success) throw new Error(response?.message || 'Failed.');
            toast.success(response.message || 'Parts added successfully!');

            // Reset selections and refresh lists
            setSelectedPdiParts([]);
            setSelectedAwaitingVehicle(null); // Deselect the vehicle
            setAvailabilityForMissing({});
            await fetchPDILineItems();
            await fetchAwaitingVehicles();
        } catch (error) { toast.error(`${error}`); }
        finally { setIsAddingParts(false); }
    };


    // === DERIVED VALUES (for UI display) ===

    // --- Calculate Consumed Counts for Selected PDI Parts --- (Used for BOM Comparison display if needed)
    // const consumedCountsForSelection = useMemo(() => {
    //     const counts: ConsumedCountsMap = {};
    //     if (!pdiItems) return counts;
    //     selectedPdiParts.forEach(selectedId => {
    //         const item = pdiItems.find(p => p.id === selectedId);
    //         if (item?.productTypeId) { counts[item.productTypeId] = (counts[item.productTypeId] || 0) + 1; }
    //     });
    //     return counts;
    // }, [selectedPdiParts, pdiItems]);

    // --- Get BOM from the fully loaded selected awaiting vehicle details ---
    const bomForSelectedAwaitingVehicle: DetailedBOMItem[] = useMemo(() => {
        if (!selectedAwaitingVehicle?.vehicleType?.requiredParts) return [];
        return selectedAwaitingVehicle.vehicleType.requiredParts.map(part => ({
            productTypeId: part.productTypeId,
            productTypeName: part.productType?.name ?? 'Unknown',
            productTypeCode: part.productType?.productcode ?? 'N/A',
            quantityRequired: part.quantityNeeded
        }));
    }, [selectedAwaitingVehicle]);

    // --- Calculate consumed counts from the fully loaded selected awaiting vehicle details ---
    const consumedCountsForSelectedVehicle: ConsumedCountsMap = useMemo(() => {
        const counts: ConsumedCountsMap = {};
        selectedAwaitingVehicle?.consumedParts?.forEach(cp => {
            if (cp.product?.productTypeId) {
                counts[cp.product.productTypeId] = (counts[cp.product.productTypeId] || 0) + 1;
            }
        });
        return counts;
    }, [selectedAwaitingVehicle]);

    // --- Calculate missing parts based on derived BOM and Consumed ---
    //  const missingPartsCalculated: { typeId: string, name?: string, code?: string, needed: number }[] = useMemo(() => {
    //     const missing: { typeId: string, name?: string, code?: string, needed: number }[] = [];
    //      if (!selectedAwaitingVehicle) return missing; // Only calculate if vehicle details loaded

    //     bomForSelectedAwaitingVehicle.forEach(bomItem => {
    //          const consumed = consumedCountsForSelectedVehicle[bomItem.productTypeId] || 0;
    //          const needed = bomItem.quantityRequired - consumed;
    //          if (needed > 0) {
    //              missing.push({
    //                  typeId: bomItem.productTypeId,
    //                  name: bomItem.productTypeName,
    //                  code: bomItem.productTypeCode,
    //                  needed: needed
    //              });
    //          }
    //      });
    //      return missing;
    //  }, [bomForSelectedAwaitingVehicle, consumedCountsForSelectedVehicle, selectedAwaitingVehicle]);


    // --- Overall Loading State ---
    // const loading = loadingPDI || loadingTypes || loadingAwaiting;


    // === JSX ===
    // The return statement with the full JSX structure goes here
    // Use the state variables (pdiItems, availableVehicleTypes, awaitingVehicles, selected*, loading*, etc.)
    // Use the derived values (bomForSelectedAwaitingVehicle, consumedCountsForSelectedVehicle, missingPartsCalculated, consumedCountsForSelection)
    // Use the event handlers (handleVehicleTypeChange, handleSelectAwaitingVehicle, handleSelectPdiPart, handleTrigger*, confirm*)
    return (
        <Dashboard>
            <div className="p-4 md:p-6 max-w-full mx-auto"> {/* Use max-width full for wider view */}
                <h1 className="text-2xl font-bold mb-6 text-center md:text-left">PDI Assembly & Part Addition</h1>
    
                {/* --- Top Section: Configure Assembly Actions --- */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
    
                    {/* === Section 1: Start New Vehicle Assembly === */}
                    <div className={`bg-white rounded-lg shadow-md p-4 transition-opacity duration-300 ${selectedAwaitingVehicle ? 'opacity-60 pointer-events-none' : 'opacity-100'}`}> {/* Disable visually if awaiting selected */}
                        <h2 className="text-lg font-semibold mb-4 border-b border-gray-200 pb-2 text-gray-700">Start New Vehicle Assembly</h2>
                        <div className={`space-y-3 ${selectedAwaitingVehicle ? 'pointer-events-none' : ''}`}> {/* Disable interactions */}
                            {/* Vehicle Type Select */}
                            <div>
                                 <label htmlFor="vehicleTypeSelect" className="block text-sm font-medium text-gray-700 mb-1">Vehicle Type *</label>
                                 <select
                                     id="vehicleTypeSelect"
                                     value={selectedVehicleTypeId}
                                     onChange={handleVehicleTypeChange}
                                     disabled={loadingTypes || isAssembling}
                                     className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm disabled:opacity-70 disabled:bg-gray-100"
                                >
                                     <option value="">-- Select Type --</option>
                                     {availableVehicleTypes.map(type => <option key={type.id} value={type.id}>{type.name}</option>)}
                                 </select>
                            </div>
    
                            {/* BOM Display for New Assembly */}
                            <div className="mt-2 min-h-[8rem]"> {/* Min height for layout consistency */}
                                 {loadingNewAssemblyBOM && <div className="text-xs text-gray-500 animate-pulse p-2 text-center">Loading Bill of Materials...</div>}
                                 {!loadingNewAssemblyBOM && selectedVehicleTypeId && newAssemblyBOM.length > 0 && (
                                     <div className="p-3 border rounded bg-indigo-50 text-xs max-h-48 overflow-y-auto">
                                         <h4 className="font-semibold mb-1 text-indigo-800">Required Parts:</h4>
                                         <ul className="space-y-1">
                                             {newAssemblyBOM.map(bomItem => (
                                                 <li key={bomItem.id} className="flex justify-between items-center hover:bg-indigo-100 px-1 py-0.5 rounded">
                                                     <span title={`${bomItem.name} (${bomItem.productCode || 'No Code'})`} className="truncate pr-2 flex-grow">
                                                         {bomItem.name || 'Unknown Part Name'}
                                                     </span>
                                                     <span className="font-medium flex-shrink-0 bg-indigo-200 text-indigo-800 text-[10px] px-1.5 py-0.5 rounded">
                                                         QTY: {bomItem.quantity}
                                                     </span>
                                                 </li>
                                             ))}
                                         </ul>
                                     </div>
                                 )}
                                 {!loadingNewAssemblyBOM && selectedVehicleTypeId && newAssemblyBOM.length === 0 && (
                                     <div className="mt-2 text-xs text-orange-600 p-2 border border-orange-200 rounded bg-orange-50">BOM is empty or could not be loaded.</div>
                                 )}
                             </div>
    
                            {/* Chassis Input */}
                            <div>
                                 <label htmlFor="chassisNumberInput" className="block text-sm font-medium text-gray-700 mb-1">Chassis Number *</label>
                                 <input
                                     type="text" id="chassisNumberInput" value={chassisNumber}
                                     onChange={(e) => setChassisNumber(e.target.value)}
                                     disabled={isAssembling}
                                     required
                                     className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm disabled:opacity-70 disabled:bg-gray-100"
                                     placeholder="Enter unique chassis #" />
                            </div>
    
                            {/* Engine Input */}
                            <div>
                                 <label htmlFor="engineNumberInput" className="block text-sm font-medium text-gray-700 mb-1">Engine Number</label>
                                 <input
                                    type="text" id="engineNumberInput" value={engineNumber}
                                    onChange={(e) => setEngineNumber(e.target.value)}
                                    disabled={isAssembling}
                                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm disabled:opacity-70 disabled:bg-gray-100"
                                    placeholder="Optional unique engine #" />
                            </div>
    
                            {/* Notes Textarea */}
                            <div>
                                 <label htmlFor="assemblyNotesInput" className="block text-sm font-medium text-gray-700 mb-1">Assembly Notes</label>
                                 <textarea
                                    id="assemblyNotesInput" rows={2} value={assemblyNotes}
                                    onChange={(e) => setAssemblyNotes(e.target.value)}
                                    disabled={isAssembling}
                                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm disabled:opacity-70 disabled:bg-gray-100"
                                    placeholder="Notes about this assembly..." />
                            </div>
    
                            {/* Assemble Button */}
                            <div className="flex justify-end pt-2">
                                 <button
                                    onClick={handleTriggerAssembleAction}
                                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50"
                                    disabled={isAssembling || loadingTypes || loadingPDI || !selectedVehicleTypeId || !chassisNumber.trim()}
                                    title={!selectedVehicleTypeId ? "Select a type first" : !chassisNumber.trim() ? "Enter Chassis Number" : "Assemble Vehicle"}
                                  >
                                    {isAssembling ? 'Assembling...' : `Assemble New (${selectedPdiParts.length} parts)`}
                                  </button>
                             </div>
                        </div>
                    </div>
    
                    {/* === Section 2: Vehicles Awaiting Parts === */}
                    <div className={`bg-white rounded-lg shadow-md p-4 transition-opacity duration-300 ${selectedVehicleTypeId ? 'opacity-60 pointer-events-none' : 'opacity-100'}`}> {/* Disable visually if new type selected */}
                        <div className="flex justify-between items-center mb-4 border-b border-gray-200 pb-2">
                            <h2 className="text-lg font-semibold text-gray-700">Vehicles Awaiting Parts</h2>
                             <button onClick={() => fetchAwaitingVehicles(true)} disabled={loadingAwaiting || isAddingParts} className="p-1 text-gray-400 hover:text-blue-600 disabled:opacity-50" title="Refresh List">
                                <RefreshCw size={16} className={`${loadingAwaiting ? 'animate-spin' : ''}`} />
                             </button>
                        </div>
                        <div className={`space-y-2 max-h-[30rem] overflow-y-auto pr-2 ${selectedVehicleTypeId ? 'pointer-events-none' : ''}`}> {/* Scrollable List */}
                             {loadingAwaiting && <div className="text-center py-10 text-gray-500 text-sm">Loading Awaiting Vehicles...</div>}
                             {!loadingAwaiting && awaitingVehicles.length === 0 && <div className="text-center py-10 text-gray-500 text-sm">No vehicles currently awaiting parts.</div>}
                             {!loadingAwaiting && awaitingVehicles.map(vehicle => (
                                 <div
                                    key={vehicle.id}
                                    className={`p-3 border rounded-lg cursor-pointer hover:bg-amber-50 transition-colors duration-150 ${selectedAwaitingVehicle?.id === vehicle.id ? 'bg-amber-100 border-amber-400 ring-2 ring-amber-300 shadow-sm' : 'border-gray-200'}`}
                                    onClick={() => handleSelectAwaitingVehicle(vehicle)}
                                 >
                                     {/* Basic Vehicle Info */}
                                     <div className="flex justify-between items-center mb-1">
                                         <span className="font-medium text-sm text-gray-800">{vehicle.chassisNumber}</span>
                                         <span className="text-xs text-gray-500 truncate pl-2">{vehicle.vehicleType?.name || 'Unknown Type'}</span>
                                     </div>
                                     <div className="text-xs text-gray-500">
                                         Status: <span className="font-semibold text-orange-600">AWAITING_PARTS</span> | Started: {new Date(vehicle.createdAt).toLocaleDateString()}
                                     </div>
    
                                     {/* Detailed BOM Status Display (if this vehicle is selected) */}
                                     {selectedAwaitingVehicle?.id === vehicle.id && (
                                         <div className='mt-3 pl-2 border-l-2 border-amber-300'>
                                             {loadingVehicleDetails && <p className='text-xs text-gray-500 animate-pulse'>Loading details & availability...</p>}
                                             {!loadingVehicleDetails && bomForSelectedAwaitingVehicle.length === 0 && <p className="text-xs text-orange-600">BOM details not available for this vehicle.</p>}
                                             {!loadingVehicleDetails && bomForSelectedAwaitingVehicle.length > 0 && (
                                                 <div>
                                                     <p className="text-xs font-semibold text-gray-700 mb-1">Assembly Progress:</p>
                                                     <ul className='text-xs space-y-1'>
                                                         {/* Iterate through the BOM for this selected vehicle */}
                                                         {bomForSelectedAwaitingVehicle.map(bomItem => {
                                                             const consumed = consumedCountsForSelectedVehicle[bomItem.productTypeId] || 0;
                                                             const required = bomItem.quantityRequired;
                                                             const needed = required - consumed;
                                                             const isFulfilled = needed <= 0;
                                                             const availability = availabilityForMissing[bomItem.productTypeId]; // Availability check result
    
                                                             return (
                                                                 <li key={bomItem.productTypeId} className="flex justify-between items-center py-0.5">
                                                                     <span className="flex items-center flex-grow min-w-0 pr-2" title={`${bomItem.productTypeName} (${bomItem.productTypeCode})`}>
                                                                          {isFulfilled
                                                                              ? <CheckCircle size={14} className="text-green-500 mr-1.5 flex-shrink-0" />
                                                                              : availability?.available > 0
                                                                                  ? <PackageSearch size={14} className="text-blue-500 mr-1.5 flex-shrink-0" />
                                                                                  : <AlertTriangle size={14} className="text-red-500 mr-1.5 flex-shrink-0" />
                                                                          }
                                                                         <span className="truncate">{bomItem.productTypeName}</span>
                                                                     </span>
                                                                     <span className="text-[10px] flex items-center flex-shrink-0 space-x-1 ml-1">
                                                                         <span className={`font-mono px-1 rounded ${isFulfilled ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                                                                             {consumed}/{required}
                                                                         </span>
                                                                         {!isFulfilled && (
                                                                             <span className={`font-bold flex items-center px-1 rounded ${availability?.available > 0 ? 'bg-blue-100 text-blue-700' : 'bg-red-100 text-red-700'}`}>
                                                                                 ({availability?.available || 0} avail.)
                                                                             </span>
                                                                         )}
                                                                     </span>
                                                                 </li>
                                                             );
                                                         })}
                                                     </ul>
                                                 </div>
                                             )}
                                             {/* Display if all parts seem present */}
                                              {!loadingVehicleDetails && bomForSelectedAwaitingVehicle.length > 0 && Object.keys(consumedCountsForSelectedVehicle).length > 0 && bomForSelectedAwaitingVehicle.every(b => (consumedCountsForSelectedVehicle[b.productTypeId] || 0) >= b.quantityRequired) && (
                                                    <p className="mt-2 text-xs text-green-600 flex items-center"><CheckCircle size={12} className='mr-1'/> All BOM parts appear to be associated.</p>
                                                )}
                                         </div>
                                     )}
                                 </div>
                             ))}
                        </div>
                        {/* Button to Add Selected Parts */}
                        <div className="flex justify-end mt-4">
                             <button
                                onClick={handleTriggerAddPartsAction}
                                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
                                disabled={isAddingParts || !selectedAwaitingVehicle || selectedPdiParts.length === 0}
                                title={!selectedAwaitingVehicle ? "Select a vehicle first" : selectedPdiParts.length === 0 ? "Select parts from the list below" : "Add selected parts"}
                                >
                                 {isAddingParts ? 'Adding Parts...' : `Add Selected Parts (${selectedPdiParts.length})`}
                             </button>
                        </div>
                    </div>
                </div>
    
                {/* --- Table Section: Available PDI Parts --- */}
                <div className="mb-6">
                     <div className="flex justify-between items-center mb-2">
                         <h2 className="text-lg font-semibold text-gray-800">Available Parts on PDI Line ({totalPDIItems})</h2>
                         <button onClick={() => fetchPDILineItems(true)} disabled={loadingPDI} className="p-1 text-gray-400 hover:text-blue-600 disabled:opacity-50" title="Refresh Parts List">
                            <RefreshCw size={16} className={`${loadingPDI ? 'animate-spin' : ''}`} />
                         </button>
                     </div>
                     <p className="text-sm text-gray-500 mb-3">Select parts below for the action chosen above (Assemble New or Add to Awaiting Vehicle).</p>
                    <div className="bg-white rounded-lg shadow overflow-x-auto max-h-[55vh] overflow-y-auto"> {/* Increased max height */}
                         {loadingPDI ? ( <div className="p-10 text-center text-gray-500">Loading Parts...</div> ) : (
                             <>
                             {!pdiItems || pdiItems.length === 0 ? ( <div className="p-10 text-center text-gray-500">No parts currently on PDI line.</div> ) : (
                                 <table className="w-full min-w-[800px] divide-y divide-gray-200">
                                     <thead className="bg-gray-50">
                                         <tr>
                                             <th scope="col" className="px-4 py-3 w-12 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"><span className="sr-only">Select</span></th>
                                             <th scope="col" className="px-4 py-3 w-16 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">S.No</th>
                                             <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Product Code</th>
                                             <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Product Name</th>
                                             <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Serial No.</th>
                                             {/* <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Action</th> */}
                                         </tr>
                                     </thead>
                                     <tbody className="bg-white divide-y divide-gray-200">
                                         {pdiItems.map((item, index) => (
                                             <tr key={item.id} className={`hover:bg-gray-50 ${selectedPdiParts.includes(item.id) ? 'bg-indigo-100' : ''}`}>
                                                 <td className="px-4 py-2"><input type="checkbox" checked={selectedPdiParts.includes(item.id)} onChange={() => handleSelectPdiPart(item.id)} className="h-4 w-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"/></td>
                                                 <td className="px-4 py-2 text-sm text-gray-500">{index + 1}</td>
                                                 <td className="px-4 py-2 text-sm font-medium text-gray-900 whitespace-nowrap">{item.productType?.productcode ?? 'N/A'}</td>
                                                 <td className="px-4 py-2 text-sm text-gray-700 whitespace-nowrap">{item.productType?.name ?? 'N/A'}</td>
                                                 <td className="px-4 py-2 text-sm text-gray-500 whitespace-nowrap">{item.serialNumber ?? 'N/A'}</td>
                                                 {/* <td className="px-4 py-2 text-sm whitespace-nowrap"><button onClick={() => router.push(`/inventory/${item.id}`)} className="text-indigo-600 hover:text-indigo-900 font-medium">View</button></td> */}
                                             </tr>
                                         ))}
                                     </tbody>
                                 </table>
                             )}
                             </>
                         )}
                    </div>
                 </div>
    
                {/* Selected Parts Summary */}
                {selectedPdiParts.length > 0 && (
                     <div className="mt-4 p-4 border rounded bg-gray-50">
                         <h4 className="font-semibold text-sm mb-2">Selected PDI Parts ({selectedPdiParts.length}):</h4>
                         {/* You could optionally list the selected part names/codes here if needed */}
                         <p className="text-xs text-gray-600">Ready for {selectedAwaitingVehicle ? `adding to vehicle ${selectedAwaitingVehicle.chassisNumber}` : selectedVehicleTypeId ? 'new assembly' : 'action'}.</p>
                     </div>
                 )}
    
    
                {/* Confirmation Dialogs */}
                <ConfirmationPopup
                    isOpen={isAssembleDialogOpen}
                    onClose={() => setIsAssembleDialogOpen(false)}
                    onConfirm={confirmAssembly}
                    title="Confirm NEW Vehicle Assembly"
                    message={`Assemble vehicle type '${availableVehicleTypes.find(m=>m.id === selectedVehicleTypeId)?.name || '?'}' with Chassis '${chassisNumber}' using ${selectedPdiParts.length} selected parts? Status will be 'AWAITING_PARTS' if BOM is not fully met.`}
                    confirmButtonText="Confirm Assembly"
                    cancelButtonText="Cancel"
                />
                 <ConfirmationPopup
                    isOpen={isAddPartsDialogOpen}
                    onClose={() => setIsAddPartsDialogOpen(false)}
                    onConfirm={confirmAddParts}
                    title="Confirm ADD Parts to Vehicle"
                    message={`Add ${selectedPdiParts.length} selected part(s) to awaiting vehicle with Chassis '${selectedAwaitingVehicle?.chassisNumber || '?'}'?`}
                    confirmButtonText="Add Selected Parts"
                    cancelButtonText="Cancel"
                />
    
            </div>
        </Dashboard>
    );

}; // End of PDILinePage component

export default PDILinePage;