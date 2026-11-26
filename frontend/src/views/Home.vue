<template>
	<div class="home-page">
		<Message
			v-if="deletionScheduledAt !== null"
			variant="danger"
			class="mbe-4"
		>
			{{
				$t('user.deletion.scheduled', {
					date: formatDisplayDate(deletionScheduledAt),
					dateSince: formatDateSince(deletionScheduledAt),
				})
			}}
			<RouterLink :to="{name: 'user.settings.deletion'}">
				{{ $t('user.deletion.scheduledCancel') }}
			</RouterLink>
		</Message>
		<HomeDashboard>
			<template #today>
				<ShowTasks
					v-if="projectList.hasProjects"
					:key="showTasksKey"
					:label-ids="labelIds"
					class="show-tasks"
					@tasksLoaded="tasksLoaded = true"
					@clearLabelFilter="handleClearLabelFilter"
				/>
				<AddTask
					class="is-max-width-desktop"
					@tasksAdded="updateTaskKey"
				/>
			</template>
		</HomeDashboard>
		<ImportHint v-if="tasksLoaded" />
		<div
			v-if="authStore.settings.frontend_settings.show_last_viewed !== false && projectHistory.length > 0"
			class="home-last-viewed has-text-start"
		>
			<h2 class="home-last-viewed__title">{{ $t('home.lastViewed') }}</h2>
			<ProjectCardGrid
				v-cy="'projectCardGrid'"
				:projects="projectHistory"
				:show-even-number-of-projects="true"
			/>
		</div>
	</div>
</template>

<script lang="ts" setup>
import {ref, computed, watch} from 'vue'
import {useRoute, useRouter} from 'vue-router'

import Message from '@/components/misc/Message.vue'
import ShowTasks from '@/views/tasks/ShowTasks.vue'
import ProjectCardGrid from '@/components/project/partials/ProjectCardGrid.vue'
import AddTask from '@/components/tasks/AddTask.vue'
import ImportHint from '@/components/home/ImportHint.vue'
import HomeDashboard from '@/components/home/HomeDashboard.vue'

import {getHistory} from '@/modules/projectHistory'
import {parseDateOrNull} from '@/helpers/parseDateOrNull'
import {parseQuickAddPrefill, QUICK_ADD_PREFILL_PARAMS} from '@/helpers/quickAddPrefill'
import {formatDateSince, formatDisplayDate} from '@/helpers/time/formatDate'

import {useProjects} from '@/composables/useProjects'
import {useAuthStore} from '@/stores/auth'
import {useBaseStore} from '@/stores/base'

const authStore = useAuthStore()
const projectList = useProjects()
const route = useRoute()
const router = useRouter()
const baseStore = useBaseStore()

watch(() => route.query, query => {
	const prefill = parseQuickAddPrefill(query)
	if (prefill === null) {
		return
	}
	baseStore.setQuickActionsActive(true, prefill)
	// Stripped so a reload doesn't open the dialog again.
	const rest = {...query}
	QUICK_ADD_PREFILL_PARAMS.forEach(param => delete rest[param])
	router.replace({name: 'home', query: rest})
}, {immediate: true})

const projectHistory = computed(() => {
	// If we don't check this, it tries to load the project background right after logging out	
	if(!authStore.authenticated) {
		return []
	}
	
	return getHistory()
		.map(l => projectList.projects[l.id])
		.filter(l => Boolean(l))
})

const tasksLoaded = ref(false)

const deletionScheduledAt = computed(() => parseDateOrNull(authStore.info?.deletion_scheduled_at))

// Extract label IDs from query parameter
const labelIds = computed(() => {
	const labelsParam = route.query.labels
	if (!labelsParam) {
		return undefined
	}
	return Array.isArray(labelsParam) ? labelsParam.filter((id): id is string => id !== null) : [labelsParam]
})

// This is to reload the tasks list after adding a new task through the global task add.
// FIXME: Should use pinia (somehow?)
const showTasksKey = ref(0)

function updateTaskKey() {
	showTasksKey.value++
}

function handleClearLabelFilter() {
	const query = {...route.query}
	delete query.labels
	router.push({
		name: route.name as string,
		query,
	})
}
</script>

<style scoped lang="scss">
.home-page {
	max-inline-size: none;
	margin-inline: 0;
	padding: 1rem 1rem 0;

	@media screen and (max-width: 768px) {
		padding: .5rem 0 0;
	}
}

.home-page :deep(.is-max-width-desktop) {
	max-inline-size: none;
}
.home-last-viewed {
	margin-block: 32px 48px;

	.home-last-viewed__title {
		margin: 0 0 16px;
		font-family: var(--brisa-heading, 'Varela Round', sans-serif);
		font-weight: 400;
		font-size: 22px;
	}

	:deep(.project-grid) {
		grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
		grid-auto-rows: 112px;
		gap: 16px;
	}
	:deep(.project-card) {
		box-sizing: border-box;
		block-size: 100%;
		padding: 18px 20px;
		border-radius: 20px;
		border: 1px solid var(--border, #e9dfd3);
		border-inline-start-width: 6px !important;
		background-color: var(--scheme-main, #fff);
		box-shadow: 0 2px 8px rgba(60, 40, 90, .08);
		align-content: space-between;
		transition: box-shadow .18s ease, transform .18s ease;

		&:hover { box-shadow: 0 8px 20px rgba(60, 40, 90, .14); transform: translateY(-1px); }
	}
	:deep(.project-card .project-title) {
		align-self: flex-end;
		font-family: var(--brisa-heading, 'Varela Round', sans-serif);
		font-size: 18px;
		line-height: 1.3;
	}

	@media screen and (max-width: 768px) {
		margin-block: 24px 32px;
		:deep(.project-grid) { grid-template-columns: repeat(2, minmax(0, 1fr)); grid-auto-rows: 96px; gap: 12px; }
	}
}
</style>
