import React from 'react';

interface InputFieldProps {
  type: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  'aria-label': string;
  icon?: React.ReactNode;
  endIcon?: React.ReactNode; // Added endIcon prop
}

const InputField: React.FC<InputFieldProps> = ({
  type,
  value,
  onChange,
  placeholder,
  'aria-label': ariaLabel,
  icon,
  endIcon, // Destructuring the endIcon prop
}) => {
  return (
    <div className="relative w-full">
      <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
        {icon}
      </div>
      <input
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className={`w-full py-3 px-10 border rounded-md focus:outline-none focus:ring-2 focus:ring-orange-300 ${
          endIcon ? 'pr-10' : '' // Add right padding if endIcon exists
        }`}
      />
      {endIcon && (
        <div className="absolute right-3 top-1/2 -translate-y-1/2">
          {endIcon}
        </div>
      )}
    </div>
  );
};

export default InputField;