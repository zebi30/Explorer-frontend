import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ChallengeDto } from './challenge.model';
import { environment } from '../../../../src/env/environment';
import { TouristXpProfile } from './model/tourist-xp-profile.model';
import { EncounterCompletion } from './model/encounter-completion.model';
import {
  EncounterCompletionRequest,
  EncounterCompletionResponse,
  ActiveChallengesResponse,
} from './model/encounter-responses.model';
import {
  HiddenLocationAttempt,
  StartHiddenLocationRequest,
  UpdateProgressRequest,
  ProgressResponse,
} from './model/hidden-location.model';
import {
  QuizEncounterDto,
  QuizSubmissionDto,
  QuizResultDto
} from './model/quiz-encounter.model';

@Injectable({ providedIn: 'root' })
export class EncountersService {
  private readonly apiUrl = environment.apiHost + 'encounters/challenges';
  private readonly authorApiUrl = environment.apiHost + 'author/challenges';
  private readonly touristApiUrl = environment.apiHost + 'tourist/encounters';
  private readonly hiddenLocationApiUrl = environment.apiHost + 'encounters/hidden-location';
  private readonly authorQuizApiUrl = environment.apiHost + 'author/quiz-encounters';
  private readonly touristQuizApiUrl = environment.apiHost + 'tourist/quiz-encounters';
  private readonly quizApiUrl = environment.apiHost + 'encounters/quiz';

  constructor(private http: HttpClient) {}

  // ====== Admin Challenge Management ======

  getAll(): Observable<ChallengeDto[]> {
    return this.http.get<ChallengeDto[]>(this.apiUrl);
  }

  // Admin: get all challenges including drafts/archived
  getAllAdmin(): Observable<ChallengeDto[]> {
    return this.http.get<ChallengeDto[]>(`${this.apiUrl}/all`);
  }

  getById(id: number): Observable<ChallengeDto> {
    return this.http.get<ChallengeDto>(`${this.apiUrl}/${id}`);
  }

  create(challenge: ChallengeDto): Observable<ChallengeDto> {
    return this.http.post<ChallengeDto>(this.apiUrl, challenge);
  }

  createWithImage(formData: FormData): Observable<ChallengeDto> {
    return this.http.post<ChallengeDto>(this.apiUrl, formData);
  }

  update(id: number, challenge: ChallengeDto): Observable<ChallengeDto> {
    return this.http.put<ChallengeDto>(`${this.apiUrl}/${id}`, challenge);
  }

