"use client";

import { ReactNode } from "react";

interface ButtonProps {
  children: ReactNode;
  variant: "primary" | "outline";
  onClick?: () => void;
  className?: string;
}
const buttonStyles={
  "primary":"bg-blue-600 dark:bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors",
  "outline":"border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 px-8 py-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
}

export const Button = ({ children, variant, onClick, className }: ButtonProps) => {
  return (
    <button
      className={`${buttonStyles[variant]} ${className}`}
      onClick={onClick}
    >
      {children}
    </button>
  );
};
