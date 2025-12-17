
import React, { useState, useEffect } from 'react';

const loadingMessages = [
  "Собираем звездную пыль и мечты...",
  "Шепчемся с волшебными существами...",
  "Рисуем красочные сцены для вашей истории...",
  "Составляем слова чуда и мудрости...",
  "Убеждаемся, что каждая страница сверкает!",
  "Учим маленьких героев сиять...",
  "Почти готово, ваше приключение ждет!",
];

export const LoadingSpinner: React.FC = () => {
  const [messageIndex, setMessageIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setMessageIndex((prevIndex) => (prevIndex + 1) % loadingMessages.length);
    }, 3000); // Change message every 3 seconds
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex flex-col items-center justify-center p-8 bg-green-50 rounded-xl shadow-inner text-green-700 w-full max-w-lg border-2 border-green-200">
      <div className="relative flex justify-center items-center mb-6 w-24 h-24">
        {/* Outer pulsating circle */}
        <div className="absolute w-full h-full rounded-full bg-green-400 opacity-75 animate-ping"></div>
        {/* Inner static circle with a star */}
        <div className="relative w-20 h-20 rounded-full bg-green-600 flex items-center justify-center text-white">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-10 w-10 animate-spin-slow"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.538 1.118l-2.8-2.034a1 1 0 00-1.176 0l-2.8 2.034c-.783.57-1.838-.197-1.538-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.381-1.81.588-1.81h3.462a1 1 0 00.95-.69l1.07-3.292z" />
          </svg>
        </div>
      </div>
      <p className="text-xl font-semibold text-center mt-4 px-4">
        {loadingMessages[messageIndex]}
      </p>
    </div>
  );
};