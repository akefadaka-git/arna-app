import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const root = process.cwd();
const expected = [
  { file: 'public/fonts/noto-sans-ethiopic-variable.ttf', bytes: 577464, sha256: 'e8ca9997dce667c842130375bb66f952392f7a51decd5dd7c9e8b649bcc2215e', family: 'Noto Sans Ethiopic', min: 100, max: 900 },
  { file: 'public/fonts/inter-variable.ttf', sourceFile: 'public/fonts/inter-variable.woff2', sourceBytes: 352240, bytes: null, sha256: '693b77d4f32ee9b8bfc995589b5fad5e99adf2832738661f5402f9978429a8e3', family: 'Inter', min: 100, max: 900 },
  { file: 'public/fonts/jetbrains-mono-variable.ttf', bytes: 303144, sha256: '662a196d58f1183bf2d77428b6d5283fe3f45161ab021bea4036bc98e5cac016', family: 'JetBrains Mono', min: 100, max: 800 },
];

function readU16(b, o) { return b.readUInt16BE(o); }
function readU32(b, o) { return b.readUInt32BE(o); }
function fixed(b, o) { return b.readInt32BE(o) / 65536; }

function tablesOf(buffer) {
  const count = readU16(buffer, 4);
  const tables = new Map();
  for (let i = 0; i < count; i++) {
    const o = 12 + i * 16;
    tables.set(buffer.toString('ascii', o, o + 4), { offset: readU32(buffer, o + 8), length: readU32(buffer, o + 12) });
  }
  return tables;
}

function parseAxes(buffer, tables) {
  const entry = tables.get('fvar');
  if (!entry) throw new Error('Variable font is missing the fvar table.');
  const o = entry.offset;
  const axesOffset = readU16(buffer, o + 4);
  const axisCount = readU16(buffer, o + 8);
  const axisSize = readU16(buffer, o + 10);
  const axes = [];
  for (let i = 0; i < axisCount; i++) {
    const a = o + axesOffset + i * axisSize;
    axes.push({ tag: buffer.toString('ascii', a, a + 4), min: fixed(buffer, a + 4), default: fixed(buffer, a + 8), max: fixed(buffer, a + 12) });
  }
  return axes;
}

function parseCmap12(buffer, tables) {
  const entry = tables.get('cmap');
  if (!entry) throw new Error('Font is missing cmap.');
  const base = entry.offset;
  const count = readU16(buffer, base + 2);
  let chosen = null;
  for (let i = 0; i < count; i++) {
    const r = base + 4 + i * 8;
    const platform = readU16(buffer, r);
    const encoding = readU16(buffer, r + 2);
    const sub = base + readU32(buffer, r + 4);
    if (readU16(buffer, sub) === 12 && (platform === 0 || (platform === 3 && encoding === 10))) {
      chosen = sub;
      if (platform === 3) break;
    }
  }
  if (chosen === null) throw new Error('Font has no Unicode cmap format 12.');
  const groups = readU32(buffer, chosen + 12);
  const ranges = [];
  for (let i = 0; i < groups; i++) {
    const p = chosen + 16 + i * 12;
    ranges.push([readU32(buffer, p), readU32(buffer, p + 4)]);
  }
  return (cp) => {
    let low = 0, high = ranges.length - 1;
    while (low <= high) {
      const mid = (low + high) >> 1;
      const [start, end] = ranges[mid];
      if (cp < start) high = mid - 1;
      else if (cp > end) low = mid + 1;
      else return true;
    }
    return false;
  };
}

