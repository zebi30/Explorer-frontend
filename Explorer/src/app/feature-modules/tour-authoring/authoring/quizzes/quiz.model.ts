export interface QuizOptionDto {
  id?: number;
  text: string;
  isCorrect?: boolean;
  isSelected?: boolean;
  feedback?: string;
}

export interface QuizQuestionDto {
  id?: number;
  text: string;
  allowsMultipleAnswers: boolean;
  options: QuizOptionDto[];
}

export interface QuizDto {
  id?: number;
  title: string;
  description?: string;
  questions?: QuizQuestionDto[];
}

export interface QuizCreateDto {
  title: string;
  description?: string;
  questions: QuizQuestionDto[];
}

export interface QuizAnswerDto {
  questionId: number;
  selectedOptionIds: number[];
}

export interface QuizEvaluationOptionResultDto {
  optionId?: number;
  text?: string;
  isCorrect: boolean;
  isSelected: boolean;
  feedback?: string;
}

export interface QuizEvaluationQuestionResultDto {
  questionId: number;
  isCompletelyCorrect: boolean;
  options: QuizEvaluationOptionResultDto[];
}

export interface QuizEvaluationResultDto {
  quizId?: number;
  score?: number;
  questions: QuizEvaluationQuestionResultDto[];
}
