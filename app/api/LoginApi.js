"use server"
// import {  setCookie } from 'cookies-next';
import Cookies from 'js-cookie';
// import { env } from 'process';

const TIMEOUT_DURATION = 30000; // 10 seconds timeout
// import {DEVELOPMENT_API_URL,DEVELOPMENT,API_URL} from "env"
const REQUEST_API = process.env.API_URL;



async function fetchWithTimeout(url, options, timeout = TIMEOUT_DURATION) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal
    });
    clearTimeout(id);
    return response;
  } catch (error) {
    clearTimeout(id);
    throw error;
  }
}

// export async function fetchFromServer(endpoint, method = 'GET', body = null, token = null) {
//   const url = REQUEST_API;

//   const options = {
//     method,
//     headers: {
//       'Content-Type': 'application/json',
//     },
//     credentials: 'include',
//   };

//   if (body) {
//     options.body = JSON.stringify(body);
//   }
//   console.log(body);

//   if (token) {
//     options.headers['Authorization'] = `Bearer ${token}`;
//     // setCookie('Authorization', `Bearer ${token}`, {
//     //   path: '/',
//     //     maxAge: 60 * 60 * 24 * 7, // 1 week
//     //     sameSite: 'strict',
//     //     // secure: process.env.NODE_ENV === 'production',
//     // })
//     // Set the token as a cookie
//     // const cookies = new Cookie();
//     // cookies.set('Authorization', `Bearer ${token}`, {
//     //   path: '/',
//     //   maxAge: 60 * 60 * 24 * 7, // 1 week
//     //   sameSite: 'strict',
//     //   secure: process.env.NODE_ENV === 'production', // Use secure in production
//     // });
//   }
//   // console.log("cookie set",cookies)
//   console.log(`Sending request to: ${url}${endpoint}`);
//   console.log('Request options:', JSON.stringify(options));

//   try {
//     const response = await fetchWithTimeout(`${url}${endpoint}`, options);
//     const data = await response.json();
//     if(endpoint!=='me'){
//       console.log('Response:', data);
//     }
//     // console.log('Response:', data);
//     return data;
//   } catch (error) {
//     console.error('Fetch error:', error);
//     if (error instanceof Error && error.name === 'AbortError') {
//       throw new Error('Server is not responding. Please try again later.');
//     }
//     throw error;
//   }
// }

export async function fetchFromServer(endpoint, method = 'GET', body = null, token = null) {
  const url = REQUEST_API;
  const options = {
    method,
    credentials: 'include',
  };

  // Check if body is FormData (for file uploads)
  const isFormData = body instanceof FormData;

  if (isFormData) {
    // For FormData (file uploads), don't set Content-Type
    // Let the browser set it with the correct boundary
    options.body = body;
  } else {
    // For JSON data
    options.headers = {
      'Content-Type': 'application/json',
    };
    if (body) {
      options.body = JSON.stringify(body);
    }
  }

  if (token) {
    options.headers = options.headers || {};
    options.headers['Authorization'] = `Bearer ${token}`;
  }

  console.log(`Sending request to: ${url}${endpoint}`);
  console.log('Request options:', JSON.stringify(options));

  try {
    const response = await fetchWithTimeout(`${url}${endpoint}`, options);
    const data = await response.json();
    
    if(endpoint !== 'me'){
      console.log('Response:', data);
    }
    
    return data;
  } catch (error) {
    console.error('Fetch error:', error);
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('Server is not responding. Please try again later.');
    }
    throw error;
  }
}

export async function loginUser(userId, password) {
  try {
    const response = await fetchFromServer('/login/admin', 'POST', { userId, password });
    
    if (response.success && response.token) {
      Cookies.set('token', response.token, {
        expires: 7, // expires in 7 days
        secure: false, // use secure in production
        sameSite: 'strict'
      });
      return response;
    } else {
      throw new Error(response.message || 'Login failed');
    }
  } catch (error) {
    // console.error('Login error:', error);
    throw error instanceof Error 
      ? error 
      : new Error(String(error));
  }
}

export const updateSuppliedProducts = async (token, vendorId, productTypeIds) => {
    if (!token || !vendorId || !Array.isArray(productTypeIds)) {
        console.log('Token, Vendor ID, or productTypeIds array missing for updateSuppliedProducts');
        return null;
    }
    const payload = { productTypeIds };
    const res = await fetchFromServer(`/vendor/${vendorId}/supplied-products`, 'PUT', payload, token);
    return res;
};

export const getAllProductTypes = async (token) => {
    if (!token) {
        console.log('Token missing for getAllProductTypes');
        return null;
    }
    // Assumes you have a '/product-types' route that returns all product types
    const res = await fetchFromServer('/product-types', 'GET', null, token);
    return res;
};

export const getSuppliedProducts = async (token, vendorId) => {
    if (!token || !vendorId) {
        console.log('Token or Vendor ID missing for getSuppliedProducts');
        return null;
    }
    // The endpoint matches the one we defined in the backend routes
    const res = await fetchFromServer(`/vendors/${vendorId}/supplied-products`, 'GET', null, token);
    return res;
};

export const deleteVendorApi = async (vendorId, token) => {
    if (!token || !vendorId) {
        console.log('Token or Vendor ID missing for getSuppliedProducts');
        return null;
    }
    // The endpoint matches the one we defined in the backend routes
    const res = await fetchFromServer(`/warehouse/delete-vendor/${vendorId}`, 'DELETE', null, token);
    return res;
};

export const deleteProductApi = async (productId, token) => {
    if (!token || !productId) {
        console.log('Token or Vendor ID missing for getSuppliedProducts');
        return null;
    }
    // The endpoint matches the one we defined in the backend routes
    const res = await fetchFromServer(`/warehouse/delete-producttype/${productId}`, 'DELETE', null, token);
    return res;
};

export const calculateMrp = async (token, productionPlan) => {
  if (!token||!productionPlan) {
      console.log('No token found, user is not logged in');
      return null;
  }
  const res =  await fetchFromServer('/warehouse/mrp/calculate', 'POST',productionPlan, token);
  // console.log(res)
  return res;
};

export async function getCurrentUser(token) {
  // const cookies = new Cookie();
  // const token = cookies.get('Authorization');
  // console.log('Token:', token);

  if (!token) {
      console.log('No token found, user is not logged in');
      return null;
  }

  try {
      const response = await fetchFromServer('/me', 'GET', null, token);

      if (response && typeof response === 'object' && 'user' in response) {
          return response;
      } else {
          console.error('Unexpected response format:', response);
          return null;
      }
  } catch (error) {
      console.error('Get current user error:', error);
      return null;
  }
}

export async function getAllVendors(token) {

  if (!token) {
      console.log('No token found, user is not logged in');
      return null;
  }

  try {
      const response = await fetchFromServer('/allvendor', 'GET', null, token);

      if (response && typeof response === 'object') {
          return response;
      } else {
          console.error('Unexpected response format:', response);
          return null;
      }
  } catch (error) {
      console.error('Get current user error:', error);
      return null;
  }
}

export async function getSuppliedProductsApi(token) {

  if (!token) {
      console.log('No token found, user is not logged in');
      return null;
  }

  try {
      const response = await fetchFromServer('/allvendor', 'GET', null, token);

      if (response && typeof response === 'object') {
          return response;
      } else {
          console.error('Unexpected response format:', response);
          return null;
      }
  } catch (error) {
      console.error('Get current user error:', error);
      return null;
  }
}

export async function getAllProducts(token) {
  // const cookies = new Cookie();
  // const token = cookies.get('Authorization');
  // console.log('Token:', token);

  if (!token) {
      console.log('No token found, user is not logged in');
      return null;
  }

  // console.log('Token:', token);


  try {
      const response = await fetchFromServer('/allproducts', 'GET', null, token);

      if (response && typeof response === 'object') {
          return response;
      } else {
          console.error('Unexpected response format:', response);
          return null;
      }
  } catch (error) {
      console.error('Get current user error:', error);
      return null;
  }
}

