import { AnswerType } from '../../../domain/enums';
import { rerankWithAnswers } from '../../recognition/answer-reranker';
import { DIFFERENTIAL_QUESTIONS } from './seed-differential-questions';
import { SEED_DIAGNOSES } from './seed-diagnoses';

describe('DIFFERENTIAL_QUESTIONS', () => {
  const byCode = new Map(SEED_DIAGNOSES.map((d) => [d.code, d]));

  it('offers only catalogue diagnoses that share a crop as options', () => {
    DIFFERENTIAL_QUESTIONS.forEach((question) => {
      expect(question.answerType).toBe(AnswerType.Choice);
      question.narrowsDiagnosisCodes.forEach((code) => expect(byCode.has(code)).toBe(true));
      const crops = question.narrowsDiagnosisCodes.map((code) => new Set(byCode.get(code)!.cropCodes));
      const shared = [...crops[0]].some((crop) => crops.slice(1).some((other) => other.has(crop)));
      expect(shared).toBe(true);
    });
  });

  it('is attached to every diagnosis it separates', () => {
    DIFFERENTIAL_QUESTIONS.forEach((question) => question.narrowsDiagnosisCodes.forEach((code) => {
      expect(byCode.get(code)!.clarifyingQuestions.map((q) => q.id)).toContain(question.id);
    }));
  });

  it('turns a near tie between soybean bacterial blight and septoria with one answer about where the spots began', () => {
    const question = DIFFERENTIAL_QUESTIONS.find((q) => q.id === 'soy_spots_start')!;
    const tie = [
      { diagnosisCode: 'bacterial_blight_soybean', rawProbability: 0.45 },
      { diagnosisCode: 'septoria_brown_spot_soybean', rawProbability: 0.4 },
    ] as never[];

    const ranked = rerankWithAnswers(tie, [question], { soy_spots_start: 'septoria_brown_spot_soybean' }, 2);

    expect((ranked[0] as { diagnosisCode: string }).diagnosisCode).toBe('septoria_brown_spot_soybean');
  });
});
