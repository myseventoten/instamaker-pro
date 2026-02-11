
export type LayoutSection = 
  | 'top-left' | 'top-center' | 'top-right'
  | 'middle-left' | 'middle-center' | 'middle-right'
  | 'bottom-left' | 'bottom-center' | 'bottom-right';

export interface AdminSettings {
  // Content Slide Typography
  fontSize: number;
  lineHeight: number;
  letterSpacing: number;
  padding: number;
  contentFont: string;
  
  // Title Slide Typography
  titleFontSize: number;
  titleLineHeight: number;
  titlePadding: number;
  titleLetterSpacing: number;
  titleFont: string;

  // Global Image Tone
  imageBrightness: number;
  imageContrast: number;
  imageSaturate: number;
  overlayColor: string;
  overlayOpacity: number;
  grainOpacity: number;
  primaryFont: string;
  
  // Readability
  textProtectionIntensity: number; // 0 to 1
}

export interface Slide {
  id: string;
  image: string | null;
  text: string;
  layout: LayoutSection;
  // Image Focus Settings
  zoom: number;
  focusX: number;
  focusY: number;
}

export interface AppState {
  slides: Slide[];
  adminSettings: AdminSettings;
  isAdmin: boolean;
}