export async function getAllPurchaseOrders(token) {
  // const cookies = new Cookie();
  // const token = cookies.get('Authorization');
  // console.log('Token:', token);

  if (!token) {
      console.log('No token found, user is not logged in');
      return null;
  }

  // console.log('Token:', token);


  try {
      const response = await fetchFromServer('/purchase-orders', 'GET', null, token);

      if (response && typeof response === 'object') {
          return response;
      } else {
          console.error('Unexpected response format:', response);
          return null;
      }
  } catch (error) {
      console.error('Get current user error:', error);
      return null;
  }
}

export async function getAllInvoices(token) {
  // const cookies = new Cookie();
  // const token = cookies.get('Authorization');
  // console.log('Token:', token);

  if (!token) {
      console.log('No token found, user is not logged in');
      return null;
  }

  // console.log('Token:', token);


  try {
      const response = await fetchFromServer('/invoices', 'GET', null, token);

      if (response && typeof response === 'object') {
          return response;
      } else {
          console.error('Unexpected response format:', response);
          return null;
      }
  } catch (error) {
      console.error('Get current user error:', error);
      return null;
  }
}

export async function getDashboard(token) {
  try {
      const response = await fetchFromServer('/school/get-Dashboard', 'GET', null ,token);

      if (response && typeof response === 'object' && 'message' in response ) {
          return response;
      } else {
          console.error('Unexpected response format:', response);
          return null;
      }
  } catch (error) {
      console.error('Get current user error:', error);
      return null;
  }
}


export async function getAllInwarding(token) {
  try {
        // console.log( "akash data",page,"limit",limit,"search",search)
        const response = await fetchFromServer('/inwarding/get-inventory', 'GET', null ,token);
        if (response && typeof response === 'object' ) {
          return response;
      } else {
          console.error('Unexpected response format:', response);
          return null;
      }
  } catch (error) {
      console.error('Get current user error:', error);
      return null;
  }
}
export async function getAllWarehousesApi(token) {
  try {
        // console.log( "akash data",page,"limit",limit,"search",search)
        const response = await fetchFromServer('/admin/warehouses', 'GET', null ,token);
        if (response && typeof response === 'object' ) {
          return response;
      } else {
          console.error('Unexpected response format:', response);
          return null;
      }
  } catch (error) {
      console.error('Get current user error:', error);
      return null;
  }
}

export async function getAllUsersApi(token,role) {
  try {
        // console.log( "akash data",page,"limit",limit,"search",search)
        const response = await fetchFromServer(`/admin/get-users/${role}`,  'GET', null ,token);
        if (response && typeof response === 'object' ) {
          return response;
      } else {
          console.error('Unexpected response format:', response);
          return null;
      }
  } catch (error) {
      console.error('Get current user error:', error);
      return null;
  }
}



export const createUserApi = async (token, userData) => {
   try {
      const response = await fetchFromServer('/admin/users','POST', userData,token);
      return response; // Expects { success: boolean, user?: User, message?: string }
  } catch (error) {
      console.error("API Error creating user:", error);
      return error.response?.data || { success: false, message: 'Failed to create user' };
  }
};

export const updateUserPasswordApi = async (token, userId, newPassword) => {
  try {
      const response = await fetchFromServer(`/admin/users/${userId}`,'PUT', { password: newPassword },token);
      return response; // Expects { success: boolean, message?: string }
  } catch (error) {
      console.error("API Error updating password:", error);
      return error.response?.data || { success: false, message: 'Failed to update password' };
  }
};

// export async function menu(filter,token) {
//   try {
//     // console.log( "classId",classId,"page",page,"limit",limit,"search",search)
//       if(classId !== null){
//         const response = await fetchFromServer('/school/get-Students?classId='+classId+'&search='+search+'&page='+page+'&limit='+limit, 'GET', null ,token);
//         if (response && typeof response === 'object' ) {
//           return response;
//       } else {
//           console.error('Unexpected response format:', response);
//           return null;
//       }
//       }else {
//         // console.log( "classId",classId)
//         const response = await fetchFromServer('/school/get-Students?classId='+classId+'&search='+search+'&page='+page+'&limit='+limit, 'GET', null ,token);
//         if (response && typeof response === 'object' ) {
//           return response;
//       } else {
//           console.error('Unexpected response format:', response);
//           return null;
//       }
//       }
//   } catch (error) {
//       console.error('Get current user error:', error);
//       return null;
//   }
// }

