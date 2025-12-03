"use client"
import React, {  useState } from 'react';
import Dashboard from '../dashboard/Dashboard';

// import Cookies from 'js-cookie';
// import { useRouter } from 'next/navigation'; // Changed from 'next/router'
// import { usePathname } from 'next/navigation';
// import student_png from '../../Assets/icons/student.png'
// import Image from 'next/image';
// import { Student,Class } from '../types';
// import { useGlobalContext } from '../contexts/GlobalProvider';

const StudentListPage: React.FC = () => {
  // const router = useRouter();
  // const { classes, selectedClass, setSelectedClass } = useGlobalContext();
  // const pathname = usePathname();
  // const [students, setStudents] = useState<Student[] | null>(null);
  // const [toppers, setToppers] = useState([]);
  // const [totalStudents, setTotalStudents] = useState(0);
  // const [loading] = useState(false);
  // const [classId, setClassId] =  useState<string | null>(null);
  // const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  // const [selectedClass, setSelectedClass] = useState('');
  // const [classId, setClassId] = useState<string | null>( null); 
  // const [classes, setClasses] = useState([]);
  // const classesList = Array.isArray(classes) ? classes : [];

  // console.log(classes);

  // useEffect(() => {
  //   if (selectedClass) {
  //     setClassId(selectedClass);
  //   }
  // }, [selectedClass]);


  // const fetchStudents = async () => {
  //   setLoading(true);
  //   const token = Cookies.get('token');
  //   if (!token) {
  //     router.push('/login'); // Redirect to login if no token
  //     return;
  //   }
  //   try {
  //     const response = await getAllStudents(classId, page, limit, search, token);
  //     if (response) {
  //       console.log("akash",response);
  //       setStudents(response.data.students || []);
  //       setTotalStudents(response.data.pagination.total || 0);
  //       setToppers(response.data.toppers || []);
  //       // setClasses(response.data.classes || []);
  //     }
  //   } catch (error) {
  //     console.error('Error fetching students:', error);
  //   } finally {
  //     setLoading(false);
  //   }
  // };

  


  // const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
  //   setSearch(e.target.value);
  //   setPage(1);
  // };

  // const handleClassChange = (e: string) => {
  //   if (e === '') {
  //     setClassId(null);
  //     setSelectedClass('');
  //   } else {
  //     setClassId(e);
  //     setSelectedClass(e);
  //   }
  //   setSelectedClass(e);
  //   setPage(1);
  // };



  // const removeAlphabets=(str: string)=> {
  //   let result = '';
  //   for (let i = 0; i < 6; i++) {
  //     const charCode = str.charCodeAt(i);
  //     if(i===3){
  //       result += '/';
  //     }
  //     if (!(charCode >= 65 && charCode <= 90) && !(charCode >= 97 && charCode <= 122)) {
  //       result += str[i];
  //     }
  //   }
  //   return result;
  // }

  return (
    <Dashboard>
      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
        <div>
            <h1 className="text-2xl font-bold pb-4">Warehouse</h1>
            
            
          </div>
          
        </div>
        <div className="bg-white rounded-lg shadow overflow-x-auto">
          {/* {students?.length === 0 ? (
            <div className="p-4 text-center">
              {loading ? 'Loading students...' : 'No students found.'}
            </div>
          ) : (
            <>
            
            <table className="w-full">
              <thead>
                <tr className=" text-black font-medium text-center text-xl">
                  <th className="px-4 py-5">Admission No</th>
                  <th className="px-4 py-5">Photo</th>
                  <th className="px-4 py-5">Name</th>
                  <th className="px-4 py-5">Class</th>
                  <th className="px-4 py-5">Section</th>
                  <th className="px-4 py-5">Mobile No</th>
                  <th className="px-4 py-5">Performance</th>
                  <th className="px-4 py-5">Action</th>
                </tr>
              </thead>
              <tbody>
                {students?.map((student) => (
                  <tr key={student.id} className="border-b text-[#666666] text-center">
                    <td className="px-4 py-2 ">{student.admissionNumber }</td>
                    <td className="px-4 py-2">
                      {student?.user.profileImage ?(<Image src={student?.user?.profileImage} alt={student.firstName} width={40} height={40} className="rounded-full" />):(
                        <Image src={student_png} alt={student.firstName} width={40} height={40} className="rounded-full" />)}
                    </td>
                    <td className="px-4 py-2">
                      {`${student.firstName} ${student.lastName}`}
                    </td>
                    <td className="px-4 py-2">{student.class===null?'N/A':student.class.className}</td>
                    <td className="px-4 py-2">{student.class===null?'N/A':student.class.section}</td>
                    <td className="px-4 py-2">
                      {student.user.contactNumber || 'N/A'}
                    </td>
                    <td className="px-4 py-2 text-3xl">{getPerformanceIcon('middle')}</td>
                    <td className="px-4 py-2">
                      <button onClick={()=>router.push(`/students/${student.id}`)} className="text-blue-500">View Details</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </>
          )} */}
        </div>

        <div className="mt-4 flex justify-between items-center">
          <div>
            <select
              value={limit}
              onChange={(e) => setLimit(Number(e.target.value))}
              className="px-2 py-1  border-[#FFCE99] border-2 font-bold  focus:border-[#FF8000] text-orange-500 rounded-[10px] focus:outline-none"
            >
              <option value={10}>10 Per Page</option>
              <option value={20}>20 Per Page</option>
              <option value={50}>50 Per Page</option>
            </select>
          </div>
          {/* <div className="flex space-x-2">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-4 py-2 border rounded disabled:opacity-50"
            >
              Previous
            </button>
            <span className="px-4 py-2">Page {page}</span>
            <button
              onClick={() => setPage(p => p + 1)}
              disabled={students.length < limit}
              className="px-4 py-2 border rounded disabled:opacity-50"
            >
              Next
            </button>
          </div> */}
        </div>
      </div>
    </Dashboard>
  );
};

export default StudentListPage;