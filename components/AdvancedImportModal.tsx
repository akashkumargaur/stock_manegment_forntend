// components/AdvancedImportModal.tsx

import React, { useState, useEffect } from 'react';
import { Product } from '@/app/types';
import AddProductForm from './AddProductForm';
import { PlusCircle } from 'lucide-react';

// --- Type Definitions for the Modal's State ---

interface FoundItem {
  type: 'found';
  originalName: string;
  product: Product;
}

interface NotFoundItem {
  type: 'notFound';
  originalName: string;
  suggestions: Product[];
  selectedId: string | null;
}

export type MappedItem = FoundItem | NotFoundItem;


// --- Component Prop Definitions ---

interface AdvancedImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (finalProducts: Product[]) => void;
  parsedNames: string[];
  initialAvailableProducts: Product[];
}


// --- Helper Function for Fuzzy Matching ---

const getSuggestions = (name: string, allProducts: Product[]): Product[] => {
  // Sanitize the input name into keywords
  const nameKeywords = name.toLowerCase().replace(/[^a-z0-9\s]/gi, '').split(' ').filter(k => k.length > 1);
  if (nameKeywords.length === 0) return [];

  const scoredProducts: { product: Product, score: number }[] = [];

  allProducts.forEach(product => {
    // Create a Set of keywords from the product name for efficient lookup
    const productKeywords = new Set(product.name.toLowerCase().replace(/[^a-z0-9\s]/gi, '').split(' '));
    let score = 0;
    
    // Increase score for each keyword match
    nameKeywords.forEach(keyword => {
      if (productKeywords.has(keyword)) {
        score++;
      }
    });

    if (score > 0) {
      scoredProducts.push({ product, score });
    }
  });

  // Sort by score (highest first) and return the top 5 suggestions
  return scoredProducts.sort((a, b) => b.score - a.score).slice(0, 5).map(p => p.product);
};


// --- The Main Component ---

