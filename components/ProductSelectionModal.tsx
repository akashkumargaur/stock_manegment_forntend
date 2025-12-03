// src/components/ProductSelectionModal.tsx (or adjust path as needed)
"use client";
import React, { useState, useMemo } from 'react';

// Define the Product type based on your context data
interface Product {
  id: string;
  name: string;
  productcode: string;
}

interface ProductSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddProducts: (selectedProducts: Product[]) => void;
  availableProducts: Product[]; // Ensure this is an array or null;
  existingItemIds: string[]; // Pass IDs of items already in the main list
}

const ProductSelectionModal: React.FC<ProductSelectionModalProps> = ({
  isOpen,
  onClose,
  onAddProducts,
  availableProducts,
  existingItemIds,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProductIds, setSelectedProductIds] = useState<Set<string>>(new Set());

  // Filter products based on search term and exclude existing ones
  const filteredProducts = useMemo(() => {
    if (!availableProducts) return [];
    return availableProducts.filter(product =>
      (product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
       product.productcode.toLowerCase().includes(searchTerm.toLowerCase())) &&
      !existingItemIds.includes(product.id) // Exclude items already added
    );
  }, [searchTerm, availableProducts, existingItemIds]);

  const handleToggleSelect = (productId: string) => {
    setSelectedProductIds(prevSelected => {
      const newSelected = new Set(prevSelected);
      if (newSelected.has(productId)) {
        newSelected.delete(productId);
      } else {
        newSelected.add(productId);
      }
      return newSelected;
    });
  };

  const handleAddSelected = () => {
    const productsToAdd = availableProducts.filter(product =>
      selectedProductIds.has(product.id)
    );
    onAddProducts(productsToAdd);
    setSelectedProductIds(new Set()); // Clear selection after adding
    setSearchTerm(''); // Clear search
    onClose(); // Close the modal
  };

  if (!isOpen) return null;

  return (
    // Basic Modal Structure (you might want a more robust library or styling)
    <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
      <div className="bg-white p-6 rounded-lg shadow-xl w-full max-w-2xl max-h-[80vh] flex flex-col">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">Select Products</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-800 text-2xl">×</button>
        </div>

        <input
          type="text"
          placeholder="Search by name or product code..."
          className="border rounded px-4 py-2 mb-4 w-full"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />

        <div className="overflow-y-auto flex-grow mb-4 border rounded">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-gray-100">
              <tr>
                <th className="p-2 text-left">Select</th>
                <th className="p-2 text-left">Name</th>
                <th className="p-2 text-left">Product Code</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.length > 0 ? (
                filteredProducts.map((product) => (
                  <tr key={product.id} className="border-b hover:bg-gray-50">
                    <td className="p-2 text-center">
                      <input
                        type="checkbox"
                        checked={selectedProductIds.has(product.id)}
                        onChange={() => handleToggleSelect(product.id)}
                        className="form-checkbox h-4 w-4 text-[#9DC53E] rounded border-gray-300 focus:ring-[#9DC53E]"
                      />
                    </td>
                    <td className="p-2">{product.name}</td>
                    <td className="p-2">{product.productcode}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={3} className="p-4 text-center text-gray-500">
                    {availableProducts?.length > 0 ? 'No matching products found or all added.' : 'No products available.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex justify-end gap-4">
          <button
            onClick={onClose}
            className="bg-gray-300 text-gray-800 px-4 py-2 rounded hover:bg-gray-400"
          >
            Cancel
          </button>
          <button
            onClick={handleAddSelected}
            disabled={selectedProductIds.size === 0}
            className={`bg-[#9DC53E] text-white px-4 py-2 rounded ${selectedProductIds.size === 0 ? 'opacity-50 cursor-not-allowed' : 'hover:bg-opacity-90'}`}
          >
            Add Selected ({selectedProductIds.size})
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProductSelectionModal;