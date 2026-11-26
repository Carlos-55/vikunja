<template>
	<div
		ref="taskViewContainer"
		tabindex="-1"
		class="loader-container task-view-container"
		:class="{
			'is-loading': taskBusy || (!visible && !hasTrashNotice),
			'is-modal': isModal,
		}"
	>
		<div
			v-if="hasTrashNotice"
			class="task-view"
		>
			<BaseButton
				v-if="isModal"
				class="is-pulled-end"
				:aria-label="$t('misc.close')"
				@click="$emit('close')"
			>
				<Icon icon="times" />
			</BaseButton>
			<TaskInTrashNotice
				v-if="trashedTask"
				:in-trash="trashedTask"
			/>
			<ProjectInTrashNotice
				v-else-if="trashedProject"
				:in-trash="trashedProject"
			/>
		</div>
		<!-- Removing everything until the task is loaded to prevent empty initialization of other components -->
		<div
			v-else-if="visible"
			class="task-view"
		>
			<nav
				v-if="project?.id"
				aria-label="Breadcrumb"
				class="subtitle"
			>
				<BaseButton
					v-if="!isModal"
					class="crumb-back"
					:aria-label="$t('task.detail.back')"
					@click="goBack()"
				>
					<Icon icon="arrow-left" />
				</BaseButton>
				<template
					v-for="p in projectList.getAncestors(project)"
					:key="p.id"
				>
					<a
						v-if="typeof router.options.history.state.back === 'string' && router.options.history.state.back.includes('/projects/'+p.id+'/')"
						v-shortcut="p.id === project?.id ? SHORTCUTS.taskDetail.openProject : ''"
						@click="router.back()"
					>
						{{ getProjectTitle(p) }}
					</a>
					<RouterLink
						v-else
						v-shortcut="p.id === project?.id ? SHORTCUTS.taskDetail.openProject : ''"
						:to="{ name: 'project.index', params: { projectId: p.id } }"
					>
						{{ getProjectTitle(p) }}
					</RouterLink>
					<span
						class="crumb-sep"
						aria-hidden="true"
					>/</span>
				</template>
				<BucketSelect
					:task="task"
					:can-write="canWrite"
				/>
			</nav>

			<ChecklistSummary :task="task" />

			<!-- Content and buttons -->
			<div class="columns mbs-2">
				<!-- Content -->
				<div
					:class="{'is-two-thirds': canWrite}"
					class="column detail-content"
				>
					<div class="detail-card">
					<Heading
						ref="heading"
						:task="task"
						:can-write="canWrite"
						:has-close="isModal"
						@close="$emit('close')"
						@toggleDone="toggleTaskDone()"
					/>
					<div class="columns details">
						<div
							v-if="activeFields.assignees"
							class="column assignees"
						>
							<!-- Assignees -->
							<div class="detail-title">
								<Icon icon="users" />
								{{ $t('task.attributes.assignees') }}
							</div>
							<EditAssignees
								v-if="canWrite"
								:ref="e => setFieldRef('assignees', e)"
								v-model="task.assignees"
								:project-id="task.project_id"
								:task-id="task.id"
							/>
							<AssigneeList
								v-else
								:assignees="task.assignees ?? []"
								class="mbs-2"
							/>
						</div>
						<CustomTransition
							name="flash-background"
							appear
						>
							<div
								v-if="activeFields.priority"
								class="column tile-priority"
							>
								<!-- Priority -->
								<div class="detail-title">
									<Icon icon="exclamation-circle" />
									{{ $t('task.attributes.priority') }}
								</div>
								<PrioritySelect
									:ref="e => setFieldRef('priority', e)"
									v-model="task.priority"
									:disabled="!canWrite"
									@update:modelValue="setPriority"
								/>
							</div>
						</CustomTransition>
						<CustomTransition
							name="flash-background"
							appear
						>
							<div
								v-if="activeFields.dueDate"
								class="column tile-duedate"
							>
								<!-- Due Date -->
								<div class="detail-title">
									<Icon icon="calendar" />
									{{ $t('task.attributes.dueDate') }}
								</div>
								<div class="date-input">
									<Datepicker
										ref="dueDatePicker"
										v-model="dueDateInput"
										:choose-date-label="$t('task.detail.chooseDueDate')"
										:title="$t('task.attributes.dueDate')"
										:disabled="taskBusy || !canWrite"
										@closeOnChange="saveTask()"
									/>
									<BaseButton
										v-if="task.due_date && +new Date(task.due_date) > 0 && canWrite"
										class="remove"
										:aria-label="$t('task.detail.removeDueDate')"
										@click="() => {task.due_date = '';saveTask()}"
									>
										<span class="icon is-small">
											<Icon icon="times" />
										</span>
									</BaseButton>
								</div>
							</div>
						</CustomTransition>
						<CustomTransition
							name="flash-background"
							appear
						>
							<div
								v-if="activeFields.percentDone"
								class="column tile-percent"
							>
								<!-- Progress -->
								<div class="detail-title">
									<Icon icon="percent" />
									{{ $t('task.attributes.percentDone') }}
								</div>
								<PercentDoneSelect
									:ref="e => setFieldRef('percentDone', e)"
									v-model="task.percent_done"
									:disabled="!canWrite"
									@update:modelValue="setPercentDone"
								/>
							</div>
						</CustomTransition>
						<CustomTransition
							name="flash-background"
							appear
						>
							<div
								v-if="activeFields.startDate"
								class="column"
							>
								<!-- Start Date -->
								<div class="detail-title">
									<Icon icon="play" />
									{{ $t('task.attributes.startDate') }}
								</div>
								<div class="date-input">
									<Datepicker
										ref="startDatePicker"
										v-model="startDateInput"
										:choose-date-label="$t('task.detail.chooseStartDate')"
										:title="$t('task.attributes.startDate')"
										:disabled="taskBusy || !canWrite"
										@closeOnChange="saveTask()"
									/>
									<BaseButton
										v-if="task.start_date && +new Date(task.start_date) > 0 && canWrite"
										class="remove"
										:aria-label="$t('task.detail.removeStartDate')"
										@click="() => {task.start_date = '';saveTask()}"
									>
										<span class="icon is-small">
											<Icon icon="times" />
										</span>
									</BaseButton>
								</div>
							</div>
						</CustomTransition>
						<CustomTransition
							name="flash-background"
							appear
						>
							<div
								v-if="activeFields.endDate"
								class="column"
							>
								<!-- End Date -->
								<div class="detail-title">
									<Icon icon="stop" />
									{{ $t('task.attributes.endDate') }}
								</div>
								<div class="date-input">
									<Datepicker
										ref="endDatePicker"
										v-model="endDateInput"
										:choose-date-label="$t('task.detail.chooseEndDate')"
										:title="$t('task.attributes.endDate')"
										:disabled="taskBusy || !canWrite"
										@closeOnChange="saveTask()"
									/>
									<BaseButton
										v-if="task.end_date && +new Date(task.end_date) > 0 && canWrite"
										class="remove"
										:aria-label="$t('task.detail.removeEndDate')"
										@click="() => {task.end_date = '';saveTask()}"
									>
										<span class="icon is-small">
											<Icon icon="times" />
										</span>
									</BaseButton>
								</div>
							</div>
						</CustomTransition>
						<CustomTransition
							name="flash-background"
							appear
						>
							<div
								v-if="activeFields.reminders"
								class="column"
							>
								<!-- Reminders -->
								<div class="detail-title">
									<Icon :icon="['far', 'clock']" />
									{{ $t('task.attributes.reminders') }}
								</div>
								<Reminders
									:ref="e => setFieldRef('reminders', e)"
									v-model="task.reminders"
									:default-relative-to="remindersDefaultRelativeTo"
									:disabled="!canWrite"
									@update:modelValue="saveTask()"
								/>
							</div>
						</CustomTransition>
						<CustomTransition
							name="flash-background"
							appear
						>
							<div
								v-if="activeFields.repeatAfter"
								class="column"
							>
								<!-- Repeat after -->
								<div class="is-flex is-justify-content-space-between">
									<div class="detail-title">
										<Icon icon="history" />
										{{ $t('task.attributes.repeat') }}
									</div>
									<BaseButton
										v-if="canWrite"
										class="remove"
										:aria-label="$t('task.detail.removeRepeat')"
										@click="removeRepeatAfter"
									>
										<span class="icon is-small">
											<Icon icon="times" />
										</span>
									</BaseButton>
								</div>
								<RepeatAfter
									:ref="e => setFieldRef('repeatAfter', e)"
									:model-value="task"
									:disabled="!canWrite"
									@update:modelValue="saveTask($event)"
								/>
							</div>
						</CustomTransition>
						<CustomTransition
							name="flash-background"
							appear
						>
							<div
								v-if="activeFields.color"
								class="column"
							>
								<!-- Color -->
								<div class="detail-title">
									<Icon icon="fill-drip" />
									{{ $t('task.attributes.color') }}
								</div>
								<ColorPicker
									:ref="e => setFieldRef('color', e)"
									v-model="taskColor"
									menu-position="bottom"
									@update:modelValue="saveTask()"
								/>
							</div>
						</CustomTransition>
					</div>

					<!-- Labels -->
					<div
						v-if="activeFields.labels"
						class="labels-list details"
					>
						<div class="detail-title">
							<span class="icon is-grey">
								<Icon icon="tags" />
							</span>
							{{ $t('task.attributes.labels') }}
						</div>
						<EditLabels
							:ref="e => setFieldRef('labels', e)"
							v-model="task.labels"
							:disabled="!canWrite"
							:task-id="taskId"
							:creatable="!authStore.isLinkShareAuth"
							:creation-disabled-message="authStore.isLinkShareAuth ? $t('task.label.linkShareCannotCreate') : ''"
						/>
					</div>

					<!-- Description -->
					<div class="details content description">
						<Description
							:model-value="task"
							:can-write="canWrite"
						/>
					</div>
					
					<!-- Reactions -->
					<Reactions
						:model-value="task.reactions"
						entity-kind="tasks"
						:entity-id="task.id"
						class="details d-print-none"
						:disabled="!canWrite"
					/>

					<!-- Attachments -->
					<div
						v-show="activeFields.attachments || hasAttachments"
						class="content attachments"
					>
						<Attachments
							:ref="e => { setFieldRef('attachments', e); attachmentsRef = e as any }"
							:edit-enabled="canWrite"
							:task="task"
						/>
					</div>

					<!-- Time Tracking -->
					<div
						v-if="timeTrackingEnabled && activeFields.timeTracking"
						:ref="e => setFieldRef('timeTracking', e)"
						class="content time-tracking"
					>
						<TaskTimeTracking :task-id="task.id" />
					</div>

					<!-- Related Tasks -->
					<div
						v-if="activeFields.relatedTasks"
						class="content details mbe-0"
					>
						<h2 class="task-section-title">
							<span class="icon is-grey">
								<Icon icon="sitemap" />
							</span>
							{{ $t('task.attributes.relatedTasks') }}
						</h2>
						<RelatedTasks
							:ref="e => setFieldRef('relatedTasks', e)"
							:edit-enabled="canWrite"
							:initial-related-tasks="task.related_tasks"
							:project-id="task.project_id"
							:show-no-relations-notice="true"
							:task-id="taskId"
						/>
					</div>

					<!-- Move Task -->
					<div
						v-if="activeFields.moveProject"
						class="content details"
					>
						<h2 class="task-section-title">
							<span class="icon is-grey">
								<Icon icon="list" />
							</span>
							{{ $t('task.detail.move') }}
						</h2>
						<div class="field has-addons">
							<div class="control is-expanded">
								<ProjectSearch
									:ref="e => setFieldRef('moveProject', e)"
									:filter="project => project.id !== task.project_id"
									@update:modelValue="changeProject"
								/>
							</div>
						</div>
					</div>

					</div>
					<!-- Comments -->
					<Comments
						class="detail-card detail-card--comments"
						:can-write="canWrite"
						:task-id="taskId"
						:project-id="task.project_id"
					/>

					<!-- Marker element for scroll-to-bottom button visibility -->
					<div
						ref="contentBottomMarker"
						class="content-bottom-marker"
					/>
				</div>
				
				<!-- Task Actions -->
				<div
					v-if="canWrite || isModal"
					class="column is-one-third action-buttons d-print-none"
				>
					<template v-if="canWrite">
						<div class="action-card action-card--primary">
						<XButton
							v-shortcut="SHORTCUTS.taskDetail.done"
							:class="{'is-pending': !task.done}"
							class="button--mark-done"
							icon="check-double"
							variant="secondary"
							@click="toggleTaskDone()"
						>
							<span class="mark-done__long">{{ task.done ? $t('task.detail.undone') : $t('task.detail.done') }}</span>
							<span class="mark-done__short">{{ task.done ? $t('task.detail.undoneShort') : $t('task.detail.doneShort') }}</span>
						</XButton>
						<div class="action-pair">
						<TaskSubscription
							entity="task"
							:entity-id="task.id"
							:model-value="task.subscription ?? null"
							@toggle="toggleSubscription"
						/>
						<XButton
							v-shortcut="SHORTCUTS.taskDetail.favorite"
							variant="secondary"
							:icon="task.is_favorite ? 'star' : ['far', 'star']"
							@click="toggleFavorite"
						>
							{{
								task.is_favorite ? $t('task.detail.actions.unfavorite') : $t('task.detail.actions.favorite')
							}}
						</XButton>
						</div>
						<XButton
							class="action-comment"
							icon="comments"
							variant="secondary"
							@click="scrollToBottom"
						>
							{{ $t('task.comment.comment') }}
						</XButton>
						</div>
						<details
							class="action-fold"
							:open="!isMobile"
						>
						<summary class="action-fold__summary">
							<span>{{ $t('task.detail.actionsFold') }}</span>
							<Icon icon="chevron-down" />
						</summary>
						<section class="action-card action-group">
						
						<span class="action-heading">{{ $t('task.detail.organization') }}</span>
						
						<XButton
							v-shortcut="SHORTCUTS.taskDetail.labels"
							variant="secondary"
							icon="tags"
							@click="setFieldActive('labels')"
						>
							{{ $t('task.detail.actions.label') }}
						</XButton>
						<XButton
							v-shortcut="SHORTCUTS.taskDetail.priority"
							variant="secondary"
							icon="exclamation-circle"
							@click="setFieldActive('priority')"
						>
							{{ $t('task.detail.actions.priority') }}
						</XButton>
						<XButton
							variant="secondary"
							icon="percent"
							@click="setFieldActive('percentDone')"
						>
							{{ $t('task.detail.actions.percentDone') }}
						</XButton>
						<XButton
							v-shortcut="SHORTCUTS.taskDetail.color"
							variant="secondary"
							icon="fill-drip"
							:icon-color="color"
							@click="setFieldActive('color')"
						>
							{{ $t('task.detail.actions.color') }}
						</XButton>
						
						</section>
						<section class="action-card action-group">
						<span class="action-heading">{{ $t('task.detail.management') }}</span>

						<XButton
							v-shortcut="SHORTCUTS.taskDetail.assignees"
							v-cy="'taskDetail.assign'"
							variant="secondary"
							icon="users"
							@click="setFieldActive('assignees')"
						>
							{{ $t('task.detail.actions.assign') }}
						</XButton>
						<XButton
							v-shortcut="SHORTCUTS.taskDetail.attachments"
							variant="secondary"
							icon="paperclip"
							@click="openAttachments()"
						>
							{{ $t('task.detail.actions.attachments') }}
						</XButton>
						<XButton
							v-shortcut="SHORTCUTS.taskDetail.relatedTasks"
							variant="secondary"
							icon="sitemap"
							@click="setRelatedTasksActive()"
						>
							{{ $t('task.detail.actions.relatedTasks') }}
						</XButton>
						<XButton
							v-shortcut="SHORTCUTS.taskDetail.moveProject"
							variant="secondary"
							icon="list"
							@click="setFieldActive('moveProject')"
						>
							{{ $t('task.detail.actions.moveProject') }}
						</XButton>
						<XButton
							variant="secondary"
							icon="copy"
							@click="duplicateCurrentTask"
						>
							{{ $t('task.detail.actions.duplicate') }}
						</XButton>

						</section>
						<section class="action-card action-group">
						<span class="action-heading">{{ $t('task.detail.dateAndTime') }}</span>

						<XButton
							v-if="timeTrackingEnabled"
							v-cy="'taskTrackTimeAction'"
							variant="secondary"
							:icon="['far', 'clock']"
							@click="setFieldActive('timeTracking')"
						>
							{{ $t('task.detail.actions.timeTracking') }}
						</XButton>

						<XButton
							v-shortcut="SHORTCUTS.taskDetail.dueDate"
							variant="secondary"
							icon="calendar"
							@click="setFieldActive('dueDate')"
						>
							{{ $t('task.detail.actions.dueDate') }}
						</XButton>
						<XButton
							variant="secondary"
							icon="play"
							@click="setFieldActive('startDate')"
						>
							{{ $t('task.detail.actions.startDate') }}
						</XButton>
						<XButton
							variant="secondary"
							icon="stop"
							@click="setFieldActive('endDate')"
						>
							{{ $t('task.detail.actions.endDate') }}
						</XButton>
						<XButton
							v-shortcut="SHORTCUTS.taskDetail.reminder"
							variant="secondary"
							:icon="['far', 'clock']"
							@click="setFieldActive('reminders')"
						>
							{{ $t('task.detail.actions.reminders') }}
						</XButton>
						<XButton
							variant="secondary"
							icon="history"
							@click="setFieldActive('repeatAfter')"
						>
							{{ $t('task.detail.actions.repeatAfter') }}
						</XButton>
						</section>
						</details>
						<XButton
							v-shortcut="SHORTCUTS.taskDetail.delete"
							icon="trash-alt"
							:shadow="false"
							class="is-danger is-outlined has-no-border"
							@click="deleteTask()"
						>
							{{ $t('task.detail.actions.delete') }}
						</XButton>
					</template>

					<!-- Created / Updated [by] -->
					<CreatedUpdated :task="task" />
				</div>
			</div>
			<!-- Created / Updated [by] -->
			<CreatedUpdated
				v-if="!canWrite && !isModal"
				:task="task"
			/>
		</div>

		<BaseButton
			v-if="showScrollToCommentsButton"
			v-tooltip="$t('task.detail.scrollToBottom')"
			class="scroll-to-comments-button d-print-none"
			:aria-label="$t('task.detail.scrollToBottom')"
			@click="scrollToBottom"
		>
			<Icon icon="chevron-down" />
		</BaseButton>
	</div>
