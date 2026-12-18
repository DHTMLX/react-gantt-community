import { GanttStatic, Task, Link, Baseline, SerializedTask, SerializedLink, SerializedBaseline, SerializedResourceAssignment,   ResourceItem,
  ResourceAssignment } from '../mit/GanttCore';
import React, {
	ReactElement
  } from 'react'

export type { SerializedTask, SerializedLink, Baseline, SerializedBaseline, SerializedResourceAssignment, ResourceItem, ResourceAssignment };

export interface ReactGanttRef {
	instance: GanttStatic | null;
}

export interface DataCallbackChange {
	entity: string;
	action: string;
	data: any;
	id: number | string;
}

export interface BatchChanges {
	tasks?: DataCallbackChange[];
	links?: DataCallbackChange[];
	resources?: DataCallbackChange[];
	resourceAssignments?: DataCallbackChange[];
}

export interface OnBeforeTaskDeleteConfirmArgs {
	task: Task;
	callback: () => void;
	message: string;
	title: string;
	ganttInstance: GanttStatic;
	ganttRef?: React.RefObject<ReactGanttRef>;
};
export interface OnBeforeLinkDeleteConfirmArgs {
	link: Link;
	callback: () => void;
	message: string;
	title: string;
	ganttInstance: GanttStatic;
	ganttRef?: React.RefObject<ReactGanttRef>;
};

export type OnBeforeTaskDeleteConfirm = (args: OnBeforeTaskDeleteConfirmArgs) => void;
export type OnBeforeLinkDeleteConfirm = (args: OnBeforeLinkDeleteConfirmArgs) => void;

export interface GanttModals {
	onBeforeTaskDelete?: OnBeforeTaskDeleteConfirm;
	onBeforeLinkDelete?: OnBeforeLinkDeleteConfirm;
}

export interface Marker {
	/**
	 * the marker id
	*/
	id?: string | number,
	/**
	 * a Date object that sets the marker's start date
	*/
	start_date: Date,
	/**
	 * a Date object that sets the marker's end date
	*/
	end_date?: Date,

	/**
	 * a CSS class applied to the marker
	*/
	css?: string,
	/**
	 * the marker title
	*/
	text?: ReactElement | (() => ReactElement) | string | number,
	/**
	 * the marker's tooltip
	*/
	title?: string | number
}

