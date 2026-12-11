import { AnswerType } from '../../../domain/enums';
import type { QuestionDto } from '../../../domain/types';

type Option = [diagnosisCode: string, labelUk: string, labelEn: string];

const choice = (id: string, textUk: string, textEn: string, options: Option[]): QuestionDto => ({
  id, textUk, textEn, answerType: AnswerType.Choice,
  options: options.map(([value, labelUk, labelEn]) => ({ value, labelUk, labelEn })),
  narrowsDiagnosisCodes: options.map(([code]) => code),
});

/**
 * Field signs that separate diagnoses a photo alone confuses. Each question is attached to every diagnosis it
 * separates, so it is asked when two of them are close; the chosen option promotes its diagnosis and demotes the rest.
 */
export const DIFFERENTIAL_QUESTIONS: QuestionDto[] = [
  choice('soy_spots_start', 'Де на рослині зʼявилися перші плями?', 'Where on the plant did the first spots appear?', [
    ['bacterial_blight_soybean', 'На молодих і середніх листках верхнього та середнього ярусу, часто після дощу з вітром',
      'On young and middle leaves of the upper and middle canopy, often after wind-driven rain'],
    ['septoria_brown_spot_soybean', 'На найнижчих старих листках, далі піднімаються вгору', 'On the lowest old leaves, then moving up'],
  ]),
  choice('soy_spots_look', 'Як виглядають свіжі плями, якщо подивитися на просвіт і зі зворотного боку листка?',
    'What do fresh spots look like against the light and on the leaf underside?', [
      ['bacterial_blight_soybean', 'Водянисті, наче просочені олією; знизу слиз або блискуча плівка, чорних крапок немає',
        'Water-soaked, as if oiled; slime or a shiny film underneath, no black dots'],
      ['septoria_brown_spot_soybean', 'Сухі червонувато-бурі цятки; у лупу на старих плямах видно чорні крапки (пікніди)',
        'Dry reddish-brown specks; under a lens old spots show black dots (pycnidia)'],
      ['frogeye_leaf_spot_soybean', 'Округлі сірі плями з чіткою червоно-бурою облямівкою', 'Round grey spots with a sharp reddish-brown border'],
      ['soybean_downy_mildew', 'Жовтуваті плями зверху, сіро-фіолетовий наліт на нижньому боці', 'Yellowish patches above, grey-violet growth underneath'],
    ]),
  choice('soy_leaf_fate', 'Що відбувається з ураженим листком?', 'What happens to the affected leaf?', [
    ['bacterial_blight_soybean', 'Центр плям висихає й випадає, листок рваний, ніби побитий градом, але масово не жовтіє',
      'Spot centres dry and drop out, the leaf looks torn as if by hail, but does not yellow en masse'],
    ['septoria_brown_spot_soybean', 'Листок навколо плям жовтіє й передчасно опадає, знизу вгору',
      'The leaf around the spots yellows and drops early, from the bottom up'],
  ]),
  choice('wheat_rust_pustules', 'Як розташовані й якого кольору пустули іржі?', 'How are the rust pustules arranged and what colour are they?', [
    ['wheat_yellow_rust', 'Лимонно-жовті, дрібні, витягнуті смужками вздовж жилок', 'Lemon-yellow, small, in stripes along the veins'],
    ['wheat_leaf_rust', 'Дрібні округлі руді-коричневі, розкидані хаотично переважно зверху листка',
      'Small round orange-brown, scattered mostly on the upper leaf side'],
    ['stem_rust_wheat', 'Великі видовжені темно-руді на стеблах і піхвах, шкірка навколо розірвана',
      'Large elongated dark rusty on stems and sheaths, with torn skin around them'],
  ]),
  choice('wheat_leaf_blotch', 'Як виглядають плями на листку пшениці?', 'What do the spots on the wheat leaf look like?', [
    ['septoria_leaf_blotch', 'Світло-бурі плями, всередині дрібні чорні крапки (пікніди)', 'Pale brown blotches with tiny black dots (pycnidia) inside'],
    ['spot_blotch_wheat', 'Овальні темно-бурі плями з майже чорною облямівкою, без чорних крапок',
      'Oval dark-brown spots with an almost black border and no black dots'],
    ['black_chaff_wheat', 'Водянисті смуги вздовж листка, що згодом буріють', 'Water-soaked streaks along the leaf that later turn brown'],
  ]),
  choice('wheat_ear_symptom', 'Що видно на колосі?', 'What do you see on the ear?', [
    ['fusarium_head_blight', 'Окремі колоски передчасно побіліли, біля основи рожево-оранжевий наліт',
      'Single spikelets bleached early, with a pink-orange coating at the base'],
    ['glume_blotch_wheat', 'Сіро-бурі плями на лусках, що починаються з верхівок лусок', 'Grey-brown blotches on the glumes starting at their tips'],
    ['black_chaff_wheat', 'Чорно-фіолетові смуги на лусках і остюках', 'Black-purple stripes on the glumes and awns'],
    ['loose_smut_wheat', 'Колос перетворився на чорну порошисту масу, лишився голий стрижень', 'The ear turned into a black powdery mass, leaving a bare rachis'],
    ['ergot', 'Замість зерен стирчать темно-фіолетові ріжки', 'Dark-purple horns stick out instead of kernels'],
  ]),
  choice('maize_leaf_lesions', 'Як виглядає ураження на листку кукурудзи?', 'What do the lesions on the maize leaf look like?', [
    ['northern_leaf_blight_maize', 'Довгі (5–15 см) сигароподібні сіро-зелені або бурі плями', 'Long (5–15 cm) cigar-shaped grey-green or tan lesions'],
    ['gray_leaf_spot_maize', 'Прямокутні сірі плями 2–5 см, чітко обмежені жилками', 'Rectangular grey lesions 2–5 cm, sharply bounded by the veins'],
    ['common_rust_maize', 'Дрібні порошисті коричневі пустули з обох боків листка', 'Small powdery brown pustules on both leaf sides'],
  ]),
  choice('sunflower_leaf_symptom', 'Що видно на листку соняшнику?', 'What do you see on the sunflower leaf?', [
    ['alternaria_sunflower', 'Темно-бурі плями з жовтим ореолом', 'Dark-brown spots with a yellow halo'],
    ['sunflower_rust', 'Дрібні коричневі порошисті пустули', 'Small brown powdery pustules'],
    ['powdery_mildew_sunflower', 'Білий борошнистий наліт зверху, що стирається пальцем', 'White powdery coating on top that wipes off'],
    ['sunflower_downy_mildew', 'Хлороз уздовж жилок зверху, білий наліт знизу, рослина відстає в рості',
      'Chlorosis along the veins on top, white growth underneath, stunted plant'],
  ]),
  choice('rapeseed_white_symptom', 'Який наліт або плями на листку ріпаку?', 'What coating or spots are on the rapeseed leaf?', [
    ['white_rust_rapeseed', 'Опуклі блискучі білі пустули знизу листка, не стираються', 'Raised shiny white pustules underneath that do not wipe off'],
    ['powdery_mildew_rapeseed', 'Плоский борошнистий наліт, легко стирається', 'Flat powdery coating that wipes off easily'],
    ['alternaria_rapeseed', 'Темні плями з концентричними кільцями', 'Dark spots with concentric rings'],
    ['phoma_stem_canker', 'Світлі плями з дрібними чорними крапками (пікнідами)', 'Pale spots with tiny black dots (pycnidia)'],
  ]),
  choice('caterpillar_habit', 'Як поводиться й де живиться гусениця?', 'How does the caterpillar behave and where does it feed?', [
    ['cutworm', 'Вдень ховається в ґрунті, вночі підгризає стебла біля поверхні, торкнеш — згортається кільцем',
      'Hides in the soil by day, cuts stems at the surface at night, curls into a ring when touched'],
    ['beet_armyworm', 'Відкрито скелетує листки, невелика (до 3 см), світла смуга вздовж боків',
      'Skeletonises leaves in the open, small (up to 3 cm), pale stripe along the sides'],
    ['cabbage_moth', 'Велика (до 5 см) зелено-бура, вигризає великі отвори в листках', 'Large (up to 5 cm) green-brown, chews big holes in leaves'],
    ['cotton_bollworm', 'Живиться всередині качана, кошика чи боба', 'Feeds inside the ear, head or pod'],
    ['meadow_moth', 'Обплітає обʼїдені листки павутинням', 'Webs the eaten leaves together'],
  ]),
];