</template>

<script lang="ts" setup>
import {parseDateOrNull} from '@/helpers/parseDateOrNull'
import {ref, reactive, computed, watch, nextTick, onBeforeUnmount, onMounted, useTemplateRef, type ComponentPublicInstance} from 'vue'
import {useRouter, useRoute, type RouteLocation, onBeforeRouteLeave} from 'vue-router'
import {useI18n} from 'vue-i18n'
import {unrefElement, useDebounceFn, useElementSize, useIntersectionObserver, useMediaQuery, useMutationObserver} from '@vueuse/core'
import {klona} from 'klona/lite'

import {useTask} from '@/composables/useTask'
import {getHexColor} from '@/helpers/task'
import {createTaskDraft, mergeTask} from '@/helpers/task'

import type {Task as ITask} from '@/client/generated'
import type {ProjectResponse} from '@/client/queries/projects'

import {PRIORITIES} from '@/constants/priorities'
import {PERMISSIONS} from '@/constants/permissions'
import {PRO_FEATURE} from '@/constants/proFeatures'
import {SHORTCUTS} from '@/constants/shortcuts'

import BaseButton from '@/components/base/BaseButton.vue'

// partials
import Attachments from '@/components/tasks/partials/Attachments.vue'
import TaskTimeTracking from '@/components/time-tracking/TaskTimeTracking.vue'
import ChecklistSummary from '@/components/tasks/partials/ChecklistSummary.vue'
import ColorPicker from '@/components/input/ColorPicker.vue'
import Comments from '@/components/tasks/partials/Comments.vue'
import CreatedUpdated from '@/components/tasks/partials/CreatedUpdated.vue'
import Datepicker from '@/components/input/Datepicker.vue'
import Description from '@/components/tasks/partials/Description.vue'
import EditAssignees from '@/components/tasks/partials/EditAssignees.vue'
import EditLabels from '@/components/tasks/partials/EditLabels.vue'
import Heading from '@/components/tasks/partials/Heading.vue'
import ProjectSearch from '@/components/tasks/partials/ProjectSearch.vue'
import PercentDoneSelect from '@/components/tasks/partials/PercentDoneSelect.vue'
import PrioritySelect from '@/components/tasks/partials/PrioritySelect.vue'
import RelatedTasks from '@/components/tasks/partials/RelatedTasks.vue'
import Reminders from '@/components/tasks/partials/Reminders.vue'
import RepeatAfter from '@/components/tasks/partials/RepeatAfter.vue'
import TaskSubscription from '@/components/misc/Subscription.vue'
import CustomTransition from '@/components/misc/CustomTransition.vue'
import AssigneeList from '@/components/tasks/partials/AssigneeList.vue'
import BucketSelect from '@/components/tasks/partials/BucketSelect.vue'
import Reactions from '@/components/input/Reactions.vue'

