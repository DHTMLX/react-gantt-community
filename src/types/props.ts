import type React from 'react';
import type { ReactElement } from 'react';
import type { Task, Link, GanttConfigOptions, GanttPlugins, CalendarConfig, HtmlTemplatePolicy } from 'dhtmlx-gantt';
import type { SerializedTask, SerializedLink, GanttModals } from './types';
import type { Calendar } from '../hooks/useCalendars';
import type { TaskFilter } from '../hooks/useFilters';
import type { SyncTaskOrderMode } from '../hooks/dataHelpers/taskOrder';

export type GanttConfig = Partial<GanttConfigOptions>;

/**
 * The props of every edition of the component. Each edition's `ReactGanttProps` extends it
 * with `data`, `templates` and, in the PRO and evaluation editions, the props of PRO features.
 * Not exported from the package.
 */
export interface ReactGanttBaseProps {
  tasks?: Array<Task | SerializedTask>;
  links?: Array<Link | SerializedLink>;
  calendars?: Calendar[] | CalendarConfig[];
  //taskLayers?: any[];
  plugins?: GanttPlugins;
  //dataProcessor?: any;
  locale?: string;
  theme?: string;
  config?: GanttConfig;
  filter?: TaskFilter;
  modals?: GanttModals;

  /**
   * Controls how the `tasks` array sets row order.
   * - "changes" (default): syncs reordered existing siblings; tasks the app adds or reparents
   *   take their array position.
   * - "never": preserves chart order; new tasks append to their branch.
   *
   * Grouping defers sync until it ends.
   */
  syncTaskOrder?: SyncTaskOrderMode;
  className?: string;

  inlineEditors?: { [key: string]: any };

  // for modal-based custom lightbox (renders inside the Gantt view)
  customLightbox?: ReactElement | null;

   /**
   * a function to wrap template React elements with any needed providers.
   * needed to avoid flickering on repaint during rendertToString stage
   *
   * For example, for MUI you might do:
   *   (element) => (
   *     <ThemeProvider theme={myTheme}>
   *       {element}
   *     </ThemeProvider>
   *   )
   */
  templateWrapper?: (element: React.ReactElement) => React.ReactElement;

  /**
   * Controls how string values returned from template functions are rendered:
   * - "basic-sanitize" (default): allowlist-sanitize the HTML (safe formatting kept, scripts/handlers stripped)
   * - "escape": render the string as text
   * - "unsafe-html": render the raw string (legacy behavior, equivalent to dangerouslySetInnerHTML)
   * - { mode: "sanitize", sanitize }: use a custom sanitizer such as DOMPurify
   * Per-template control is available via the `allowRawHTML` helper.
   */
  htmlTemplatePolicy?: HtmlTemplatePolicy;

  // event handlers or props
  [key: string]: any;
}
