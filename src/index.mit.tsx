import type { ForwardRefExoticComponent, RefAttributes } from 'react';
import type { RouterFunction } from 'dhtmlx-gantt';
import ReactGanttComponent from './ReactGantt';
import type { ReactGanttBaseProps } from './types/props';
import type { MitBatchChanges, MitGanttTemplates } from './types/mit';

export type * from './mit/GanttCore';
export * from './mit/GanttCore';

export type { GanttConfig } from './types/props';
export type { SyncTaskOrderMode } from './hooks/dataHelpers/taskOrder';
export type { Calendar } from './hooks/useCalendars';
export type { TaskFilter as TaskFilteringFunction } from './hooks/useFilters';
export type { InlineEditorMethods } from './InlineEditorMethods';
export type { InlineEditorProps } from './InlineEditorManager';

export type { MitGanttTemplates as GanttTemplates, MitBatchChanges as BatchChanges } from './types/mit';
export type {
	ReactGanttRef,
	DataCallbackChange,
	OnBeforeTaskDeleteConfirmArgs,
	OnBeforeLinkDeleteConfirmArgs,
	OnBeforeTaskDeleteConfirm,
	OnBeforeLinkDeleteConfirm,
	GanttModals
} from './types/types';

export { useWorkTime } from './publicHooks/useWorkTime';
export { useGanttDatastore } from './publicHooks/useGanttDatastore';
export { useGanttEvent } from './publicHooks/useGanttEvent';
export { useZoom } from './publicHooks/useZoom';
export { useSelection } from './publicHooks/useSelection';
export type { UseGanttEventOptions } from './publicHooks/useGanttEvent';
// ZoomLevel comes from the core type surface (re-exported through GanttCore)
export type { ZoomState } from './publicHooks/useZoom';
export type { SelectionState } from './publicHooks/useSelection';

/**
 * The props of the MIT component. A prop of a PRO feature (for example `markers`) still
 * type-checks through the index signature; the component then writes a console warning.
 */
export interface ReactGanttProps extends ReactGanttBaseProps {
	data?: { load?: any; save?: string | RouterFunction, batchSave?: (changes: MitBatchChanges) => void } | null;
	templates?: MitGanttTemplates;
}

// Typed without `Omit`, which would drop the named props of a type with an index signature.
const ReactGantt = ReactGanttComponent as unknown as ForwardRefExoticComponent<ReactGanttProps & RefAttributes<any>>;

export default ReactGantt;