import {getProjectTitle} from '@/helpers/getProjectTitle'
import {getDefaultProjectView, getProjectViewId} from '@/helpers/projectView'
import {scrollIntoView} from '@/helpers/scrollIntoView'
import {getScrollParent} from '@/helpers/getScrollParent'
import {TASK_REPEAT_MODES} from '@/types/IRepeatMode'
import {REMINDER_PERIOD_RELATIVE_TO_TYPES} from '@/types/IReminderPeriodRelativeTo'
import {playPopSound} from '@/helpers/playPop'
import {taskLoadErrorAction} from './taskDetailError'
import TaskInTrashNotice from '@/components/tasks/partials/TaskInTrashNotice.vue'
import ProjectInTrashNotice from '@/components/project/ProjectInTrashNotice.vue'

import {
	useUpdateTaskMutation,
	useDeleteTaskMutation,
	useFavoriteTaskMutation,
	useDuplicateTaskMutation,
	useMarkTaskReadMutation,
} from '@/client/queries/taskMutations'
import {useProjects} from '@/composables/useProjects'
import {useAuthStore} from '@/stores/auth'
import {useBaseStore} from '@/stores/base'
import {useConfigStore} from '@/stores/config'

import {useTitle} from '@/composables/useTitle'
import {useTaskDetailShortcuts} from '@/composables/useTaskDetailShortcuts'
import {useDelayedLoading} from '@/composables/useDelayedLoading'

import {error, success} from '@/message'
import type {Action as MessageAction} from '@/message'
import {useSetTaskSubscriptionMutation} from '@/client/queries/subscriptions'
import {useRestoreTaskMutation} from '@/client/queries/trash'
import {useFocusAfterRemoval} from '@/composables/useFocusAfterRemoval'

const props = defineProps<{
	taskId: number,
	backdropView?: RouteLocation['fullPath'],
}>()

defineEmits<{
	'close': [],
}>()

