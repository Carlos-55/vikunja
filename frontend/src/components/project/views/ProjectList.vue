<template>
	<ProjectWrapper
		class="project-list"
		:is-loading-project="isLoadingProject"
		:project-id="projectId"
		:view-id
	>
		<template #header>
			<div class="filter-container">
				<SortPopup
					v-model="sortByParam"
				/>
				<FilterPopup
					v-if="!isSavedFilterProject(project)"
					v-model="params"
					:view-id="viewId"
					:project-id="projectId"
					@update:modelValue="loadTasks()"
				/>
			</div>
		</template>

		<template #default>
			<div
				:class="{ 'is-loading': showLoading, 'is-grouped': grouped }"
				class="loader-container list-view"
			>
				<ProjectViewHeader
					:project="project"
					:subtitle="`${$t('project.list.openCount', {count: openCount}, openCount)} · ${$t('project.list.dueWeekCount', {count: dueWeekCount}, dueWeekCount)}`"
				/>

				<div
					class="list-chips"
					role="group"
					:aria-label="$t('project.list.filterLabel')"
				>
					<span class="list-chips__label">{{ $t('project.list.filterLabel') }}</span>
					<button
						v-for="chip in quickFilters"
						:key="chip.key"
						type="button"
						class="list-chip"
						:class="{'is-active': quickFilter === chip.key}"
						:aria-pressed="quickFilter === chip.key"
						@click="quickFilter = chip.key"
					>
						{{ chip.label }}
					</button>
					<span class="list-chips__spacer" />
					<button
						type="button"
						class="list-chip list-chip--mode"
						:aria-pressed="!grouped"
						@click="grouped = !grouped"
					>
						{{ grouped ? $t('project.list.manualOrder') : $t('project.list.groupByDate') }}
					</button>
				</div>

				<Card
					:padding="false"
					:has-content="false"
					class="has-overflow"
				>
					<AddTask
						v-if="!project?.is_archived && canWrite"
						ref="addTaskRef"
						class="list-view__add-task d-print-none"
						@tasksAdded="updateTaskList"
					/>

					<Nothing v-if="ctaVisible && tasks.length === 0 && !loading">
						{{ $t('project.list.empty') }}
						<ButtonLink
							v-if="(project?.id ?? 0) > 0 && canWrite"
							@click="focusNewTaskInput()"
						>
							{{ $t('project.list.newTaskCta') }}
						</ButtonLink>
					</Nothing>

					<draggable
						v-if="!grouped && tasks && tasks.length > 0"
						:model-value="quickFilter === 'all' ? tasks : filteredTasks"
						:group="{name: 'tasks', put: false}"
						:disabled="!canDragTasks || !isPositionSorting || quickFilter !== 'all'"
						item-key="id"
						tag="ul"
						:component-data="{
							class: {
								tasks: true,
								'dragging-disabled': !canDragTasks || !isPositionSorting || quickFilter !== 'all'
							},
							type: 'transition-group'
						}"
						:animation="100"
						:handle="dragHandle"
						:delay-on-touch-only="!isTouchDevice"
						:delay="isTouchDevice ? 0 : 1000"
						ghost-class="task-ghost"
						@update:modelValue="(value: TaskResponse[]) => { tasks = value }"
						@start="handleDragStart"
						@end="saveTaskPosition"
					>
						<template #item="{element: t, index}">
							<SingleTaskInProject
								:ref="(el) => setTaskRef(el as InstanceType<typeof SingleTaskInProject> | null, index)"
								:show-list-color="false"
								:can-mark-as-done="canWrite || isPseudoProject"
								:the-task="t"
								:all-tasks="allTasks"
								@taskUpdated="updateTasks"
							>
								<span
									v-if="canDragTasks && isPositionSorting"
									class="icon handle"
								>
									<Icon icon="grip-lines" />
								</span>
							</SingleTaskInProject>
						</template>
					</draggable>

					<p
						v-if="!loading && tasks.length > 0 && displayedTasks.length === 0"
						class="list-empty-filter"
					>
						{{ $t('project.list.emptyFilter') }}
					</p>

					<Pagination
						v-if="!grouped"
						:total-pages="totalPages"
						:current-page="currentPage"
					/>
				</Card>

				<template v-if="grouped">
					<section
						v-for="group in groups"
						:key="group.key"
						class="list-group"
						:aria-labelledby="`list-group-${group.key}`"
					>
						<header class="list-group__head">
							<h2
								:id="`list-group-${group.key}`"
								class="list-group__title"
							>
								{{ group.title }}
							</h2>
							<span class="list-group__count">{{ group.tasks.length }}</span>
						</header>
						<div class="tasks dragging-disabled">
							<SingleTaskInProject
								v-for="t in group.tasks"
								:key="t.id"
								:ref="(el) => setTaskRef(el as InstanceType<typeof SingleTaskInProject> | null, displayIndex(t.id))"
								:show-list-color="false"
								:can-mark-as-done="canWrite || isPseudoProject"
								:the-task="t"
								:all-tasks="allTasks"
								@taskUpdated="updateTasks"
							/>
						</div>
					</section>
					<Pagination
						:total-pages="totalPages"
						:current-page="currentPage"
					/>
				</template>
			</div>
		</template>
	</ProjectWrapper>
