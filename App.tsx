import React, { useState } from 'react';
import FileUpload from './components/FileUpload';
import PreviewSlide from './components/PreviewSlide';
import { generatePPT } from './services/pptService';
import { ExamQuestion } from './types';
import { Download, ChevronLeft, ChevronRight, FileDown, CheckCircle2, Circle } from 'lucide-react';

const App: React.FC = () => {
  const [questions, setQuestions] = useState<ExamQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [showAnswer, setShowAnswer] = useState(true);

  const handleDataLoaded = (data: ExamQuestion[]) => {
    const sorted = data.sort((a, b) => a.id - b.id);
    setQuestions(sorted);
    setCurrentIndex(0);
  };

  const handleDownloadPPT = async () => {
    if (questions.length === 0) {
      alert("데이터가 없습니다. CSV 파일을 먼저 업로드해주세요.");
      return;
    }
    
    setIsGenerating(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 100));
      await generatePPT(questions, showAnswer);
    } catch (e: any) {
      console.error("PPT Generation Error:", e);
      alert(`PPT 생성 중 오류가 발생했습니다: ${e.message || e}`);
    } finally {
      setIsGenerating(false);
    }
  };

  const nextSlide = () => {
    if (currentIndex < questions.length - 1) setCurrentIndex(c => c + 1);
  };

  const prevSlide = () => {
    if (currentIndex > 0) setCurrentIndex(c => c - 1);
  };

  const downloadSampleCsv = () => {
    const header = "문제번호,문제,보기1,보기2,보기3,보기4,보기5,정답,정답번호\n";
    const row = "1,노년기의 사회적 특성으로 옳은 것은?,역할의 확대,생산성의 증가,내향성의 감소,경직성의 감소,유대감의 감소,유대감의 감소,5";
    const blob = new Blob([`\uFEFF${header}${row}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'sample_exam.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans text-gray-800">
      <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-green-700 rounded-lg flex items-center justify-center text-white font-bold">P</div>
            <h1 className="text-xl font-bold text-gray-900 tracking-tight">PPT Maker <span className="text-gray-500 font-normal text-sm ml-1">for Caregivers</span></h1>
          </div>
          <button 
            onClick={downloadSampleCsv}
            className="text-sm text-blue-600 hover:text-blue-800 flex items-center gap-1 font-medium"
          >
            <FileDown size={16} />
            샘플 CSV 다운로드
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto px-4 py-8 w-full flex flex-col lg:flex-row gap-8">
        <div className="flex-1 space-y-8">
          <section className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <h2 className="text-lg font-bold mb-4 text-gray-800">1. 데이터 업로드</h2>
            <FileUpload onDataLoaded={handleDataLoaded} />
            
            {/* Answer Toggle Menu */}
            <div className="mt-6 p-4 bg-gray-50 rounded-xl border border-gray-100">
              <h3 className="text-sm font-semibold text-gray-700 mb-3">슬라이드 옵션</h3>
              <div className="flex gap-4">
                <button 
                  onClick={() => setShowAnswer(true)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition-all ${showAnswer ? 'bg-green-50 border-green-600 text-green-700' : 'bg-white border-gray-200 text-gray-500'}`}
                >
                  {showAnswer ? <CheckCircle2 size={18} /> : <Circle size={18} />}
                  <span className="font-medium">정답 표시</span>
                </button>
                <button 
                  onClick={() => setShowAnswer(false)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition-all ${!showAnswer ? 'bg-green-50 border-green-600 text-green-700' : 'bg-white border-gray-200 text-gray-500'}`}
                >
                  {!showAnswer ? <CheckCircle2 size={18} /> : <Circle size={18} />}
                  <span className="font-medium">정답 없음</span>
                </button>
              </div>
            </div>
          </section>

          {questions.length > 0 && (
            <section className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 animate-fade-in">
              <div className="flex items-center justify-between mb-4">
                 <h2 className="text-lg font-bold text-gray-800">2. PPT 생성</h2>
                 <span className="text-sm font-medium bg-green-100 text-green-800 px-3 py-1 rounded-full">
                    총 {questions.length}개 슬라이드
                 </span>
              </div>
              <button
                onClick={handleDownloadPPT}
                disabled={isGenerating}
                className={`w-full py-4 rounded-xl flex items-center justify-center gap-2 text-white font-bold text-lg shadow-lg transition-all transform hover:-translate-y-1 ${
                  isGenerating ? 'bg-gray-400 cursor-not-allowed' : 'bg-green-700 hover:bg-green-800 shadow-green-700/30'
                }`}
              >
                {isGenerating ? <span>생성 중...</span> : <><Download size={24} />PPT로 저장하기</>}
              </button>
            </section>
          )}
        </div>

        <div className="flex-1 flex flex-col items-center">
          <div className="w-full max-w-md sticky top-24">
             <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-gray-800">미리보기</h2>
                {questions.length > 0 && (
                  <div className="flex items-center gap-2 bg-white rounded-full px-2 py-1 shadow-sm border border-gray-200">
                    <button onClick={prevSlide} disabled={currentIndex === 0} className="p-1 hover:bg-gray-100 rounded-full disabled:opacity-30">
                      <ChevronLeft size={20} />
                    </button>
                    <span className="text-sm font-mono w-12 text-center">{currentIndex + 1} / {questions.length}</span>
                    <button onClick={nextSlide} disabled={currentIndex === questions.length - 1} className="p-1 hover:bg-gray-100 rounded-full disabled:opacity-30">
                      <ChevronRight size={20} />
                    </button>
                  </div>
                )}
             </div>

            {questions.length > 0 ? (
              <div className="border-4 border-gray-800 rounded-[20px] overflow-hidden bg-black shadow-2xl">
                 <PreviewSlide data={questions[currentIndex]} showAnswer={showAnswer} />
              </div>
            ) : (
              <div className="aspect-[9/16] w-full max-w-[324px] mx-auto bg-gray-200 rounded-[20px] flex flex-col items-center justify-center text-gray-400 border-2 border-dashed border-gray-300">
                <FileDown className="mb-2 opacity-50" size={48} />
                <p>CSV 파일을 업로드하면 미리보기가 표시됩니다.</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;