import pptxgen from 'pptxgenjs';
import { ExamQuestion } from '../types';

// Layout Constants
const SLIDE_WIDTH = 10.8; 
const SLIDE_HEIGHT = 19.2; 
const TOP_MARGIN_INCH = 2.7; 
const BOTTOM_START_INCH = 16.5; 
const CONTENT_X_INCH = 0.2; 
const CONTENT_WIDTH_INCH = 10.4; 
const MAIN_FONT = 'Noto Sans'; 
const BODY_FONT_SIZE = 50;

// gs:// URL을 https:// URL로 변환
const convertGsUrlToHttps = (gsUrl: string): string => {
  const gsMatch = gsUrl.match(/^gs:\/\/([^/]+)\/(.+)$/);
  if (!gsMatch) return gsUrl;
  const bucket = gsMatch[1];
  const path = gsMatch[2];
  const encodedPath = encodeURIComponent(path);
  return `https://firebasestorage.googleapis.com/v0/b/${bucket}/o/${encodedPath}?alt=media`;
};

// 이미지 URL인지 확인
const isImageUrl = (text: string | undefined): boolean => {
  if (!text || typeof text !== 'string') return false;
  const trimmed = text.trim();
  if (trimmed.startsWith('gs://')) {
    return /\.(jpg|jpeg|png|gif|webp|bmp|svg)$/i.test(trimmed);
  }
  if (trimmed.startsWith('https://')) {
    if (trimmed.includes('firebasestorage.googleapis.com')) return true;
    return /\.(jpg|jpeg|png|gif|webp|bmp|svg)(\?.*)?$/i.test(trimmed);
  }
  return false;
};

const getImageUrl = (text: string): string => {
  const trimmed = text.trim();
  return trimmed.startsWith('gs://') ? convertGsUrlToHttps(trimmed) : trimmed;
};

const getImageDimensions = (url: string): Promise<{ width: number; height: number }> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => reject(new Error('이미지 로드 실패'));
    img.src = url;
  });
};

const imageToBase64 = (url: string): Promise<string> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas context 실패'));
        ctx.drawImage(img, 0, 0);
        resolve(canvas.toDataURL('image/png'));
      } catch (e) { reject(e); }
    };
    img.onerror = () => reject(new Error('Base64 로드 실패'));
    img.src = url;
  });
};

