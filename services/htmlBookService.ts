
import { Story } from '../types';
import { decode, decodeAudioData, encode } from '../utils/audioUtils'; // Import encode to use with audioData in HTML

/**
 * Generates a self-contained HTML file for the story, suitable for mobile viewing.
 * The HTML includes embedded images (base64) and audio (base64) along with
 * inline CSS and JavaScript for the slideshow functionality.
 * @param story The story object containing title and pages.
 */
export const generateHtmlBook = async (story: Story) => {
  const storyData = story.pages.map(page => ({
    text: page.text,
    imageUrl: page.imageUrl,
    audioData: page.audioData, // Base64 encoded audio
  }));

  const htmlContent = `
<!DOCTYPE html>
<html lang="ru">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${story.title}</title>
    <style>
        body {
            font-family: 'Arial', sans-serif;
            background-color: #e0ffe0; /* Bright light green */
            color: #2e7d32; /* Darker green for text */
            margin: 0;
            padding: 0;
            display: flex;
            flex-direction: column;
            align-items: center;
            min-height: 100vh;
        }
        #storybook-container {
            width: 100%;
            max-width: 800px;
            background-color: #ffffff;
            border-radius: 15px;
            box-shadow: 0 8px 16px rgba(0, 0, 0, 0.2);
            padding: 20px;
            margin: 20px;
            box-sizing: border-box;
            border: 4px solid #a5d6a7; /* Light green border */
        }
        h1 {
            color: #1b5e20; /* Even darker green */
            text-align: center;
            margin-bottom: 25px;
            font-size: 2.5em;
            text-shadow: 2px 2px 4px rgba(0,0,0,0.1);
        }
        #story-pages {
            position: relative;
            width: 100%;
            padding-bottom: 56.25%; /* 16:9 Aspect Ratio */
            background-color: #f0fdf4; /* Very light green */
            border-radius: 10px;
            overflow: hidden;
            box-shadow: 0 4px 8px rgba(0,0,0,0.1);
        }
        #story-pages img {
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            object-fit: cover;
            transition: transform 0.5s ease-in-out;
        }
        #story-pages img:hover {
             transform: scale(1.05);
        }
        #story-pages .text-overlay {
            position: absolute;
            bottom: 0;
            left: 0;
            right: 0;
            background: linear-gradient(to top, rgba(0,0,0,0.7), transparent);
            color: white;
            padding: 15px;
            font-size: 1.2em;
            text-align: center;
            line-height: 1.4;
            min-height: 30%;
            display: flex;
            align-items: center;
            justify-content: center;
            box-sizing: border-box;
        }
        #controls {
            display: flex;
            justify-content: center;
            align-items: center;
            margin-top: 25px;
            gap: 15px;
        }
        .btn {
            padding: 12px 20px;
            border: none;
            border-radius: 30px;
            font-weight: bold;
            font-size: 1.1em;
            cursor: pointer;
            transition: all 0.2s ease-in-out;
            box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
            display: flex;
            align-items: center;
            justify-content: center;
        }
        .btn:hover:not(:disabled) {
            transform: scale(1.05);
        }
        .btn:disabled {
            opacity: 0.5;
            cursor: not-allowed;
        }
        #prev-btn, #next-btn {
            background-color: #ffee58; /* Bright yellow */
            color: #333;
        }
        #prev-btn:hover:not(:disabled), #next-btn:hover:not(:disabled) {
            background-color: #ffeb3b;
        }
        #play-pause-btn {
            background-color: #8bc34a; /* Lime green */
            color: white;
        }
        #play-pause-btn:hover:not(:disabled) {
            background-color: #7cb342;
        }
        #page-indicator {
            font-size: 1.3em;
            font-weight: bold;
            color: #388e3c; /* Medium green */
        }
    </style>
</head>
<body>
    <div id="storybook-container">
        <h1>${story.title}</h1>
        <div id="story-pages">
            <!-- Story content will be injected by JavaScript -->
        </div>
        <div id="controls">
            <button id="prev-btn" class="btn">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>
              Назад
            </button>
            <button id="play-pause-btn" class="btn">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polygon points="10 8 16 12 10 16 10 8"></polygon></svg>
              Играть
            </button>
            <span id="page-indicator">1 / ${storyData.length}</span>
            <button id="next-btn" class="btn">
              Вперед
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
            </button>
        </div>
    </div>

    <script>
        const storyPages = ${JSON.stringify(storyData)};
        let currentPageIndex = 0;
        let isPlayingAudio = false;
        let audioContext = null;
        let audioSource = null;

        const storyPagesContainer = document.getElementById('story-pages');
        const prevBtn = document.getElementById('prev-btn');
        const nextBtn = document.getElementById('next-btn');
        const playPauseBtn = document.getElementById('play-pause-btn');
        const pageIndicator = document.getElementById('page-indicator');

        // Utility functions for audio decoding (copied from utils/audioUtils.ts)
        function decodeBase64(base64) {
            const binaryString = atob(base64);
            const len = binaryString.length;
            const bytes = new Uint8Array(len);
            for (let i = 0; i < len; i++) {
                bytes[i] = binaryString.charCodeAt(i);
            }
            return bytes;
        }

        async function decodeAudioData(data, ctx, sampleRate, numChannels) {
            const dataInt16 = new Int16Array(data.buffer);
            const frameCount = dataInt16.length / numChannels;
            const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

            for (let channel = 0; channel < numChannels; channel++) {
                const channelData = buffer.getChannelData(channel);
                for (let i = 0; i < frameCount; i++) {
                    channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
                }
            }
            return buffer;
        }

        function stopAudio() {
            if (audioSource) {
                audioSource.stop();
                audioSource.disconnect();
                audioSource = null;
            }
            isPlayingAudio = false;
            updatePlayPauseButton();
        }

        async function playAudio(audioBase64) {
            stopAudio(); // Stop any current audio before playing new one

            if (!audioContext) {
                audioContext = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 24000 });
            }

            try {
                const audioBytes = decodeBase64(audioBase64);
                const audioBuffer = await decodeAudioData(audioBytes, audioContext, 24000, 1);

                audioSource = audioContext.createBufferSource();
                audioSource.buffer = audioBuffer;
                audioSource.connect(audioContext.destination);
                audioSource.onended = () => {
                    isPlayingAudio = false;
                    updatePlayPauseButton();
                };
                audioSource.start();
                isPlayingAudio = true;
            } catch (error) {
                console.error("Ошибка воспроизведения аудио:", error);
                isPlayingAudio = false;
            } finally {
                updatePlayPauseButton();
            }
        }

        function updatePlayPauseButton() {
            if (isPlayingAudio) {
                playPauseBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="10" y1="15" x2="10" y2="9"></line><line x1="14" y1="15" x2="14" y2="9"></line></svg> Пауза';
            } else {
                playPauseBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polygon points="10 8 16 12 10 16 10 8"></polygon></svg> Играть';
            }
            playPauseBtn.disabled = !storyPages[currentPageIndex].audioData;
        }

        function showPage(index) {
            if (index < 0 || index >= storyPages.length) return;

            currentPageIndex = index;
            const page = storyPages[currentPageIndex];

            // Fix: Use string concatenation to prevent TypeScript from attempting to resolve
            // variables (like 'page', 'index') that are part of the inner JavaScript's scope
            storyPagesContainer.innerHTML =
                '<img src="' + page.imageUrl + '" alt="Слайд истории ' + (index + 1) + '" />' +
                '<div class="text-overlay">' + page.text + '</div>';

            // Fix: Use string concatenation for textContent
            pageIndicator.textContent = (currentPageIndex + 1) + ' / ' + storyPages.length;
            prevBtn.disabled = currentPageIndex === 0;
            nextBtn.disabled = currentPageIndex === storyPages.length - 1;

            if (page.audioData) {
                playAudio(page.audioData);
            } else {
                stopAudio();
            }
        }

        prevBtn.addEventListener('click', () => showPage(currentPageIndex - 1));
        nextBtn.addEventListener('click', () => showPage(currentPageIndex + 1));
        playPauseBtn.addEventListener('click', () => {
            if (isPlayingAudio) {
                stopAudio();
            } else {
                if (storyPages[currentPageIndex].audioData) {
                    playAudio(storyPages[currentPageIndex].audioData);
                }
            }
        });

        // Initial load
        showPage(0);
    </script>
</body>
</html>
  `;

  const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${story.title.replace(/\s/g, '_')}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};
