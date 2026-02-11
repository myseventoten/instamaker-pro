import React, { useRef, useEffect, useState } from 'react';
import { Slide, AdminSettings } from '../types';
import SlideCore from './SlideCore';

interface PreviewCardProps {
  slide: Slide;
  settings: AdminSettings;
  isTitle?: boolean;
}

const PreviewCard: React.FC<PreviewCardProps> = ({ slide, settings, isTitle = false }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const updateScale = () => {
      if (containerRef.current) {
        const width = containerRef.current.offsetWidth;
        setScale(width / 1080);
      }
    };

    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, []);

  return (
    <div 
      ref={containerRef}
      className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl bg-white"
    >
      <div style={{ 
        width: '1080px', 
        height: '1350px', 
        transform: `scale(${scale})`, 
        transformOrigin: 'top left',
        position: 'absolute',
        top: 0,
        left: 0
      }}>
        <SlideCore slide={slide} settings={settings} isTitle={isTitle} showLogo={false} />
      </div>
    </div>
  );
};

export default PreviewCard;