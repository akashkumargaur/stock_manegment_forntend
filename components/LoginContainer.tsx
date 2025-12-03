"use client";
import React, { useEffect, useState  } from 'react';
import LoginForm from './LoginForm';
import { loginUser } from '../app/api/LoginApi';
import { useGlobalContext } from '@/app/contexts/GlobalProvider';
import { useRouter } from 'next/navigation';

import Cookies from 'js-cookie';
import toast, { Toaster } from 'react-hot-toast';


const LoginContainer: React.FC = () => {
  // const [error, setError] = useState('');
  const [isClient, setIsClient] = useState(false);
  const { user, setUser, setIsLogged ,setVendors,setProducts} = useGlobalContext();
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    setIsClient(true);
  }, []);


  const handleSubmit = async (userId: string, password: string, e: React.FormEvent) => {
    e.preventDefault();
    if (!isClient) return;
    setLoading(true);
    // setError('');
    try {
      // console.log(userId, password);
      const response = await loginUser(userId, password);
      if (response && response.user) {
        toast.success('Login  successfully');
        setUser(response.user);
        console.log("user set", user);
        setIsLogged(true);
        localStorage.setItem('isLogged', 'true');
        Cookies.set('token', response.token, {
          expires: 7,
          secure: false,
          sameSite: 'strict'
        });
        if (response.vendors) {
          setVendors(response.vendors);
        }
        if (response.products) {
          setProducts(response.products);
        }
        // console.log("test",response.user);
        if (response.user.role==='ADMIN') {
          // console.log("test",user);
          router.push('/admin/schools');
        }
        else if (response.user.role==='WAREHOUSE_ADMIN') {
          // console.log("test",user);
          router.push('/dashboard');
        }
        else if (response.user.role==='INWARDING') {
          // console.log("test",user);
          router.push('/inwarding');
        }
        else if (response.user.role==='STORE') {
          // console.log("test",user);
          router.push('/store');
        }
        else if (response.user.role==='PRODUCTION') {
          // console.log("test",user);
          router.push('/admin/schools');
        }
        else if (response.user.role==='PDI_LINE') {
          // console.log("test",user);
          router.push('/admin/schools');
        }
        router.push('/dashboard');
      } else {
        toast.error('Invalid login response');
      }
    } catch (error) {
    toast.error('invalid user id or password');
      // setError(error instanceof Error ? error.message : 'An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  if (!isClient) return null;

  return (
    <>
    <Toaster/>
    <main className="flex justify-center items-center min-h-screen p-4 sm:p-7 w-full bg-slate-200">
     
      <div className="w-full max-w-[420px] bg-white rounded-[20px] shadow-lg">
        <LoginForm onSubmit={handleSubmit} Loading={loading} />
        {/* {error && <p className="text-red-500 text-center px-4 pb-4">{error}</p>} */}
      </div>
      {/* <footer className="absolute bottom-8 h-[5px] rounded-[100px] w-[139px] bg-white/20" /> */}
    </main>
    </>
  );
};

export default LoginContainer;