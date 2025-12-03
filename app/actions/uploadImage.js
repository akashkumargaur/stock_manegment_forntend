// app/actions/uploadImage.js
'use server'

import { revalidatePath } from 'next/cache'
import { fetchFromServer } from '../api/LoginApi'

export async function uploadProfileImage(formData, token) {
  // Get the file from FormData
  const file = formData.get('file')

  // Validate file
  if (!file || !(file instanceof File)) {
    return { 
      success: false, 
      message: 'No file uploaded' 
    }
  }

  console.log('hell0o',formData);

  try {
    // Create a new FormData object to send
    // const uploadFormData = new FormData()
    // uploadFormData.append('file', file)

    const response = await fetchFromServer('/uploadimg', 'POST', formData, token);

    

    revalidatePath('/settings')

    // if (response.success) {
    //   // Revalidate the current path to refresh server-side data
      
    //   return response;
    // }

    return response
  } catch (error) {
    console.error('Upload error:', error)
    return { 
      success: false, 
      message: 'Failed to upload image' 
    }
  }
}