function inspectFont(spec) {
  const bytes = readFileSync(resolve(root, spec.file));
  const sourceBytes = readFileSync(resolve(root, spec.sourceFile ?? spec.file));
  const sha256 = createHash('sha256').update(sourceBytes).digest('hex');
  if (spec.bytes !== null && bytes.length !== spec.bytes) throw new Error(spec.file + ': unexpected byte length ' + bytes.length);
  if (spec.sourceBytes !== undefined && sourceBytes.length !== spec.sourceBytes) throw new Error(spec.sourceFile + ': unexpected source byte length ' + sourceBytes.length);
  if (sha256 !== spec.sha256) throw new Error((spec.sourceFile ?? spec.file) + ': SHA-256 mismatch ' + sha256);
  const tables = tablesOf(bytes);
  const axes = parseAxes(bytes, tables);
  const weight = axes.find((axis) => axis.tag === 'wght');
  if (!weight || weight.min !== spec.min || weight.max !== spec.max) {
    throw new Error(spec.family + ': expected wght ' + spec.min + '-' + spec.max + '; found ' + JSON.stringify(weight ?? null));
  }
  return { ...spec, bytes: bytes.length, sourceBytes: sourceBytes.length, sha256, axes, cmap: parseCmap12(bytes, tables) };
}

const fonts = expected.map(inspectFont);
const noto = fonts[0];
const script = /\p{Script=Ethiopic}/u;
const assigned = /\p{Assigned}/u;
const missing = [];
let requiredCount = 0;
for (let cp = 0x1200; cp <= 0x1e7ff; cp++) {
  const char = String.fromCodePoint(cp);
  if (script.test(char) && assigned.test(char)) {
    requiredCount++;
    if (!noto.cmap(cp)) missing.push('U+' + cp.toString(16).toUpperCase().padStart(4, '0'));
  }
}
const requiredAmharic = Array.from('ሀሁሂሃሄህሆለሉሊላሌልሎመሙሚማሜምሞረሩሪራሬርሮሰሱሲሳሴስሶሸሹሺሻሼሽሾቀቁቂቃቄቅቆበቡቢባቤብቦተቱቲታቴትቶቸቹቺቻቼችቾኀኁኂኃኄኅኆነኑኒናኔንኖኘኙኚኛኜኝኞአኡኢኣኤእኦከኩኪካኬክኮኸኹኺኻኼኽኾወዉዊዋዌውዎዐዑዒዓዔዕዖዘዙዚዛዜዝዞዠዡዢዣዤዥዦየዩዪያዬይዮደዱዲዳዴድዶጀጁጂጃጄጅጆገጉጊጋጌግጎጠጡጢጣጤጥጦጨጩጪጫጬጭጮጰጱጲጳጴጵጶጸጹጺጻጼጽጾፀፁፂፃፄፅፆፈፉፊፋፌፍፎፐፑፒፓፔፕፖፘፙፚ፡።፣፤፥፦፧፨፩፪፫፬፭፮፯፰፱፲፳፴፵፶፷፸፹፺፻፼');
const missingAmharic = requiredAmharic.filter((char) => !noto.cmap(char.codePointAt(0))).map((char) => 'U+' + char.codePointAt(0).toString(16).toUpperCase());
if (missing.length || missingAmharic.length) {
  throw new Error('Noto Sans Ethiopic coverage incomplete: ' + missing.length + ' assigned Ethiopic codepoints and ' + missingAmharic.length + ' required Amharic repertoire codepoints missing. First missing: ' + missing.slice(0, 30).join(', '));
}
const report = {
  inspectedAt: new Date().toISOString(),
  sourceSha: process.env.GITHUB_SHA ?? 'local',
  unicodeProperty: 'Script=Ethiopic intersect Assigned (Node Unicode database)',
  ethiopicAssignedCodepoints: requiredCount,
  missingEthiopicCodepoints: missing,
  requiredAmharicCodepoints: requiredAmharic.length,
  missingRequiredAmharicCodepoints: missingAmharic,
  fonts: fonts.map(({ cmap, ...font }) => font),
};
const output = resolve(root, 'artifacts/font-priority5/font-metadata.json');
mkdirSync(dirname(output), { recursive: true });
writeFileSync(output, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({
  sourceSha: report.sourceSha,
  ethiopicAssignedCodepoints: requiredCount,
  requiredAmharicCodepoints: requiredAmharic.length,
  fonts: report.fonts.map((font) => ({ family: font.family, bytes: font.bytes, sha256: font.sha256, axes: font.axes })),
  report: output,
}, null, 2));
