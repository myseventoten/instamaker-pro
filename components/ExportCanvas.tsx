
import React from 'react';
import { Slide, AdminSettings } from '../types';
import SlideCore from './SlideCore';

interface ExportCanvasProps {
  slide: Slide;
  settings: AdminSettings;
  isTitle: boolean;
}

const ExportCanvas: React.FC<ExportCanvasProps> = ({ slide, settings, isTitle }) => {
  return (
    <div style={{ width: '1080px', height: '1350px', backgroundColor: 'white' }}>
      <SlideCore slide={slide} settings={settings} isTitle={isTitle} />
    </div>
  );
};

export default ExportCanvas;
