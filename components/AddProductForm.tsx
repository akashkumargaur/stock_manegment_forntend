// components/AddProductForm.tsx
"use client";

import React, { useState } from 'react';
import { addProductType } from '@/app/api/LoginApi'; // Adjust path
import { Product } from '@/app/types'; // Use shared type
import Cookies from 'js-cookie';
import toast from 'react-hot-toast';
import { Save, X } from 'lucide-react';

// Enums and Types (can be moved to a shared types file later)
const CategoryEnum = { COMMON: "COMMON", TWO_WHEELER: "TWO_WHEELER", THREE_WHEELER: "THREE_WHEELER" } as const;
const UnitEnum = { NOS: "NOS", MTR: "MTR", MTR2: "MTR2", FT: "FT", KG: "KG", LTR: "LTR", SET: "SET", BOX: "BOX" } as const;
type CategoryType = typeof CategoryEnum[keyof typeof CategoryEnum];
type UnitType = typeof UnitEnum[keyof typeof UnitEnum];

interface AddProductFormProps {
  initialProductName: string;
  onProductCreated: (newProduct: Product) => void;
  onCancel: () => void;
}

const AddProductForm: React.FC<AddProductFormProps> = ({ initialProductName, onProductCreated, onCancel }) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [productDetails, setProductDetails] = useState({
    name: initialProductName, // Pre-fill the name
    productcode: '',
    category: '' as CategoryType | '',
    unit: '' as UnitType | '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setProductDetails(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    const loadingToastId = toast.loading('Adding new product...');

    // Basic validation
    if (!productDetails.name.trim() || !productDetails.productcode.trim() || !productDetails.category || !productDetails.unit) {
      toast.error('Name, Code, Category, and Unit are required.', { id: loadingToastId });
      setIsSubmitting(false);
      return;
    }
    
    const token = Cookies.get('token');
    if (!token) {
        toast.error('Authentication token not found.', { id: loadingToastId });
        setIsSubmitting(false);
        return;
    }

    const apiPayload = {
      name: productDetails.name.trim(),
      productcode: productDetails.productcode.trim(),
      category: productDetails.category as CategoryType,
      unit: productDetails.unit as UnitType,
      description: null, minStockLevel: null, maxStockLevel: null, reorderPoint: null, // Add these if needed
    };

    try {
      // The addProductType API should return the newly created product on success
      const response = await addProductType(apiPayload, token); 

      if (response && response.success) { // Assuming API returns the created product in `data`
        toast.success('Product created successfully!', { id: loadingToastId });
        onProductCreated(response.data); // Pass the new product back up to the modal
      } else {
        toast.error(response?.message || 'Failed to add product.', { id: loadingToastId });
        throw new Error(response?.message || 'Failed to add product.');
      }
    } catch (error) {
      console.error('Error adding product:', error);
      toast.error(`Error: ${error|| 'An unexpected error occurred.'}`, { id: loadingToastId });
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="p-4 bg-gray-100 border rounded-md my-4 space-y-4">
      <h3 className="font-semibold text-lg">Create New Product</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Product Name */}
        <div>
          <label htmlFor="name" className="block text-sm font-medium text-gray-700">Product Name *</label>
          <input type="text" name="name" value={productDetails.name} onChange={handleChange} required className="mt-1 block w-full rounded-md border-gray-300 shadow-sm sm:text-sm"/>
        </div>
        {/* Product Code */}
        <div>
          <label htmlFor="productcode" className="block text-sm font-medium text-gray-700">Product Code *</label>
          <input type="text" name="productcode" value={productDetails.productcode} onChange={handleChange} required className="mt-1 block w-full rounded-md border-gray-300 shadow-sm sm:text-sm"/>
        </div>
        {/* Category */}
        <div>
          <label htmlFor="category" className="block text-sm font-medium text-gray-700">Category *</label>
          <select name="category" value={productDetails.category} onChange={handleChange} required className="mt-1 block w-full rounded-md border-gray-300 shadow-sm bg-white py-2 px-3 sm:text-sm">
            <option value="" disabled>-- Select --</option>
            {Object.entries(CategoryEnum).map(([key, value]) => (<option key={key} value={value}>{key.replace(/_/g, ' ')}</option>))}
          </select>
        </div>
        {/* Unit */}
        <div>
          <label htmlFor="unit" className="block text-sm font-medium text-gray-700">Unit *</label>
          <select name="unit" value={productDetails.unit} onChange={handleChange} required className="mt-1 block w-full rounded-md border-gray-300 shadow-sm bg-white py-2 px-3 sm:text-sm">
            <option value="" disabled>-- Select --</option>
            {Object.entries(UnitEnum).map(([key, value]) => (<option key={key} value={value}>{value}</option>))}
          </select>
        </div>
      </div>
      <div className="flex justify-end space-x-2">
        <button type="button" onClick={onCancel} className="inline-flex items-center px-3 py-1.5 border rounded-md text-sm bg-white hover:bg-gray-50"><X className="h-4 w-4 mr-1"/>Cancel</button>
        <button type="submit" disabled={isSubmitting} className="inline-flex items-center px-3 py-1.5 border border-transparent rounded-md text-sm text-white bg-green-600 hover:bg-green-700 disabled:opacity-50"><Save className={`h-4 w-4 mr-1 ${isSubmitting ? 'animate-spin' : ''}`}/>{isSubmitting ? 'Saving...' : 'Save'}</button>
      </div>
    </form>
  );
};

export default AddProductForm;