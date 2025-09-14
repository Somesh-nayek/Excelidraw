import { type JSX } from "react";

export function Card1({
 icon,
 title,
 description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}): JSX.Element {
  return (
    <div
                className="bg-white dark:bg-gray-900 p-8 rounded-xl shadow-sm hover:shadow-md dark:hover:shadow-gray-800/20 transition-shadow border dark:border-gray-700"
              >
                <div className="text-blue-600 dark:text-blue-400 mb-4">
                  {icon}
                </div>
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-3">
                  {title}
                </h3>
                <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                  {description}
                </p>
              </div>
  );
}
