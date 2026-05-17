import React from 'react';

export default function Button({ children, type = 'button', onClick, variant = 'primary', className = '', fullWidth = false }) {
  const baseStyle = "px-4 py-2 rounded-md font-medium text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2";
  const variants = {
    primary: "bg-[#7C3AED] text-white hover:bg-[#6D28D9] focus:ring-[#7C3AED]",
    secondary: "bg-gray-100 text-gray-700 hover:bg-gray-200 focus:ring-gray-500",
    outline: "border border-gray-300 text-gray-700 hover:bg-gray-50 focus:ring-[#7C3AED]"
  };
  
  const widthClass = fullWidth ? "w-full" : "";

  return (
    <button
      type={type}
      onClick={onClick}
      className={`${baseStyle} ${variants[variant]} ${widthClass} ${className}`}
    >
      {children}
    </button>
  );
}