</template>


<script setup lang="ts">
import {useUpdateTaskPositionMutation} from '@/client/queries/taskMutations'
import {ref, computed, nextTick, onMounted, onBeforeUnmount, watch, toRef} from 'vue'
import {draggableFor} from '@/components/base/Draggable'

import ProjectWrapper from '@/components/project/ProjectWrapper.vue'
import ButtonLink from '@/components/misc/ButtonLink.vue'
import AddTask from '@/components/tasks/AddTask.vue'
import SingleTaskInProject from '@/components/tasks/partials/SingleTaskInProject.vue'
import FilterPopup from '@/components/project/partials/FilterPopup.vue'
import Nothing from '@/components/misc/Nothing.vue'
import Pagination from '@/components/misc/Pagination.vue'
import SortPopup from '@/components/project/partials/SortPopup.vue'

import {useTaskList} from '@/composables/useTaskList'
import {useTaskDragToProject} from '@/composables/useTaskDragToProject'
import {useCurrentProject} from '@/composables/useCurrentProject'
import {shouldShowTaskInListView} from '@/composables/useTaskListFiltering'
import {PERMISSIONS as Permissions} from '@/constants/permissions'
import {eventToShortcutString} from '@/helpers/shortcut'
import {calculateItemPosition} from '@/helpers/calculateItemPosition'
import type {TaskResponse} from '@/client/queries/tasks'
import {isSavedFilterProject} from '@/client/queries/projects'
import ProjectViewHeader from '@/components/project/partials/ProjectViewHeader.vue'
import {PRIORITIES} from '@/constants/priorities'
import {useI18n} from 'vue-i18n'

import {useBaseStore} from '@/stores/base'
import {useTaskDragState} from '@/composables/useTaskDragState'
import {useDelayedLoading} from '@/composables/useDelayedLoading'


const props = defineProps<{
	isLoadingProject: boolean,
	projectId: number,
	viewId: number,
}>()

const draggable = draggableFor<TaskResponse>()

const projectId = toRef(props, 'projectId')

defineOptions({name: 'List'})

const ctaVisible = ref(false)

const drag = ref(false)

const {
	tasks: allTasks,
	loading,
	totalPages,
	currentPage,
	loadTasks,
	params,
	sortByParam,
} = useTaskList(
	() => projectId.value,
	() => props.viewId,
	{position: 'asc'},
	() => projectId.value === -1
		? ['comment_count', 'is_unread']
		: ['subtasks', 'comment_count', 'is_unread'],
)
const showLoading = useDelayedLoading(loading)

const positionMutation = useUpdateTaskPositionMutation()