const router = useRouter()
const route = useRoute()
const {t} = useI18n({useScope: 'global'})

const projectList = useProjects()
const updateTask = useUpdateTaskMutation()
const deleteTaskMutation = useDeleteTaskMutation()
const restoreTaskMutation = useRestoreTaskMutation()
const favoriteTask = useFavoriteTaskMutation()
const duplicateTask = useDuplicateTaskMutation()
const markTaskRead = useMarkTaskReadMutation()
const subscriptionMutation = useSetTaskSubscriptionMutation()
const taskMutating = computed(() => [
	updateTask,
	deleteTaskMutation,
	favoriteTask,
	duplicateTask,
	markTaskRead,
].some(mutation => mutation.isPending.value))
const configStore = useConfigStore()
const authStore = useAuthStore()
const timeTrackingEnabled = computed(() => configStore.isProFeatureEnabled(PRO_FEATURE.TIME_TRACKING)
	&& !authStore.isLinkShareAuth)
const baseStore = useBaseStore()

const taskQuery = useTask(
	() => props.taskId ?? 0,
	() => [
		'reactions',
		'is_unread',
		'buckets',
		...(timeTrackingEnabled.value ? ['time_entries_count' as const] : []),
	],
)
const task = ref(createTaskDraft())

// Only fields edited here stay local; the rest follows the cache.
function followServerFields(loaded: ITask) {
	const {priority, percent_done, due_date, start_date, end_date, reminders, repeat_after, repeat_mode} = task.value
	task.value = {
		...createTaskDraft(klona(loaded)),
		priority,
		percent_done,
		due_date,
		start_date,
		end_date,
		reminders,
		repeat_after,
		repeat_mode,
	}
}

function seedTask(loaded: ITask) {
	task.value = createTaskDraft(klona(loaded))
	taskColor.value = task.value.hex_color ?? ''
}

const dueDateInput = computed({
	get: () => parseDateOrNull(task.value.due_date),
	set: (date: Date | string | null) => {
		task.value.due_date = parseDateOrNull(date)?.toISOString() ?? ''
	},
})
const startDateInput = computed({
	get: () => parseDateOrNull(task.value.start_date),
	set: (date: Date | string | null) => {
		task.value.start_date = parseDateOrNull(date)?.toISOString() ?? ''
	},
})
const endDateInput = computed({
	get: () => parseDateOrNull(task.value.end_date),
	set: (date: Date | string | null) => {
		task.value.end_date = parseDateOrNull(date)?.toISOString() ?? ''
	},
})
const hasAttachments = computed(() => (task.value.attachments?.length ?? 0) > 0)
const remindersDefaultRelativeTo = computed(() => {
	if (parseDateOrNull(task.value.due_date)) {
		return REMINDER_PERIOD_RELATIVE_TO_TYPES.DUEDATE
	}
	if (parseDateOrNull(task.value.start_date)) {
		return REMINDER_PERIOD_RELATIVE_TO_TYPES.STARTDATE
	}
	if (parseDateOrNull(task.value.end_date)) {
		return REMINDER_PERIOD_RELATIVE_TO_TYPES.ENDDATE
	}
	return null
})
const taskLoadError = computed(() => taskQuery.error.value ? taskLoadErrorAction(taskQuery.error.value) : null)
const trashedTask = computed(() => taskLoadError.value?.action === 'inTrash'
	? taskLoadError.value.inTrash
	: null)
const trashedProject = computed(() => taskLoadError.value?.action === 'projectInTrash'
	? taskLoadError.value.inTrash
	: null)
const hasTrashNotice = computed(() => trashedTask.value !== null || trashedProject.value !== null)
const taskNotFound = computed(() => hasTrashNotice.value || taskLoadError.value?.action === 'notFound')
const taskTitle = computed(() => {
	if (trashedProject.value) return t('trash.title')
	return trashedTask.value ? t('trash.taskInTrashTitle') : task.value.title
})
useTitle(taskTitle)

const lastProject = computed(() => {
	const backRoute = router.options.history.state?.back
	if (!backRoute || typeof backRoute !== 'string') {
		return null
	}

	const projectMatch = backRoute.match(/\/projects\/(-?\d+)/)
	if (!projectMatch || !projectMatch[1]) {
		return null
	}

	const id = parseInt(projectMatch[1])

	return projectList.projects[id] ?? null
})

const lastProjectOrTaskProject = computed(() => lastProject.value ?? project.value)

onBeforeRouteLeave(async () => {
	if (taskNotFound.value) {
		return
	}

	if (!lastProjectOrTaskProject.value) {
		await new Promise<void>((resolve) => {
			const timeout = setTimeout(() => {
				stop()
				resolve()
			}, 5000) // 5 second timeout

			const stop = watch(lastProjectOrTaskProject, (p) => {
				if (p) {
					clearTimeout(timeout)
					stop()
					resolve()
				}
			})
		})
	}

	if (lastProjectOrTaskProject.value) {
		baseStore.setCurrentProjectIfNotSet(lastProjectOrTaskProject.value)
	}
})

// We doubled the task color property here because verte does not have a real change property, leading
// to the color property change being triggered when the # is removed from it, leading to an update,
// which leads in turn to a change... This creates an infinite loop in which the task is updated, changed,
// updated, changed, updated and so on.
// To prevent this, we put the task color property in a separate value which is set to the task color
// when it is saved and loaded.
const taskColor = ref('')

// Used to avoid flashing of empty elements if the task content is not yet loaded.
const visible = ref(false)

const project = computed(() => projectList.projects[task.value.project_id ?? 0])

const projectRoute = computed(() => ({
	name: 'project.index',
	params: {projectId: task.value.project_id},
	hash: route.hash,
}))

const isMobile = useMediaQuery('(max-width: 768px)')
const canWrite = computed(() => (
	(taskQuery.task.value?.max_permission ?? 0) > PERMISSIONS.READ
))

const color = computed(() => getHexColor(task.value.hex_color))

const isModal = computed(() => Boolean(props.backdropView))

const heading = ref<HTMLElement | null>(null)

async function scrollToHeading() {
	scrollIntoView(unrefElement(heading))
}

const attachmentsRef = ref<InstanceType<typeof Attachments> | null>(null)

const taskViewContainer = ref<HTMLElement | null>(null)
useFocusAfterRemoval(() => hasTrashNotice.value, () => taskViewContainer.value)
const scrollContainer = ref<HTMLElement | null>(null)
const contentBottomMarker = ref<HTMLElement | null>(null)
const bottomMarkerVisible = ref(true)
const isScrollable = ref(false)

function resolveScrollContainer() {
	// Null after unmount; deferred callers must not fall back to `document` then.
	if (!taskViewContainer.value) {
		return
	}

	scrollContainer.value = getScrollParent(taskViewContainer.value)
}

function updateScrollable() {
	const scroller = scrollContainer.value
	if (!scroller) {
		isScrollable.value = false
		return
	}

	isScrollable.value = scroller.scrollHeight > scroller.clientHeight + 1
}

const showScrollToCommentsButton = computed(() => {
	return isScrollable.value && !bottomMarkerVisible.value
})

function scrollToBottom() {
	if (!contentBottomMarker.value) {
		return
	}

	contentBottomMarker.value.scrollIntoView({
		behavior: 'smooth',
		block: 'end',
		inline: 'nearest',
	})
}

useIntersectionObserver(
	contentBottomMarker,
	([entry]) => {
		bottomMarkerVisible.value = entry?.isIntersecting ?? true
	},
	{threshold: 0.1},
)

const debouncedMutationHandler = useDebounceFn(async () => {
	await nextTick()
	resolveScrollContainer()
	updateScrollable()
}, 100)

useMutationObserver(
	taskViewContainer,
	debouncedMutationHandler,
	{subtree: true, childList: true},
)
onBeforeUnmount(() => debouncedMutationHandler.cancel())

