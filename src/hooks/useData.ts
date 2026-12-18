import { useEffect } from 'react';
import { isEqual, cloneDeep } from 'lodash-es';
import { diffById, shouldReset, patchStore, findRemovedItems, mergeArrays, sortAddedByParentFirst } from './dataHelpers/diffById';
import { applyTaskOrder, createTaskOrderState, findReplacementTask, resetTaskOrder, trackInsertedTask, SyncTaskOrderMode, TaskOrderState } from './dataHelpers/taskOrder';
import { Link, Task } from "dhtmlx-gantt";
import { shouldGroupTasks, preventTaskDisplay } from '../mit/useGroupTasks';
import { prepareProData } from '../mit/proData';
export function useData(
	ganttRef: any | null,
	prevTasksRef: any,
	prevLinksRef: any,
	prevResourcesRef: any,
	prevResourceAssignmentsRef: any,
	prevBaselinesRef: any,
	prevGroupConfigRef: any,
	prevTaskOrderRef: { current: TaskOrderState | null },
	tasks: any[],
	links: any[],
	resources: any[],
	resourceAssignments: any[],
	baselines: any[],
	groupConfig: any,
	syncTaskOrder: SyncTaskOrderMode,
	debounceRender: () => void
) {
	useEffect(() => {
		if (!ganttRef.current) return;
		let tasksChanged = !isEqual(prevTasksRef.current, tasks);
		let linksChanged = !isEqual(prevLinksRef.current, links);
		// the PRO stores: resources, assignments and baselines (hooks/proData.ts)
		const proData = prepareProData(
			{ prevResourcesRef, prevResourceAssignmentsRef, prevBaselinesRef },
			{ resources, resourceAssignments, baselines }
		);
		if (!(tasksChanged || linksChanged || proData.changed)) return;

		if(!prevTaskOrderRef.current){
			prevTaskOrderRef.current = createTaskOrderState();
		}
		const taskOrder = prevTaskOrderRef.current;

		let resetTasks = false;
		let resetLinks = false;
		let tasksDiff = null;
		let linksDiff = null;
		const previousTasksById = new Map((prevTasksRef.current || []).map((task: any) => [task.id, task]));

		if(tasksChanged){
			tasksDiff = diffById(prevTasksRef.current, tasks);
			const localRemovedTasks = findRemovedItems(ganttRef.current.$data.tasksStore.getItems(), tasks);
			if(localRemovedTasks.length){
				tasksDiff.removed = mergeArrays(tasksDiff.removed, localRemovedTasks);
			}
			resetTasks = shouldReset(prevTasksRef.current, tasks, tasksDiff);
		}
		if(linksChanged){
			linksDiff = diffById(prevLinksRef.current, links);
			const localRemovedLinks = findRemovedItems(ganttRef.current.$data.linksStore.getItems(), links);
			if(localRemovedLinks.length){
				linksDiff.removed = mergeArrays(linksDiff.removed, localRemovedLinks);
			}
			resetLinks = shouldReset(prevLinksRef.current, links, linksDiff);
		}

		// Keep the previous array for the replacement-selection fallback below.
		const previousTasks = prevTasksRef.current;

		prevTasksRef.current = tasks;
		prevLinksRef.current = links;

		const gantt = ganttRef.current;

		if(tasksChanged || linksChanged){
			if(resetTasks)
				gantt.$data.tasksStore.clearAll();
			if(resetLinks)
				gantt.$data.linksStore.clearAll();
		}


		// writes the PRO stores before the tasks are parsed
		proData.apply(gantt);

		const willGroupTasks = () => shouldGroupTasks(groupConfig, prevGroupConfigRef);
		const suppressTaskDisplay = (callback) => preventTaskDisplay(gantt, callback);

		if(tasksChanged || linksChanged){
			if(resetTasks || resetLinks){
				const dataset: any = {};
				if(resetTasks){
					dataset.tasks = tasks;
					resetTaskOrder(taskOrder, tasks);
				}
				if(resetLinks){
					dataset.links = links;
				}

				if(willGroupTasks()){
					suppressTaskDisplay(() => {
						gantt.parse(dataset);
					});
				}else{
					gantt.parse(dataset);
				}
				
			}

			if(!resetTasks || !resetLinks){
				gantt.batchUpdate(() => {
					gantt.silent(() => {
						if(tasksChanged && !resetTasks){
							const initTask = gantt.getDatastore("task").$initItem.bind(gantt.getDatastore("task"));
							// same rule as on load
							const getOpenOnLoad = (open: any) => open !== undefined ? open : gantt.config.open_tree_initially;
							// like on load, a defined `open` counts by its truthiness
							const toOpenState = (open: any) => open === undefined ? undefined : !!open;
							const prepareTaskForUpdate = (task: Task) => {
								const taskClone: any = cloneDeep(task);
								const previousTask = previousTasksById.get(task.id);
								if(!gantt.isTaskExists(task.id)){
									// addTask() runs $initItem itself
									if(!previousTask) taskClone.$open = getOpenOnLoad(taskClone.open);
									return taskClone;
								}

								const nextOpen = toOpenState(taskClone.open);
								const preparedTask: any = initTask(taskClone);
								const liveTask: any = gantt.getTask(task.id);
								// $initItem resets the link references, and silent link updates don't rebuild them
								preparedTask.$source = Array.isArray(liveTask.$source) ? [...liveTask.$source] : [];
								preparedTask.$target = Array.isArray(liveTask.$target) ? [...liveTask.$target] : [];
								// the prop's `open` applies when it is new or changed; otherwise the user's state stays
								const isOpenCommand = nextOpen !== undefined && (!previousTask || nextOpen !== toOpenState(previousTask.open));
								preparedTask.$open = isOpenCommand ? nextOpen : liveTask.$open;
								return preparedTask;
							};
							const selectedTask = gantt.getSelectedId();
							let selectedIndex = -1;
							if(selectedTask){
								selectedIndex = gantt.getGlobalTaskIndex(selectedTask);
							}
							// "never" does no order work, so it records no task.
							const trackInserted = (task: Task) => {
								if(syncTaskOrder !== "never"){
									trackInsertedTask(taskOrder, gantt, task);
								}
							};
							tasksDiff.added = sortAddedByParentFirst(tasksDiff.added);
						patchStore<Task>(tasksDiff, {
								add: task => {
									trackInserted(task);
									if(!gantt.isTaskExists(task.id)){
										gantt.addTask(prepareTaskForUpdate(task), task.parent);
									}else {
		  								gantt.updateTask(task.id as any, prepareTaskForUpdate(task));
									}
								},
								update: task => {
									trackInserted(task);
									if(!gantt.isTaskExists(task.id)){
		  								gantt.addTask(cloneDeep(task), task.parent);
									}else {
										gantt.updateTask(task.id as any, prepareTaskForUpdate(task));
									}
								},
								remove: id => {
									if(gantt.isTaskExists(id)) gantt.deleteTask(id)
								},
							});

							// Apply array order after the id-based diff, within the same batch.
							applyTaskOrder(gantt, syncTaskOrder, taskOrder, tasks);

							// Resolve selection after patching and any applicable order sync.
							if(selectedTask && !gantt.isTaskExists(selectedTask) && selectedIndex !== -1){
								// Match a new-id replacement by array position when grouping defers row sync.
								const replacementId = syncTaskOrder === "never" ? null :
									findReplacementTask(previousTasks, tasks, selectedTask, gantt.config.root_id);
								if(replacementId !== null && gantt.isTaskExists(replacementId)){
									gantt.selectTask(replacementId);
								}else{
									// if selected task was replaced, select new task on it's place
									const replacementTask = gantt.getTaskByIndex(selectedIndex);
									if(replacementTask){
										gantt.selectTask(replacementTask.id);
									}
								}
							}
						}
						if(linksChanged && !resetLinks){
							const initLink = gantt.getDatastore("link").$initItem.bind(gantt.getDatastore("link"));
							patchStore<Link>(linksDiff, {
								add: link => {
									if(!gantt.isLinkExists(link.id)){
										gantt.addLink(cloneDeep(link));
									} else {
										gantt.updateLink(link.id as any, initLink(cloneDeep(link)));
									}
								},
								update: link => {
									if(!gantt.isLinkExists(link.id)){
										gantt.addLink(cloneDeep(link));
									} else {
										gantt.updateLink(link.id as any, initLink(cloneDeep(link)));
									}
								},
								remove: id => {
									if(gantt.isLinkExists(id)) gantt.deleteLink(id);
								},
							});
						}
					});
				});
			}
		} else {
			debounceRender();
		}

	}, [tasks, links, resources, resourceAssignments, baselines]);
}
