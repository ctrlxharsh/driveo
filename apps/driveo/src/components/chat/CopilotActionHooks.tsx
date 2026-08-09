import React from 'react';
import { useCopilotAction } from '@copilotkit/react-core';
import { DynamicWidget } from '../a2ui/DynamicWidget';
import { DynamicWidgetProps } from '../../types/a2ui';
import { Loader2 } from 'lucide-react';

export const CopilotActionHooks: React.FC = () => {
  // Generic Dynamic Widget Action for CopilotKit Generative UI
  useCopilotAction({
    name: 'renderDynamicWidget',
    description:
      'Dynamically render interactive analytical charts (bar, pie, donut), stat KPI grids, or vehicle metric breakdowns inside chat.',
    parameters: [
      {
        name: 'title',
        type: 'string',
        description: 'Title of the dynamic chart or widget',
        required: true,
      },
      {
        name: 'subtitle',
        type: 'string',
        description: 'Optional descriptive subtitle',
        required: false,
      },
      {
        name: 'widgetType',
        type: 'string',
        description: "Widget visualization type: 'chart' | 'stat_grid' | 'breakdown' | 'table'",
        required: false,
      },
      {
        name: 'chartType',
        type: 'string',
        description: "Chart style when widgetType is 'chart': 'bar' | 'pie' | 'donut' | 'line'",
        required: false,
      },
      {
        name: 'data',
        type: 'object[]',
        description:
          'Array of data items: [{ label: string, value: number, formattedValue?: string, color?: string, description?: string, unit?: string }]',
        required: true,
      },
      {
        name: 'unit',
        type: 'string',
        description: "Unit label or currency prefix (e.g. '$', 'HP', 'MPG', 'miles', '%')",
        required: false,
      },
      {
        name: 'footerNote',
        type: 'string',
        description: 'Optional informational footer disclaimer or takeaway',
        required: false,
      },
    ],
    render: ({ args, status }) => {
      if (status === 'inProgress' && (!args.data || args.data.length === 0)) {
        return (
          <div className="flex items-center gap-2 p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl my-2 text-xs text-slate-500 animate-pulse">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-500" />
            <span>Computing analytics and generating dynamic visualization...</span>
          </div>
        );
      }

      const widgetProps: DynamicWidgetProps = {
        title: args.title || 'Vehicle Analytics',
        subtitle: args.subtitle,
        widgetType: (args.widgetType as any) || 'chart',
        chartType: (args.chartType as any) || 'bar',
        data: args.data || [],
        unit: args.unit,
        footerNote: args.footerNote,
      };

      return <DynamicWidget {...widgetProps} />;
    },
    handler: async (args) => {
      return args;
    },
  });

  return null;
};
