/**
 * `diffById` ignores position changes, so array order is synced separately.
 * Sorting each changed subtree once avoids the quadratic cost of per-task moves.
 */
import type { GanttStatic, Task } from "dhtmlx-gantt";

type Id = Task["id"];

/** The part of a task that the order sync reads. */
export type OrderedTask = Pick<Task, "id" | "parent">;

export type SyncTaskOrderMode = "changes" | "never";

/** Retains the last applied order while grouping defers array-order sync. */
export interface TaskOrderState {
	/** The `tasks` array whose order the chart shows. */
	tasks: OrderedTask[] | null;
	/** The tasks that the data patch put into a branch since then, by `keyOf(id)`. */
	inserted: Set<string>;
}

interface Branch {
	parent: Id;
	ids: Id[];
}

export function createTaskOrderState(): TaskOrderState {
	return { tasks: null, inserted: new Set() };
}

/** Match the datastore's equivalence between numeric ids and their string forms. */
function keyOf(id: Id | null | undefined): string {
	return String(id);
}

function parentOf(task: OrderedTask, rootId: Id): Id {
	const parent = task.parent;
	if(parent === undefined || parent === null || parent === ""){
		return rootId;
	}
	return parent;
}

/** Track additions/reparenting before the patch appends them; keep chart-originated placements intact. */
export function trackInsertedTask(state: TaskOrderState, gantt: GanttStatic, task: OrderedTask): void {
	if(!gantt.isTaskExists(task.id)){
		state.inserted.add(keyOf(task.id));
		return;
	}
	const rootId = gantt.config.root_id;
	const liveParent = parentOf(gantt.getTask(task.id), rootId);
	if(keyOf(liveParent) !== keyOf(parentOf(task, rootId))){
		state.inserted.add(keyOf(task.id));
	}
}

/** Find a new-id replacement at the removed task's array position and parent, or return null. */
export function findReplacementTask(prevTasks: OrderedTask[] | null, nextTasks: OrderedTask[], removedId: Id, rootId: Id): Id | null {
	if(!prevTasks || !nextTasks){
		return null;
	}
	const removedKey = keyOf(removedId);
	const index = prevTasks.findIndex(task => task && keyOf(task.id) === removedKey);
	const candidate = index === -1 ? null : nextTasks[index];
	if(!candidate || keyOf(parentOf(candidate, rootId)) !== keyOf(parentOf(prevTasks[index], rootId))){
		return null;
	}
	const candidateKey = keyOf(candidate.id);
	if(prevTasks.some(task => task && keyOf(task.id) === candidateKey)){
		return null;
	}
	return candidate.id;
}

/** The chart was loaded from `tasks` again, so it shows the order of that array. */
export function resetTaskOrder(state: TaskOrderState, tasks: OrderedTask[]): void {
	state.tasks = tasks;
	state.inserted = new Set();
}

/** The sibling sequence of each branch, in the order of the source array. */
function groupByParent(tasks: OrderedTask[], rootId: Id): Map<string, Branch> {
	const branches = new Map<string, Branch>();
	tasks.forEach(task => {
		if(!task || task.id === undefined || task.id === null){
			return;
		}
		const parent = parentOf(task, rootId);
		const key = keyOf(parent);
		let branch = branches.get(key);
		if(!branch){
			branch = { parent, ids: [] };
			branches.set(key, branch);
		}
		branch.ids.push(task.id);
	});
	return branches;
}

/** True when ids and parents are unchanged at every array position. */
function sameSequence(prevTasks: OrderedTask[], nextTasks: OrderedTask[], rootId: Id): boolean {
	if(prevTasks.length !== nextTasks.length){
		return false;
	}
	for(let i = 0; i < nextTasks.length; i++){
		const prev = prevTasks[i];
		const next = nextTasks[i];
		if(!prev || !next){
			if(prev !== next){
				return false;
			}
			continue;
		}
		if(keyOf(prev.id) !== keyOf(next.id) || keyOf(parentOf(prev, rootId)) !== keyOf(parentOf(next, rootId))){
			return false;
		}
	}
	return true;
}

/** Compare shared siblings only, so additions and removals do not count as reorders. */
function branchOrderChanged(prevIds: Id[], nextIds: Id[]): boolean {
	if(!prevIds.length || !nextIds.length){
		return false;
	}

	const prevKeys = new Set(prevIds.map(keyOf));
	const nextKeys = new Set(nextIds.map(keyOf));

	const prevShared = prevIds.map(keyOf).filter(key => nextKeys.has(key));
	const nextShared = nextIds.map(keyOf).filter(key => prevKeys.has(key));

	if(prevShared.length !== nextShared.length){
		return false;
	}

	for(let i = 0; i < prevShared.length; i++){
		if(prevShared[i] !== nextShared[i]){
			return true;
		}
	}
	return false;
}

/** Grouping owns row order and adds virtual rows, so defer array-order sync until it ends.
 */
function isGroupingActive(gantt: GanttStatic): boolean {
	const state = gantt.getState() as { group_mode?: unknown };
	return !!(state && state.group_mode);
}

