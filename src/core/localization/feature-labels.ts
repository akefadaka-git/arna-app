import { useLocaleStore } from '@/stores/locale';

/**
 * English renderings for the first migrated Loans and Shareholders list
 * label sets. The source registry remains Amharic-first; this dictionary
 * is deliberately keyed by the exact source value so labels' public keys
 * and component prop contracts remain unchanged.
 */
export const featureLabelEnglish: Readonly<Record<string, string>> = {
  'ረቂቅ': 'Draft',
  'የቀረበ': 'Submitted',
  'በግምገማ ላይ': 'Under review',
  'የጸደቀ': 'Approved',
  'ውድቅ የሆነ': 'Rejected',
  'የተለቀቀ': 'Disbursed',
  'ንቁ': 'Active',
  'በእዳ ላይ': 'In arrears',
  'የተስተካከለ': 'Restructured',
  'የተሰረዘ': 'Written off',
  'የተከፈለ': 'Settled',
  'ተዘግቷል': 'Closed',
  'ብድሮች': 'Loans',
  'የአሁኑ ተቋም ብድሮች።': 'Loans for the current organization.',
  'አዲስ ብድር': 'New loan',
  'ብድር': 'Loan',
  'ዋና ገንዘብ': 'Principal',
  'ቀሪ ሂሳብ': 'Outstanding balance',
  'ሁኔታ': 'Status',
  'የተጠየቀበት': 'Application date',
  'ተግባራት': 'Actions',
  'የሁኔታ ማጣሪያ': 'Status filter',
  'የንቁነት ማጣሪያ': 'Activity filter',
  'ሁሉም': 'All',
  'ንቁ ብቻ': 'Active only',
  'የእዳ ማጣሪያ': 'Arrears filter',
  'በእዳ ላይ ያሉ': 'In arrears',
  'የረድፍ ተግባራት': 'Row actions',
  'ይመልከቱ': 'View',
  'ምንም ብድሮች የሉም': 'No loans found',
  'የመጀመሪያውን ብድር ይፍጠሩ፣ ወይም ማጣሪያዎችን ያስተካክሉ።': 'Create the first loan, or adjust your filters.',
  'የብድሮች ዝርዝር ገጽ አሰሳ': 'Loans list pagination',
  'ቀዳሚ': 'Previous',
  'ቀጣይ': 'Next',
  'በመጫን ላይ…': 'Loading…',
  'ይህን መረጃ ማምጣት አልቻልንም።': 'Unable to load this information.',
  'እንደገና ይሞክሩ': 'Try again',
  'ግጭት ተፈጥሯል': 'A conflict occurred',
  'የብድሩን መረጃ ያረጋግጡና እንደገና ይሞክሩ።': 'Review the loan details and try again.',
  'የኔትወርክ ስህተት': 'Network error',
  'አገልጋዩን ማግኘት አልቻልንም። ግንኙነትዎን ያረጋግጡ እንደገና ይሞክሩ።': 'Unable to reach the server. Check your connection and try again.',
  'የሆነ ችግር ተፈጥሯል': 'Something went wrong',
  'እባክዎ በአጭር ጊዜ ውስጥ እንደገና ይሞክሩ።': 'Please try again shortly.',
  'ማጣቀሻ፦': 'Reference:',
  'ባለአክሲዮኖች': 'Shareholders',
  'የተቋሙ የተመዘገቡ ባለአክሲዮኖች።': 'Registered shareholders of the organization.',
  'አዲስ ባለአክሲዮን': 'New shareholder',
  'በስም ይፈልጉ…': 'Search by name…',
  'ባለአክሲዮኖችን ይፈልጉ': 'Search shareholders',
  'የፍለጋ ጽሑፉን አጽዳ': 'Clear search text',
  'የዓይነት ማጣሪያ': 'Type filter',
  'ሁሉም ዓይነቶች': 'All types',
  'ግለሰብ': 'Individual',
  'ኩባንያ': 'Company',
  'አደራ': 'Trust',
  'ህብረት ስራ ማህበር': 'Cooperative',
  'መንግስት': 'Government',
  'ሃይማኖታዊ ድርጅት': 'Religious organization',
  'ሁሉም ሁኔታዎች': 'All statuses',
  'ንቁ ያልሆነ': 'Inactive',
  'ስም': 'Name',
  'ዓይነት': 'Type',
  'የተፈጠረበት': 'Created at',
  'አስተካክል': 'Edit',
  'ባለአክሲዮኖችን በመጫን ላይ…': 'Loading shareholders…',
  'የባለአክሲዮኖች ዝርዝሩን ማምጣት አልቻልንም።': 'Unable to load the shareholder list.',
  'እስካሁን ምንም ባለአክሲዮኖች የሉም': 'No shareholders yet',
  'የመጀመሪያውን ባለአክሲዮን ይፍጠሩ፣ ወይም ፍለጋዎን ያስተካክሉ።': 'Create the first shareholder, or adjust your search.',
  'የባለአክሲዮኖች ዝርዝር ገጽ አሰሳ': 'Shareholders list pagination',
  'የብድር ዓይነቶች': 'Loan products',
  'የአሁኑ ተቋም የብድር ዓይነቶች።': 'Loan products for the current organization.',
  'ኮድ': 'Code',
  'ገንዘብ': 'Currency',
  'የዋና ገንዘብ ገደብ': 'Principal range',
  'የጊዜ ገደብ (በወራት)': 'Term range (months)',
  'ምንም የብድር ዓይነቶች የሉም': 'No loan products found',
  'የአሁኑ ተቋም ምንም የብድር ዓይነት የለውም።': 'No loan products are configured for the current organization.',
  'የአክሲዮን ክፍሎች': 'Share classes',
  'በኩባንያው የሚሰጡ የአክሲዮን ክፍሎችን የሚገልጽ ማጣቀሻ መረጃ።': 'Reference information describing the share classes issued by the company.',
  'የፊት ዋጋ': 'Par value',
  'ምልክቶች': 'Flags',
  'መስራቾች': 'Founders',
  'ነባሪ': 'Default',
  'የአክሲዮን ክፍሎችን በመጫን ላይ…': 'Loading share classes…',
  'የአክሲዮን ክፍሎችን ማምጣት አልቻልንም።': 'Unable to load share classes.',
  'ምንም የአክሲዮን ክፍሎች የሉም': 'No share classes found',
  'ለዚህ ተቋም ምንም የአክሲዮን ክፍሎች አልተዋቀሩም።': 'No share classes are configured for this organization.',

};

/**
 * A lazy, reactive view over an Amharic-first label object. The locale is
 * read on each property access so Vue tracks locale changes during render;
 * consumers retain the same label object shape and prop contracts.
 */
export function createLocaleAwareLabels<T extends object>(labels: T): T {
  return new Proxy(labels, {
    get(target, property, receiver) {
      const value = Reflect.get(target, property, receiver) as unknown;
      if (typeof value !== 'string' || useLocaleStore().locale !== 'en') return value;
      return featureLabelEnglish[value] ?? value;
    },
  });
}
