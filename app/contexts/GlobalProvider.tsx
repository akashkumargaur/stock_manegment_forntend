'use client';

import React, { createContext, useState, useContext, useEffect, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { getCurrentUser } from '../api/LoginApi';
import Cookies from 'js-cookie';

interface User {
  id: string;
  email: string;
  userId: string;
  contactNumber: string;
  name: string;
  role: string;
  profileImage: string | null;
  createdAt: string;
  updatedAt: string;
}

interface Vendor {
  id: string;
  vendorName: string;
  vendorCode: string;
}

interface Product {
  id: string;
  name: string;
  productcode: string;
}

interface GlobalContextType {
  user: User | null;
  vendors: Vendor[] | null;
  products: Product[] | null;
  isLogged: boolean;
  loading: boolean;
  selectedProduct: string;
  selectedVendor: string;
  setUser: (user: User | null) => void;
  setVendors: (vendors: Vendor[] | null) => void;
  setProducts: (products: Product[] | null) => void;
  setIsLogged: (isLogged: boolean) => void;
  setSelectedProduct: (selected: string) => void;
  setSelectedVendor: (selected: string) => void;
  logout: () => void;
}

const GlobalContext = createContext<GlobalContextType | undefined>(undefined);

export const useGlobalContext = () => {
  const context = useContext(GlobalContext);
  if (context === undefined) {
    throw new Error('useGlobalContext must be used within a GlobalProvider');
  }
  return context;
};

interface GlobalProviderProps {
  children: ReactNode;
}

export function GlobalProvider({ children }: GlobalProviderProps) {
  const [user, setUserState] = useState<User | null>(null);
  const [isLogged, setIsLoggedState] = useState(false);
  const [loading, setLoading] = useState(true);
  const [vendors, setVendorsState] = useState<Vendor[] | null>(null);
  const [products, setProductsState] = useState<Product[] | null>(null);
  const [selectedProduct, setSelectedProductState] = useState<string>('');
  const [selectedVendor, setSelectedVendorState] = useState<string>('');
  const router = useRouter();

  const setUser = (newUser: User | null) => {
    setUserState(newUser);
  };

  const setVendors = (newVendors: Vendor[] | null) => {
    setVendorsState(newVendors);
  };

  const setProducts = (newProducts: Product[] | null) => {
    setProductsState(newProducts);
  };

  const setSelectedProduct = (selected: string) => {
    setSelectedProductState(selected);
  };

  const setSelectedVendor = (selected: string) => {
    setSelectedVendorState(selected);
  };

  const setIsLogged = (newIsLogged: boolean) => {
    setIsLoggedState(newIsLogged);
  };

  const logout = () => {
    Cookies.remove('token');
    setUser(null);
    setVendors(null);
    setProducts(null);
    setSelectedProduct('');
    setSelectedVendor('');
    setIsLogged(false);
    router.push('/login');
  };

  const checkAuth = async () => {
    const token = Cookies.get('token');
    if (!token) {
      logout();
      return;
    }
    try {
      const res = await getCurrentUser(token);
      if (res) {
        setUser(res.user);
        setIsLogged(true);
        if (res.vendors) {
          setVendors(res.vendors);
        }
        if (res.products) {
          setProducts(res.products);
        }
      } else {
        logout();
      }
    } catch (error) {
      console.error('Auth check failed:', error);
      logout();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkAuth();
  }, []);

  useEffect(() => {
    console.log("User state updated:", user);
    console.log("isLogged state updated:", isLogged);
  }, [user, isLogged]);

  return (
    <GlobalContext.Provider 
      value={{ 
        user,
        vendors,
        products,
        isLogged,
        loading,
        selectedProduct,
        selectedVendor,
        setUser,
        setVendors,
        setProducts,
        setSelectedProduct,
        setSelectedVendor,
        setIsLogged,
        logout
      }}
    >
      {children}
    </GlobalContext.Provider>
  );
}