const {height: scrollContainerHeight} = useElementSize(scrollContainer)
watch(scrollContainerHeight, () => updateScrollable())

onMounted(async () => {
	await nextTick()
	resolveScrollContainer()
	updateScrollable()
})

const taskBusy = useDelayedLoading(() => taskQuery.isFetching.value || taskMutating.value)


type FieldType =
	| 'assignees'
	| 'attachments'
	| 'color'
	| 'dueDate'
	| 'endDate'
	| 'labels'
	| 'moveProject'
	| 'percentDone'
	| 'priority'
	| 'relatedTasks'
	| 'reminders'
	| 'repeatAfter'
	| 'startDate'
	| 'timeTracking'

const activeFields: { [type in FieldType]: boolean } = reactive({
	assignees: false,
	attachments: false,
	color: false,
	dueDate: false,
	endDate: false,
	labels: false,
	moveProject: false,
	percentDone: false,
	priority: false,
	relatedTasks: false,
	reminders: false,
	repeatAfter: false,
	startDate: false,
	timeTracking: false,
})

function setActiveFields() {
	// Set all active fields based on values in the model
	activeFields.assignees = (task.value.assignees?.length ?? 0) > 0
	activeFields.attachments = (task.value.attachments?.length ?? 0) > 0
	activeFields.timeTracking = (task.value.time_entries_count ?? 0) > 0
	activeFields.dueDate = Boolean(parseDateOrNull(task.value.due_date))
	activeFields.endDate = Boolean(parseDateOrNull(task.value.end_date))
	activeFields.labels = (task.value.labels?.length ?? 0) > 0
	activeFields.percentDone = (task.value.percent_done ?? 0) > 0
	activeFields.priority = task.value.priority !== PRIORITIES.UNSET
	activeFields.relatedTasks = Object.keys(task.value.related_tasks ?? {}).length > 0
	activeFields.reminders = (task.value.reminders?.length ?? 0) > 0
	activeFields.repeatAfter = (task.value.repeat_after ?? 0) > 0
		|| task.value.repeat_mode !== TASK_REPEAT_MODES.REPEAT_MODE_DEFAULT
	activeFields.startDate = Boolean(parseDateOrNull(task.value.start_date))
	if (canWrite.value) {
		// The design always shows these four property tiles for editors.
		activeFields.assignees = true
		activeFields.priority = true
		activeFields.dueDate = true
		activeFields.percentDone = true
	}
}

watch(taskQuery.task, async (loaded, previous) => {
	if (!loaded) return
	if (loaded.id !== previous?.id) {
		seedTask(loaded)
		setActiveFields()
	} else {
		followServerFields(loaded)
	}
	if (loaded.is_unread) markTaskRead.mutateAsync(loaded.id).catch(() => {})
	if (lastProject.value) baseStore.setCurrentProjectIfNotSet(lastProject.value)
	await nextTick()
	if (loaded.id !== previous?.id) scrollToHeading()
	resolveScrollContainer()
	updateScrollable()
	visible.value = true
}, {immediate: true})
watch(taskLoadError, loadError => {
	switch (loadError?.action) {
		case 'notFound':
			router.replace({name: 'not-found'})
			break
		case 'report':
			error(taskQuery.error.value)
			visible.value = true
			break
	}
})

const activeFieldElements: { [id in FieldType]: HTMLElement | null } = reactive({
	assignees: null,
	attachments: null,
	color: null,
	dueDate: null,
	endDate: null,
	labels: null,
	moveProject: null,
	percentDone: null,
	priority: null,
	relatedTasks: null,
	reminders: null,
	repeatAfter: null,
	startDate: null,
	timeTracking: null,
})

const dueDatePicker = useTemplateRef<InstanceType<typeof Datepicker>>('dueDatePicker')
const startDatePicker = useTemplateRef<InstanceType<typeof Datepicker>>('startDatePicker')
const endDatePicker = useTemplateRef<InstanceType<typeof Datepicker>>('endDatePicker')

function setFieldRef(name: FieldType, e: Element | ComponentPublicInstance | null) {
	const element = e instanceof Element ? e : e?.$el
	activeFieldElements[name] = element instanceof HTMLElement ? element : null
}

function setFieldActive(fieldName: keyof typeof activeFields) {
	activeFields[fieldName] = true
	nextTick(() => {
		let datepicker: InstanceType<typeof Datepicker> | null = null
		switch (fieldName) {
			case 'dueDate':
				datepicker = dueDatePicker.value
				break
			case 'startDate':
				datepicker = startDatePicker.value
				break
			case 'endDate':
				datepicker = endDatePicker.value
				break
		}
		const el: HTMLElement | null = datepicker?.$el ?? activeFieldElements[fieldName]

		if (!el) {
			return
		}

		el.focus()

		// Finish scrolling before the datepicker sheet locks the page.
		scrollIntoView(el, datepicker ? 'instant' : 'smooth')

		datepicker?.open()
	})
}

function openAttachments() {
	activeFields.attachments = true
	nextTick(() => {
		const el = activeFieldElements.attachments
		if (el) {
			scrollIntoView(el)
		}
		attachmentsRef.value?.openFilePicker()
	})
}

async function saveTask(
	currentTask: ITask | null = null,
	undoCallback?: () => void,
) {
	if (currentTask === null) {
		currentTask = klona(task.value)
	}

	if (!canWrite.value) {
		return
	}

	currentTask.hex_color = taskColor.value

	// If no end date is being set, but a start date and due date,
	// use the due date as the end date
	if (
		!parseDateOrNull(currentTask.end_date) &&
		Boolean(parseDateOrNull(currentTask.start_date)) &&
		Boolean(parseDateOrNull(currentTask.due_date))
	) {
		currentTask.end_date = currentTask.due_date
	}

	seedTask(mergeTask(task.value, await updateTask.mutateAsync({...currentTask, id: currentTask.id!})))
	setActiveFields()

	let actions: MessageAction[] = []
	if (undoCallback) {
		actions = [{
			title: t('task.undo'),
			callback: undoCallback,
		}]
	}
	success({message: t('task.detail.updateSuccess')}, actions)
}

useTaskDetailShortcuts({
	task: () => task.value,
	taskTitle: () => taskTitle.value,
	onSave: saveTask,
	onDoneAndBack: markDoneAndGoBack,
})

async function deleteTask() {
	const id = task.value.id!
	const projectId = task.value.project_id
	let viewId: number | undefined
	try {
		const destinationProject = await projectList.loadProject(projectId)
		const view = destinationProject.views.find(view => view.id === getProjectViewId(projectId))
			?? getDefaultProjectView(destinationProject.views, authStore.settings.frontend_settings.default_view)
		viewId = view?.id
		await deleteTaskMutation.mutateAsync(id)
	} catch {
		return
	}
	await router.push(viewId
		? {
			name: 'project.view',
			params: {
				projectId,
				viewId,
			},
		}
		: {
			name: 'project.index',
			params: {projectId},
		})
	success({message: t('task.detail.deleteSuccess')}, [{
		title: t('task.undo'),
		callback: () => restoreTaskMutation.mutate(id),
	}], {takeFocus: true})
}

async function toggleTaskDone() {
	const newTask = {
		...task.value,
		done: !task.value.done,
	}

	if (newTask.done) {
		playPopSound()
	}

	await saveTask(
		newTask,
		toggleTaskDone,
	)
}

async function markDoneAndGoBack() {
	if (!canWrite.value || task.value.done) {
		return
	}

	// Keydown handlers bypass Vue's errorHandler, so surface save errors here.
	try {
		await toggleTaskDone()
	} catch (e) {
		error(e)
		return
	}
	goBack()
}

function goBack() {
	if (lastProject.value) {
		router.back()
		return
	}
	router.push(projectRoute.value)
}

