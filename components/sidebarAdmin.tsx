"use client"
import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Image from 'next/image';

import dashboard from '../Assets/icons/Dashbord.png'
import SelectedDashboard from '../Assets/icons/bxs-dashboard.png'

import { useGlobalContext } from '@/app/contexts/GlobalProvider';
import { LogOut, Settings } from 'lucide-react';


const Sidebar: React.FC = () => {
  const {logout} = useGlobalContext();
  const [isOpen, setIsOpen] = useState(false);
  const currentPath = usePathname();

  const menuItems = [
    { href: '/admin', title: 'Dashboard', icon: dashboard ,selected:SelectedDashboard },

  ];

  const isActiveRoute = (path: string) => {
    return currentPath.startsWith(path);
  };

  return (
    <>
      <button
        className="md:hidden fixed top-4 left-4 z-20 bg-white p-2 rounded-md"
        onClick={() => setIsOpen(!isOpen)}
      >
        ☰
      </button>
      <aside className={`bg-white text-gray-800 w-64 h-screen flex flex-col overflow-hidden border-r fixed md:sticky top-0 transition-all duration-300 ease-in-out z-10 ${
        isOpen ? 'left-0' : '-left-64 md:left-0'
      }`}>
        <div className="flex-shrink-0 p-4">
          <div className="flex items-center justify-center mb-8">
            {/* Logo placeholder */}
          </div>
          <h2 className="text-sm font-semibold text-center mb-6">
            {/* {loading ? 'Loading...' : user?.email} */}
            Admin View
          </h2>
        </div>
        
        <nav className="flex-1 overflow-y-auto px-4">
          <ul>
            {menuItems.map((item) => (
              <li key={item.href} className="mb-2">
                <Link href={item.href}>
                  <span className={`flex items-center p-2 rounded-lg transition-colors duration-200 
                    ${isActiveRoute(item.href)
                      ? 'bg-gradient-to-r from-[#ffcd9a] to-[#ff8000] text-white' 
                      : 'hover:bg-orange-100'
                    }`}
                  >
                    {isActiveRoute(item.href) ? (
                      <Image src={item?.selected} alt={item.title} width={25} height={25} className="mr-3" />
                    ) : (
                      <Image src={item?.icon} alt={item.title} width={25} height={25} className="mr-3" />
                    )}
                    {item.title}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        
        <div className="flex-shrink-0 p-4 space-y-2">
          <Link href="/settings">
            <span className={` items-center p-2 hidden rounded-lg transition-colors duration-200 
              ${currentPath === '/settings' 
                ? 'bg-orange-500 text-white' 
                : 'hover:bg-orange-100'
              }`}
            >
              <Settings size={20} />
              <span className='px-2'>Settings</span>
              
            </span>
          </Link>
          <div >
            <button 
              onClick={logout}
              className={`flex items-center p-2 rounded-lg transition-colors duration-200 
              ${currentPath === '/logout' 
                ? 'bg-orange-500 text-white' 
                : 'hover:bg-orange-100'
              }`}
            >
              <LogOut  size={20} />
               <span className='px-2'>Logout</span> 
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;