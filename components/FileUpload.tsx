import React, { useRef } from 'react';
import Papa from 'papaparse';
import { Upload, FileType } from 'lucide-react';
import { CsvRow, ExamQuestion } from '../types';

interface FileUploadProps {
  onDataLoaded: (data: ExamQuestion[]) => void;
}

const FileUpload: React.FC<FileUploadProps> = ({ onDataLoaded }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const rawData = results.data as CsvRow[];
        const processedData: ExamQuestion[] = [];
        
        // Map CSV columns to our interface
        // Expected columns: 문제번호, 문제, 이미지, 보기1, 보기2, 보기3, 보기4, 보기5, 정답, 정답번호
        rawData.forEach((row) => {
          if (row['문제'] && row['보기1']) {
             processedData.push({
               id: parseInt(row['문제번호'] || '0', 10),
               question: row['문제'] || '',
               imageUrl: row['이미지'] || '',
               option1: row['보기1'] || '',
               option2: row['보기2'] || '',
               option3: row['보기3'] || '',
               option4: row['보기4'] || '',
               option5: row['보기5'] || '',
               answer: row['정답'],
               answerIndex: row['정답번호']
             });
          }
        });

        onDataLoaded(processedData);
      },
      error: (error) => {
        console.error("Error parsing CSV:", error);
        alert("CSV 파일을 읽는 중 오류가 발생했습니다.");
      }
    });
  };

  const handleButtonClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="w-full max-w-xl mx-auto p-6 border-2 border-dashed border-gray-300 rounded-xl bg-gray-50 hover:bg-gray-100 transition-colors text-center cursor-pointer" onClick={handleButtonClick}>
      <input 
        type="file" 
        accept=".csv" 
        className="hidden" 
        ref={fileInputRef} 
        onChange={handleFileChange}
      />
      <div className="flex flex-col items-center gap-4">
        <div className="bg-green-100 p-4 rounded-full">
          <Upload className="w-8 h-8 text-green-700" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-gray-900">CSV 파일 업로드</h3>
          <p className="text-sm text-gray-500 mt-1">클릭하여 파일을 선택하세요</p>
        </div>
        <div className="flex gap-2 text-xs text-gray-400">
          <span className="flex items-center gap-1"><FileType size={12}/> .csv 파일만 지원</span>
        </div>
      </div>
    </div>
  );
};

export default FileUpload;