export async function addVendor(inventoryData,token) {
  try {
    console.log("akash")
    const response = await fetchFromServer('/warehouse/create-vendor', 'POST', inventoryData,token);
    // response.tostring();
    // console.log(response)
    if (response.success ) {
      return response;
    }
    throw new Error(response.message || 'Failed to add vendor');
  } catch (error) {
    console.error('Profile update error:', error);
    throw error;
  }
}

export async function addDealer(dealerData, token) {
  try {
    console.log("Sending dealer data to backend:", dealerData); // Log the data being sent

    // *** IMPORTANT: Update the API endpoint to your actual dealer creation endpoint ***
    const endpoint = '/warehouse/create-dealer'; // Placeholder - replace with your backend route, e.g., '/api/dealers'

    // Pass the dealerData and token to your fetch utility
    const response = await fetchFromServer(endpoint, 'POST', dealerData, token);

    // Check the response structure based on what your backend actually returns
    // Assuming it returns { success: boolean, message?: string, data?: any }
    if (response && response.success) {
      console.log("Dealer added successfully via API:", response);
      return response; // Return the successful response object
    } else {
      // If response exists but success is false, or response is falsy
      console.error("API Error Response:", response);
       // Use message from response if available, otherwise provide a generic error
      throw new Error(response?.message || 'Failed to add dealer via API.'); // *** UPDATED Error Text ***
    }

  } catch (error) { // Catch specifically any type
    console.error('Error in addDealer helper:', error); // *** UPDATED Error Text ***
     // Re-throw the error so the component's catch block can handle it (e.g., show toast)
    throw new Error(error.message || 'An unexpected error occurred while adding the dealer.'); // *** UPDATED Error Text ***
  }
}

export async function addProductType(ProductData,token) {
  try {
    console.log("akash")
    const response = await fetchFromServer('/warehouse/create-product', 'POST', ProductData,token);
    // response.tostring();
    // console.log(response)
    if (response.success ) {
      return response;
    }
    throw new Error(response.message || 'Failed to add vendor');
  } catch (error) {
    console.error('Profile update error:', error);
    throw error;
  }
}

export async function createPurcaseOrder(ProductData,token) {
  try {
    // console.log("akash")
    const response = await fetchFromServer('/purchaseorder', 'POST', ProductData,token);
    // response.tostring();
    // console.log(response)
    if (response.success ) {
      return response;
    }
    throw new Error(response.message || 'Failed to add vendor');
  } catch (error) {
    console.error('Profile update error:', error);
    throw error;
  }
}

export async function createInvoiceApi(invoicePayload,token) {
  try {
    // console.log("akash")
    const response = await fetchFromServer('/createInvoice', 'POST', invoicePayload,token);
    // response.tostring();
    // console.log(response)
    if (response.success ) {
      return response;
    }
    throw new Error(response.message || 'Failed to add vendor');
  } catch (error) {
    console.error('Profile update error:', error);
    throw error;
  }
}

export async function createVehicle(ProductData,token) {
  try {
    // console.log("akash")
    const response = await fetchFromServer('/create-vehicle-type', 'POST', ProductData,token);
    // response.tostring();
    // console.log(response)
    if (response ) {
      return response;
    }
    throw new Error(response.message || 'Failed to create vehicle');
  } catch (error) {
    console.error('Profile update error:', error);
    throw error;
  }
}

export async function getAllVehicle(token) {
  try {
    // console.log("akash")
    const response = await fetchFromServer('/get-all-vehicle-types', 'GET', null,token);
    // response.tostring();
    // console.log(response)
    if (response ) {
      return response;
    }
    throw new Error(response.message || 'Failed to create vehicle');
  } catch (error) {
    console.error('Profile update error:', error);
    throw error;
  }
}

