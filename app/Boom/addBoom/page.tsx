// ShubhmarutiDashboard.tsx

"use client";
import React, { useState, useRef } from 'react';
import Dashboard from '../../dashboard/Dashboard'; // Adjust path if needed
import { useGlobalContext } from '@/app/contexts/GlobalProvider';
import ProductSelectionModal from '@/components/ProductSelectionModal'; 
// import ImportConfirmationModal from '@/components/ImportConfirmationModal'
import AdvancedImportModal from '@/components/AdvancedImportModal';
import { toast } from 'react-hot-toast';
import { createVehicle } from '@/app/api/LoginApi';
import Cookies from 'js-cookie';
import { parseSpreadsheetFile } from '@/app/utils/fileParser'; // Only import the spreadsheet parser

// Define the structure for items in the main list
interface ModelItem {
  id: string; 
  name: string;
  quantity: number;
}

// Define the Product type based on your context data
interface Product {
  id: string;
  name: string;
  productcode: string;
}

const ShubhmarutiDashboard = () => {
  const [modelName, setModelName] = useState('');
  const [loading, setLoading] = useState(false);
  const { products } = useGlobalContext();
  const [selectedType, setSelectedType] = useState('');
  const [items, setItems] = useState<ModelItem[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

   const [isAdvancedModalOpen, setIsAdvancedModalOpen] = useState(false);
  const [parsedNames, setParsedNames] = useState<string[]>([]);
  // Create a ref for the hidden file input element
  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- Handlers for Item Management ---
  const handleQuantityChange = (id: string, change: number) => {
    setItems(currentItems =>
      currentItems.map(item => {
        if (item.id === id) {
          const newQuantity = Math.max(1, item.quantity + change);
          return { ...item, quantity: newQuantity };
        }
        return item;
      })
    );
  };

  const handleRemoveItem = (id: string) => {
    setItems(currentItems => currentItems.filter(item => item.id !== id));
  };

  const handleAddProductsFromModal = (selectedProducts: Product[]) => {
    if (!Array.isArray(products)) {
      console.error("Products data is not available or not an array.");
      return;
    }
    const newItems: ModelItem[] = selectedProducts
      .filter(product => !items.some(existingItem => existingItem.id === product.id))
      .map(product => ({
        id: product.id,
        name: product.name,
        quantity: 1,
      }));
    setItems(prevItems => [...prevItems, ...newItems]);
  };

  const handleClearAll = () => {
    setItems([]);
    setModelName('');
    setSelectedType('');
    if (fileInputRef.current) {
        fileInputRef.current.value = ''; // Reset file input
    }
  };

  // --- Handler for File Import Logic (Excel/CSV only) ---
    const handleFileImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
     try {
      const namesFromFile = await parseSpreadsheetFile(file);
      if (namesFromFile.length > 0) {
        setParsedNames(namesFromFile);
        setIsAdvancedModalOpen(true); // Open the new modal
      }
    } catch (error) {
      console.error("File import failed:", error);
    } finally {
      if (event.target) event.target.value = '';
      setIsImporting(false);
    }
  };

  const handleConfirmAdvancedImport = (finalProducts: Product[]) => {
    const alreadyAddedIds = new Set(items.map(item => item.id));

    const newItemsToAdd = finalProducts
      .filter(product => !alreadyAddedIds.has(product.id))
      .map(product => ({
        id: product.id,
        name: product.name,
        quantity: 1,
      }));

    if (newItemsToAdd.length > 0) {
      setItems(prevItems => [...prevItems, ...newItemsToAdd]);
      toast.success(`${newItemsToAdd.length} parts were added to the list.`);
    } else {
      toast.error("No new parts were selected to be added.");
    }
    
    // Close the modal and clear the temporary data
    setIsAdvancedModalOpen(false);
    setParsedNames([]);
  };
  const handleSavebutton = async () => {
    setLoading(true);
    if (!modelName.trim()) {
        toast.error("Please enter a Model Name.");
        setLoading(false);
        return;
    }
    if (!selectedType) {
        toast.error("Please select a Vehicle Type.");
        setLoading(false);
        return;
    }
    if (items.length === 0) {
        toast.error("Please add at least one part for this model.");
        setLoading(false);
        return;
    }
    const token = Cookies.get('token');
      if (!token) {
      toast.error('Authentication token not found');
      setLoading(false);
      return;
      }
    const payload = {
      modelName: modelName.trim(),
      selectedType: selectedType,
      description: null, 
      items
    };
    try {
        const response = await createVehicle(payload, token);
        if(response.success) {
            toast.success("Model saved successfully!");
            handleClearAll();
        } else {
            toast.error(response.message || "Failed to save model.");
        }
    } catch (error) {
        toast.error("An error occurred while saving.");
    } finally {
        setLoading(false);
    }
  };
  
  if (products === undefined) {
    return <Dashboard><div>Loading products...</div></Dashboard>;
  }

  return (
    <Dashboard>
      <div className="p-6 mx-auto">
        <h1 className="text-center text-2xl font-bold mb-8">SHUBHMARUTI MODEL CONFIGURATION</h1>
        
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row justify-between gap-4 px-4">
            <select
              className="bg-[#9DC53E] text-white px-4 py-2 rounded focus:outline-none focus:ring-2 focus:ring-[#7ca531]"
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
            >
              <option value="">Select Type</option>
              <option value="2wheeler">2 Wheeler</option>
              <option value="3wheeler">3 Wheeler</option>
            </select>

            <input
              type="text"
              placeholder="Enter Model Name"
              className="border rounded px-4 py-2 focus:outline-none focus:ring-2 focus:ring-[#9DC53E]"
              value={modelName}
              onChange={(e) => setModelName(e.target.value)}
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-4">
            <button
              onClick={() => setIsModalOpen(true)}
              className="flex-1 bg-[#9DC53E] text-white p-2 rounded text-center hover:bg-opacity-90 focus:outline-none focus:ring-2 focus:ring-[#7ca531]"
            >
              Select Items Manually +
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isImporting}
              className="flex-1 bg-blue-600 text-white p-2 rounded text-center hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-400 disabled:cursor-not-allowed"
            >
              {isImporting ? 'Importing...' : 'Import from File'}
            </button>
          </div>
          
          <input 
            type="file" 
            ref={fileInputRef}
            onChange={handleFileImport}
            accept=".xlsx, .xls, .csv" // Accept only spreadsheet formats
            className="hidden" 
          />
          
          <div className="bg-white rounded-lg shadow overflow-x-auto">
            <table className="w-full min-w-[600px]">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="p-3 text-left font-semibold text-gray-600">S.No</th>
                  <th className="p-3 text-left font-semibold text-gray-600">Product Name</th>
                  <th className="p-3 text-left font-semibold text-gray-600">Quantity Required</th>
                  <th className="p-3 text-left font-semibold text-gray-600">Action</th>
                </tr>
              </thead>
              <tbody>
                {items.length > 0 ? (
                  items.map((item, index) => (
                    <tr key={item.id} className="border-b hover:bg-gray-50">
                      <td className="p-3 text-gray-700">{index + 1}</td>
                      <td className="p-3 text-gray-700">{item.name}</td>
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          <button onClick={() => handleQuantityChange(item.id, -1)} disabled={item.quantity <= 1} className="bg-gray-200 px-2 py-0.5 rounded text-lg font-bold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-300">-</button>
                          <span className="font-medium w-8 text-center">{item.quantity}</span>
                          <button onClick={() => handleQuantityChange(item.id, 1)} className="bg-gray-200 px-2 py-0.5 rounded text-lg font-bold hover:bg-gray-300">+</button>
                        </div>
                      </td>
                      <td className="p-3">
                        <button onClick={() => handleRemoveItem(item.id)} className="text-red-500 hover:text-red-700" title="Remove Item">✗</button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="p-4 text-center text-gray-500">
                      No items selected. Add products manually or import from a file.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col sm:flex-row justify-between gap-4 px-4">
            <button onClick={handleSavebutton} disabled={loading || isImporting} className="bg-[#9DC53E] text-white px-8 py-2 rounded hover:bg-opacity-90 focus:outline-none focus:ring-2 focus:ring-[#7ca531] disabled:bg-gray-400">
              {loading ? 'Saving...' : 'Save Model'}
            </button>
            <button onClick={handleClearAll} className="bg-gray-500 text-white px-8 py-2 rounded hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-gray-400">
              Clear All
            </button>
          </div>
        </div>
      </div>

      

      <ProductSelectionModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onAddProducts={handleAddProductsFromModal}
        availableProducts={products || []}
        existingItemIds={items.map(item => item.id)}
      />
      <AdvancedImportModal 
        isOpen={isAdvancedModalOpen}
        onClose={() => setIsAdvancedModalOpen(false)}
        onConfirm={handleConfirmAdvancedImport}
        parsedNames={parsedNames}
        initialAvailableProducts={products || []}
      />
    </Dashboard>
  );
};

export default ShubhmarutiDashboard;