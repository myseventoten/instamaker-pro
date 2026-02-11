import { AdminSettings, LayoutSection } from './types';

export const SYSTEM_FONTS = [
  'Pretendard',
  'Apple SD Gothic Neo',
  'Noto Sans KR',
  'Malgun Gothic',
  'Inter'
];

export const DEFAULT_ADMIN_SETTINGS: AdminSettings = {
  // Content Slide Typography
  fontSize: 55,
  lineHeight: 1.35,
  letterSpacing: -0.02,
  padding: 75,
  contentFont: 'Pretendard',
  
  // Title Slide Typography
  titleFontSize: 94,
  titleLineHeight: 1.25,
  titlePadding: 75,
  titleLetterSpacing: -0.04,
  titleFont: 'Pretendard',

  // Global Image Tone (Defaulting to Editorial)
  imageBrightness: 102,
  imageContrast: 96,
  imageSaturate: 92,
  overlayColor: '#000000',
  overlayOpacity: 0.08,
  grainOpacity: 0.02,
  primaryFont: 'Pretendard',
  
  // Readability
  textProtectionIntensity: 0.18
};

export const LAYOUT_SECTIONS: LayoutSection[] = [
  'top-left', 'top-center', 'top-right',
  'middle-left', 'middle-center', 'middle-right',
  'bottom-left', 'bottom-center', 'bottom-right'
];

export interface MoodPreset {
  id: string;
  label: string;
  settings: Partial<AdminSettings>;
}

export const MOOD_PRESETS: MoodPreset[] = [
  {
    id: "editorial-neutral",
    label: "Editorial",
    settings: {
      imageBrightness: 102,
      imageContrast: 96,
      imageSaturate: 92,
      overlayOpacity: 0.08,
      grainOpacity: 0.02
    }
  },
  {
    id: "deep-clean",
    label: "Deep",
    settings: {
      imageBrightness: 95,
      imageContrast: 110,
      imageSaturate: 88,
      overlayOpacity: 0.18,
      grainOpacity: 0.015
    }
  },
  {
    id: "black-white",
    label: "B&W",
    settings: {
      imageBrightness: 104,
      imageContrast: 105,
      imageSaturate: 0,
      overlayOpacity: 0.10,
      grainOpacity: 0.025
    }
  },
  {
    id: "matte-minimal",
    label: "Matte",
    settings: {
      imageBrightness: 98,
      imageContrast: 90,
      imageSaturate: 85,
      overlayOpacity: 0.06,
      grainOpacity: 0.035
    }
  }
];