export async function updateProductsStatusApi(productIds, newStatus, token) {
    try {
        const payload = { productIds, newStatus };
        // Assuming fetchFromServer can handle PATCH and body
        const response = await fetchFromServer(`/status`, 'PATCH', payload, token); // Adjust base path '/products' if needed

        if (response && typeof response === 'object') {
            return response; // Should return { success: boolean, message: string, count: number }
        } else {
             console.error('Unexpected response format from updateProductsStatusApi:', response);
             return { success: false, message: 'Invalid response format from server.' };
        }
    } catch (error) {
        console.error('Update products status error:', error);
        return { success: false, message: error.message || 'Failed to update product status.' };
    }
}

export async function getVehicletypeinfo(id,token) {
  // console.log("search",search,page,limit)
  if(!id||id===undefined||id===null){
    return null;
  }
  // const teac
  // console.log("id",id)
  try {
      const response = await fetchFromServer(`/vehicle/${id}`, 'GET', null ,token);

      if (response && typeof response === 'object' ) {
          // console.log(response)
          return response;
      } else {
          console.error('Unexpected response format:', response);
          return null;
      }
  } catch (error) {
      console.error('Get current user error:', error);
      return null;
  }
}

export async function updateVehicletype(vehicleTypeId,ProductData,token) {
  try {
    // console.log("akash")
    const response = await fetchFromServer(`/vehicle/${vehicleTypeId}/parts`, 'PUT', ProductData,token);
    // response.tostring();
    // console.log(response)
    if (response ) {
      return response;
    }
    throw new Error(response.message || 'Failed to create vehicle');
  } catch (error) {
    console.error('Profile update error:', error);
    throw error;
  }
}

export async function getpurchaseorder(id,token) {
  // console.log("search",search,page,limit)
  if(!id||id===undefined||id===null){
    return null;
  }
  // const teac
  // console.log("id",id)
  try {
      const response = await fetchFromServer(`/pending/${id}`, 'GET', null ,token);

      if (response && typeof response === 'object' ) {
          // console.log(response)
          return response;
      } else {
          console.error('Unexpected response format:', response);
          return null;
      }
  } catch (error) {
      console.error('Get current user error:', error);
      return null;
  }
}

export async function createinventry(ProductData,token) {
  try {
    // console.log("akash")
    const response = await fetchFromServer('/add-inwarding-entry', 'POST', ProductData,token);
    // response.tostring();
    // console.log(response)
    if (response ) {
      return response;
    }
    throw new Error(response.message || 'Failed to create vehicle');
  } catch (error) {
    console.error('Profile update error:', error);
    throw error;
  }
}

export async function changeStatus(ProductData,token) {
  try {
    // console.log("akash")
    const response = await fetchFromServer('/status', 'PATCH', ProductData,token);
    // response.tostring();
    // console.log(response)
    if (response ) {
      return response;
    }
    throw new Error(response.message || 'Failed to create vehicle');
  } catch (error) {
    console.error('Profile update error:', error);
    throw error;
  }
}

export async function getProductsByStatusApi(status, token) {
  try {
    // Encode the status parameter in case it has special characters (though unlikely for your enum)
    const encodedStatus = encodeURIComponent(status);
    const response = await fetchFromServer(`/inwarding/status/${encodedStatus}`, 'GET', null, token); // Adjust base path '/products' if needed

    // Assuming fetchFromServer handles basic response checking and parsing
    if (response && typeof response === 'object') {
        return response; // Should return { success: boolean, status: string, count: number, products: ProductItem[] }
    } else {
        console.error('Unexpected response format from getProductsByStatusApi:', response);
        return { success: false, message: 'Invalid response format from server.' }; // Return a standard error structure
    }
  } catch (error) {
    console.error(`Get products by status (${status}) error:`, error);
    return { success: false, message: error.message || 'Failed to fetch products by status.' }; // Return standard error structure
  }
}

// export async function getProductsByStatusApi(status, token) {
//   try {
//     // Encode the status parameter in case it has special characters (though unlikely for your enum)
//     const encodedStatus = encodeURIComponent(status);
//     const response = await fetchFromServer(`/inwarding/status/${encodedStatus}`, 'GET', null, token); // Adjust base path '/products' if needed