const dragTasks = ref<TaskResponse[] | null>(null)
const tasks = computed({
	get: () => dragTasks.value ?? allTasks.value.filter(task => shouldShowTaskInListView(task, allTasks.value)),
	set: value => { dragTasks.value = value },
})
watch([projectId, () => props.viewId], () => { dragTasks.value = null })

const isPositionSorting = computed(() => 'position' in sortByParam.value)

// ---- Brisa: header summary, quick filters and date groups (design «Lista de tareas») ----
const {t} = useI18n({useScope: 'global'})
const GROUPED_KEY = 'brisa.list.grouped'
function readGrouped(): boolean {
	try { return localStorage.getItem(GROUPED_KEY) !== 'false' } catch { return true }
}
const grouped = ref(readGrouped())
watch(grouped, value => {
	try { localStorage.setItem(GROUPED_KEY, String(value)) } catch { /* private mode */ }
	dragTasks.value = null
})

type QuickFilter = 'all' | 'high' | 'week' | 'nodate'
const quickFilter = ref<QuickFilter>('all')
const quickFilters = computed(() => ([
	{key: 'all', label: t('project.list.quick.all')},
	{key: 'high', label: t('project.list.quick.high')},
	{key: 'week', label: t('project.list.quick.week')},
	{key: 'nodate', label: t('project.list.quick.nodate')},
] as {key: QuickFilter, label: string}[]))

function dayStart(offset = 0) {
	const d = new Date()
	return new Date(d.getFullYear(), d.getMonth(), d.getDate() + offset)
}
function dueOf(task: TaskResponse): Date | null {
	if (!task.due_date) return null
	const d = new Date(task.due_date)
	return +d > 0 ? d : null
}

const filteredTasks = computed(() => {
	const endWeek = dayStart(7)
	return tasks.value.filter(task => {
		const due = dueOf(task)
		switch (quickFilter.value) {
			case 'high': return (task.priority ?? 0) >= PRIORITIES.HIGH
			case 'week': return due !== null && due < endWeek
			case 'nodate': return due === null
			default: return true
		}
	})
})

const groups = computed(() => {
	const endToday = dayStart(1)
	const endWeek = dayStart(7)
	const buckets: Record<string, TaskResponse[]> = {today: [], week: [], later: [], nodate: [], done: []}
	for (const task of filteredTasks.value) {
		const due = dueOf(task)
		if (task.done) buckets.done.push(task)
		else if (due === null) buckets.nodate.push(task)
		else if (due < endToday) buckets.today.push(task)
		else if (due < endWeek) buckets.week.push(task)
		else buckets.later.push(task)
	}
	const byDue = (a: TaskResponse, b: TaskResponse) => +(dueOf(a) ?? 0) - +(dueOf(b) ?? 0)
	buckets.today.sort(byDue); buckets.week.sort(byDue); buckets.later.sort(byDue)
	return (['today', 'week', 'later', 'nodate', 'done'] as const)
		.map(key => ({key, title: t(`project.list.groups.${key}`), tasks: buckets[key]}))
		.filter(group => group.tasks.length > 0)
})

const displayedTasks = computed(() => grouped.value
	? groups.value.flatMap(group => group.tasks)
	: (quickFilter.value === 'all' ? tasks.value : filteredTasks.value))
function displayIndex(id: number) {
	return displayedTasks.value.findIndex(task => task.id === id)
}

const openCount = computed(() => tasks.value.filter(task => !task.done).length)
const dueWeekCount = computed(() => {
	const endWeek = dayStart(7)
	return tasks.value.filter(task => {
		const due = dueOf(task)
		return !task.done && due !== null && due < endWeek
	}).length
})

const baseStore = useBaseStore()
const {setDraggedTask} = useTaskDragState()
const {handleTaskDropToProject} = useTaskDragToProject()
const {currentProject: project} = useCurrentProject()

const canWrite = computed(() => {
	return typeof project.value?.max_permission === 'number' &&
		project.value.max_permission > Permissions.READ &&
		project.value.id > 0
})

const isPseudoProject = computed(() => isSavedFilterProject(project.value) || project.value?.id === -1)

