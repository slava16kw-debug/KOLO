
import React, { useState, useCallback, useEffect } from 'react';
import { GoogleGenAI, GenerateContentResponse, Modality } from '@google/genai';
import { StoryForm } from './components/StoryForm';
import { StoryViewer } from './components/StoryViewer';
import { LoadingSpinner } from './components/LoadingSpinner';
import { Story, StoryPage, StoryInput } from './types';
import { generateHtmlBook } from './services/htmlBookService'; // Changed from pdfService
import { decodeAudioData, decode } from './utils/audioUtils';

// Fix: Define the AIStudio interface as expected by the environment.
interface AIStudio {
  hasSelectedApiKey: () => Promise<boolean>;
  openSelectKey: () => Promise<void>;
  getHostUrl: () => Promise<string>; // Assuming this returns a string
  getModelQuota: () => Promise<any>; // Type might need refinement based on actual usage
}

interface GlobalWindow extends Window {
  aistudio?: AIStudio;
}
declare const window: GlobalWindow;

const App: React.FC = () => {
  const [story, setStory] = useState<Story | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [apiKeySelected, setApiKeySelected] = useState(false);

  useEffect(() => {
    const checkApiKey = async () => {
      if (window.aistudio) {
        const hasKey = await window.aistudio.hasSelectedApiKey();
        setApiKeySelected(hasKey);
      } else {
        // Assume API_KEY is present if not in aistudio environment
        setApiKeySelected(true);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    checkApiKey();
  }, []);

  const selectApiKey = useCallback(async () => {
    if (window.aistudio) {
      await window.aistudio.openSelectKey();
      // Assume selection was successful, proceed to app.
      setApiKeySelected(true);
      setError(null);
    } else {
      setError("Среда AI Studio не обнаружена. Невозможно выбрать ключ API.");
    }
  }, []);

  const generateStory = useCallback(async (input: StoryInput) => {
    setLoading(true);
    setError(null);
    setStory(null);

    if (!apiKeySelected && window.aistudio) {
      setError("Пожалуйста, сначала выберите ключ API.");
      setLoading(false);
      return;
    }

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

      // 1. Generate Story Text
      const textPrompt = `Создайте короткую, веселую и поучительную сказку для ребенка по имени ${input.childName} (2-8 лет).
      История должна быть о ${input.storyTheme || 'распространенной детской проблеме, такой как умение делиться, храбрость или доброта'} и о том, как ${input.childName} ее преодолевает.
      Включите волшебные элементы и персонажей.
      Сказка должна быть разделена на 4-5 отдельных абзацев или сцен.
      Каждый абзац должен подходить для отдельного слайда в книге сказок.
      Будьте позитивны и дайте простую мораль.
      Примеры проблем: ${input.childName} боится темноты, ${input.childName} учится делиться игрушками, ${input.childName} стесняется.
      Сказка должна иметь введение, испытание, помощь, решение и счастливый конец.
      Пожалуйста, выведите только текст истории, четко разделяя абзацы.`;

      const textResponse: GenerateContentResponse = await ai.models.generateContent({
        model: 'gemini-3-pro-preview', // Complex text tasks
        contents: { parts: [{ text: textPrompt }] },
      });
      const rawStoryText = textResponse.text || "Упс! Не удалось сгенерировать текст истории.";
      const paragraphs = rawStoryText.split(/\n\s*\n/).filter(p => p.trim() !== '');

      if (paragraphs.length === 0) {
        throw new Error("Не удалось сгенерировать абзацы истории.");
      }

      const generatedPages: StoryPage[] = [];
      let childImageCount = 0;

      for (let i = 0; i < paragraphs.length; i++) {
        const paragraph = paragraphs[i].trim();
        let imageUrl: string | undefined;
        let audioUrl: string | undefined;

        // 2. Generate Image for the slide
        let imagePrompt = `Веселая, причудливая и красочная иллюстрация, изображающая сцену: "${paragraph}". Стиль для 5-летнего ребенка.`;

        // Incorporate child's image on specific slides (e.g., slide 1 and another random one)
        if (input.childPhotoBase64 && (i === 0 || (childImageCount < 2 && Math.random() > 0.5 && i < paragraphs.length -1))) {
            imagePrompt = `Веселая, причудливая и красочная иллюстрация с изображением главного героя-ребенка, похожего на предоставленное изображение: "${paragraph}". Стиль для 5-летнего ребенка.`;
            childImageCount++;
            const imageParts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [
                { text: imagePrompt },
                { inlineData: { mimeType: input.childPhotoMimeType, data: input.childPhotoBase64 } }
            ];

            const imageResponse = await ai.models.generateContent({
                model: 'gemini-3-pro-image-preview', // High-quality image generation and editing
                contents: { parts: imageParts },
                config: {
                    imageConfig: {
                        aspectRatio: "16:9",
                        imageSize: "1K"
                    },
                },
            });

            const imagePart = imageResponse.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
            if (imagePart?.inlineData) {
                imageUrl = `data:${imagePart.inlineData.mimeType};base64,${imagePart.inlineData.data}`;
            } else {
                console.warn("Не удалось сгенерировать изображение ребенка, используется общее волшебное изображение.");
                // Fallback: Generate a generic magical image if child's image failed
                const genericImageResponse = await ai.models.generateContent({
                    model: 'gemini-3-pro-image-preview',
                    contents: { parts: [{ text: `Волшебный персонаж из сцены истории: "${paragraph}". Веселый, причудливый и красочный. Стиль для 5-летнего ребенка.` }] },
                    config: { imageConfig: { aspectRatio: "16:9", imageSize: "1K" } },
                });
                const genericImagePart = genericImageResponse.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
                if (genericImagePart?.inlineData) {
                    imageUrl = `data:${genericImagePart.inlineData.mimeType};base64,${genericImagePart.inlineData.data}`;
                }
            }
        } else {
            // Generic magical character image
            const genericImageResponse = await ai.models.generateContent({
                model: 'gemini-3-pro-image-preview',
                contents: { parts: [{ text: imagePrompt }] },
                config: { imageConfig: { aspectRatio: "16:9", imageSize: "1K" } },
            });
            const genericImagePart = genericImageResponse.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
            if (genericImagePart?.inlineData) {
                imageUrl = `data:${genericImagePart.inlineData.mimeType};base64,${genericImagePart.inlineData.data}`;
            }
        }

        // Fallback to a placeholder if no image was generated
        if (!imageUrl) {
            imageUrl = `https://picsum.photos/800/450?random=${i}`; // Placeholder image
        }

        // 3. Generate Audio for the slide text
        try {
          const audioResponse: GenerateContentResponse = await ai.models.generateContent({
            model: "gemini-2.5-flash-preview-tts", // Text-to-speech model
            contents: [{ parts: [{ text: paragraph }] }],
            config: {
              responseModalities: [Modality.AUDIO],
              speechConfig: {
                  voiceConfig: {
                    prebuiltVoiceConfig: { voiceName: 'Puck' }, // A cheerful voice
                  },
              },
            },
          });

          const audioPart = audioResponse.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
          if (audioPart) {
            audioUrl = audioPart; // Store base64 audio data
          }
        } catch (audioError) {
          console.error("Ошибка генерации аудио для абзаца:", audioError);
          // Continue without audio if generation fails
        }

        generatedPages.push({
          text: paragraph,
          imageUrl: imageUrl,
          audioData: audioUrl,
        });
      }

      setStory({
        title: `Волшебное приключение ${input.childName}`,
        pages: generatedPages,
      });

    } catch (e: any) {
      console.error("Ошибка генерации истории:", e);
      // Check for API key errors from Veo video generation guidance
      if (e.message && typeof e.message === 'string' && e.message.includes('Requested entity was not found.')) {
        setError("Ошибка ключа API: Пожалуйста, выберите действительный платный ключ API из проекта GCP. См. информацию о выставлении счетов на ai.google.dev/gemini-api/docs/billing.");
        setApiKeySelected(false); // Reset key selection state
      } else {
        setError(e.message || "Произошла непредвиденная ошибка во время генерации истории.");
      }
    } finally {
      setLoading(false);
    }
  }, [apiKeySelected]);

  const resetStory = useCallback(() => {
    setStory(null);
    setError(null);
  }, []);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-4 bg-gradient-to-br from-green-100 to-lime-200">
      <h1 className="text-4xl md:text-5xl font-extrabold text-green-800 drop-shadow-lg mb-8 text-center leading-tight">
        Мой Волшебный Создатель Сказок
      </h1>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg relative mb-6 w-full max-w-2xl text-center" role="alert">
          <span className="block sm:inline">{error}</span>
          {error.includes("ключа API") && window.aistudio && (
            <button
              onClick={selectApiKey}
              className="mt-3 px-4 py-2 bg-red-600 text-white font-bold rounded-lg hover:bg-red-700 transition-colors duration-200"
            >
              Выбрать ключ API
            </button>
          )}
        </div>
      )}

      {!apiKeySelected && window.aistudio && !loading && (
        <div className="bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded-lg relative mb-6 w-full max-w-2xl text-center" role="alert">
          <p>Пожалуйста, выберите ключ API для использования приложения. Для этого требуется платный проект GCP.</p>
          <a
            href="https://ai.google.dev/gemini-api/docs/billing"
            target="_blank"
            rel="noopener noreferrer"
            className="text-yellow-800 underline hover:text-yellow-900 block mt-2"
          >
            Информация о выставлении счетов
          </a>
          <button
            onClick={selectApiKey}
            className="mt-4 px-6 py-3 bg-yellow-500 text-white font-bold rounded-full shadow-md hover:bg-yellow-600 transition-colors duration-200"
          >
            Выбрать ключ API
          </button>
        </div>
      )}

      {loading && <LoadingSpinner />}

      {!loading && !story && apiKeySelected && (
        <StoryForm onSubmit={generateStory} />
      )}

      {!loading && story && (
        <StoryViewer story={story} onReset={resetStory} onDownloadHtmlBook={() => generateHtmlBook(story)} />
      )}
    </div>
  );
};

export default App;