export const generatePPT = async (data: ExamQuestion[], showAnswer: boolean = true) => {
  const pres = new pptxgen();
  pres.defineLayout({ name: 'MOBILE_PORTRAIT', width: SLIDE_WIDTH, height: SLIDE_HEIGHT });
  pres.layout = 'MOBILE_PORTRAIT';

  for (let i = 0; i < data.length; i++) {
    const item = data[i];
    const slide = pres.addSlide();
    slide.background = { color: '0A3100' };

    if (showAnswer && item.answerIndex) {
      slide.addText(`정답 ${item.answerIndex}`, {
        x: 0, y: 0.5, w: '100%', h: 1,
        fontFace: MAIN_FONT, fontSize: 40, color: 'FFFFFF', bold: true, align: 'center',
      });
    }

    slide.addShape(pres.ShapeType.rect, {
      x: 0, y: BOTTOM_START_INCH, w: '100%', h: TOP_MARGIN_INCH,
      fill: { color: '000000' },
    });

    const qText = item.question;
    const qMarkIndex = qText.indexOf('?');
    const questionRuns: any[] = [];

    if (qMarkIndex !== -1 && qMarkIndex < qText.length - 1) {
      const mainQ = qText.substring(0, qMarkIndex + 1);
      let subQ = qText.substring(qMarkIndex + 1).trim();
      if (subQ.startsWith('(') && subQ.endsWith(')')) subQ = subQ.substring(1, subQ.length - 1).trim();
      
      questionRuns.push({ text: mainQ, options: { bold: true, fontSize: BODY_FONT_SIZE, breakLine: true } });

      const markerRegex = /(?:\s+|^)(?=가\.|나\.|다\.|라\.|마\.)/;
      if (markerRegex.test(subQ)) {
        const subQParts = subQ.split(markerRegex).map(s => s.trim().replace(/\)$/, '')).filter(s => s.length > 1);
        subQParts.forEach(part => {
          questionRuns.push({ text: `• ${part}`, options: { bold: true, fontSize: BODY_FONT_SIZE, color: 'FFFF00', breakLine: true } });
        });
      } else {
        const subQParts = subQ.split(',').map(s => s.trim()).filter(s => s.length > 0);
        subQParts.forEach(part => {
          questionRuns.push({ text: `• ${part}`, options: { bold: true, fontSize: BODY_FONT_SIZE, color: 'FFFF00', breakLine: true } });
        });
      }
    } else {
      questionRuns.push({ text: qText, options: { bold: true, fontSize: BODY_FONT_SIZE, breakLine: true } });
    }

    const estimatedQHeight = Math.max(1.6, questionRuns.length * 0.95);
    let currentY = TOP_MARGIN_INCH + 0.2;

    const hasImage = isImageUrl(item.imageUrl);

    if (hasImage && item.imageUrl) {
      const imageUrl = getImageUrl(item.imageUrl);
      
      // 1. 질문 추가
      slide.addText(questionRuns, {
        x: CONTENT_X_INCH, y: currentY, w: CONTENT_WIDTH_INCH, h: estimatedQHeight,
        fontFace: MAIN_FONT, color: 'FFFFFF', valign: 'top', align: 'left',
      });

      currentY += estimatedQHeight + 0.6; 

      try {
        const { width, height } = await getImageDimensions(imageUrl);
        const aspectRatio = height / width;
        const imgWidth = CONTENT_WIDTH_INCH;
        const imgHeight = imgWidth * aspectRatio;
        
        const maxImgHeight = 7.5;
        const finalImgHeight = Math.min(imgHeight, maxImgHeight);
        const finalImgWidth = finalImgHeight === maxImgHeight ? maxImgHeight / aspectRatio : imgWidth;

        const base64Data = await imageToBase64(imageUrl);
        
        // 2. 이미지 추가
        slide.addImage({
          data: base64Data,
          x: CONTENT_X_INCH + (CONTENT_WIDTH_INCH - finalImgWidth) / 2,
          y: currentY,
          w: finalImgWidth,
          h: finalImgHeight,
        });

        currentY += finalImgHeight + 0.5; 

        // 3. 보기 추가 (1~5번 모두 텍스트로)
        const optionsRuns = [
          { text: `1. ${item.option1}`, options: { bold: false, fontSize: BODY_FONT_SIZE, breakLine: true } },
          { text: `2. ${item.option2}`, options: { bold: false, fontSize: BODY_FONT_SIZE, breakLine: true } },
          { text: `3. ${item.option3}`, options: { bold: false, fontSize: BODY_FONT_SIZE, breakLine: true } },
          { text: `4. ${item.option4}`, options: { bold: false, fontSize: BODY_FONT_SIZE, breakLine: true } },
          { text: `5. ${item.option5}`, options: { bold: false, fontSize: BODY_FONT_SIZE, breakLine: true } },
        ];

        slide.addText(optionsRuns, {
          x: CONTENT_X_INCH, y: currentY, w: CONTENT_WIDTH_INCH, h: BOTTOM_START_INCH - currentY - 0.2,
          fontFace: MAIN_FONT, color: 'FFFFFF', valign: 'top', align: 'left',
        });

      } catch (error) {
        // 이미지 로드 실패 시 텍스트만 렌더링
        const fallbackRuns = [
          ...questionRuns,
          { text: " ", options: { fontSize: 20, breakLine: true } },
          { text: `1. ${item.option1}`, options: { bold: false, fontSize: BODY_FONT_SIZE, breakLine: true } },
          { text: `2. ${item.option2}`, options: { bold: false, fontSize: BODY_FONT_SIZE, breakLine: true } },
          { text: `3. ${item.option3}`, options: { bold: false, fontSize: BODY_FONT_SIZE, breakLine: true } },
          { text: `4. ${item.option4}`, options: { bold: false, fontSize: BODY_FONT_SIZE, breakLine: true } },
          { text: `5. ${item.option5}`, options: { bold: false, fontSize: BODY_FONT_SIZE, breakLine: true } },
        ];
        slide.addText(fallbackRuns, {
          x: CONTENT_X_INCH, y: TOP_MARGIN_INCH + 0.2, w: CONTENT_WIDTH_INCH, h: 13.5,
          fontFace: MAIN_FONT, color: 'FFFFFF', valign: 'top', align: 'left',
        });
      }
    } else {
      // 이미지가 없는 경우 일반 텍스트 모드
      const textRuns = [
        ...questionRuns,
        { text: " ", options: { fontSize: 20, breakLine: true } },
        { text: `1. ${item.option1}`, options: { bold: false, fontSize: BODY_FONT_SIZE, breakLine: true } },
        { text: `2. ${item.option2}`, options: { bold: false, fontSize: BODY_FONT_SIZE, breakLine: true } },
        { text: `3. ${item.option3}`, options: { bold: false, fontSize: BODY_FONT_SIZE, breakLine: true } },
        { text: `4. ${item.option4}`, options: { bold: false, fontSize: BODY_FONT_SIZE, breakLine: true } },
        { text: `5. ${item.option5}`, options: { bold: false, fontSize: BODY_FONT_SIZE, breakLine: true } },
      ];
      slide.addText(textRuns, {
        x: CONTENT_X_INCH, y: currentY, w: CONTENT_WIDTH_INCH, h: 13.5,
        fontFace: MAIN_FONT, color: 'FFFFFF', valign: 'top', align: 'left',
      });
    }
  }

  await pres.writeFile({ fileName: 'exam-slides.pptx' });
};