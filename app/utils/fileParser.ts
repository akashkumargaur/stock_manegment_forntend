// app/utils/fileParser.ts

import * as XLSX from 'xlsx';
import { toast } from 'react-hot-toast';

// Define a type alias for a row from the spreadsheet. (No changes here)
type SheetCell = string | number | boolean | undefined;
type SheetRow = SheetCell[];

/**
 * Parses an uploaded Excel or CSV file to extract part names.
 * This version assumes part names are in the SECOND column (index 1) of the first sheet.
 * @param file The file object from the file input.
 * @returns A Promise that resolves with an array of part names (strings).
 */
export const parseSpreadsheetFile = (file: File): Promise<string[]> => {
  return new Promise((resolve, reject) => {
    // Check for valid spreadsheet file type (no changes here)
    const validExtensions = ['xlsx', 'xls', 'csv'];
    const fileExtension = file.name.split('.').pop()?.toLowerCase();
    
    if (!fileExtension || !validExtensions.includes(fileExtension)) {
      const errorMsg = 'Invalid file type. Please upload an Excel (.xlsx, .xls) or CSV file.';
      toast.error(errorMsg);
      return reject(new Error(errorMsg));
    }

    const reader = new FileReader();

    reader.onload = (event) => {
      try {
        const data = event.target?.result;
        if (!data) throw new Error("File could not be read.");
        
        const workbook = XLSX.read(data, { type: 'binary' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        
        const jsonRows: SheetRow[] = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
        
        // --- THIS IS THE CORRECTED LOGIC ---
        const partNames = jsonRows
          // CHANGE 1: Skip the first 2 rows (the main title and the header row)
          .slice(2) 
          // CHANGE 2: Get data from the THIRD column (index 2)
          .map(row => row[2]) 
          // CHANGE 3: Filter out any empty rows or non-string values
          .filter(
            (name): name is string => 
              typeof name === 'string' && name.trim() !== ''
          );

        if (partNames.length === 0) {
            toast.error("Could not find any part names in the uploaded spreadsheet.");
        }
        resolve(partNames);
      } catch (error) {
        console.error("Error parsing spreadsheet:", error);
        toast.error("There was an error processing the file.");
        reject(error);
      }
    };

    reader.onerror = (error) => {
      console.error("FileReader error:", error);
      reject(error);
    };

    reader.readAsBinaryString(file);
  });
};