onMounted(async () => {
	await nextTick()
	ctaVisible.value = true
})

const canDragTasks = computed(() => canWrite.value || isSavedFilterProject(project.value))

const isTouchDevice = ref(false)
if (typeof window !== 'undefined') {
	isTouchDevice.value = !window.matchMedia('(hover: hover) and (pointer: fine)').matches
}
const dragHandle = computed(() => isTouchDevice.value ? '.handle' : undefined)

const addTaskRef = ref<typeof AddTask | null>(null)

function focusNewTaskInput() {
	addTaskRef.value?.focusTaskInput()
}

function updateTaskList() {
	baseStore.setHasTasks(true)
}

function updateTasks() {
	if (projectId.value < 0) void loadTasks()
}

function handleDragStart(e: { item: HTMLElement }) {
	drag.value = true
	dragTasks.value = [...tasks.value]
	const taskId = parseInt(e.item.dataset.taskId ?? '', 10)
	const task = tasks.value.find(t => t.id === taskId)

	if (task) {
		setDraggedTask(task)
	}
}

async function saveTaskPosition(e: { originalEvent?: MouseEvent, to: HTMLElement, from: HTMLElement, item: HTMLElement, newIndex: number }) {
	drag.value = false
	try {

		// Check if dropped on a sidebar project
		const {moved} = await handleTaskDropToProject(e, (task) => {
			tasks.value = tasks.value.filter(t => t.id !== task.id)
		})

		if (moved) {
			return
		}

		// If dropped outside this list
		if (e.to !== e.from) {
			return
		}

		// e.newIndex is a DOM index: it counts elements still leaving the transition group, so it can
		// point past the last task. The list is already reordered here, so resolve the task by its id.
		const movedTaskId = parseInt(e.item.dataset.taskId ?? '', 10)
		const newIndex = tasks.value.findIndex(t => t.id === movedTaskId)

		if (newIndex === -1) {
			return
		}

		const taskBefore = tasks.value[newIndex - 1] ?? null
		const taskAfter = tasks.value[newIndex + 1] ?? null

		const position = calculateItemPosition(
			taskBefore !== null ? taskBefore.position : null,
			taskAfter !== null ? taskAfter.position : null,
		)

		await positionMutation.mutateAsync({
			position,
			project_view_id: props.viewId,
			taskId: movedTaskId,
		})
	} catch { /* Mutation reports the error. */ } finally {
		dragTasks.value = null
	}
}

const taskRefs = ref<(InstanceType<typeof SingleTaskInProject> | null)[]>([])
const focusedIndex = ref(-1)

function setTaskRef(el: InstanceType<typeof SingleTaskInProject> | null, index: number) {
	if (el === null) {
		delete taskRefs.value[index]
	} else {
		taskRefs.value[index] = el
	}
}

function focusTask(index: number) {
	if (index < 0 || index >= displayedTasks.value.length) {
		return
	}

	const taskRef = taskRefs.value[index]

	focusedIndex.value = index
	taskRef?.focus()
}

function handleListNavigation(e: KeyboardEvent) {
	if (e.target instanceof HTMLElement && (e.target.closest('input, textarea, select, [contenteditable="true"]'))) {
		return
	}

	const shortcut = eventToShortcutString(e)
	if (shortcut === 'KeyJ') {
		e.preventDefault()
		focusTask(Math.min(focusedIndex.value + 1, displayedTasks.value.length - 1))
		return
	}

	if (shortcut === 'KeyK') {
		e.preventDefault()
		if (focusedIndex.value === -1) {
			focusTask(displayedTasks.value.length - 1)
			return
		}

		if (focusedIndex.value === 0) {
			addTaskRef.value?.focusTaskInput()
			focusedIndex.value = -1
			return
		}

		focusTask(Math.max(focusedIndex.value - 1, 0))
		return
	}

	if (shortcut === 'Enter') {
		// Links and buttons activate natively on Enter; leave them alone
		if (e.target instanceof HTMLElement && e.target.closest('a, button, [role="button"]')) {
			return
		}

		// Only act when a row was focused via J/K roving navigation
		if (focusedIndex.value < 0) {
			return
		}

		e.preventDefault()
		taskRefs.value[focusedIndex.value]?.click(e)
	}
}