async function changeProject(project: ProjectResponse | null) {
	if (project === null) {
		return
	}
	await saveTask({
		...task.value,
		project_id: project.id,
	})
	baseStore.setCurrentProject(project)
}

function toggleSubscription(subscribed: boolean) {
	if (subscriptionMutation.isPending.value) return
	subscriptionMutation.mutate({taskId: task.value.id!, subscribed})
}

async function toggleFavorite() {
	await favoriteTask.mutateAsync({...task.value, id: task.value.id!})
}

async function duplicateCurrentTask() {
	const duplicatedTask = await duplicateTask.mutateAsync(task.value.id!)
	if (duplicatedTask) {
		success({message: t('task.detail.duplicateSuccess')})
		router.push({
			name: 'task.detail',
			params: {id: duplicatedTask.id},
		})
	}
}

async function setPriority(priority: number) {
	const newTask: ITask = {
		...task.value,
		priority,
	}

	return saveTask(newTask)
}

async function setPercentDone(percentDone: number) {
	const newTask: ITask = {
		...task.value,
		percent_done: percentDone,
	}

	return saveTask(newTask)
}

async function removeRepeatAfter() {
	task.value.repeat_after = 0
	task.value.repeat_mode = TASK_REPEAT_MODES.REPEAT_MODE_DEFAULT
	await saveTask()
}

function setRelatedTasksActive() {
	setFieldActive('relatedTasks')

	// If the related tasks are already available, show the form again
	const el = activeFieldElements['relatedTasks']
	if (!el) {
		return
	}
	for (const child of Array.from(el.children)) {
		if ((child as HTMLElement).id === 'showRelatedTasksFormButton') {
			(child as HTMLElement).click()
			break
		}
	}
}
</script>

<style lang="scss" scoped>
.task-view-container {
	// simulate sass lighten($primary, 30) by increasing lightness 30% to 73%
	--primary-light: hsla(var(--primary-h), var(--primary-s), 73%, var(--primary-a));
	padding-block-end: 0;

	@media screen and (min-width: $desktop) {
		padding-block-end: 1rem;
	}
}

.task-view {
	padding-block-start: 1rem;
	padding-inline: .5rem;
	background-color: var(--site-background);

	@media screen and (min-width: $desktop) {
		padding: 1rem;
	}
}