/** Order listed siblings first; retain unlisted live siblings afterward in their current order. */
function arrayOrder(branchIds: Id[], liveIds: Id[]): Id[] {
	const liveKeys = new Set(liveIds.map(keyOf));
	const result = branchIds.filter(id => liveKeys.has(keyOf(id)));
	const resultKeys = new Set(result.map(keyOf));
	liveIds.forEach(id => {
		if(!resultKeys.has(keyOf(id))){
			result.push(id);
		}
	});
	return result;
}

/** Anchor inserted tasks before their next existing sibling in the array; otherwise append them. */
function chartOrderWithInserted(branchIds: Id[], liveIds: Id[], inserted: Set<string>): Id[] {
	const liveKeys = new Set(liveIds.map(keyOf));
	const placedKeys = new Set<string>();
	const before = new Map<string, Id[]>();
	let pending: Id[] = [];

	branchIds.forEach(id => {
		const key = keyOf(id);
		if(!liveKeys.has(key)){
			return;
		}
		if(inserted.has(key)){
			pending.push(id);
			placedKeys.add(key);
			return;
		}
		if(pending.length){
			before.set(key, pending);
			pending = [];
		}
	});

	// Push one id at a time: a spread of a long group exceeds the argument limit and throws.
	const result: Id[] = [];
	const pushAll = (ids: Id[]) => ids.forEach(id => result.push(id));
	liveIds.forEach(id => {
		const key = keyOf(id);
		if(placedKeys.has(key)){
			return;
		}
		const group = before.get(key);
		if(group){
			pushAll(group);
		}
		result.push(id);
	});
	pushAll(pending);
	return result;
}

function sameOrder(a: Id[], b: Id[]): boolean {
	if(a.length !== b.length){
		return false;
	}
	for(let i = 0; i < a.length; i++){
		if(keyOf(a[i]) !== keyOf(b[i])){
			return false;
		}
	}
	return true;
}

/**
 * `gantt.sort()` covers descendants, so skip parents with a sorted ancestor.
 * A walk stops at a task that an earlier walk resolved, so the total cost is linear.
 */
function outermostParents(gantt: GanttStatic, parents: Id[]): Id[] {
	const keys = new Set(parents.map(keyOf));
	// By `keyOf(id)`: true when an ancestor of the task is in `parents`.
	const covered = new Map<string, boolean>();
	return parents.filter(parent => {
		const path: string[] = [];
		let current = parent;
		let result = false;
		while(gantt.isTaskExists(current)){
			const known = covered.get(keyOf(current));
			if(known !== undefined){
				result = known;
				break;
			}
			path.push(keyOf(current));
			current = gantt.getParent(current);
			if(keys.has(keyOf(current))){
				result = true;
				break;
			}
		}
		path.forEach(key => covered.set(key, result));
		return !result;
	});
}

/**
 * Apply array order after patching. Return true when row order changes;
 * callers outside `batchUpdate` must render.
 */
export function applyTaskOrder(
	gantt: GanttStatic,
	mode: SyncTaskOrderMode,
	state: TaskOrderState,
	nextTasks: OrderedTask[]
): boolean {
	if(!gantt){
		return false;
	}
	if(mode === "never"){
		resetTaskOrder(state, nextTasks);
		return false;
	}
	// Keep the last applied baseline until grouping ends.
	if(isGroupingActive(gantt)){
		return false;
	}

	const prevTasks = state.tasks || [];
	const inserted = state.inserted;
	resetTaskOrder(state, nextTasks);

	if(!nextTasks || !nextTasks.length){
		return false;
	}

	const rootId = gantt.config.root_id;
	// Preserve the cheap path for unchanged data.
	if(!inserted.size && sameSequence(prevTasks, nextTasks, rootId)){
		return false;
	}

	const nextBranches = groupByParent(nextTasks, rootId);
	const prevBranches = groupByParent(prevTasks, rootId);

	const positions = new Map<string, number>();
	const sortedParents: Id[] = [];

	nextBranches.forEach((branch, key) => {
		const reorder = branchOrderChanged(prevBranches.get(key)?.ids || [], branch.ids);
		const hasInserted = branch.ids.some(id => inserted.has(keyOf(id)));
		if(!reorder && !hasInserted){
			return;
		}

		const liveIds = gantt.getChildren(branch.parent) as Id[];
		if(!liveIds || liveIds.length < 2){
			return;
		}

		const desiredIds = reorder ?
			arrayOrder(branch.ids, liveIds) :
			chartOrderWithInserted(branch.ids, liveIds, inserted);
		if(sameOrder(desiredIds, liveIds)){
			return;
		}

		desiredIds.forEach((id, index) => positions.set(keyOf(id), index));
		sortedParents.push(branch.parent);
	});

	if(!sortedParents.length){
		return false;
	}

	// Stable sort preserves unaffected branches below a sorted parent.
	const compare = (a: Task, b: Task): 1 | 0 | -1 => {
		const aPosition = positions.get(keyOf(a.id));
		const bPosition = positions.get(keyOf(b.id));
		if(aPosition === undefined || bPosition === undefined || aPosition === bPosition){
			return 0;
		}
		return aPosition < bPosition ? -1 : 1;
	};

	outermostParents(gantt, sortedParents).forEach(parent => {
		gantt.sort(compare, false, parent, true);
	});
	return true;
}
