export interface ExamQuestion {
  id: number;
  question: string;
  imageUrl?: string;
  option1: string;
  option2: string;
  option3: string;
  option4: string;
  option5: string;
  answer?: string;
  answerIndex?: string;
}

export interface CsvRow {
  [key: string]: string;
}