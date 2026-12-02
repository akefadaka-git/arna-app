export interface DashboardCatalogueLabels {
  readonly pageTitle: string;
  readonly pageDescription: string;
  readonly loadingMessage: string;
  readonly errorTitle: string;
  readonly errorDescription: string;
  readonly retryLabel: string;
  readonly emptyTitle: string;
  readonly emptyDescription: string;
  readonly executiveTitle: string;
  readonly executiveDescription: string;
  readonly openDashboardLabel: string;
  readonly generatedAtLabel: string;
}

export const dashboardCatalogueLabels: DashboardCatalogueLabels = {
  pageTitle: 'የዳሽቦርዶች ማውጫ',
  pageDescription: 'በሚናዎ እና በተፈቀደልዎ መዳረሻ መሠረት የሚገኙ ዳሽቦርዶች።',
  loadingMessage: 'የዳሽቦርድ ማውጫውን በመጫን ላይ…',
  errorTitle: 'የዳሽቦርድ ማውጫውን ማምጣት አልተቻለም።',
  errorDescription: 'እባክዎ ግንኙነቱን ያረጋግጡና እንደገና ይሞክሩ።',
  retryLabel: 'እንደገና ይሞክሩ',
  emptyTitle: 'ለእርስዎ የተፈቀደ ዳሽቦርድ አልተገኘም።',
  emptyDescription: 'የሚታዩ ዳሽቦርዶች በተጠቃሚ ሚና፣ በተከራይ አውድ እና በዳሽቦርዱ ፈቃድ ይወሰናሉ።',
  executiveTitle: 'የአስፈፃሚዎች ዳሽቦርድ',
  executiveDescription: 'የአስፈፃሚ እይታ፤ የፋይናንስ እና የሰው ኃይል መረጃ በተለያዩ ፈቃዶች ይጠበቃል።',
  openDashboardLabel: 'ዳሽቦርዱን ይክፈቱ',
  generatedAtLabel: 'የተፈጠረበት ጊዜ',
};

export const dashboardCatalogueEnglishLabels: DashboardCatalogueLabels = {
  pageTitle: 'Dashboard directory',
  pageDescription: 'Dashboards available under your role and granted access.',
  loadingMessage: 'Loading dashboard directory…',
  errorTitle: 'The dashboard directory could not be loaded.',
  errorDescription: 'Check your connection and try again.',
  retryLabel: 'Try again',
  emptyTitle: 'No dashboard is available for your account.',
  emptyDescription: 'Visible dashboards depend on your role, tenant context and the dashboard permission.',
  executiveTitle: 'Executive Dashboard',
  executiveDescription: 'Executive overview; Finance and workforce data remain protected by separate permissions.',
  openDashboardLabel: 'Open dashboard',
  generatedAtLabel: 'Generated',
};
