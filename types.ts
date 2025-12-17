
export interface StoryInput {
  childName: string;
  childPhotoBase64: string | null;
  childPhotoMimeType: string | null;
  storyTheme: string;
}

export interface StoryPage {
  text: string;
  imageUrl: string;
  audioData?: string; // Base64 encoded audio data
}

export interface Story {
  title: string;
  pages: StoryPage[];
}
