import React from 'react';
import { Slide, AdminSettings, LayoutSection } from '../types';

interface SlideCoreProps {
  slide: Slide;
  settings: AdminSettings;
  isTitle: boolean;
  showLogo?: boolean;
}

const getAlignmentClasses = (layout: LayoutSection) => {
  const [vertical, horizontal] = layout.split('-');
  let vClass = vertical === 'top' ? 'items-start' : vertical === 'middle' ? 'items-center' : 'items-end';
  let hClass = horizontal === 'left' ? 'justify-start text-left' : horizontal === 'center' ? 'justify-center text-center' : 'justify-end text-right';
  return `${vClass} ${hClass}`;
};

const getTextProtectionStyle = (layout: LayoutSection, intensity: number): React.CSSProperties => {
  const color = `rgba(0,0,0,${intensity})`;
  const transparent = 'rgba(0,0,0,0)';
  const [vertical, horizontal] = layout.split('-');
  
  if (vertical === 'top') {
    if (horizontal === 'center') return { background: `linear-gradient(to bottom, ${color} 0%, ${transparent} 70%)` };
    if (horizontal === 'left') return { background: `radial-gradient(circle at 0% 0%, ${color} 0%, ${transparent} 80%)` };
    if (horizontal === 'right') return { background: `radial-gradient(circle at 100% 0%, ${color} 0%, ${transparent} 80%)` };
  }
  if (vertical === 'bottom') {
    if (horizontal === 'center') return { background: `linear-gradient(to top, ${color} 0%, ${transparent} 70%)` };
    if (horizontal === 'left') return { background: `radial-gradient(circle at 0% 100%, ${color} 0%, ${transparent} 80%)` };
    if (horizontal === 'right') return { background: `radial-gradient(circle at 100% 100%, ${color} 0%, ${transparent} 80%)` };
  }
  if (vertical === 'middle') {
    if (horizontal === 'center') return { background: `radial-gradient(circle at 50% 50%, ${color} 0%, ${transparent} 80%)` };
    if (horizontal === 'left') return { background: `linear-gradient(to right, ${color} 0%, ${transparent} 80%)` };
    if (horizontal === 'right') return { background: `linear-gradient(to left, ${color} 0%, ${transparent} 80%)` };
  }
  return {};
};

const SlideCore: React.FC<SlideCoreProps> = ({ slide, settings, isTitle, showLogo = true }) => {
  const alignmentClasses = getAlignmentClasses(slide.layout);
  const lineCount = slide.text.split('\n').length;
  
  // Title slide logic: if 3 or more lines, reduce font size by 20px
  let activeFontSize = isTitle ? settings.titleFontSize : settings.fontSize;
  if (isTitle && lineCount >= 3) {
    activeFontSize = Math.max(10, activeFontSize - 20);
  }

  const activeLineHeight = isTitle ? settings.titleLineHeight : settings.lineHeight;
  const activePadding = isTitle ? settings.titlePadding : settings.padding;
  const activeLetterSpacing = isTitle ? settings.titleLetterSpacing : settings.letterSpacing;
  const activeFont = isTitle ? settings.titleFont : settings.contentFont;

  const brightness = settings.imageBrightness;
  const contrast = settings.imageContrast;

  const getSubjectStyle = (): React.CSSProperties => {
    const baseFilter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${settings.imageSaturate}%)`;
    const zoom = slide.zoom || 1;
    const offX = (slide.focusX - 50);
    const offY = (slide.focusY - 50);

    return {
      filter: baseFilter,
      position: 'absolute',
      top: '50%',
      left: '50%',
      width: '100%',
      height: '100%',
      objectFit: 'cover',
      transform: `translate(-50%, -50%) scale(${zoom}) translate(${offX}%, ${offY}%)`,
    };
  };

  const renderText = (text: string) => {
    if (!text) return null;
    return text.split('\n').map((line, li) => (
      <React.Fragment key={li}>
        <span style={{
          fontFamily: `'${activeFont}', sans-serif`,
          fontSize: `${activeFontSize}px`,
          fontWeight: 800,
          verticalAlign: 'baseline',
        }}>{line}</span>
        {li < text.split('\n').length - 1 && <br />}
      </React.Fragment>
    ));
  };

  return (
    <div style={{
      width: '1080px',
      height: '1350px',
      position: 'relative',
      overflow: 'hidden',
      backgroundColor: '#FAFAFA',
      display: 'flex',
    }}>
      {slide.image && <img src={slide.image} style={getSubjectStyle()} />}
      
      <div style={{ position: 'absolute', inset: 0, backgroundColor: settings.overlayColor, opacity: settings.overlayOpacity, zIndex: 2 }} />
      <div style={{ position: 'absolute', inset: 0, zIndex: 3, ...getTextProtectionStyle(slide.layout, settings.textProtectionIntensity) }} />
      <div style={{
        position: 'absolute', inset: 0, zIndex: 4, mixBlendMode: 'overlay', opacity: settings.grainOpacity,
        backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`
      }} />
      
      <div className={`absolute inset-0 flex z-10 ${alignmentClasses}`}>
        <div style={{
          maxWidth: '92%', 
          lineHeight: activeLineHeight, 
          letterSpacing: `${activeLetterSpacing}em`,
          padding: `${activePadding}px`, 
          wordBreak: 'keep-all', 
          overflowWrap: 'break-word', 
          color: 'white',
          filter: 'none'
        }}>
          {renderText(slide.text)}
        </div>
      </div>

      {/* Brand Logo Overlay - Pixel-perfect bottom-right placement */}
      {showLogo && (
        <img 
          src="/public/logo.jpg" 
          style={{
            position: 'absolute',
            bottom: '80px',
            right: '80px',
            height: '60px',
            width: 'auto',
            zIndex: 100,
            objectFit: 'contain',
            pointerEvents: 'none',
            opacity: 0.95
          }} 
          alt="brand logo"
        />
      )}
    </div>
  );
};

export default SlideCore;