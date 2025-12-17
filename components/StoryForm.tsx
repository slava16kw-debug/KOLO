
import React, { useState, useCallback, useRef } from 'react';
import { StoryInput } from '../types';

interface StoryFormProps {
  onSubmit: (input: StoryInput) => void;
}

export const StoryForm: React.FC<StoryFormProps> = ({ onSubmit }) => {
  const [childName, setChildName] = useState('');
  const [childPhoto, setChildPhoto] = useState<File | null>(null);
  const [childPhotoPreview, setChildPhotoPreview] = useState<string | null>(null);
  const [storyTheme, setStoryTheme] = useState('');
  const [isValidating, setIsValidating] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setChildPhoto(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setChildPhotoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    } else {
      setChildPhoto(null);
      setChildPhotoPreview(null);
    }
  }, []);

  const handleSubmit = useCallback(async (event: React.FormEvent) => {
    event.preventDefault();
    setIsValidating(true);

    if (!childName.trim() || !storyTheme.trim() || !childPhoto) {
      alert("Пожалуйста, заполните все поля и загрузите фотографию.");
      setIsValidating(false);
      return;
    }

    let childPhotoBase64: string | null = null;
    let childPhotoMimeType: string | null = null;

    if (childPhoto) {
      const reader = new FileReader();
      reader.readAsDataURL(childPhoto);
      await new Promise<void>((resolve) => {
        reader.onloadend = () => {
          if (reader.result) {
            // Remove the data URL prefix (e.g., "data:image/jpeg;base64,")
            const base64String = (reader.result as string).split(',')[1];
            childPhotoBase64 = base64String;
            childPhotoMimeType = childPhoto.type;
          }
          resolve();
        };
      });
    }

    if (childPhotoBase64) {
      onSubmit({
        childName,
        childPhotoBase64,
        childPhotoMimeType,
        storyTheme,
      });
    } else {
      alert("Не удалось обработать фотографию ребенка. Пожалуйста, попробуйте еще раз.");
      setIsValidating(false);
    }
  }, [childName, childPhoto, storyTheme, onSubmit]);

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-2xl bg-white p-6 md:p-8 rounded-xl shadow-2xl space-y-6 border-4 border-green-300">
      <div className="text-center text-2xl font-bold text-green-700 mb-6">
        Давайте создадим волшебную историю для вашего малыша!
      </div>

      <div>
        <label htmlFor="childName" className="block text-green-600 text-lg font-semibold mb-2">
          Имя вашего ребенка:
        </label>
        <input
          type="text"
          id="childName"
          value={childName}
          onChange={(e) => setChildName(e.target.value)}
          required
          className="w-full p-3 border-2 border-green-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 bg-green-50 text-green-800 placeholder-green-400 text-lg"
          placeholder="например, Лиза, Максим"
        />
      </div>

      <div>
        <label className="block text-green-600 text-lg font-semibold mb-2">
          Фотография вашего ребенка:
        </label>
        <div className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-green-400 rounded-lg bg-green-50 h-48 relative">
          <input
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            required
            className="hidden"
            ref={fileInputRef}
          />
          {childPhotoPreview ? (
            <img src={childPhotoPreview} alt="Предварительный просмотр ребенка" className="max-h-full max-w-full object-contain rounded-md" />
          ) : (
            <div className="text-center text-green-500">
              <p className="mb-2 text-sm md:text-base">Загрузите четкое фото лица вашего ребенка.</p>
              <button
                type="button"
                onClick={triggerFileInput}
                className="px-4 py-2 bg-green-500 text-white font-bold rounded-full shadow-md hover:bg-green-600 transition-colors duration-200 text-base"
              >
                Выбрать фото
              </button>
            </div>
          )}
          {childPhotoPreview && (
            <button
              type="button"
              onClick={() => {
                setChildPhoto(null);
                setChildPhotoPreview(null);
                if (fileInputRef.current) fileInputRef.current.value = '';
              }}
              className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full text-xs hover:bg-red-600"
              aria-label="Удалить фото"
            >
              &times;
            </button>
          )}
        </div>
      </div>

      <div>
        <label htmlFor="storyTheme" className="block text-green-600 text-lg font-semibold mb-2">
          Какое приключение ждет их?
        </label>
        <textarea
          id="storyTheme"
          value={storyTheme}
          onChange={(e) => setStoryTheme(e.target.value)}
          required
          rows={4}
          className="w-full p-3 border-2 border-green-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 bg-green-50 text-green-800 placeholder-green-400 text-lg resize-y"
          placeholder="например, учится делиться игрушками, преодолевает стеснительность, храбр в темноте, исследует волшебный лес."
        ></textarea>
      </div>

      <button
        type="submit"
        className="w-full py-4 bg-green-600 text-white font-extrabold text-xl rounded-full shadow-lg hover:bg-green-700 transition-colors duration-300 transform hover:scale-105"
        disabled={isValidating}
      >
        {isValidating ? 'Генерируем историю...' : 'Сгенерировать мою волшебную историю!'}
      </button>
    </form>
  );
};