//     // Assuming fetchFromServer handles basic response checking and parsing
//     if (response && typeof response === 'object') {
//         return response; // Should return { success: boolean, status: string, count: number, products: ProductItem[] }
//     } else {
//         console.error('Unexpected response format from getProductsByStatusApi:', response);
//         return { success: false, message: 'Invalid response format from server.' }; // Return a standard error structure
//     }
//   } catch (error) {
//     console.error(`Get products by status (${status}) error:`, error);
//     return { success: false, message: error.message || 'Failed to fetch products by status.' }; // Return standard error structure
//   }
// }


// You might also want a helper for updating status
export async function createHistoricalEntryApi (data, token) {
    try {
        // Assuming fetchFromServer can handle PATCH and body
        const response = await fetchFromServer(`/inventory/historical-entry`, 'POST', data, token); // Adjust base path '/products' if needed

        if (response && typeof response === 'object') {
            return response; // Should return { success: boolean, message: string, count: number }
        } else {
             console.error('Unexpected response format from updateProductsStatusApi:', response);
             return { success: false, message: 'Invalid response format from server.' };
        }
    } catch (error) {
        console.error('Update products status error:', error);
        return { success: false, message: error.message || 'Failed to update product status.' };
    }
}

export async function getVehicleModelDefinitionsApi(token) {
  try {
    // Adjust endpoint if your route is different (e.g., just '/vehicle-model-definitions')
    const response = await fetchFromServer('/vehicle-model-definitions', 'GET', null, token);

    // Assuming fetchFromServer returns the parsed JSON or throws on HTTP error
    if (response && response.success && Array.isArray(response.modelDefinitions)) {
      console.log("Fetched Vehicle Models:", response);
      return response; // Return the successful response object
    } else {
      // Handle cases where the API might return success:false or unexpected structure
      console.error('Failed to get vehicle models or invalid format:', response);
      throw new Error(response?.message || 'Failed to fetch vehicle model definitions.');
    }
  } catch (error) {
    console.error('getVehicleModelDefinitionsApi error:', error);
    // Re-throw or return a structured error object for the caller to handle
    // throw error; // Option 1: Re-throw
    return { success: false, message: error.message || 'An error occurred while fetching models.', modelDefinitions: [] }; // Option 2: Return error structure
  }
}


export async function assembleVehicleApi(assemblyData, token) {
  try {
    // Adjust endpoint if your route is different (e.g., '/assembly')
    const response = await fetchFromServer('/assembly', 'POST', assemblyData, token);

    // Assuming fetchFromServer returns parsed JSON or throws on HTTP error
    if (response && response.success) {
      console.log("Assemble Vehicle Response:", response);
      return response; // Return the successful response object
    } else {
      return response; // Return the full response including success/fail
       // Handle cases where the API might return success:false or unexpected structure
      //  console.error('Failed to assemble vehicle or invalid format:', response);
      //  throw new Error(response?.message || 'Failed to assemble vehicle.');
    }
  } catch (error) {
    console.error('assembleVehicleApi error:', error);
    // Re-throw or return structured error
    // throw error; // Option 1: Re-throw
    return { success: false, message: error.message || 'An error occurred during assembly.' }; // Option 2: Return error structure
  }
}

// export async function getProductsByStatusApi(status, token) {
//   try {
//      const encodedStatus = encodeURIComponent(status);
//      const response = await fetchFromServer(`/products/status/${encodedStatus}`, 'GET', null, token);
//      if (response && typeof response === 'object') return response;
//      throw new Error('Invalid response format');
//   } catch(error) { return { success: false, message: error.message || 'Failed to fetch products by status.', products:[] }; }
// }

// export async function getVehicletypeinfo(id, token){
//    if (!id) return { success: false, message: 'Vehicle Type ID is required.' };
//    try {
//        const response = await fetchFromServer(`/vehicle-types/${id}`, 'GET', null, token); // Adjust endpoint if needed
//        if (response && response.success && response.vehicleType) return response;
//        throw new Error(response?.message || 'Failed to fetch vehicle type details.');
//    } catch (error) { return { success: false, message: error.message || 'Error fetching vehicle type details.' }; }
// }

