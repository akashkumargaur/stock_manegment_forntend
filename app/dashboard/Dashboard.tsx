// components/Dashboard.tsx
"use client"
import React, { ReactNode, useEffect } from 'react';
import Sidebar from '@/components/sidebar';
import { useGlobalContext } from '../contexts/GlobalProvider';
import SidebarAdmin from '@/components/sidebarAdmin';
// import { useRouter } from 'next/navigation';

interface DashboardProps {
  children: ReactNode;
}

const Dashboard: React.FC<DashboardProps> = ({ children }) => {
  const { user, isLogged } = useGlobalContext();
  // const router = useRouter();

  useEffect(() => {
    // if(!isLogged){
    //   router.push('/login');
    //   // console.log("User not logged in");
    // }
    if (user) {
      console.log("User data:", JSON.stringify(user, null, 2));
    }
    console.log("Is logged in:", isLogged);
  }, [user, isLogged]);

  return (
    <>
    {user ?<>
      {user.role==="ADMIN"?<>
        <div className="flex min-h-screen bg-gray-100">
        <SidebarAdmin />
      <div className="flex-1 overflow-x-hidden overflow-y-auto">
        <main className="p-4 md:p-6">
          {children}
        </main>
      </div>
    </div></>:<>
        <div className="flex min-h-screen bg-gray-100">
        <Sidebar />
      <div className="flex-1 overflow-x-hidden overflow-y-auto">
        <main className="p-4 md:p-6">
          {children}
        </main>
      </div>
    </div></>}
    </>
    :<>
    <svg className="animate-spin h-5 w-5 mr-3 ..." viewBox="0 0 24 24">
  </svg>
    </>
    }
    </>
  );
};

export default Dashboard;