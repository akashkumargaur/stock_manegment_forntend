export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  userid:string;
  contactNumber:string;
  profileImage: string | null;
  // Add other user properties as needed
}

export interface Product {
  id: string;
  name: string;
  productcode: string;
}

// You can also move other shared types here
export interface ModelItem {
  id: string;
  name: string;
  quantity: number;
}
export interface Class {
  id: string;
  className:    string;
  section:      number;
  schoolId:     string; 
  teacherId:    string;
}