// export async function assembleVehicleApi(assemblyData, token){
//    try {
//        const response = await fetchFromServer('/assembly/assemble', 'POST', assemblyData, token);
//        if (response && typeof response === 'object') return response; // Return full response including success/fail
//        throw new Error('Invalid response format');
//    } catch (error) { return { success: false, message: error.message || 'Error during assembly.' }; }
// }

// --- NEW/UPDATED HELPER FUNCTIONS ---

/** Fetches a list of all Vehicle Types */
// export async function getAllVehicle(token) { // Renamed function
//  try {
//    const response = await fetchFromServer('/vehicle-types', 'GET', null, token); // Ensure endpoint is correct
//    if (response && response.success && Array.isArray(response.vehicleTypes)) return response;
//    throw new Error(response?.message || 'Failed to fetch vehicle types list.');
//  } catch (error) { return { success: false, message: error.message || 'Error fetching vehicle types.', vehicleTypes: [] }; }
// }

/** Fetches vehicles currently in AWAITING_PARTS status */
export async function getAwaitingPartsVehiclesApi(token) {
   try {
       const response = await fetchFromServer('/assembly/awaiting-parts', 'GET', null, token);
       if (response && response.success && Array.isArray(response.vehicles)) return response;
       throw new Error(response?.message || 'Failed to fetch awaiting vehicles.');
   } catch (error) { return { success: false, message: error.message || 'Error fetching awaiting vehicles.', vehicles: [] }; }
}

/** Checks availability of specified product types in earlier stages */
export async function checkPartAvailabilityApi(productTypeIds, token) {
   try {
       const payload = { productTypeIds };
       const response = await fetchFromServer('/inventory/check-availability', 'POST', payload, token); // Adjust endpoint if needed
       if (response && response.success && response.availability) return response;
       throw new Error(response?.message || 'Failed to check part availability.');
   } catch (error) { return { success: false, message: error.message || 'Error checking part availability.', availability: {} }; }
}

/** Adds selected parts to an existing vehicle awaiting parts */
export async function addPartsToVehicleApi(payload, token){
   try {
       const response = await fetchFromServer('/assembly/add-parts', 'PATCH', payload, token);
       if (response.success) return response; // Return full response
       else{
        return response;
       }
       throw new Error('Invalid response format');
   } catch (error) { return { success: false, message: error.message || 'Error adding parts to vehicle.' }; }
}

export async function getVehicleDetailsWithPartsApi(vehicleId, token){
  if (!vehicleId) return { success: false, message: 'Vehicle ID is required.', vehicle: null };
  try {
      const response = await fetchFromServer(`/vehicles/${vehicleId}/details`, 'GET', null, token); // Adjust endpoint if needed
      if (response && response.success && response.vehicle) {
          return response;
      }
      throw new Error(response?.message || 'Failed to fetch vehicle details.');
  } catch (error) {
      return { success: false, message: error.message || 'Error fetching vehicle details.', vehicle: null };
  }
}

export async function getVehiclesByStatusApi(status, token){
  try {
     const encodedStatus = encodeURIComponent(status);
     // *** Ensure endpoint matches your vehicle routes ***
     const response = await fetchFromServer(`/vehicles/status/${encodedStatus}`, 'GET', null, token);
     if (response && typeof response === 'object') return response;
     throw new Error('Invalid response format');
  } catch(error) { return { success: false, message: error.message || 'Failed to fetch vehicles by status.', vehicles:[] }; }
}

/** Updates the status for multiple Vehicle records */
export async function updateVehiclesStatusApi(payload, token) {
   try {
       // *** Ensure endpoint matches your vehicle routes ***
       const response = await fetchFromServer('/vehicles/status', 'PATCH', payload, token);
       if (response && typeof response === 'object') return response;
       throw new Error('Invalid response format');
   } catch (error) { return { success: false, message: error.message || 'Error updating vehicle status.' }; }
}

export async function getDashboardSummaryApi(token){
  try {
    const response = await fetchFromServer('/dashboard/summary', 'GET', null, token); // Adjust endpoint if needed
    if (response && response.success && response.summary) {
      console.log("Fetched Dashboard Summary:", response);
      return response;
    }else{
      return response;
    }
    // Handle cases where response might be missing summary even if success is true
    throw new Error(response?.message || 'Failed to fetch valid dashboard summary data.');
  } catch (error) {
    console.error('getDashboardSummaryApi error:', error);
    return { success: false, message: error.message || 'Error fetching dashboard summary.', summary: null };
  }
}

