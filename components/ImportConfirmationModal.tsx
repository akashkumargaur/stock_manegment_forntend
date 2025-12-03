// components/ImportConfirmationModal.tsx

import React from 'react';

interface ImportConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  partNames: string[];
}

const ImportConfirmationModal: React.FC<ImportConfirmationModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  partNames,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center">
      <div className="bg-white p-6 rounded-lg shadow-xl w-full max-w-lg max-h-[80vh] flex flex-col">
        <h2 className="text-2xl font-bold mb-4 text-gray-800">Confirm Imported Parts</h2>
        <p className="mb-4 text-gray-600">
          We found the following parts in your file. Please review the list before adding them to your model.
        </p>

        {/* Scrollable list of parts */}
        <div className="flex-grow overflow-y-auto border rounded-md p-3 bg-gray-50 mb-4">
          {partNames.length > 0 ? (
            <ul className="list-disc list-inside space-y-1">
              {partNames.map((name, index) => (
                <li key={index} className="text-gray-700">{name}</li>
              ))}
            </ul>
          ) : (
            <p className="text-gray-500 text-center">No valid part names were found in the file.</p>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex justify-end gap-4 mt-2">
          <button
            onClick={onClose}
            className="px-6 py-2 bg-gray-300 text-gray-800 rounded-md hover:bg-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-400"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={partNames.length === 0}
            className="px-6 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            Confirm & Add Parts
          </button>
        </div>
      </div>
    </div>
  );
};

export default ImportConfirmationModal;