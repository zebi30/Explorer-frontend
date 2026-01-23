import { PublicEntityRequest, EntityType } from '../../tour-authoring/model/public-entity-request.model';
import { KeyPoint } from '../../tour-authoring/authoring/model/key-point.model';
import { Facility } from './facility.model';

export interface PublicEntityRequestDetails extends PublicEntityRequest {
  keyPoint?: KeyPoint;
  facility?: Facility;
  authorName?: string;
}