.is-modal .task-view {
	border-radius: $radius;
	padding: 1rem;
	color: var(--text);
	background-color: var(--site-background) !important;

	@media screen and (width <= calc(#{$desktop} + 1px)) {
		border-radius: 0;
	}
}

.task-view * {
	transition: opacity 50ms ease;
}

.is-loading .task-view * {
	opacity: 0;
}


.subtitle {
	color: var(--grey-500);
	margin-block-end: 1rem;

	a {
		color: var(--grey-800);
	}
}

h2 .button {
	vertical-align: middle;
}

.icon.is-grey {
	color: var(--grey-400);
}

.date-input {
	display: flex;
	align-items: center;
}

.remove {
	color: var(--danger);
	vertical-align: middle;
	padding-inline-start: .5rem;
	line-height: 1;
}

:deep(.datepicker) {
	inline-size: 100%;

	.show {
		color: var(--text);
		padding: .25rem .5rem;
		transition: background-color $transition;
		border-radius: $radius;
		display: block;
		margin: .1rem 0;
		inline-size: 100%;
		text-align: start;

		&:hover {
			background: var(--white);
		}
	}

	&.disabled .show:hover {
		background: transparent;
	}
}

.details {
	padding-block-end: 0.75rem;
	flex-flow: row wrap;
	margin-block-end: 0;

	.detail-title {
		display: block;
		color: var(--grey-400);
	}

	.none {
		font-style: italic;
	}

	// Break after the 2nd element
	.column:nth-child(2n) {
		page-break-after: always; // CSS 2.1 syntax
		break-after: always; // New syntax
	}

}

.details.labels-list,
.assignees {
	:deep(.multiselect) {
		.input-wrapper {
			&:not(:focus-within, :hover) {
				background: transparent;
				border-color: transparent;
			}
		}
	}
}

:deep(.details),
:deep(.heading) {
	.input:not(.has-defaults),
	.textarea,
	.select:not(.has-defaults) select {
		cursor: pointer;
		transition: all $transition-duration;

		&::placeholder {
			color: var(--text-light);
			opacity: 1;
			font-style: italic;
		}

		&:not(:disabled) {
			&:hover,
			&:active,
			&:focus {
				background: var(--scheme-main);
				border-color: var(--border);
				cursor: text;
			}

			&:hover,
			&:active {
				cursor: text;
				border-color: var(--link)
			}
		}
	}

	.select:not(.has-defaults):after {
		opacity: 0;
	}

	.select:not(.has-defaults):hover:after {
		opacity: 1;
	}
}

.attachments {
	margin-block-end: 0;

	table tr:last-child td {
		border-inline-end: none;
	}
}

.action-buttons {
	@media screen and (min-width: $tablet) {
		position: sticky;
		inset-block-start: $navbar-height + 1.5rem;
		align-self: flex-start;
	}

	.button {
		inline-size: 100%;
		margin-block-end: .5rem;
		justify-content: left;

		&.has-light-text {
			color: var(--white);
		}

		&.button--mark-done {
			background-color: transparent;
			box-shadow: none;

			// bright brand green with fixed dark text passes contrast in both themes
			&.is-pending {
				background-color: var(--success);
				color: hsl(215, 27.9%, 16.9%);

				&:hover,
				&:focus {
					filter: brightness(1.05);
				}
			}
		}
	}
}

// keep the title clear of the modal's fixed close button
.is-modal .heading {
	@media screen and (min-width: $tablet) and (max-width: $desktop) {
		padding-inline-end: 3.5rem;
	}
}

.is-modal .action-buttons {
	// we need same top margin for the modal close button 
	@media screen and (min-width: $tablet) {
		inset-block-start: 6.5rem;
	}
	// this is the moment when the fixed close button is outside the modal
	// => we can fill up the space again
	@media screen and (width >= calc(#{$desktop} + 84px)) {
		inset-block-start: 0;
	}
}

.checklist-summary {
	padding-inline-start: .25rem;
}

.detail-content {
	@media print {
		inline-size: 100% !important;
	}
}

.action-heading {
	text-transform: uppercase;
	color: var(--grey-700);
	font-size: .75rem;
	font-weight: 700;
	margin: .5rem 0;
	display: inline-block;
}

.scroll-to-comments-button {
	position: fixed;
	// Position above the keyboard shortcuts button (which is at bottom: calc(1rem - 4px))
	inset-block-end: calc(var(--bottom-banners-end-height, 0px) + 2.5rem);
	inset-inline-end: .75rem;
	z-index: 10;
	inline-size: 2rem;
	block-size: 2rem;
	border-radius: 100%;
	display: flex;
	align-items: center;
	justify-content: center;
	padding: 0;
	background-color: var(--site-background);
	border: 1px solid var(--grey-300);
	color: var(--grey-500);
	box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
	transition: all $transition;

	&:hover {
		background-color: var(--grey-100);
		color: var(--grey-700);
	}

	@media screen and (max-width: $tablet) {
		// Hide on mobile since keyboard shortcuts button is also hidden
		display: none;
	}
}
</style>

<style lang="scss">
// global style to override position when the modal task detail is active
.modal-content .scroll-to-comments-button {
	inset-block-end: .75rem;
	inset-inline-end: 1rem;
}

// the task card spans the full width here, so the modal's white close button sits on it instead of the scrim
@media screen and (min-width: $tablet) and (max-width: $desktop) {
	.modal-dialog:has(.task-view-container.is-modal) .modal-container > .close {
		color: var(--text);
	}
}
</style>

<style lang="scss">
// Brisa detail layout: follows the "Detalle de tarea" artboard of the Claude design.
.task-view-container {
	--bd-surface: var(--scheme-main, #fff);
	--bd-surface2: var(--scheme-main-bis, #f5eee6);
	--bd-border: var(--border, #e9dfd3);
	--bd-muted: var(--text-muted, #6b6275);
	--bd-shadow: 0 2px 8px rgba(60, 40, 90, .10);

	.task-view > .columns {
		display: flex;
		flex-wrap: wrap;
		gap: 24px;
		align-items: flex-start;
		margin: 0;
	}

	.task-view .detail-content {
		flex: 999 1 460px;
		min-width: 0;
		width: auto;
		max-width: none;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 20px;
	}

	// Cards
	.detail-card,
	.action-card {
		background: var(--bd-surface);
		border: 1px solid var(--bd-border);
		border-radius: 28px;
		box-shadow: var(--bd-shadow);
		box-sizing: border-box;
	}

	.detail-card {
		padding: 28px;
		display: flex;
		flex-direction: column;
		gap: 22px;

		> * { margin: 0 !important; }
	}

	// Title block
	.detail-card .heading {
		display: flex;
		flex-direction: column;
		gap: 10px;
		margin: 0;
		position: relative;

		.task-properties {
			flex-direction: row !important;
			align-items: center !important;
			flex-wrap: wrap;
			gap: 8px !important;
		}
		.task-id,
		.title.task-id {
			font-size: 13px;
			font-weight: 700;
			color: var(--bd-muted);
			margin: 0;
		}
		h1.title {
			font-family: var(--brisa-heading, 'Varela Round', sans-serif);
			font-weight: 400;
			font-size: 30px;
			line-height: 1.25;
			margin: 0;
			padding: 0;
		}
		.close {
			position: absolute;
			top: -6px;
			inset-inline-end: -6px;
			width: 44px;
			height: 44px;
			border: 1px solid var(--bd-border);
			border-radius: 14px;
			background: var(--bd-surface);
			display: flex;
			align-items: center;
			justify-content: center;
		}
	}

	// Properties as tiles
	.detail-card .columns.details {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
		gap: 12px;
		margin: 0;

		> .column {
			width: auto;
			max-width: none;
			flex: none;
			padding: 12px 16px;
			min-height: 76px;
			border: 1.5px solid var(--bd-border);
			border-radius: 18px;
			background: var(--bd-surface2);
			display: flex;
			flex-direction: column;
			gap: 4px;
			transition: border-color .18s ease;

			&:hover,
			&:focus-within { border-color: var(--primary); }
		}

		.detail-title {
			display: flex;
			align-items: center;
			gap: 8px;
			margin: 0;
			font-size: 12px;
			font-weight: 700;
			letter-spacing: .06em;
			text-transform: uppercase;
			color: var(--bd-muted);

			.icon, svg { width: 16px; height: 16px; font-size: 14px; }
		}

		.select select,
		.input,
		.datepicker-inline-button,
		.priority-select select {
			font-weight: 700;
			font-size: 16px;
			border: 0;
			background: transparent;
			box-shadow: none;
			padding-inline: 0;
			min-height: 0;
			height: auto;
		}
	}

	// Section labels inside the main card
	.detail-card .detail-title,
	.detail-card .task-section-title {
		font-size: 13px;
		font-weight: 700;
		letter-spacing: .06em;
		text-transform: uppercase;
		color: var(--bd-muted);
		font-family: var(--family-primary, inherit);
	}
	.detail-card .description .editor,
	.detail-card .description .tiptap__editor {
		padding: 16px 18px;
		border-radius: 18px;
		background: var(--bd-surface2);
	}

	// Comments card
	.detail-card--comments {
		padding: 24px 28px;
		gap: 16px;
		.comments-heading,
		h2 {
			font-family: var(--brisa-heading, 'Varela Round', sans-serif);
			font-weight: 400;
			font-size: 20px;
			text-transform: none;
			letter-spacing: 0;
			color: inherit;
		}
	}

	// Actions column
	.task-view .action-buttons {
		flex: 1 1 300px;
		max-width: 360px;
		min-width: 260px;
		width: auto;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 16px;

		.action-card {
			padding: 16px;
			display: flex;
			flex-direction: column;
			gap: 10px;
		}

		.action-card--primary {
			padding: 20px;
			gap: 16px;
		}

		.action-pair {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 8px;
		}

		.action-group {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 8px;
			padding: 16px 16px 18px;
			border-radius: 24px;

			.action-heading {
				grid-column: 1 / -1;
				margin: 0 0 0 4px;
				font-size: 12px;
				font-weight: 700;
				letter-spacing: .08em;
				text-transform: uppercase;
				color: var(--bd-muted);
			}
		}

		.button,
		.base-button.button {
			width: 100%;
			margin: 0;
			min-height: 44px;
			padding: 0 12px;
			justify-content: flex-start;
			gap: 8px;
			border: 1.5px solid var(--bd-border);
			border-radius: 14px !important;
			background: var(--bd-surface);
			color: var(--text);
			font-size: 14px;
			font-weight: 700;
			text-transform: none;
			letter-spacing: 0;
			box-shadow: none !important;
			white-space: nowrap;
			overflow: hidden;
			text-overflow: ellipsis;

			&:hover {
				background: var(--primary-soft, var(--bd-surface2));
				border-color: var(--primary);
				color: var(--primary);
			}
		}

		.button--mark-done,
		.button--mark-done.button {
			min-height: 52px;
			justify-content: center;
			border: 0;
			border-radius: 999px !important;
			background: var(--success, #1f7a55) !important;
			color: #fff !important;
			font-size: 16px;
			&:hover { filter: brightness(1.08); color: #fff; }
		}

		.action-pair .button { justify-content: center; }

		> .button.is-danger,
		> .button.is-outlined {
			justify-content: center;
			border-radius: 999px !important;
			background: transparent;
			color: var(--bd-muted);
			&:hover { background: var(--danger-soft, #fde4dc); border-color: var(--danger, #e8573a); color: inherit; }
		}
	}
}

// Phones: one column, actions folded under the content, comfortable edges
@media (max-width: 768px) {
	.task-view-container {
		.detail-card { padding: 20px; border-radius: 24px; gap: 16px; }
		.detail-card--comments { padding: 20px; }
		.detail-card .heading h1.title { font-size: 24px; }
		.detail-card .columns.details { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; > .column { min-height: 64px; padding: 10px 14px; } }
		.task-view .detail-content,
		.task-view .action-buttons { flex: 1 1 100%; max-width: none; min-width: 0; }
		.task-view .action-buttons .button { min-height: 48px; }
	}
}
</style>

<style lang="scss">
.task-view-container .detail-card .columns.details {
	> .tile-priority { order: 1; }
	> .tile-duedate { order: 2; }
	> .assignees { order: 3; }
	> .tile-percent { order: 4; }
}
.task-view-container .detail-card .heading .task-properties {
	justify-content: flex-start !important;
	align-items: center !important;
	align-self: flex-start;
	width: auto;
	text-align: start;
}
.task-view-container .detail-card .heading .task-properties .title.task-id,
.task-view-container .detail-card .heading .task-properties > div {
	justify-content: flex-start;
	text-align: start;
}
</style>

<style lang="scss">
.task-view-container .detail-card .columns.details > .column {
	background: var(--scheme-main-bis, #f5eee6) !important;
	.multiselect, .multiselect .input-wrapper, .multiselect input, .datepicker, .datepicker-inline-button, .button.is-small {
		background: transparent !important;
		box-shadow: none !important;
		border: 0 !important;
		padding-inline: 0 !important;
	}
	.datepicker-inline-button, .datepicker { font-weight: 700; font-size: 16px; color: var(--text-muted, #6b6275); }
	.is-danger, .remove-date { flex-shrink: 0; }
}
.task-view-container .task-view .action-buttons .action-group .button {
	padding-inline: 10px !important;
	gap: 6px;
	font-size: 13.5px;
}
</style>

<style lang="scss">
@media (max-width: 768px) {
	.task-view-container .task-view .detail-card .columns.details {
		display: grid !important;
		grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
		gap: 8px;
		> .column { width: auto !important; flex: none !important; min-width: 0; }
	}
	.task-view-container .task-view > .columns { display: flex !important; flex-direction: column; gap: 16px; }
	.task-view-container .task-view .detail-content,
	.task-view-container .task-view .action-buttons {
		flex: 1 1 auto !important;
		width: 100% !important;
		max-width: none !important;
		min-width: 0;
	}
}
</style>

<style lang="scss">
// ===== Round 2: strict match with the design =====
.task-view-container {
	// Top bar: breadcrumb row + single close button
	.task-view { position: relative; }
	.task-view > nav.subtitle {
		display: flex;
		align-items: center;
		gap: 8px;
		min-height: 44px;
		margin: 0 0 12px;
		padding-inline-end: 56px;
		font-size: 14px;
		color: var(--text-muted, #6b6275);
		font-family: var(--family-primary, inherit);

		a, .bucket-name, > span { font-size: 14px; font-weight: 700; color: var(--text-muted, #6b6275); text-decoration: none; }
		.has-text-grey-light { font-weight: 400; }
		.bucket-name {
			padding: 2px 12px;
			border-radius: 999px;
			background: var(--amber-soft, #fcefc7);
			color: var(--text, #2b2433);
			font-size: 13px;
			display: inline-flex;
			align-items: center;
			gap: 6px;
			min-height: 28px;
		}
		.change-indicator { display: none; }
	}
	.task-view .detail-card .heading { position: static; }
	.task-view .heading .close {
		position: absolute !important;
		top: 0;
		inset-inline-end: 0;
		width: 44px;
		height: 44px;
		border: 1px solid var(--border, #e9dfd3);
		border-radius: 14px;
		background: var(--scheme-main, #fff);
		display: flex;
		align-items: center;
		justify-content: center;
		z-index: 2;
	}
	// The modal's own big close button duplicates it
	.is-modal ~ .close,
	.modal-content > .close,
	.modal-container > .close { display: none; }

	// Title row with circular check
	.heading-title-row { display: flex; align-items: flex-start; gap: 16px; }
	.heading-check {
		flex-shrink: 0;
		width: 30px;
		height: 30px;
		margin-top: 4px;
		border-radius: 50%;
		border: 2px solid var(--text-muted, #6b6275);
		background: var(--scheme-main, #fff);
		display: flex;
		align-items: center;
		justify-content: center;
		color: #fff;
		transition: background-color .18s ease, border-color .18s ease;
		&:hover { border-color: var(--success, #1f7a55); }
		&.is-done { background: var(--success, #1f7a55); border-color: var(--success, #1f7a55); }
	}
	.heading-title-row h1.title { flex: 1; min-width: 0; }

	// Four tiles in a row whenever the card is wide enough
	.detail-card .columns.details { grid-template-columns: repeat(auto-fit, minmax(128px, 1fr)); }

	// Labels as chips with a dot, dashed "add" chip
	.detail-card .labels-list .tag,
	.detail-card .labels-list .tags .tag {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 4px 12px;
		border-radius: 999px;
		font-size: 13px;
		font-weight: 700;
		min-height: 28px;
		&::before { content: ''; width: 8px; height: 8px; border-radius: 50%; background: currentColor; opacity: .85; }
	}
	.detail-card .labels-list input {
		min-height: 32px;
		padding: 0 12px;
		border: 1.5px dashed var(--border, #e9dfd3) !important;
		border-radius: 999px !important;
		background: transparent !important;
		font-size: 13px;
		font-weight: 700;
	}

	// Actions fold: always open on desktop, summary only on phones
	.action-fold { display: flex; flex-direction: column; gap: 16px; }
	.action-fold__summary { display: none; list-style: none; }
	.action-fold__summary::-webkit-details-marker { display: none; }
	.action-comment { display: none !important; }
}

@media (max-width: 768px) {
	.task-view-container {
		.action-fold {
			background: var(--scheme-main, #fff);
			border: 1px solid var(--border, #e9dfd3);
			border-radius: 24px;
			box-shadow: 0 2px 8px rgba(60, 40, 90, .10);
			gap: 14px;
			padding-bottom: 4px;
			&[open] { padding-bottom: 14px; }
		}
		.action-fold__summary {
			display: flex;
			align-items: center;
			gap: 10px;
			min-height: 56px;
			padding: 0 20px;
			cursor: pointer;
			font-family: var(--brisa-heading, 'Varela Round', sans-serif);
			font-size: 18px;
			> span { flex: 1; }
		}
		.action-fold[open] .action-fold__summary svg { transform: rotate(180deg); }
		.action-fold .action-card { border: 0; box-shadow: none; padding: 0 16px; }

		// Sticky bottom bar: Completar + Comentar (+ icon-only favorite/subscription)
		.task-view .action-buttons { position: relative; }
		.task-view .action-buttons .action-card--primary {
			position: fixed;
			inset-inline: 0;
			bottom: 0;
			z-index: 30;
			flex-direction: row;
			align-items: center;
			gap: 8px;
			padding: 12px 16px calc(12px + env(safe-area-inset-bottom, 0px));
			border-radius: 0;
			border-width: 1px 0 0;
			box-shadow: 0 -4px 16px rgba(60, 40, 90, .10);
			.button--mark-done { flex: 1 1 0; min-height: 52px; font-size: 15px; width: auto; }
			.action-comment { display: inline-flex !important; flex: 1 1 0; width: auto; min-height: 52px; justify-content: center; border-radius: 999px !important; background: var(--primary) !important; color: var(--primary-invert, #fff) !important; border: 0; }
			.action-pair { display: flex; gap: 6px; }
			.action-pair .button { width: 48px; min-width: 48px; height: 48px; padding: 0 !important; justify-content: center; font-size: 0; gap: 0; border-radius: 50% !important; }
			.action-pair .button svg { font-size: 18px; }
		}
		.task-view { padding-bottom: 96px; }
	}
}
</style>

<style lang="scss">
.task-view-container .action-fold { display: block; }
.task-view-container .action-fold > .action-card { margin: 0 0 16px; }
.task-view-container .action-fold > .action-card:last-child { margin-bottom: 0; }
.task-view-container .action-buttons > .action-fold { margin: 0; }
@media (max-width: 768px) {
	.task-view-container .action-fold > .action-card { margin: 0 0 14px; }
}
</style>

<style lang="scss">
.task-view-container .task-view .action-buttons > .button.is-danger,
.task-view-container .task-view .action-buttons > .base-button.is-danger {
	width: 100%;
	min-height: 44px;
	justify-content: center;
	gap: 8px;
	border: 1.5px solid var(--border, #e9dfd3) !important;
	border-radius: 999px !important;
	background: transparent !important;
	color: var(--text-muted, #6b6275) !important;
	box-shadow: none !important;
	font-size: 14px;
	font-weight: 700;
	&:hover {
		background: var(--coral-soft, #fde4dc) !important;
		border-color: var(--danger, #e8573a) !important;
		color: var(--text, #2b2433) !important;
	}
}
.mark-done__short { display: none; }
@media (max-width: 768px) {
	.task-view .action-buttons .action-card--primary .button--mark-done {
		.mark-done__long { display: none; }
		.mark-done__short { display: inline; }
	}
}
.task-view-container .detail-card .columns.details .date-input { position: relative; display: flex; align-items: center; min-width: 0; }
.task-view-container .detail-card .columns.details .date-input .remove {
	position: absolute; inset-inline-end: -4px; inset-block-start: 50%; transform: translateY(-50%);
	inline-size: 28px; block-size: 28px; display: flex; align-items: center; justify-content: center; border-radius: 8px;
}
</style>
