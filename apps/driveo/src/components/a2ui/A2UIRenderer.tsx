import React from 'react';
import { A2UISurfacePayload, A2UIComponentNode } from '../../types/a2ui';
import { ReasoningStepper } from './ReasoningStepper';
import { CarCard } from './CarCard';
import { RecommendationCard } from './RecommendationCard';
import { CompareTable } from './CompareTable';
import { ProsConsTable } from './ProsConsTable';
import { FinanceCard } from './FinanceCard';
import { DealerCard } from './DealerCard';
import { TestDriveCard } from './TestDriveCard';
import { LifestylePersonaCard } from './LifestylePersonaCard';
import { PreferenceSummary } from './PreferenceSummary';
import { RankUI } from './RankUI';
import { QuestionnaireUI } from './QuestionnaireUI';
import { FormCard } from '../mcp_apps/FormCard';
import { PaymentCard } from '../mcp_apps/PaymentCard';
import { TitleCertificate } from '../mcp_apps/TitleCertificate';
import { BrandGrid } from '../mcp_apps/BrandGrid';
import { DynamicWidget } from './DynamicWidget';

interface A2UIRendererProps {
  surface?: A2UISurfacePayload;
  onInstantBuy?: (inventoryId: number) => void;
  onQuickRent?: (inventoryId: number) => void;
  onAuthorizePayment?: (inventoryId: number, method: string, mode?: 'PURCHASE' | 'RENTAL', amount?: number, orderId?: string, customerEmail?: string) => Promise<void>;
  onSubmitFilters?: (filters: any) => void;
  onCompare?: (vehicleName?: string) => void;
  onAnswersChange?: (answers: any) => void;
  onSubmitQuestionnaire?: (answers: any) => void;
  onSkipNarrowing?: () => void;
  onRestartSession?: () => void;
}

export const A2UIRenderer: React.FC<A2UIRendererProps> = ({
  surface,
  onInstantBuy,
  onQuickRent,
  onAuthorizePayment,
  onSubmitFilters,
  onCompare,
  onAnswersChange,
  onSubmitQuestionnaire,
  onSkipNarrowing,
  onRestartSession,
}) => {
  if (!surface || !surface.components || surface.components.length === 0) {
    return null;
  }

  const renderComponent = (node: A2UIComponentNode) => {
    switch (node.component) {
      case 'ReasoningStepper':
        return <ReasoningStepper key={node.id} {...(node.props as any)} />;
      case 'CarCard':
        return (
          <CarCard
            key={node.id}
            {...(node.props as any)}
            onInstantBuy={onInstantBuy}
            onQuickRent={onQuickRent}
          />
        );
      case 'RecommendationCard':
        return <RecommendationCard key={node.id} {...(node.props as any)} />;
      case 'CompareTable':
        return <CompareTable key={node.id} {...(node.props as any)} />;
      case 'ProsConsTable':
        return <ProsConsTable key={node.id} {...(node.props as any)} />;
      case 'FinanceCard':
        return <FinanceCard key={node.id} {...(node.props as any)} />;
      case 'DealerCard':
        return <DealerCard key={node.id} {...(node.props as any)} />;
      case 'TestDriveCard':
        return <TestDriveCard key={node.id} {...(node.props as any)} />;
      case 'LifestylePersonaCard':
        return <LifestylePersonaCard key={node.id} {...(node.props as any)} />;
      case 'PreferenceSummary':
        return <PreferenceSummary key={node.id} {...(node.props as any)} />;
      case 'RankUI':
        return (
          <RankUI
            key={node.id}
            {...(node.props as any)}
            onInstantBuy={onInstantBuy}
            onQuickRent={onQuickRent}
            onCompare={onCompare}
          />
        );
      case 'BrandGrid':
      case 'BrandCard':
        return (
          <BrandGrid
            key={node.id}
            {...(node.props as any)}
            onSelectBrand={(brandName) => onSubmitFilters?.({ brand: brandName })}
          />
        );
      case 'FormCard':
        return (
          <FormCard
            key={node.id}
            {...(node.props as any)}
            onSubmitFilters={onSubmitFilters}
          />
        );
      case 'PaymentCard':
        return (
          <PaymentCard
            key={node.id}
            {...(node.props as any)}
            onAuthorizePayment={(method, _sessId, pMode, amount, orderId, custEmail) =>
              onAuthorizePayment?.(
                node.props.inventoryId,
                method,
                pMode || node.props.mode,
                amount,
                orderId,
                custEmail
              ) || Promise.resolve()
            }
          />
        );
      case 'QuestionnaireUI':
        return (
          <QuestionnaireUI
            key={node.id}
            {...(node.props as any)}
            onAnswersUpdate={onAnswersChange}
            onSubmitAnswers={onSubmitQuestionnaire}
            onSkipNarrowing={node.props.onSkipNarrowing || onSkipNarrowing}
            onRestartSession={node.props.onRestartSession || onRestartSession}
          />
        );
      case 'TitleCertificate':
        return <TitleCertificate key={node.id} {...(node.props as any)} />;
      case 'DynamicWidget':
      case 'ChartCard':
        return <DynamicWidget key={node.id} {...(node.props as any)} />;
      default:
        return null;
    }
  };

  return (
    <div className="w-full space-y-3 my-2 animate-in fade-in duration-300">
      {surface.components.map((comp) => renderComponent(comp))}
    </div>
  );
};