const AdvancedImportModal: React.FC<AdvancedImportModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  parsedNames,
  initialAvailableProducts,
}) => {
  const [mappedItems, setMappedItems] = useState<MappedItem[]>([]);
  const [creatingForIndex, setCreatingForIndex] = useState<number | null>(null);
  
  // Local state for the product list, allowing us to add new items without affecting global state
  const [localProductList, setLocalProductList] = useState<Product[]>([]);
  
  // EFFECT 1: Initialize the local product list when the modal is opened.
  // This is the crucial fix.
  useEffect(() => {
    if (isOpen) {
      setLocalProductList(initialAvailableProducts || []);
    }
  }, [isOpen, initialAvailableProducts]);
  

  // EFFECT 2: Perform the matching logic.
  // This runs after the localProductList is populated.
  useEffect(() => {
    // Guard against running with empty data
    if (!isOpen || parsedNames.length === 0 || localProductList.length === 0) {
      if (parsedNames.length === 0) setMappedItems([]);
      return;
    }

    const productMap = new Map<string, Product>();
    localProductList.forEach(p => productMap.set(p.name.trim().toLowerCase(), p));

    const newMappedItems: MappedItem[] = parsedNames.map(name => {
      const normalizedName = name.trim().toLowerCase();
      
      const exactMatch = productMap.get(normalizedName);
      if (exactMatch) {
        return { type: 'found', originalName: name, product: exactMatch };
      }

      // getSuggestions is now called with a populated localProductList
      const suggestions = getSuggestions(name, localProductList);
      return { type: 'notFound', originalName: name, suggestions, selectedId: null };
    });

    setMappedItems(newMappedItems);
  }, [isOpen, parsedNames, localProductList]); // Dependency array is key


  const handleSelectionChange = (index: number, selectedProductId: string) => {
    const newItems = [...mappedItems];
    const item = newItems[index];
    if (item.type === 'notFound') {
      item.selectedId = selectedProductId;
      setMappedItems(newItems);
    }
  };
  
  const handleConfirmClick = () => {
    const finalProducts: Product[] = [];
    mappedItems.forEach(item => {
      if (item.type === 'found') {
        finalProducts.push(item.product);
      } else if (item.type === 'notFound' && item.selectedId) {
        // Find the selected product from our local, potentially updated list
        const selectedProduct = localProductList.find(p => p.id === item.selectedId);
        if (selectedProduct) {
          finalProducts.push(selectedProduct);
        }
      }
    });
    onConfirm(finalProducts);
  };

  const handleNewProductCreated = (newProduct: Product) => {
    // 1. Add the new product to our local list state
    setLocalProductList(prev => [...prev, newProduct]);
    
    // 2. Update the item that was being created for, changing it from "notFound" to "found"
    const newItems = [...mappedItems];
    const originalItem = newItems[creatingForIndex!];
    
    newItems[creatingForIndex!] = {
      type: 'found',
      originalName: originalItem.originalName,
      product: newProduct,
    };
    
    setMappedItems(newItems);
    
    // 3. Close the inline form
    setCreatingForIndex(null);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center p-4">
      <div className="bg-white p-6 rounded-lg shadow-xl w-full max-w-3xl max-h-[90vh] flex flex-col">
        <h2 className="text-2xl font-bold mb-4 text-gray-800">Confirm Imported Parts</h2>
        <p className="mb-4 text-gray-600">
          Review the matched parts. For items not found, select the correct product or create a new one.
        </p>

        <div className="flex-grow overflow-y-auto border rounded-md divide-y">
          {mappedItems.map((item, index) => (
            <div key={index} className="p-4">
              <div className="grid grid-cols-2 gap-4 items-center">
                {/* Left side: Original name from Excel */}
                <div>
                  <p className="font-semibold text-gray-500 text-sm">Original from File</p>
                  <p className="text-gray-800">{item.originalName}</p>
                </div>

                {/* Right side: Matched product or suggestion dropdown */}
                <div>
                  {item.type === 'found' && (
                    <div className="bg-green-100 border border-green-300 p-2 rounded-md">
                      <p className="font-semibold text-green-800 text-sm">✓ Matched</p>
                      <p className="text-green-900">{item.product.name}</p>
                    </div>
                  )}
                  {item.type === 'notFound' && (
                    <div className="bg-yellow-100 border border-yellow-300 p-2 rounded-md">
                      <p className="font-semibold text-yellow-800 text-sm">✗ Not Found - Select or Create</p>
                      <select
                        className="w-full mt-1 p-2 border rounded-md bg-white"
                        value={item.selectedId || ''}
                        onChange={(e) => handleSelectionChange(index, e.target.value)}
                      >
                        <option value="" disabled>Select a product...</option>
                        {item.suggestions.length > 0 ? (
                          item.suggestions.map(sugg => (
                            <option key={sugg.id} value={sugg.id}>{sugg.name}</option>
                          ))
                        ) : (
                          <option value="" disabled>No suggestions found</option>
                        )}
                      </select>
                      <button 
                        onClick={() => setCreatingForIndex(index)}
                        className="mt-2 text-sm text-blue-600 hover:text-blue-800 font-semibold inline-flex items-center"
                      >
                        <PlusCircle className="h-4 w-4 mr-1" />
                        Create New Product
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Conditionally render the inline form */}
              {creatingForIndex === index && (
                <AddProductForm 
                  initialProductName={item.originalName}
                  onProductCreated={handleNewProductCreated}
                  onCancel={() => setCreatingForIndex(null)}
                />
              )}
            </div>
          ))}
        </div>
          
        <div className="flex justify-end gap-4 mt-4">
          <button onClick={onClose} className="px-6 py-2 bg-gray-300 rounded-md hover:bg-gray-400">Cancel</button>
          <button onClick={handleConfirmClick} className="px-6 py-2 bg-green-600 text-white rounded-md hover:bg-green-700">Confirm & Add</button>
        </div>
      </div>
    </div>
  );
};

export default AdvancedImportModal;