  updateWithImage(id: number, formData: FormData): Observable<ChallengeDto> {
    return this.http.put<ChallengeDto>(`${this.apiUrl}/${id}`, formData);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  // ====== Author Challenge Management ======

  createByAuthor(challenge: ChallengeDto): Observable<ChallengeDto> {
    return this.http.post<ChallengeDto>(this.authorApiUrl, challenge);
  }

  createByAuthorWithImage(formData: FormData): Observable<ChallengeDto> {
    return this.http.post<ChallengeDto>(this.authorApiUrl, formData);
  }

  updateByAuthor(id: number, challenge: ChallengeDto): Observable<ChallengeDto> {
    return this.http.put<ChallengeDto>(`${this.authorApiUrl}/${id}`, challenge);
  }

  updateByAuthorWithImage(id: number, formData: FormData): Observable<ChallengeDto> {
    return this.http.put<ChallengeDto>(`${this.authorApiUrl}/${id}`, formData);
  }

  deleteByAuthor(id: number): Observable<void> {
    return this.http.delete<void>(`${this.authorApiUrl}/${id}`);
  }

  
  // ====== Tourist XP Profile ======

  getTouristProfile(): Observable<TouristXpProfile> {
    return this.http.get<TouristXpProfile>(`${this.touristApiUrl}/profile`);
  }

  // ====== Tourist Encounter Management ======

  getActiveChallenges(): Observable<ActiveChallengesResponse> {
    return this.http.get<ActiveChallengesResponse>(
      `${this.touristApiUrl}/active`
    );
  }

  completeEncounter(
    request: EncounterCompletionRequest
  ): Observable<EncounterCompletionResponse> {
    return this.http.post<EncounterCompletionResponse>(
      `${this.touristApiUrl}/complete`,
      request
    );
  }

  getCompletedEncounters(): Observable<EncounterCompletion[]> {
    return this.http.get<EncounterCompletion[]>(
      `${this.touristApiUrl}/completed`
    );
  }

  // ====== Tourist Challenge Creation ======

  createByTourist(challenge: ChallengeDto): Observable<ChallengeDto> {
    return this.http.post<ChallengeDto>(
      `${this.apiUrl}/create-by-tourist`,
      challenge
    );
  }

  createByTouristWithImage(formData: FormData): Observable<ChallengeDto> {
    return this.http.post<ChallengeDto>(
      `${this.apiUrl}/create-by-tourist`,
      formData
    );
  }

  // ====== Admin Approval Management ======

  getPendingApproval(): Observable<ChallengeDto[]> {
    return this.http.get<ChallengeDto[]>(`${this.apiUrl}/pending-approval`);
  }

  approveChallenge(id: number): Observable<ChallengeDto> {
    return this.http.put<ChallengeDto>(`${this.apiUrl}/${id}/approve`, {});
  }

  rejectChallenge(id: number): Observable<ChallengeDto> {
    return this.http.put<ChallengeDto>(`${this.apiUrl}/${id}/reject`, {});
  }

  // ====== Hidden Location Encounter ======

  startHiddenLocation(request: StartHiddenLocationRequest): Observable<HiddenLocationAttempt> {
    return this.http.post<HiddenLocationAttempt>(
      `${this.hiddenLocationApiUrl}/start`,
      request
    );
  }

  updateHiddenLocationProgress(request: UpdateProgressRequest): Observable<ProgressResponse> {
    return this.http.put<ProgressResponse>(
      `${this.hiddenLocationApiUrl}/progress`,
      request
    );
  }

  getActiveHiddenLocationAttempt(challengeId: number): Observable<HiddenLocationAttempt> {
    return this.http.get<HiddenLocationAttempt>(
      `${this.hiddenLocationApiUrl}/active/${challengeId}`
    );
  }

  getHiddenLocationAttemptHistory(challengeId: number): Observable<HiddenLocationAttempt[]> {
    return this.http.get<HiddenLocationAttempt[]>(
      `${this.hiddenLocationApiUrl}/attempts/${challengeId}`
    );
  }

  // ====== KeyPoint Challenges ======

  getKeyPointChallenges(keyPointId: number): Observable<ChallengeDto[]> {
    return this.http.get<ChallengeDto[]>(
      `${this.apiUrl}/keypoint/${keyPointId}`
    );
  }

  // ====== Quiz Encounter ======

  hasCompletedQuiz(challengeId: number): Observable<boolean> {
    return this.http.get<boolean>(
      `${this.touristQuizApiUrl}/completed/${challengeId}`
    );
  }

  getQuizByChallenge(challengeId: number): Observable<QuizEncounterDto> {
    return this.http.get<QuizEncounterDto>(
      `${this.touristQuizApiUrl}/by-challenge/${challengeId}`
    );
  }

  submitQuiz(submission: QuizSubmissionDto): Observable<QuizResultDto> {
    return this.http.post<QuizResultDto>(
      `${this.touristQuizApiUrl}/submit`,
      submission
    );
  }

  createQuizEncounter(dto: any): Observable<QuizEncounterDto> {
    return this.http.post<QuizEncounterDto>(
      `${this.authorQuizApiUrl}`,
      dto
    );
  }

  updateQuizEncounter(id: number, dto: any): Observable<QuizEncounterDto> {
    return this.http.put<QuizEncounterDto>(
      `${this.authorQuizApiUrl}/${id}`,
      dto
    );
  }

  uploadQuizAudio(audioFile: File, challengeId: number): Observable<{ audioPath: string; fileName: string; fileSize: number }> {
    const formData = new FormData();
    formData.append('AudioFile', audioFile);  // Backend expects 'AudioFile'
    
    console.log('🎵 Uploading audio to:', `${this.authorQuizApiUrl}/upload-audio`);
    console.log('📦 FormData contents:', { AudioFile: audioFile.name, size: audioFile.size, type: audioFile.type });
    
    return this.http.post<{ audioPath: string; fileName: string; fileSize: number }>(
      `${this.authorQuizApiUrl}/upload-audio`,
      formData
    );
  }
}

