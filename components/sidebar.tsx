"use client"
import React, { useState } from 'react';
import Link from 'next/link';
import logo from '@/Assets/icons/Logo.svg'
import { usePathname } from 'next/navigation';
import Image from 'next/image';
import bxedit from '../Assets/icons/bxs-graduation.svg';
import bxedit1 from '../Assets/icons/bx-edit.svg'
import Group from '../Assets/icons/Group.svg'
import Vector from '../Assets/icons/Vector.svg'
import dashboard from '../Assets/icons/Dashboard.svg'
import SelectedDashboard from '../Assets/icons/bxs-dashboard.svg'
import SelectedClass from '../Assets/icons/Selected-Class.svg'
import dashboardStudent from '../Assets/icons/Selected-Students.svg'
import dashboardTeacher from '../Assets/icons/Selected-Teacher.svg'
import dashboardExam from '../Assets/icons/bx-edit.svg'
import { useGlobalContext } from '@/app/contexts/GlobalProvider';
import { LogOut } from 'lucide-react';


const Sidebar: React.FC = () => {
  const {  logout} = useGlobalContext();
  const [isOpen, setIsOpen] = useState(false);
  const currentPath = usePathname();

  const menuItems = [
    { href: '/dashboard', title: 'Dashboard', icon: dashboard ,selected:SelectedDashboard },
    { href: '/inwarding', title: 'Inwarding', icon: bxedit ,selected:dashboardStudent },
    { href: '/Pre_QUALITY_CONTROL', title: 'Pre QUALITY CONTROL', icon: bxedit1 , selected:dashboardExam },
    { href: '/Store', title: 'Store', icon: Group , selected:SelectedClass },
    { href: '/Production', title: 'Production', icon: Vector , selected:dashboardTeacher },
    { href: '/PDI_Line', title: 'PDI_Line', icon: bxedit1 , selected:dashboardExam },
    { href: '/Post_QUALITY_CONTROL', title: 'Post_QUALITY_CONTROL', icon: bxedit1 , selected:dashboardExam },
    { href: '/Product-Master', title: 'Product_Master', icon: bxedit1 , selected:dashboardExam },
    { href: '/Final', title: 'Final', icon: bxedit1 , selected:dashboardExam },
    { href: '/Boom', title: 'B.O.M', icon: bxedit1 , selected:dashboardExam },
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
      <aside className={`bg-gray-700 text-white w-64 h-screen flex flex-col overflow-hidden border-r fixed md:sticky top-0 transition-all duration-300 ease-in-out z-10 ${
        isOpen ? 'left-0' : '-left-64 md:left-0'
      }`}>
        <div className="flex-shrink-0 p-4">
          <div className="flex items-center justify-center ">
              <div className="relative w-[100px] h-[100px]">
              <Image
                src={logo}
                alt={` `}
                className="rounded-full object-cover"
                fill
                sizes="100px"
                priority
              />
            </div>

            {/* <Image src='https://scholarspictures.blob.core.windows.net/student/1731743040838-Screenshot%202024-05-22%20214035.png' alt="no img"/> */}
          </div>
          <h2 className="text-sm font-semibold text-center mb-6">
            
            {/* {user?.role ==='ADMIN' ?  <h1 className='p-2'> ADMIN</h1>: <>{user?.school.schoolName}</>} */}
            {/* {loading ? 'Loading...' : (
              <>
              {user?.role ==='ADMIN' ?  <h1 className='p-2'> ADMIN</h1>: <>{user?.school.schoolName}</>}
              </>
            )} */}
          </h2>
        </div>
        
        <nav className="flex-1 overflow-y-auto px-4">
          <ul>
            {menuItems.map((item) => (
              <li key={item.href} className="mb-1">
                <Link href={item.href}>
                  <span className={`flex items-center p-2 rounded-lg transition-colors duration-200 text-sm  text-justify
                    ${isActiveRoute(item.href)
                      ? ' bg-[#9DC53E] text-gray-700' 
                      : 'hover:bg-green-100 hover:text-black'
                    }`}
                  >
                    {/* {isActiveRoute(item.href) ? (
                      <Image src={item?.selected} alt={item.title} width={25} height={25} className="mr-3" />
                    ) : (
                      <Image src={item?.icon} alt={item.title} width={25} height={25} className="mr-3" />
                    )} */}
                    {item.title}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        
        <div className="flex-shrink-0 p-4 space-y-2">
          {/* <Link href="/settings">
            <span className={`flex items-center p-2 rounded-lg transition-colors duration-200 
              ${currentPath === '/settings' 
                ? 'bg-gradient-to-r from-[#ffcd9a] to-[#ff8000] text-white' 
                : 'hover:bg-green-100 hover:text-black'
              }`}
            >
              <Settings size={20} />
              <span className='px-2'>Settings</span>
              
            </span>
          </Link> */}
          <div >
            <button 
              onClick={logout}
              className={`flex items-center p-2 rounded-lg transition-colors duration-200 
              ${currentPath === '/logout' 
                ? 'bg-gradient-to-r from-[#ffcd9a] to-[#ff8000] text-white' 
                : 'hover:bg-green-100 hover:text-black'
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