export async function getVendorDetailsApi(vendorId, token) {
  try {
      const response = await fetchFromServer(`/vendors/${vendorId}`, 'GET', null, token);
      if (response && response.success && response.vendor) return response;
      throw new Error(response?.message || 'Failed to fetch vendor details.');
  } catch (error) { return { success: false, message: error.message || 'Error fetching vendor details.' }; }
}

/** Fetch Vendor Purchase History */
export async function getVendorPurchaseHistoryApi(vendorId, token) {
  try {
      const response = await fetchFromServer(`/vendors/${vendorId}/purchase-history`, 'GET', null, token);
      if (response && response.success && Array.isArray(response.purchaseHistory)) return response;
      throw new Error(response?.message || 'Failed to fetch purchase history.');
  } catch (error) { return { success: false, message: error.message || 'Error fetching purchase history.', purchaseHistory: [] }; }
}

/** Update Vendor Details */
export async function updateVendorApi(vendorId, updateData, token) {
  try {
      const response = await fetchFromServer(`/vendors/${vendorId}`, 'PATCH', updateData, token);
      if (response && response.success && response.vendor) return response;
      throw new Error(response?.message || 'Failed to update vendor.');
  } catch (error) { return { success: false, message: error.message || 'Error updating vendor.' }; }
}

/** Fetch Product Type Details */
export async function getProductTypeDetailsApi(productTypeId, token) {
  try {
      const response = await fetchFromServer(`/product-types/${productTypeId}`, 'GET', null, token);
      if (response && response.success && response.productType) return response;
      throw new Error(response?.message || 'Failed to fetch product type details.');
  } catch (error) { return { success: false, message: error.message || 'Error fetching product type details.' }; }
}

/** Update Product Type Details */
export async function updateProductTypeApi(productTypeId, updateData, token) {
  try {
      const response = await fetchFromServer(`/product-types/${productTypeId}`, 'PATCH', updateData, token);
      if (response && response.success && response.productType) return response;
      throw new Error(response?.message || 'Failed to update product type.');
  } catch (error) { return { success: false, message: error.message || 'Error updating product type.' }; }
}

export async function findProductSuppliersApi(productTypeId, token) {
  if (!productTypeId) return { success: false, message: 'Product Type ID required.', suppliers: [] };
  try {
      // Ensure endpoint matches route, e.g., /product-types/:productTypeId/suppliers
      const response = await fetchFromServer(`/product-types/${productTypeId}/suppliers`, 'GET', null, token);
      if (response && response.success && Array.isArray(response.suppliers)) return response;
      // Handle case where API returns success but no suppliers found gracefully
      if (response && response.success && !response.suppliers) return { ...response, suppliers: [] };
      throw new Error(response?.message || 'Failed to find suppliers.');
  } catch (error) {
      return { success: false, message: error.message || 'Error finding suppliers.', suppliers: [] };
  }
}



export async function uploadProfileImage(formData, token) {
  try {
    // Create FormData to send file
    // const formData = new FormData();
    // formData.append('file', file);

    // Use fetchFromServer or your preferred fetch method
    const response = await fetchFromServer('/user/uploadimg', 'POST', formData, token);

    if (response.success ) {
      return response;
    }

    throw new Error(response.message || 'Profile image upload failed');
  } catch (error) {
    console.error('Profile image upload error:', error);
    throw error;
  }
}

export async function uploaduserProfileImage(formData, token) {
  try {
    // Create FormData to send file
    // const formData = new FormData();
    // formData.append('file', file);

    // Use fetchFromServer or your preferred fetch method
    const response = await fetchFromServer('/uploadimg-profile', 'POST', formData, token);

    if (response.success ) {
      return response;
    }

    throw new Error(response.message || 'Profile image upload failed');
  } catch (error) {
    console.error('Profile image upload error:', error);
    throw error;
  }
}


