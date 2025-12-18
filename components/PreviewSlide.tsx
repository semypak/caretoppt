
import React from 'react';
import { ExamQuestion } from '../types';

interface PreviewSlideProps {
  data: ExamQuestion;
  showAnswer: boolean;
}

const PreviewSlide: React.FC<PreviewSlideProps> = ({ data, showAnswer }) => {
  const scale = 0.3;
  const width = 1080 * scale;
  const height = 1920 * scale;
  const marginY = 270 * scale;
  const bodyFontSize = 50 * scale;
  
  const isImageUrl = (text: string) => {
    if (!text || typeof text !== 'string') return false;
    const trimmed = text.trim();
    return trimmed.startsWith('gs://') || trimmed.startsWith('https://');
  };

  const getImageUrl = (text: string) => {
    const trimmed = text.trim();
    if (trimmed.startsWith('gs://')) {
      const gsMatch = trimmed.match(/^gs:\/\/([^/]+)\/(.+)$/);
      if (!gsMatch) return trimmed;
      return `https://firebasestorage.googleapis.com/v0/b/${gsMatch[1]}/o/${encodeURIComponent(gsMatch[2])}?alt=media`;
    }
    return trimmed;
  };

  const renderQuestion = (text: string) => {
    const qMarkIndex = text.indexOf('?');
    if (qMarkIndex !== -1 && qMarkIndex < text.length - 1) {
      const mainQ = text.substring(0, qMarkIndex + 1);
      let subQ = text.substring(qMarkIndex + 1).trim();
      if (subQ.startsWith('(') && subQ.endsWith(')')) subQ = subQ.substring(1, subQ.length - 1).trim();

      const markerRegex = /(?:\s+|^)(?=가\.|나\.|다\.|라\.|마\.)/;
      let parts: string[] = [];
      if (markerRegex.test(subQ)) {
        parts = subQ.split(markerRegex).map(s => s.trim().replace(/\)$/, '')).filter(s => s.length > 1);
      } else {
        parts = subQ.split(',').map(s => s.trim()).filter(s => s.length > 0);
      }

      if (parts.length > 0) {
        return (
          <>
            <div className="mb-2">{mainQ}</div>
            {parts.map((part, index) => (
              <div key={index} className="text-[#FFFF00]"> • {part}</div>
            ))}
          </>
        );
      }
    }
    return text;
  };

  const option1IsImage = isImageUrl(data.option1);
  const options = option1IsImage 
    ? [data.option2, data.option3, data.option4, data.option5]
    : [data.option1, data.option2, data.option3, data.option4, data.option5];

  return (
    <div 
      className="relative flex flex-col shadow-2xl mx-auto overflow-hidden bg-[#0a3100]"
      style={{ 
        width: `${width}px`, 
        height: `${height}px`,
        fontFamily: '"Noto Sans KR", sans-serif'
      }}
    >
      {showAnswer && data.answerIndex && (
        <div 
          className="absolute left-0 w-full font-bold text-white z-20 text-center"
          style={{ top: `${50 * scale}px`, fontSize: `${40 * scale}px` }}
        >
          정답 {data.answerIndex}
        </div>
      )}

      <div 
        className="flex-1 flex flex-col z-0 text-white overflow-y-auto hide-scrollbar"
        style={{ 
          marginTop: `${marginY + 10}px`, 
          paddingLeft: '15px',
          paddingRight: '15px',
        }} 
      >
        {/* 1. 질문 - mb-6으로 간격 확보 */}
        <div 
          className="font-bold mb-6 whitespace-pre-wrap leading-tight"
          style={{ fontSize: `${bodyFontSize}px` }}
        >
          {renderQuestion(data.question)}
        </div>

        {/* 2. 이미지 */}
        {option1IsImage && (
          <div className="mb-6 w-full">
            <img 
              src={getImageUrl(data.option1)} 
              alt="Problem Visual" 
              className="w-full h-auto rounded border border-white/10"
              style={{ objectFit: 'contain' }}
            />
          </div>
        )}

        {/* 3. 보기 */}
        <div className="flex flex-col gap-1 pb-6">
          {options.map((opt, idx) => (
            <div key={idx} className="flex items-start gap-2 leading-tight">
              <span className="font-normal min-w-[20px]" style={{ fontSize: `${bodyFontSize}px` }}>
                {option1IsImage ? idx + 2 : idx + 1}.
              </span>
              <span className="font-normal" style={{ fontSize: `${bodyFontSize}px` }}>
                {opt}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="absolute bottom-0 left-0 w-full bg-black z-10" style={{ height: `${marginY}px` }} />
      
      <style>{`
        .hide-scrollbar::-webkit-scrollbar { display: none; }
        .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>
  );
};

export default PreviewSlide;
