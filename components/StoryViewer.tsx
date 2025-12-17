
import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Story } from '../types';
import { decodeAudioData, decode } from '../utils/audioUtils';

interface StoryViewerProps {
  story: Story;
  onReset: () => void;
  onDownloadHtmlBook: (story: Story) => void; // Changed prop name
}

const AudioContext = window.AudioContext || (window as any).webkitAudioContext;

export const StoryViewer: React.FC<StoryViewerProps> = ({ story, onReset, onDownloadHtmlBook }) => {
  const [currentPageIndex, setCurrentPageIndex] = useState(0);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const currentAudioBufferRef = useRef<AudioBuffer | null>(null);

  const currentPage = story.pages[currentPageIndex];
  const totalPages = story.pages.length;

  // Initialize AudioContext
  useEffect(() => {
    if (!audioContextRef.current) {
      audioContextRef.current = new AudioContext({ sampleRate: 24000 });
    }
    return () => {
      // Clean up AudioContext on unmount or story change
      if (audioSourceRef.current) {
        audioSourceRef.current.stop();
        audioSourceRef.current.disconnect();
        audioSourceRef.current = null;
      }
      if (audioContextRef.current) {
        audioContextRef.current.close().catch(e => console.error("Ошибка закрытия AudioContext:", e));
        audioContextRef.current = null;
      }
    };
  }, [story]); // Re-initialize if story changes, which implicitly covers unmount.

  const playAudio = useCallback(async (audioData: string) => {
    if (!audioContextRef.current) return;

    // Stop any currently playing audio
    if (audioSourceRef.current) {
      audioSourceRef.current.stop();
      audioSourceRef.current.disconnect();
      audioSourceRef.current = null;
    }

    try {
      const audioBuffer = await decodeAudioData(
        decode(audioData),
        audioContextRef.current,
        24000, // sampleRate
        1      // numChannels
      );
      currentAudioBufferRef.current = audioBuffer;

      const source = audioContextRef.current.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(audioContextRef.current.destination);
      source.onended = () => {
        setIsPlayingAudio(false);
        audioSourceRef.current = null;
      };
      source.start();
      audioSourceRef.current = source;
      setIsPlayingAudio(true);
    } catch (error) {
      console.error("Ошибка воспроизведения аудио:", error);
      setIsPlayingAudio(false);
    }
  }, []);

  // Auto-play audio when page changes
  useEffect(() => {
    if (currentPage.audioData) {
      playAudio(currentPage.audioData);
    } else {
      setIsPlayingAudio(false);
      if (audioSourceRef.current) {
        audioSourceRef.current.stop();
        audioSourceRef.current.disconnect();
        audioSourceRef.current = null;
      }
    }
  }, [currentPage, playAudio]);

  const handleNextPage = useCallback(() => {
    setCurrentPageIndex((prevIndex) => Math.min(prevIndex + 1, totalPages - 1));
  }, [totalPages]);

  const handlePrevPage = useCallback(() => {
    setCurrentPageIndex((prevIndex) => Math.max(prevIndex - 1, 0));
  }, []);

  const handleTogglePlayPause = useCallback(() => {
    if (isPlayingAudio) {
      if (audioSourceRef.current) {
        audioSourceRef.current.stop();
        audioSourceRef.current.disconnect();
        audioSourceRef.current = null;
      }
      setIsPlayingAudio(false);
    } else {
      if (currentPage.audioData) {
        playAudio(currentPage.audioData);
      }
    }
  }, [isPlayingAudio, currentPage.audioData, playAudio]);

  return (
    <div className="w-full max-w-4xl bg-white rounded-xl shadow-2xl p-4 md:p-8 flex flex-col items-center justify-between border-4 border-green-300">
      <h2 className="text-3xl md:text-4xl font-extrabold text-green-800 mb-6 text-center leading-tight">
        {story.title}
      </h2>

      <div className="relative w-full aspect-w-16 aspect-h-9 bg-green-50 rounded-lg shadow-inner overflow-hidden mb-6">
        <img
          src={currentPage.imageUrl}
          alt={`Слайд истории ${currentPageIndex + 1}`}
          className="w-full h-full object-cover transition-transform duration-500 ease-in-out transform hover:scale-105"
        />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-4 text-white text-lg md:text-xl font-semibold text-center leading-relaxed">
          {currentPage.text}
        </div>
      </div>

      <div className="flex items-center justify-center w-full mb-6">
        <button
          onClick={handlePrevPage}
          disabled={currentPageIndex === 0}
          className="p-3 bg-yellow-400 text-green-800 rounded-full shadow-lg hover:bg-yellow-500 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed mx-2 transform hover:scale-110"
          aria-label="Предыдущая страница"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        <button
          onClick={handleTogglePlayPause}
          className="p-3 bg-lime-400 text-green-800 rounded-full shadow-lg hover:bg-lime-500 transition-colors duration-200 mx-2 transform hover:scale-110"
          aria-label={isPlayingAudio ? "Приостановить аудио" : "Воспроизвести аудио"}
          disabled={!currentPage.audioData}
        >
          {isPlayingAudio ? (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          )}
        </button>

        <span className="text-xl font-bold text-green-700 mx-4">
          {currentPageIndex + 1} / {totalPages}
        </span>

        <button
          onClick={handleNextPage}
          disabled={currentPageIndex === totalPages - 1}
          className="p-3 bg-yellow-400 text-green-800 rounded-full shadow-lg hover:bg-yellow-500 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed mx-2 transform hover:scale-110"
          aria-label="Следующая страница"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 w-full justify-center mt-6">
        <button
          onClick={() => onDownloadHtmlBook(story)}
          className="flex-1 py-3 px-6 bg-green-500 text-white font-bold rounded-full shadow-lg hover:bg-green-600 transition-colors duration-200 transform hover:scale-105 flex items-center justify-center text-lg"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          Скачать как HTML-книгу
        </button>
        <button
          onClick={onReset}
          className="flex-1 py-3 px-6 bg-red-400 text-white font-bold rounded-full shadow-lg hover:bg-red-500 transition-colors duration-200 transform hover:scale-105 flex items-center justify-center text-lg"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004 12c0 2.21.816 4.215 2.152 5.748m.997-6.997h4.483l1.905-1.905m-3.905 1.905L12.98 12.01l.997.997m5.905-5.905L19.5 7.5l-1.905 1.905m-3.905-1.905h4.483l1.905-1.905M12.98 12.01L14.98 14l-1.905 1.905m-3.905-1.905h4.483l1.905-1.905m-3.905 1.905L12.98 12.01l.997.997" />
          </svg>
          Создать новую историю
        </button>
      </div>
    </div>
  );
};