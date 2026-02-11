import React, { useState } from 'react';
import { AdminSettings } from '../types';
import { SYSTEM_FONTS } from '../constants';

interface AdminPanelProps {
  settings: AdminSettings;
  onChange: (settings: AdminSettings) => void;
}

const AdminPanel: React.FC<AdminPanelProps> = ({ settings, onChange }) => {
  const [activeTab, setActiveTab] = useState<'title' | 'content'>('title');

  const handleChange = (key: keyof AdminSettings, value: any) => {
    onChange({ ...settings, [key]: value });
  };

  const h3Style = "text-[14px] font-black text-[#B7B7B7] uppercase tracking-[0.15em] mb-[20px]";
  const fieldLabelStyle = "text-[14px] font-bold text-[#000000] capitalize tracking-normal";
  const fieldValueStyle = "text-[14px] font-bold text-[#000000] tracking-normal";

  return (
    <div className="bg-white border-l h-full w-full md:w-[400px] p-8 overflow-y-auto fixed right-0 top-0 z-50 transition-all pt-[112px]">

      
      {/* Tabs */}
      <div className="flex border-b border-neutral-100 mb-8 relative">
        <button 
          onClick={() => setActiveTab('title')}
          className={`flex-1 pb-4 text-[13px] font-black uppercase tracking-[0.1em] transition-all ${activeTab === 'title' ? 'text-black' : 'text-neutral-300'}`}
        >
          Title Slide
        </button>
        <button 
          onClick={() => setActiveTab('content')}
          className={`flex-1 pb-4 text-[13px] font-black uppercase tracking-[0.1em] transition-all ${activeTab === 'content' ? 'text-black' : 'text-neutral-300'}`}
        >
          Content Slides
        </button>
        {/* Active Underline */}
        <div className={`absolute bottom-0 h-[2px] bg-black transition-all duration-300 ${activeTab === 'title' ? 'left-0 w-1/2' : 'left-1/2 w-1/2'}`} />
      </div>

      <div className="space-y-[32px]">
        {/* Typography Section */}
        <section>
          <h3 className={h3Style}>Common Design</h3>
          
          <div className="mb-[20px]">
            <label className={fieldLabelStyle}>기준 폰트</label>
            <div className="relative group mt-[12px]">
              <select 
                value={activeTab === 'title' ? settings.titleFont : settings.contentFont} 
                onChange={(e) => handleChange(activeTab === 'title' ? 'titleFont' : 'contentFont', e.target.value)}
                className="w-full h-[45px] px-4 bg-neutral-50 border border-neutral-200 rounded-[6px] text-[14px] font-bold text-neutral-800 appearance-none focus:outline-none focus:border-neutral-300 transition-all"
              >
                {SYSTEM_FONTS.map(font => <option key={font} value={font}>{font}</option>)}
              </select>
              <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-neutral-400">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </div>
          </div>

          <div className="space-y-[20px]">
            {/* Font Size */}
            <div>
              <div className="flex justify-between items-end mb-[12px]">
                <label className={fieldLabelStyle}>폰트 사이즈</label>
                <span className={fieldValueStyle}>
                  {activeTab === 'title' ? settings.titleFontSize : settings.fontSize}px
                </span>
              </div>
              <input 
                type="range" 
                min="20" 
                max="200" 
                value={activeTab === 'title' ? settings.titleFontSize : settings.fontSize} 
                onChange={(e) => handleChange(activeTab === 'title' ? 'titleFontSize' : 'fontSize', parseInt(e.target.value))} 
                className="w-full h-1.5 bg-neutral-100 rounded-full appearance-none accent-black cursor-pointer transition-colors" 
              />
            </div>

            {/* Line Height */}
            <div>
              <div className="flex justify-between items-end mb-[12px]">
                <label className={fieldLabelStyle}>줄 사이 간격</label>
                <span className={fieldValueStyle}>
                  {activeTab === 'title' ? settings.titleLineHeight : settings.lineHeight}
                </span>
              </div>
              <input 
                type="range" 
                min="0.8" 
                max="2.0" 
                step="0.01" 
                value={activeTab === 'title' ? settings.titleLineHeight : settings.lineHeight} 
                onChange={(e) => handleChange(activeTab === 'title' ? 'titleLineHeight' : 'lineHeight', parseFloat(e.target.value))} 
                className="w-full h-1.5 bg-neutral-100 rounded-full appearance-none accent-black cursor-pointer transition-colors" 
              />
            </div>

            {/* Inner Padding */}
            <div>
              <div className="flex justify-between items-end mb-[12px]">
                <label className={fieldLabelStyle}>좌우 상단 여백</label>
                <span className={fieldValueStyle}>
                  {activeTab === 'title' ? settings.titlePadding : settings.padding}px
                </span>
              </div>
              <input 
                type="range" 
                min="0" 
                max="200" 
                value={activeTab === 'title' ? settings.titlePadding : settings.padding} 
                onChange={(e) => handleChange(activeTab === 'title' ? 'titlePadding' : 'padding', parseInt(e.target.value))} 
                className="w-full h-1.5 bg-neutral-100 rounded-full appearance-none accent-black cursor-pointer transition-colors" 
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default AdminPanel;