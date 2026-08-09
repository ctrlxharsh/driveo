export type A2UIComponentType =
  | 'ReasoningStepper'
  | 'CarCard'
  | 'RecommendationCard'
  | 'CompareTable'
  | 'ProsConsTable'
  | 'FinanceCard'
  | 'DealerCard'
  | 'TestDriveCard'
  | 'PaymentCard'
  | 'FormCard'
  | 'TitleCertificate'
  | 'LifestylePersonaCard'
  | 'PreferenceSummary'
  | 'BrandGrid'
  | 'BrandCard'
  | 'QuestionnaireUI'
  | 'RankUI'
  | 'DynamicWidget'
  | 'ChartCard';

export interface ChoiceQuestionOption {
  id: string;
  label: string;
  sublabel?: string;
  icon?: string;
  matching_inventory_ids?: (number | string)[];
  filters?: Record<string, any>;
}

export interface ChoiceQuestion {
  id: string;
  prompt: string;
  description?: string;
  type: 'boolean' | 'single_choice' | 'multiple_choice';
  options?: ChoiceQuestionOption[];
  allowCustomAnswer?: boolean;
  selectedAnswer?: string | string[];
  customAnswer?: string;
}

export interface QuestionnaireProps {
  title?: string;
  subtitle?: string;
  questions: ChoiceQuestion[];
  roundBadge?: string;
  submitButtonLabel?: string;
  showSkipButton?: boolean;
}

export interface A2UIComponentNode {
  component: A2UIComponentType;
  id: string;
  props: Record<string, any>;
}

export interface A2UISurfacePayload {
  type: string;
  surface_id: string;
  layout: 'vertical_stack' | 'grid' | 'horizontal_carousel';
  components: A2UIComponentNode[];
}

export interface BrandItem {
  id: string;
  name: string;
  logoUrl?: string;
  badge?: string;
  description?: string;
  modelCount?: number;
  country?: string;
}

export interface BrandGridProps {
  title?: string;
  subtitle?: string;
  brands?: BrandItem[];
}

export interface CarCardProps {
  inventoryId: number;
  trimId: number;
  brand: string;
  model: string;
  trimName: string;
  modelYear: number;
  priceUsd: number;
  rentalDailyRateUsd?: number;
  isRentable?: boolean;
  primaryImageUrl?: string;
  powerHp?: number;
  zeroToSixtyMph?: number;
  fuelType?: string;
  electricRangeMiles?: number;
  mpgCombined?: number;
  seatingCapacity?: number;
  bodyStyle?: string;
  drivetrain?: string;
  personaScore?: number;
  lifestyleTags?: string;
  availability?: string;
}

export interface RecommendationCardProps {
  vehicleName: string;
  fitScore: number;
  personaCategory: string;
  matchingReasons: string[];
  tradeoffs?: string[];
}

export interface CompareTableProps {
  title?: string;
  trims: CarCardProps[];
}

export interface ProsConsTableProps {
  vehicleName: string;
  pros: string[];
  cons: string[];
}

export interface FinanceCardProps {
  priceUsd: number;
  downPaymentUsd?: number;
  termMonths?: number;
  interestRatePercent?: number;
  estimatedMonthlyUsd?: number;
}

export interface DealerCardProps {
  dealershipName: string;
  dealerPrincipal: string;
  location: string;
  verifiedBadge: boolean;
  availableStockCount: number;
  supportPhone: string;
}

export interface TestDriveCardProps {
  inventoryId: number;
  vehicleName: string;
  deliveryOptions: string[];
  availableSlots: string[];
}

export interface PaymentCardProps {
  inventoryId: number;
  vehicle: string;
  vin: string;
  primaryImageUrl?: string;
  mode: 'PURCHASE' | 'RENTAL';
  priceUsd: number;
  rentalDailyRateUsd?: number;
  totalDays?: number;
  securityDepositUsd?: number;
  insuranceAddonUsd?: number;
  totalPayableUsd: number;
  supportedMethods: string[];
}

export interface PreferenceSummaryProps {
  brand?: string;
  modelYear?: number | string;
  budgetMaxUsd?: number;
  dailyRateMaxUsd?: number;
  fuelType?: string;
  bodyStyle?: string;
  minSeating?: number;
  mode?: 'BUY' | 'RENT';
}

export interface DynamicFormField {
  name: string;
  label: string;
  type: 'pills' | 'select' | 'range' | 'text' | 'mode_toggle';
  options?: string[];
  min?: number;
  max?: number;
  step?: number;
  defaultValue?: any;
  placeholder?: string;
}

export interface FormCardProps {
  title?: string;
  subtitle?: string;
  fields?: DynamicFormField[];
  submitLabel?: string;
  brand?: string;
  budgetMaxUsd?: number;
  dailyRateMaxUsd?: number;
  fuelType?: string;
  bodyStyle?: string;
  minSeating?: number;
  mode?: 'BUY' | 'RENT';
}

export interface TitleCertificateProps {
  certificateId: string;
  vin: string;
  vehicle: string;
  primaryImageUrl?: string;
  ownerName: string;
  purchasePriceUsd: number;
  timestamp: string;
  qrCodeUrl?: string;
  type?: 'PURCHASE' | 'RENTAL';
  startDate?: string;
  endDate?: string;
  totalDays?: number;
  securityDepositUsd?: number;
  depositStatus?: string;
}

export interface ReasoningStepperProps {
  title: string;
  status: 'running' | 'completed' | 'failed';
  thought?: string;
  steps: Array<{ label: string; done: boolean }>;
}

export interface RankItem {
  rank: number;
  inventoryId: number;
  trimId?: number;
  brand: string;
  model: string;
  trimName: string;
  modelYear: number;
  priceUsd: number;
  rentalDailyRateUsd?: number;
  fitScore: number;
  matchBadge?: string;
  primaryImageUrl?: string;
  fuelType?: string;
  bodyStyle?: string;
  powerHp?: number;
  reasoningSummary: string;
  keyPros?: string[];
  keyTradeoffs?: string[];
}

export interface RankUIProps {
  title?: string;
  subtitle?: string;
  interviewSummary?: {
    useCase?: string;
    category?: string;
    budget?: string;
    mode?: string;
    targetDate?: string;
  };
  items: RankItem[];
  initialCompare?: boolean;
}

export interface DynamicWidgetDataItem {
  label: string;
  value: number | string;
  formattedValue?: string;
  color?: string;
  description?: string;
  unit?: string;
}

export interface DynamicWidgetProps {
  title: string;
  subtitle?: string;
  widgetType?: 'chart' | 'stat_grid' | 'breakdown' | 'table';
  chartType?: 'bar' | 'pie' | 'donut' | 'line';
  data: DynamicWidgetDataItem[];
  unit?: string;
  footerNote?: string;
  highlightIndex?: number;
}
