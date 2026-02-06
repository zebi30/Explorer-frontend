export interface QuizAnswerOptionDto {
  text: string;
  isCorrect: boolean;
}

export interface QuizQuestionDto {
  text?: string;  // Backend returns 'text'
  questionText?: string;  // Frontend uses 'questionText'
  answerOptions: QuizAnswerOptionDto[];
}

export interface QuizEncounterDto {
  id: number;
  challengeId: number;
  audioPath?: string;
  minimumCorrectAnswers: number;
  questions: QuizQuestionDto[];
}

export interface CreateQuizEncounterDto {
  challengeId: number;
  audioPath?: string;
  minimumCorrectAnswers: number;
  questions: QuizQuestionDto[];
}

export interface UpdateQuizEncounterDto {
  id: number;
  challengeId: number;
  audioPath?: string;
  minimumCorrectAnswers: number;
  questions: QuizQuestionDto[];
}

export interface QuizSubmissionDto {
  challengeId: number;
  answers: QuestionAnswerSubmissionDto[];
}

export interface QuestionAnswerSubmissionDto {
  questionId: number;
  selectedOptionIndexes: number[];
}

export interface QuizResultDto {
  isSuccessful: boolean;  // Backend uses isSuccessful, not isCorrect
  correctAnswersCount: number;
  totalQuestionsCount: number;  // Backend uses totalQuestionsCount
  xpAwarded: number;  // Backend uses xpAwarded, not xpEarned
  questionResults?: any[];
}
