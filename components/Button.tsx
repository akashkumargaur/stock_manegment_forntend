import React from 'react';
import { Loader2 } from 'lucide-react'; // Assuming you're using lucide-react for icons

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  loading?: boolean;
  children: React.ReactNode;
}

const Button: React.FC<ButtonProps> = ({ 
  children, 
  loading = false, 
  disabled, 
  ...props 
}) => {
  return (
    <div className="w-full max-w-[318px] mt-4">
      <button
        {...props}
        disabled={loading || disabled}
        className="gap-2.5 flex items-center justify-center self-stretch p-2.5 mt-4 max-w-full text-lg font-medium leading-none text-center text-white bg-[#FF7500] rounded-[10px] shadow-[0px_4px_4px_rgba(0,0,0,0.25)] w-[318px] disabled:opacity-50"
      >
        {loading ? (
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        ) : null}
        {children}
      </button>
    </div>
  );
};

export default Button;