import React, { useState, useRef, useEffect } from 'react';
import { Slide, AdminSettings, LayoutSection } from './types';
import { DEFAULT_ADMIN_SETTINGS, LAYOUT_SECTIONS, MOOD_PRESETS, MoodPreset } from './constants';
import { summarizeTextForSlides } from './services/geminiService';
import AdminPanel from './components/AdminPanel';
import PreviewCard from './components/PreviewCard';
import ExportCanvas from './components/ExportCanvas';
import { downscaleTo1080x1350 } from './utils/imageUtils';
import * as htmlToImage from 'html-to-image';
import JSZip from 'jszip';
import saveAs from 'file-saver';

const App: React.FC = () => {
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminSettings, setAdminSettings] = useState<AdminSettings>(DEFAULT_ADMIN_SETTINGS);
  const [slides, setSlides] = useState<Slide[]>([
    { 
      id: '1', 
      text: '', 
      image: null, 
      layout: 'middle-center', 
      zoom: 1,
      focusX: 50,
      focusY: 50
    }
  ]);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [exportTargetIndex, setExportTargetIndex] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [pastedText, setPastedText] = useState('');
  const [summaryStyle, setSummaryStyle] = useState<'info' | 'magazine'>('info');
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [isReadabilityMode, setIsReadabilityMode] = useState(false);
  const [cooldownRemaining, setCooldownRemaining] = useState(0);

  const previewRef = useRef<HTMLDivElement>(null);
  const exportRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isDragging = useRef(false);

  const currentSlide = slides[currentSlideIndex];

  useEffect(() => {
    let timer: number;
    if (cooldownRemaining > 0) {
      timer = window.setInterval(() => {
        setCooldownRemaining(prev => Math.max(0, prev - 1));
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [cooldownRemaining]);

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      if (!isDragging.current || !previewRef.current) return;
      
      const rect = previewRef.current.getBoundingClientRect();
      const movementX = (e.movementX / rect.width) * 100;
      const movementY = (e.movementY / rect.height) * 100;
      const sensitivity = 1 / currentSlide.zoom;
      
      const deltaX = movementX * sensitivity;
      const deltaY = movementY * sensitivity;

      updateSlide(currentSlideIndex, {
        focusX: currentSlide.focusX + deltaX,
        focusY: currentSlide.focusY + deltaY
      });
    };

    const handlePointerUp = () => {
      isDragging.current = false;
      document.body.style.userSelect = '';
    };

    if (isFocusMode) {
      window.addEventListener('pointermove', handlePointerMove);
      window.addEventListener('pointerup', handlePointerUp);
    }

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [isFocusMode, currentSlide, currentSlideIndex]);

  const updateSlide = (index: number, updates: Partial<Slide>) => {
    setSlides(prev => {
      const newSlides = [...prev];
      if (newSlides[index]) {
        newSlides[index] = { ...newSlides[index], ...updates };
      }
      return newSlides;
    });
  };

  const handleApplyMoodPreset = (preset: MoodPreset) => {
    setAdminSettings(prev => ({ ...prev, ...preset.settings }));
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const result = ev.target?.result as string;
        updateSlide(currentSlideIndex, { 
          image: result, zoom: 1, focusX: 50, focusY: 50
        });
      };
      reader.readAsDataURL(file);
    }
    e.target.value = '';
  };

  const triggerFileUpload = (index: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentSlideIndex(index);
    setTimeout(() => fileInputRef.current?.click(), 10);
  };

  const handleAISummarize = async () => {
    if (!pastedText.trim() || isProcessing || cooldownRemaining > 0) return;
    setIsProcessing(true);
    try {
      const sentences = await summarizeTextForSlides(pastedText, summaryStyle);
      const { image, zoom, focusX, focusY } = currentSlide;
      const newSlides = sentences.map((text: string, i: number) => ({
        id: `ai-${Date.now()}-${i}`,
        text, image, zoom, focusX, focusY,
        layout: 'middle-center' as LayoutSection,
      }));
      setSlides(newSlides);
      setCurrentSlideIndex(0);
      setPastedText('');
    } catch (err: any) {
      if (err.status === 429) setCooldownRemaining(60);
      alert("AI 요약 실패");
    } finally {
      setIsProcessing(false);
    }
  };

  const addNewSlide = () => {
    const { image, zoom, focusX, focusY } = currentSlide;
    const newSlide: Slide = {
      id: Date.now().toString(),
      text: '',
      image, zoom, focusX, focusY, layout: 'middle-center',
    };
    setSlides([...slides, newSlide]);
    setCurrentSlideIndex(slides.length);
  };

  const deleteSlide = (index: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (slides.length <= 1) return alert("최소 1개의 슬라이드는 유지되어야 합니다.");
    setSlides(prev => prev.filter((_, i) => i !== index));
    if (currentSlideIndex >= index) setCurrentSlideIndex(Math.max(0, currentSlideIndex - 1));
  };

  const captureExportPng = async (): Promise<string> => {
    if (!exportRef.current) return '';
    await document.fonts.ready;
    await new Promise(r => setTimeout(r, 400));
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    
    try {
      const dataUrl = await htmlToImage.toPng(exportRef.current, { 
        cacheBust: true, 
        pixelRatio: 2,
      });
      return await downscaleTo1080x1350(dataUrl);
    } catch (err) {
      console.error("Capture step failed:", err);
      throw err;
    }
  };

  const handleExportCurrent = async () => {
    if (isExporting || !currentSlide.image) return;
    setIsExporting(true);
    setExportTargetIndex(currentSlideIndex);
    try {
      const result = await captureExportPng();
      if (result) {
        saveAs(result, `instamaker_${(currentSlideIndex + 1).toString().padStart(3, '0')}.png`);
      }
    } catch (err) {
      alert("이미지 저장 실패");
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportAll = async () => {
    if (isExporting || slides.length === 0) return;
    setIsExporting(true);
    const zip = new JSZip();
    try {
      for (let i = 0; i < slides.length; i++) {
        setExportTargetIndex(i);
        const result = await captureExportPng();
        if (result) {
          const base64Data = result.split(',')[1];
          const fileName = `instamaker_${(i + 1).toString().padStart(3, '0')}.png`;
          zip.file(fileName, base64Data, { base64: true });
        }
      }
      const content = await zip.generateAsync({ type: "blob" });
      saveAs(content, `instamaker_carousel_${Date.now()}.zip`);
    } catch (err) {
      alert("ZIP 생성 실패");
    } finally {
      setIsExporting(false);
    }
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (!isFocusMode || !currentSlide.image) return;
    isDragging.current = true;
    document.body.style.userSelect = 'none';
  };

  const isGlobalDisabled = isProcessing || cooldownRemaining > 0 || isExporting;

  // DESIGN SYSTEM STYLES
  const h3Style = "text-[14px] font-black text-[#B7B7B7] uppercase tracking-[0.15em] mb-[20px]";
  const h4Style = "text-[14px] font-bold text-[#000000]";
  const h5Style = "text-[13px] font-bold text-[#000000]";
  const subDescStyle = "text-[13px] font-normal text-[#AAAAAA]";

  // BUTTON STYLES
  const actionButtonClass = "h-[45px] bg-black text-white border border-black rounded-[6px] transition-all disabled:bg-black/20 disabled:border-transparent";
  const subButtonClass = "h-[45px] bg-white border-[1.5px] border-black text-[#000000] rounded-[6px] transition-all disabled:opacity-20";
  const inactiveToneButtonClass = "h-[45px] bg-white border border-black/9 text-[#000000] rounded-[6px] transition-all";

  // CHIP STYLES (Padding 7px 14px)
  const chipSelectedClass = "px-[14px] py-[7px] flex items-center justify-center rounded-[50px] border-[1.5px] border-black text-black text-[14px] font-bold transition-all";
  const chipUnselectedClass = "px-[14px] py-[7px] flex items-center justify-center rounded-[46px] border border-[rgba(0,0,0,0.09)] bg-white text-[rgba(0,0,0,0.4)] text-[14px] font-bold transition-all";

  return (
    <div className="h-screen flex flex-col bg-[#f8f8f8] text-neutral-900 transition-all duration-300 overflow-hidden">
      <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />

      {/* GLOBAL HEADER */}
      <header className="h-[80px] bg-white border-b border-neutral-100 flex items-center justify-between px-8 z-[60] shrink-0">
        <div className="flex items-center">
          <h1 className="text-[32px] font-extrabold uppercase tracking-tighter leading-none select-none">INSTAMAKER</h1>
        </div>
        <div className="flex items-center gap-[8px]">
          <button 
            onClick={() => setIsAdmin(!isAdmin)} 
            className={`w-[45px] h-[45px] flex items-center justify-center rounded-full transition-all border ${isAdmin ? 'bg-black text-white border-black' : 'bg-neutral-100 text-neutral-600 border-neutral-100 hover:bg-neutral-200'}`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c.379 1.561 2.6 1.561 2.978 0a1.533 1.533 0 012.287-.947c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 01.947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 01-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
            </svg>
          </button>
          <button 
            onClick={handleExportCurrent} 
            disabled={isGlobalDisabled || !currentSlide.image} 
            className={`px-8 ${subButtonClass} ${h5Style} text-[#000000]`}
          >
            {isExporting && exportTargetIndex === currentSlideIndex ? '저장 중...' : '지금 화면 저장하기'}
          </button>
          <button 
            onClick={handleExportAll} 
            disabled={isGlobalDisabled || slides.length === 0} 
            className={`px-8 ${actionButtonClass} ${h5Style}`}
          >
            {isExporting && exportTargetIndex !== currentSlideIndex ? '압축 중...' : '전체 저장하기'}
          </button>
        </div>
      </header>

      {/* Off-screen Capture Stage */}
      <div style={{ position: 'fixed', left: '-10000px', top: 0, width: '1080px', height: '1350px', overflow: 'hidden', pointerEvents: 'none', background: 'white' }}>
        <div ref={exportRef}>
          <ExportCanvas 
            slide={slides[exportTargetIndex]} 
            settings={adminSettings} 
            isTitle={exportTargetIndex === 0} 
          />
        </div>
      </div>

      <div className={`flex flex-1 flex-row overflow-hidden relative ${isAdmin ? 'md:pr-[400px]' : ''} transition-all duration-300`}>
        {/* LEFT SIDEBAR */}
        <div className="w-[420px] bg-white border-r border-neutral-200 flex flex-col h-full overflow-y-auto scrollbar-hide shrink-0 z-10 shadow-none">
          <div className="px-8 pt-8 pb-16">
            
            {/* GROUP 1: SUMMARIZER */}
            <section>
              <h3 className={h3Style}>SUMMARIZER</h3>
              <div className="flex flex-col gap-[8px]">
                <textarea 
                  className="w-full h-32 p-4 text-sm border border-neutral-100 rounded-[6px] focus:ring-1 focus:ring-black outline-none resize-none bg-neutral-50/50" 
                  placeholder="여기에 내용을 입력하면 슬라이드로 요약해줍니다" 
                  value={pastedText} 
                  onChange={(e) => setPastedText(e.target.value)} 
                />
                
                <div className="inline-flex items-center gap-[4px]">
                  <button 
                    onClick={() => setSummaryStyle('info')}
                    className={summaryStyle === 'info' ? chipSelectedClass : chipUnselectedClass}
                  >
                    정보형
                  </button>
                  <button 
                    onClick={() => setSummaryStyle('magazine')}
                    className={summaryStyle === 'magazine' ? chipSelectedClass : chipUnselectedClass}
                  >
                    에세이형
                  </button>
                </div>

                <button 
                  onClick={handleAISummarize} 
                  disabled={isGlobalDisabled || !pastedText} 
                  className={`w-full ${actionButtonClass} ${h5Style} capitalize tracking-normal`}
                >
                  Split Carousel Content
                </button>
              </div>
            </section>

            <div className="py-[25px]">
              <div className="border-t border-black/5"></div>
            </div>

            {/* GROUP 2: CAROUSEL TRACK */}
            <section>
              <h3 className={h3Style}>CAROUSEL TRACK</h3>
              
              <div className="mb-[20px]">
                <h4 className={h4Style + " mb-[12px]"}>Image</h4>
                <div className="flex gap-[8px] overflow-x-auto scrollbar-hide">
                  {slides.map((s, idx) => (
                    <div key={s.id} className="relative flex-shrink-0 group">
                      <button 
                        onClick={() => { setCurrentSlideIndex(idx); setIsFocusMode(false); }} 
                        className={`w-24 aspect-[4/5] rounded-[6px] overflow-hidden relative border transition-all ${currentSlideIndex === idx ? 'border-black border-[1.5px] z-10' : 'border-neutral-200 opacity-60'}`}
                      >
                        {s.image ? <img src={s.image} className="w-full h-full object-cover" /> : <div className="w-full h-full bg-neutral-50 flex items-center justify-center text-[10px] font-black text-neutral-300 italic">{idx+1}</div>}
                        {idx === 0 && <div className="absolute top-0 left-0 bg-black text-white text-[9px] px-2 py-0.5 font-black uppercase italic z-10">Title</div>}
                        <div onClick={(e) => triggerFileUpload(idx, e)} className="absolute bottom-1 right-1 bg-black text-white p-1 rounded-full z-20">
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
                            <path d="M4 5a2 2 0 00-2 2v8a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-1.586a1 1 0 01-.707-.293l-1.121-1.121A2 2 0 0011.172 3H8.828a2 2 0 00-1.414.586L6.293 4.707A1 1 0 015.586 5H4zm6 9a3 3 0 100-6 3 3 0 000 6z" />
                          </svg>
                        </div>
                      </button>
                      <button 
                        onClick={(e) => deleteSlide(idx, e)} 
                        className="absolute -top-1 -right-1 bg-white border border-neutral-200 text-black p-1 rounded-full opacity-0 group-hover:opacity-100 z-[110] shadow-sm hover:scale-110 transition-all"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                        </svg>
                      </button>
                    </div>
                  ))}
                  <button onClick={addNewSlide} className="flex-shrink-0 w-24 aspect-[4/5] border border-dashed border-neutral-300 rounded-[6px] flex items-center justify-center text-neutral-300 hover:border-black transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v16m8-8H4" />
                    </svg>
                  </button>
                </div>
              </div>

              <div>
                <h4 className={h4Style + " mb-[12px]"}>Text Content</h4>
                <div className="flex gap-[8px]">
                  <textarea 
                    className="flex-1 h-36 p-4 text-sm border border-neutral-100 rounded-[6px] outline-none focus:ring-1 focus:ring-black bg-neutral-50/50 resize-none" 
                    value={currentSlide.text} 
                    placeholder="여기에 슬라이드에 적용되는 텍스트를 입력해주세요."
                    onChange={(e) => updateSlide(currentSlideIndex, { text: e.target.value })} 
                  />
                  <div className="grid grid-cols-3 gap-[4px] w-24 h-36 bg-neutral-100 p-1 border border-neutral-100 rounded-[6px]">
                    {LAYOUT_SECTIONS.map(layout => <button key={layout} onClick={() => updateSlide(currentSlideIndex, { layout })} className={`h-full w-full border border-neutral-100 rounded-sm transition-all ${currentSlide.layout === layout ? 'bg-black' : 'bg-white'}`} />)}
                  </div>
                </div>
              </div>
            </section>

            <div className="py-[25px]">
              <div className="border-t border-black/5"></div>
            </div>

            {/* GROUP 3: SLIDE EDIT */}
            <section>
              <h3 className={h3Style}>SLIDE EDIT</h3>
              
              <div className="space-y-[32px]">
                {/* 1. Readability Boost */}
                <div>
                  <div className="flex items-center justify-between gap-[8px]">
                    <h4 className={h4Style}>Readability Boost</h4>
                    <div className="flex items-center gap-[8px]">
                      <span className="text-[14px] font-bold text-[#000000]">
                        {Math.round(adminSettings.textProtectionIntensity * 100)}%
                      </span>
                      <button onClick={() => setIsReadabilityMode(!isReadabilityMode)} className="p-1 transition-transform duration-300">
                        <span className={`block transition-transform duration-300 ${isReadabilityMode ? 'rotate-180' : ''}`}>
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-neutral-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                          </svg>
                        </span>
                      </button>
                    </div>
                  </div>
                  <p className={subDescStyle} style={{ marginTop: '3px' }}>Adds dynamic shadow for text contrast</p>
                  {isReadabilityMode && (
                    <div className="mt-[12px] p-5 bg-neutral-50 rounded-[6px] border border-neutral-100 animate-in slide-in-from-top-2 duration-300 shadow-none">
                      <input 
                        type="range" 
                        min="0" 
                        max="1.0" 
                        step="0.01" 
                        value={adminSettings.textProtectionIntensity} 
                        onChange={(e) => setAdminSettings(prev => ({ ...prev, textProtectionIntensity: parseFloat(e.target.value) }))} 
                        className="w-full accent-black" 
                      />
                    </div>
                  )}
                </div>

                {/* 2. Image Focus Position */}
                <div>
                  <div className="flex items-center justify-between gap-[8px]">
                    <h4 className={h4Style}>Image Focus Position</h4>
                    <button onClick={() => setIsFocusMode(!isFocusMode)} disabled={!currentSlide.image || isGlobalDisabled} className="p-1 transition-transform duration-300">
                      <span className={`block transition-transform duration-300 ${isFocusMode ? 'rotate-180' : ''}`}>
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-neutral-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </span>
                    </button>
                  </div>
                  <p className={subDescStyle} style={{ marginTop: '3px' }}>Drag the image to adjust framing and focus</p>
                  {isFocusMode && (
                    <div className="mt-[12px] p-5 bg-neutral-50 rounded-[6px] border border-neutral-100 animate-in slide-in-from-top-2 duration-300 shadow-none">
                      <input 
                        type="range" 
                        min="0.5" 
                        max="3" 
                        step="0.01" 
                        value={currentSlide.zoom} 
                        onChange={(e) => updateSlide(currentSlideIndex, { zoom: parseFloat(e.target.value) })} 
                        className="w-full accent-black mb-2" 
                      />
                      <p className="text-[10px] text-neutral-400 font-bold text-center italic tracking-tight uppercase">Adjust via preview drag</p>
                    </div>
                  )}
                </div>

                {/* 3. Image Tone */}
                <div>
                  <h4 className={h4Style + " mb-[12px]"}>Image Tone</h4>
                  <div className="grid grid-cols-2 gap-[8px]">
                    {MOOD_PRESETS.map((mood) => {
                      const isSelected = adminSettings.overlayOpacity === mood.settings.overlayOpacity && adminSettings.imageSaturate === mood.settings.imageSaturate;
                      return (
                        <button 
                          key={mood.id} 
                          onClick={() => handleApplyMoodPreset(mood)} 
                          className={isSelected ? subButtonClass : inactiveToneButtonClass}
                        >
                          <span className={`${h5Style}`}>{mood.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>

        {/* MAIN PREVIEW AREA */}
        <main className="flex-1 flex flex-col items-center justify-center p-6 md:p-12 overflow-hidden relative bg-[#f8f8f8]">
          <div className="w-full max-w-[420px] max-h-full flex flex-col justify-center">
            <div className="flex justify-between items-center mb-6 px-1 shrink-0">
               <span className="text-[11px] font-black text-neutral-400 uppercase tracking-widest italic">
                 {isExporting ? 'PRO RENDERING...' : currentSlideIndex === 0 ? 'Title Slide' : `Content Slide ${currentSlideIndex}`}
               </span>
               <p className="text-[11px] font-black text-neutral-500 italic tracking-widest">{currentSlideIndex + 1} / {slides.length}</p>
            </div>
            
            <div 
              ref={previewRef} 
              className={`relative touch-none rounded-2xl shadow-xl shadow-neutral-200/50 bg-white ${isFocusMode ? 'cursor-move' : ''}`}
              onPointerDown={handlePointerDown}
            >
              <PreviewCard slide={currentSlide} settings={adminSettings} isTitle={currentSlideIndex === 0} />
              {isFocusMode && (
                <div className="absolute inset-0 z-50 rounded-2xl overflow-hidden pointer-events-none border border-black/10">
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 px-6 py-3 bg-black/90 text-white text-[11px] font-black rounded-full italic uppercase tracking-[0.2em] backdrop-blur-sm">
                    Drag to Focus
                  </div>
                </div>
              )}
              {isExporting && (
                <div className="absolute inset-0 bg-white/90 backdrop-blur-lg z-[100] flex flex-col items-center justify-center rounded-2xl transition-all">
                  <div className="w-12 h-12 border-[6px] border-black border-t-transparent rounded-full animate-spin mb-4" />
                  <p className="text-[12px] font-black uppercase tracking-widest text-black italic">Generating High Fidelity Export</p>
                </div>
              )}
            </div>

            <div className="mt-12 flex justify-center gap-6 shrink-0">
               <button onClick={() => { setCurrentSlideIndex(Math.max(0, currentSlideIndex - 1)); setIsFocusMode(false); }} disabled={currentSlideIndex === 0 || isGlobalDisabled} className="w-14 h-14 flex items-center justify-center rounded-full bg-white border border-neutral-100 text-black font-black disabled:opacity-20 transition-all shadow-sm active:scale-95">
                 <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor">
                   <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
                 </svg>
               </button>
               <button onClick={() => { setCurrentSlideIndex(Math.min(slides.length - 1, currentSlideIndex + 1)); setIsFocusMode(false); }} disabled={currentSlideIndex === slides.length - 1 || isGlobalDisabled} className="w-14 h-14 flex items-center justify-center rounded-full bg-white border border-neutral-100 text-black font-black disabled:opacity-20 transition-all shadow-sm active:scale-95">
                 <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor">
                   <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                 </svg>
               </button>
            </div>
          </div>
        </main>
      </div>

      {isAdmin && <AdminPanel settings={adminSettings} onChange={setAdminSettings} />}
    </div>
  );
};

export default App;