onMounted(() => {
	document.addEventListener('keydown', handleListNavigation)
})

onBeforeUnmount(() => {
	document.removeEventListener('keydown', handleListNavigation)
})
</script>

<style lang="scss" scoped>
.filter-container {
	display: flex;
	align-items: center;
	gap: .5rem;

	:deep(.popup) {
		max-inline-size: 300px;
	}
}

.tasks {
	padding: .5rem;
}

.task-ghost {
	border-radius: $radius;
	background: var(--grey-100);
	border: 2px dashed var(--grey-300);

	* {
		opacity: 0;
	}
}

.list-view__add-task {
	padding: 1rem 1rem 0;
}

.link-share-view .card {
	border: none;
	box-shadow: none;
}

:deep(.single-task .handle) {
	cursor: grab;
	margin-inline-end: .25rem;
	color: var(--grey-400);
}

@media (hover: hover) and (pointer: fine) {
	:deep(.single-task .handle) {
		display: none;
	}
}

:deep(.tasks:not(.dragging-disabled) .single-task) {
	cursor: grab;
	-webkit-touch-callout: none;
	user-select: none;
	touch-action: manipulation;

	&:active {
		cursor: grabbing;
	}
}

.list-view {
	padding-block-end: 1rem;

	:deep(.card) {
		margin-block-end: 0;
	}
}
.list-view {
	display: flex;
	flex-direction: column;
	gap: 20px;
	max-inline-size: none;
}

.list-chips {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 8px;
}
.list-chips__label { font-size: 14px; font-weight: 700; color: var(--text-muted, #6b6275); margin-inline-end: 4px; }
.list-chips__spacer { flex: 1 1 auto; }
.list-chip {
	min-block-size: 44px;
	padding: 0 16px;
	border-radius: 999px;
	border: 1.5px solid var(--border, #e9dfd3);
	background: var(--scheme-main, #fff);
	color: var(--text, #2b2433);
	font: inherit;
	font-size: 14px;
	font-weight: 700;
	cursor: pointer;
	transition: border-color .18s ease, background-color .18s ease, color .18s ease;

	&:hover { border-color: var(--primary); }
	&.is-active {
		border-color: var(--primary);
		background: var(--primary-soft, #ece8fb);
		color: var(--primary);
	}
	&:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }
}
.list-chip--mode { background: transparent; }

.list-group {
	background: var(--scheme-main, #fff);
	border: 1px solid var(--border, #e9dfd3);
	border-radius: 24px;
	padding: 20px 24px 12px;
	box-shadow: 0 2px 8px rgba(60, 40, 90, .08);
}
.list-group__head { display: flex; align-items: center; gap: 10px; margin-block-end: 8px; }
.list-group__title {
	margin: 0;
	font-family: var(--brisa-heading, 'Varela Round', sans-serif);
	font-weight: 400;
	font-size: 20px;
}
.list-group__count {
	font-size: 13px;
	font-weight: 700;
	padding: 2px 10px;
	border-radius: 999px;
	background: var(--scheme-main-bis, #f5eee6);
	color: var(--text-muted, #6b6275);
}
.list-group .tasks { padding: 0; margin-inline: -12px; }

// grouped mode: the main card only holds the add-task row
.list-view.is-grouped :deep(.card) { padding-block-end: 16px; }

.list-empty-filter { margin: 0; padding: 16px 24px; color: var(--text-muted, #6b6275); }

@media (max-width: 768px) {
	.list-view { gap: 14px; }
	.list-chips { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; margin-inline: -8px; padding-inline: 8px; }
	.list-chips__label { display: none; }
	.list-chip { flex-shrink: 0; min-block-size: 40px; padding: 0 14px; }
	.list-group { padding: 16px 12px 8px; border-radius: 20px; }
	.list-group .tasks { margin-inline: 0; }
}
</style>

