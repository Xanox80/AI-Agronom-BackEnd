import { DataSource } from 'typeorm';
import {
  BbchStageEntity, CatalogDiagnosisEntity, CatalogEntity, CropEntity, ProductEntity, ProductRegistrationEntity, ReferenceImageEntity, ThresholdEntity,
} from '../../domain/entities';
import { createCatalogContext, TEST_REGION } from './__fixtures__/catalog-test-context';
import { APPROVED_PROPOSAL_SOURCE, REFERENCE_IMAGES_PER_DIAGNOSIS, SEED_ACTUALITY_DATE, SEED_REGISTRY_SOURCE } from './catalog.constants';
import { SEED_DIAGNOSES } from './seed/seed-diagnoses';
import { SEED_PRODUCTS, SEED_REGISTRATIONS } from './seed/seed-products';

describe('CatalogSeedService', () => {
  let ctx: Awaited<ReturnType<typeof createCatalogContext>>;
  let dataSource: DataSource;

  beforeEach(async () => {
    ctx = await createCatalogContext();
    dataSource = ctx.dataSource;
  });
  afterEach(() => dataSource.destroy());

  it('seeds the pilot crops', async () => {
    const codes = (await dataSource.getRepository(CropEntity).find()).map((c) => c.code).sort();
    expect(codes).toEqual(['barley', 'maize', 'rapeseed', 'soybean', 'sunflower', 'wheat_winter']);
  });

  it('marks every seeded row with a source and an actuality date', async () => {
    const tables = [CropEntity, CatalogDiagnosisEntity, ThresholdEntity, ProductEntity, ProductRegistrationEntity, ReferenceImageEntity];
    for (const table of tables) {
      const rows: CatalogEntity[] = await dataSource.getRepository(table as new () => CatalogEntity).find();
      expect(rows.length).toBeGreaterThan(0);
      rows.forEach((row) => {
        expect(row.source).toMatch(/^DEMO seed/);
        expect(row.verifiedAt).toBe(SEED_ACTUALITY_DATE);
        expect(row.isDemo).toBe(true);
      });
    }
  });

  it('marks product data as to be verified against the State Register', async () => {
    const products = await dataSource.getRepository(ProductEntity).find();
    expect(products).toHaveLength(SEED_PRODUCTS.length);
    products.forEach((p) => {
      expect(p.source).toBe(SEED_REGISTRY_SOURCE);
      expect(p.registrationNumber).toBeNull();
    });
  });

  it('keeps every registration inside a sane rate and BBCH range', () => {
    SEED_REGISTRATIONS.forEach((r) => {
      expect(r.rateMin).toBeLessThanOrEqual(r.rateMax);
      expect(r.bbchFrom).toBeLessThanOrEqual(r.bbchTo);
      expect(SEED_PRODUCTS.some((p) => p.key === r.productKey)).toBe(true);
      expect(SEED_DIAGNOSES.find((d) => d.code === r.diagnosisCode)?.cropCodes).toContain(r.cropCode);
    });
  });

  it('gives every diagnosis the specified number of reference image placeholders', async () => {
    const images = await dataSource.getRepository(ReferenceImageEntity).find();
    expect(images).toHaveLength(SEED_DIAGNOSES.length * REFERENCE_IMAGES_PER_DIAGNOSIS);
  });

  it('creates the regional catalogue state', async () => {
    const status = await ctx.status.getStatus(TEST_REGION, new Date(SEED_ACTUALITY_DATE));
    expect(status).toMatchObject({ version: 1, stale: false, containsDemoData: true });
  });

  it('does not seed twice', async () => {
    expect(await ctx.seeder.seed(TEST_REGION)).toBe(false);
  });

  it('adds a diagnosis new to the seed to an existing catalogue and publishes a new version', async () => {
    const repo = dataSource.getRepository(CatalogDiagnosisEntity);
    await repo.delete({ code: 'common_smut_maize' });

    expect(await ctx.seeder.syncDiagnosesWithSeed()).toEqual({ addedCrops: 0, added: 1, updated: 0 });

    const added = await repo.findOne({ where: { code: 'common_smut_maize' }, relations: { crops: true } });
    expect(added?.crops.map((c) => c.code)).toEqual(['maize']);
    expect(await dataSource.getRepository(ReferenceImageEntity).countBy({ diagnosisId: added?.id })).toBe(REFERENCE_IMAGES_PER_DIAGNOSIS);
    expect((await ctx.status.getStatus(TEST_REGION)).version).toBe(2);
  });

  it('adds a crop new to the seed with its growth stages and links the seed diagnoses to it', async () => {
    const diagnoses = dataSource.getRepository(CatalogDiagnosisEntity);
    const barley = await dataSource.getRepository(CropEntity).findOneByOrFail({ code: 'barley' });
    await dataSource.query('DELETE FROM diagnosis_crops WHERE cropsId = ?', [barley.id]);
    await dataSource.getRepository(BbchStageEntity).delete({ cropId: barley.id });
    await dataSource.getRepository(CropEntity).delete({ id: barley.id });

    const sync = await ctx.seeder.syncDiagnosesWithSeed();

    const linked = SEED_DIAGNOSES.filter((d) => d.cropCodes.includes('barley'));
    expect(sync).toEqual({ addedCrops: 1, added: 0, updated: linked.length });
    const added = await dataSource.getRepository(CropEntity).findOneByOrFail({ code: 'barley' });
    expect(await dataSource.getRepository(BbchStageEntity).countBy({ cropId: added.id })).toBeGreaterThan(0);
    const mildew = await diagnoses.findOneOrFail({ where: { code: 'powdery_mildew_wheat' }, relations: { crops: true } });
    expect(mildew.crops.map((c) => c.code).sort()).toEqual(['barley', 'wheat_winter']);
    expect((await ctx.status.getStatus(TEST_REGION)).version).toBe(2);
  });

  it('leaves an up-to-date catalogue and its version alone', async () => {
    expect(await ctx.seeder.syncDiagnosesWithSeed()).toEqual({ addedCrops: 0, added: 0, updated: 0 });
    expect((await ctx.status.getStatus(TEST_REGION)).version).toBe(1);
  });

  it('brings an unedited seed diagnosis up to date with the seed', async () => {
    const repo = dataSource.getRepository(CatalogDiagnosisEntity);
    await repo.update({ code: 'bacterial_blight_soybean' }, { descriptionUk: 'old text', clarifyingQuestions: [] });

    expect(await ctx.seeder.syncDiagnosesWithSeed()).toEqual({ addedCrops: 0, added: 0, updated: 1 });

    const row = await repo.findOneByOrFail({ code: 'bacterial_blight_soybean' });
    expect(row.descriptionUk).toBe(SEED_DIAGNOSES.find((d) => d.code === 'bacterial_blight_soybean')?.descriptionUk);
    expect(row.clarifyingQuestions.map((q) => q.id)).toContain('soy_spots_start');
    expect((await ctx.status.getStatus(TEST_REGION)).version).toBe(2);
  });

  it('never overwrites a diagnosis changed through an approved proposal', async () => {
    const repo = dataSource.getRepository(CatalogDiagnosisEntity);
    await repo.update({ code: 'bacterial_blight_soybean' }, { descriptionUk: 'expert text', source: APPROVED_PROPOSAL_SOURCE });

    expect(await ctx.seeder.syncDiagnosesWithSeed()).toEqual({ addedCrops: 0, added: 0, updated: 0 });
    expect((await repo.findOneByOrFail({ code: 'bacterial_blight_soybean' })).descriptionUk).toBe('expert text');
  });
});
