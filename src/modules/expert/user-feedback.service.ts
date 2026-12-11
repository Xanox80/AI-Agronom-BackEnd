import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ExpertCaseReason, LabelAction, LabelSource } from '../../domain/enums';
import { LabelEntity, ObservationEntity, UserEntity } from '../../domain/entities';
import { ExpertCaseService } from './expert-case.service';
import { LabelWeightService } from './label-weight.service';

export interface UserFeedback {
  observationId: string;
  userId: string;
  farmId: string;
  finalDiagnosisId: string;
  correctedFromModel: boolean;
}

export interface NotInCatalogueReport {
  observationId: string;
  userId: string;
  farmId: string;
  /** The scout's own guess, e.g. "пухирчаста сажка". */
  comment: string | null;
}

@Injectable()
export class UserFeedbackService {
  constructor(
    @InjectRepository(LabelEntity) private readonly labels: Repository<LabelEntity>,
    @InjectRepository(ObservationEntity) private readonly observations: Repository<ObservationEntity>,
    @InjectRepository(UserEntity) private readonly users: Repository<UserEntity>,
    private readonly cases: ExpertCaseService,
    private readonly weights: LabelWeightService,
  ) {}

  /** One user label per user and observation; a disagreement opens an expert case, a label with no open case is exportable at once. */
  async record(feedback: UserFeedback): Promise<void> {
    const { observation, user } = await this.participants(feedback);
    const expertCase = feedback.correctedFromModel
      ? await this.cases.openForUser(observation.id, ExpertCaseReason.UserModelDisagreement)
      : await this.cases.findUnresolved(observation.id);
    await this.saveLabel(observation, user, {
      expertCaseId: expertCase?.id ?? null, diagnosisId: feedback.finalDiagnosisId, comment: null,
      action: feedback.correctedFromModel ? LabelAction.Change : LabelAction.Confirm, inDataset: !expertCase,
    });
  }

  /** The scout's problem is none of the catalogue diagnoses: an expert decides, possibly proposing a new class. */
  async reportNotInCatalogue(report: NotInCatalogueReport): Promise<void> {
    const { observation, user } = await this.participants(report);
    const expertCase = await this.cases.openForUser(observation.id, ExpertCaseReason.NotInCatalogue);
    if (!expertCase) throw new NotFoundException('Observation has no diagnosis yet');
    await this.saveLabel(observation, user, {
      expertCaseId: expertCase.id, diagnosisId: null, comment: report.comment, action: LabelAction.AddNewClass, inDataset: false,
    });
  }

  private async participants(ids: { observationId: string; userId: string; farmId: string }) {
    const observation = await this.observations.findOne({ where: { id: ids.observationId, farmId: ids.farmId } });
    const user = await this.users.findOne({ where: { id: ids.userId } });
    if (!observation || !user) throw new NotFoundException('Observation not found');
    return { observation, user };
  }

  /** One user label per user and observation: a later answer replaces the earlier one. */
  private async saveLabel(
    observation: ObservationEntity, user: UserEntity,
    label: Pick<LabelEntity, 'expertCaseId' | 'diagnosisId' | 'comment' | 'action' | 'inDataset'>,
  ): Promise<void> {
    const existing = await this.labels.findOne({
      where: { observationId: observation.id, labelerUserId: user.id, labelSource: LabelSource.User },
    });
    await this.labels.save(this.labels.create({
      ...existing, ...label,
      observationId: observation.id, labelerUserId: user.id, labelSource: LabelSource.User, weight: this.weights.weightFor(user),
    }));
  }
}
