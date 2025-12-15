import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/env/environment';
import { Equipment } from '../administration/model/equipment.model';
import { PagedResults } from 'src/app/shared/model/paged-results.model';
import { TouristEquipment } from './model/tourist-equipment.model';
import { Problem, ProblemResolutionFeedback } from './model/problem.model';
import { TouristPosition } from './model/tourist-position.model';

@Injectable({
  providedIn: 'root'
})
export class TourExecutionService {

  constructor(private http: HttpClient) {}
  // Equipment
  getAllEquipment(): Observable<PagedResults<Equipment>> {
    return this.http.get<PagedResults<Equipment>>(
      environment.apiHost + 'tourist/equipment/catalog?page=0&pageSize=0'
    );
  }

  getAvailableEquipment(): Observable<PagedResults<Equipment>> {
    return this.http.get<PagedResults<Equipment>>(
      environment.apiHost + 'tourist/tourist-equipment/available?page=0&pageSize=0'
    );
  }

  getTouristEquipment(): Observable<PagedResults<TouristEquipment>> {
    return this.http.get<PagedResults<TouristEquipment>>(
      environment.apiHost + 'tourist/tourist-equipment?page=0&pageSize=0'
    );
  }

  addEquipment(equipmentId: number): Observable<TouristEquipment> {
    return this.http.post<TouristEquipment>(
      environment.apiHost + 'tourist/tourist-equipment',
      { equipmentId: equipmentId }
    );
  }

  removeEquipment(equipmentId: number): Observable<void> {
    return this.http.delete<void>(
      environment.apiHost + `tourist/tourist-equipment/${equipmentId}`
    );
  }

  // Problems
  getProblems(): Observable<Problem[]> {
    return this.http.get<Problem[]>(
      environment.apiHost + 'tourist/tour-problems'
    );
  }

  createProblem(problem: Problem): Observable<Problem> {
    return this.http.post<Problem>(
      environment.apiHost + 'tourist/tour-problems',
      problem
    );
  }

  updateProblem(problem: Problem): Observable<Problem> {
    return this.http.put<Problem>(
      environment.apiHost + 'tourist/tour-problems/' + problem.id,
      problem
    );
  }

  deleteProblem(id: number): Observable<void> {
    return this.http.delete<void>(
      environment.apiHost + 'tourist/tour-problems/' + id
    );
  } 
  setProblemResolution(id: number, feedback: ProblemResolutionFeedback, comment: string): Observable<Problem> {
    return this.http.post<Problem>(
      environment.apiHost + 'tourist/tour-problems/' + id + '/resolution',
      { feedback, comment }
    );
  }
  //Position simulator (za mape) 
  addTouristPosition(position: TouristPosition): Observable<TouristPosition> {
    return this.http.post<TouristPosition>(
      environment.apiHost + 'tourist/position',
      position
    );
  }
}
