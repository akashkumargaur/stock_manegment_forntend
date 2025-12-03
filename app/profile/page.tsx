import React from 'react';
import Dashboard from '../dashboard/Dashboard';

const StudentRegistrationPage = () => {
  return (
    <Dashboard>
      <div className="p-6">
        <h1 className="text-2xl font-bold mb-6">Students</h1>
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">Student Registration</h2>
          <form className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block mb-2">Admission No</label>
              <input type="text" className="w-full px-3 py-2 border rounded" placeholder="Admission No" />
            </div>
            <div>
              <label className="block mb-2">Name</label>
              <input type="text" className="w-full px-3 py-2 border rounded" placeholder="Name" />
            </div>
            <div>
              <label className="block mb-2">Father&apos;s Name</label>
              <input type="text" className="w-full px-3 py-2 border rounded" placeholder="Father&apos;s Name" />
            </div>
            <div>
              <label className="block mb-2">Mother&apos;s Name</label>
              <input type="text" className="w-full px-3 py-2 border rounded" placeholder="Mother&apos;s Name" />
            </div>
            <div>
              <label className="block mb-2">Contact No</label>
              <input type="text" className="w-full px-3 py-2 border rounded" placeholder="Contact No" />
            </div>
            <div>
              <label className="block mb-2">Email</label>
              <input type="email" className="w-full px-3 py-2 border rounded" placeholder="Email" />
            </div>
            <div>
              <label className="block mb-2">Class</label>
              <select className="w-full px-3 py-2 border rounded">
                <option>Select Class</option>
                {/* Add class options here */}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block mb-2">Address</label>
              <textarea className="w-full px-3 py-2 border rounded" rows={4} placeholder="Address"></textarea>
            </div>
            <div className="md:col-span-2 flex justify-between items-center">
              <button type="button" className="px-4 py-2 bg-gray-200 rounded">Reset Details</button>
              <button type="submit" className="px-4 py-2 bg-orange-500 text-white rounded">Add Student</button>
            </div>
          </form>
        </div>
      </div>
    </Dashboard>
  );
};

export default StudentRegistrationPage;