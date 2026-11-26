<template>
	<div class="reports-page">
		<header class="rp-header">
			<div class="rp-title">
				<p class="rp-kicker">
					{{ $t('reports.kicker') }}
				</p>
				<h1>{{ $t('reports.title') }}</h1>
			</div>
			<div
				v-if="reportsProject && reports.length"
				class="rp-filters"
				role="group"
				:aria-label="$t('reports.filterLabel')"
			>
				<button
					v-for="f in filters"
					:key="f.id"
					type="button"
					class="rp-filter"
					:class="{'is-on': filter === f.id}"
					:aria-pressed="filter === f.id"
					@click="filter = f.id"
				>
					{{ f.label }}<span class="rp-filter__count">{{ f.count }}</span>
				</button>
			</div>
		</header>

		<!-- No «Reportes» project yet -->
		<section
			v-if="!projectList.isLoading && !reportsProject"
			class="rp-empty"
		>
			<h2>{{ $t('reports.setup.title') }}</h2>
			<p>{{ $t('reports.setup.text', {name: REPORTS_PROJECT_TITLE}) }}</p>
			<button
				type="button"
				class="rp-btn rp-btn--primary"
				:disabled="createProject.isPending.value"
				@click="createReportsProject"
			>
				{{ $t('reports.setup.create', {name: REPORTS_PROJECT_TITLE}) }}
			</button>
		</section>

		<section
			v-else-if="reportsProject && reportsQuery.isSuccess.value && !reports.length"
			class="rp-empty"
		>
			<h2>{{ $t('reports.empty.title') }}</h2>
			<p>{{ $t('reports.empty.text', {name: REPORTS_PROJECT_TITLE}) }}</p>
		</section>

		<div
			v-else-if="reports.length"
			class="rp-layout"
		>
			<nav
				class="rp-groups"
				:aria-label="$t('reports.byProject')"
			>
				<p
					v-if="!groups.length"
					class="rp-muted"
				>
					{{ $t('reports.noneInFilter') }}
				</p>
				<section
					v-for="g in groups"
					:key="g.key"
					class="rp-group"
				>
					<div class="rp-group__head">
						<span
							class="rp-dot rp-dot--lg"
							:style="{background: g.color}"
						/>
						<h2>{{ g.name }}</h2>
						<span class="rp-muted">{{ g.summary }}</span>
					</div>
					<RouterLink
						v-for="r in g.items"
						:key="r.id"
						:to="{name: 'reports', query: {r: r.id}}"
						class="rp-report"
						:class="{'is-current': selected?.id === r.id}"
						:aria-current="selected?.id === r.id ? 'true' : undefined"
					>
						<span class="rp-report__top">
							<span class="rp-report__title">{{ r.title }}</span>
							<span
								v-if="!r.done"
								class="rp-new"
							>{{ $t('reports.new') }}</span>
						</span>
						<span class="rp-report__meta">
							<span>{{ r.when }}</span>
							<span>{{ $t('reports.doneOf', {done: r.progress.done, total: r.progress.total}) }}</span>
						</span>
						<span class="rp-bar"><span :style="{width: r.progress.pct + '%'}" /></span>
					</RouterLink>
				</section>
			</nav>

			<article
				v-if="selected"
				class="rp-reader"
				aria-labelledby="rp-reader-title"
			>
				<div class="rp-reader__head">
					<div class="rp-reader__title">
						<span class="rp-chip">
							<span
								class="rp-dot"
								:style="{background: selected.group.color}"
							/>{{ selected.group.name }}
						</span>
						<h2 id="rp-reader-title">
							{{ selected.title }}
						</h2>
						<p class="rp-muted">
							{{ selected.whenLong }}
						</p>
					</div>
					<div class="rp-actions">
						<RouterLink
							v-if="selectedKanban"
							:to="{name: 'project.view', params: {projectId: selectedKanban.project, viewId: selectedKanban.view}}"
							class="rp-btn"
						>
							<svg
								width="18"
								height="18"
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								stroke-width="1.9"
								stroke-linecap="round"
								stroke-linejoin="round"
								aria-hidden="true"
							><path d="M4 5h4v14H4zM10 5h4v9h-4zM16 5h4v11h-4z" /></svg>
							{{ $t('reports.openKanban') }}
						</RouterLink>
						<button
							type="button"
							class="rp-btn"
							:class="{'rp-btn--primary': !selected.done}"
							:disabled="updateTask.isPending.value"
							@click="toggleRead"
						>
							<svg
								width="18"
								height="18"
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								stroke-width="2.2"
								stroke-linecap="round"
								stroke-linejoin="round"
								aria-hidden="true"
							><path d="M5 12l5 5 9-10" /></svg>
							{{ selected.done ? $t('reports.markUnread') : $t('reports.markRead') }}
						</button>
					</div>
				</div>

				<div
					v-if="selected.parsed.summary"
					class="rp-summary"
				>
					<span class="rp-label">{{ $t('reports.summary') }}</span>
					<p
						v-for="(para, i) in selected.parsed.summary.split('\n\n')"
						:key="i"
					>
						{{ para }}
					</p>
				</div>

				<section
					class="rp-cards"
					aria-labelledby="rp-cards-title"
				>
					<div class="rp-cards__head">
						<h3 id="rp-cards-title">
							{{ $t('reports.cardsTitle') }}
						</h3>
						<div
							v-if="laneCounts.length"
							class="rp-lanecounts"
						>
							<span
								v-for="lc in laneCounts"
								:key="lc.key"
								class="rp-chip rp-chip--plain"
							>
								<span
									class="rp-dot"
									:style="{background: `var(--${lc.tone})`}"
								/>{{ lc.name }} · {{ lc.count }}
							</span>
						</div>
					</div>

					<div
						v-if="toast && toast.report === selected.id"
						class="rp-toast"
						role="status"
					>
						<svg
							width="18"
							height="18"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2.2"
							stroke-linecap="round"
							stroke-linejoin="round"
							aria-hidden="true"
						><path d="M5 12l5 5 9-10" /></svg>
						<span>{{ $t('reports.moved', {title: toast.title, from: toast.fromName, to: toast.toName}) }}</span>
						<button
							type="button"
							class="rp-btn rp-btn--small"
							:disabled="moveTask.isPending.value"
							@click="undoMove"
						>
							{{ $t('reports.undo') }}
						</button>
					</div>

					<p
						v-if="!selected.cards.length"
						class="rp-muted"
					>
						{{ $t('reports.noCards') }}
					</p>
					<ol class="rp-steps">
						<li
							v-for="(c, i) in selected.cards"
							:key="c.taskId"
							class="rp-step"
						>
							<div class="rp-step__rail">
								<span
									class="rp-num"
									:class="{'is-done': c.task?.done}"
								>{{ i + 1 }}</span>
								<span
									v-if="i < selected.cards.length - 1"
									class="rp-line"
								/>
							</div>
							<div
								class="rp-card"
								:class="{'is-done': c.task?.done, 'is-open': openMenu === c.taskId}"
							>
								<span class="rp-card__text">
									<RouterLink
										:to="{name: 'task.detail', params: {id: c.taskId}}"
										class="rp-card__title"
									>{{ c.task?.title || c.title || `#${c.taskId}` }}</RouterLink>
									<span class="rp-muted">#{{ c.task?.index || c.taskId }}<template v-if="c.note"> · {{ c.note }}</template><template v-if="cardsQuery.isSuccess.value && !c.task"> · {{ $t('reports.cardMissing') }}</template></span>
								</span>

								<div
									v-if="c.lane"
									:ref="el => setMenuRef(c.taskId, el)"
									class="rp-lane-wrap"
								>
									<button
										v-if="c.lane.canMove"
										type="button"
										class="rp-lane"
										:style="{background: `var(--${c.lane.tone}-soft)`}"
										aria-haspopup="menu"
										:aria-expanded="openMenu === c.taskId"
										:aria-label="$t('reports.laneLabel', {lane: c.lane.name, title: c.task?.title ?? ''})"
										@click="openMenu = openMenu === c.taskId ? null : c.taskId"
										@keydown.esc="openMenu = null"
									>
										<span
											class="rp-dot"
											:style="{background: `var(--${c.lane.tone})`}"
										/>
										<span>{{ c.lane.name }}</span>
										<svg
											width="16"
											height="16"
											viewBox="0 0 24 24"
											fill="none"
											stroke="currentColor"
											stroke-width="2.2"
											stroke-linecap="round"
											stroke-linejoin="round"
											aria-hidden="true"
										><path d="M6 9l6 6 6-6" /></svg>
									</button>
									<span
										v-else
										class="rp-lane rp-lane--static"
										:style="{background: `var(--${c.lane.tone}-soft)`}"
									>
										<span
											class="rp-dot"
											:style="{background: `var(--${c.lane.tone})`}"
										/>{{ c.lane.name }}
									</span>
									<div
										v-if="openMenu === c.taskId && c.lane.canMove"
										class="rp-menu"
										role="menu"
										:aria-label="$t('reports.moveTo')"
										@keydown.esc="openMenu = null"
									>
										<span class="rp-label">{{ $t('reports.moveTo') }}</span>
										<button
											v-for="o in c.lane.options"
											:key="o.id"
											type="button"
											role="menuitemradio"
											:aria-checked="o.id === c.lane.id"
											class="rp-menu__item"
											@click="moveCard(c, o.id)"
										>
											<span
												class="rp-dot"
												:style="{background: `var(--${o.tone})`}"
											/>
											<span class="rp-menu__name">{{ o.name }}</span>
											<svg
												v-if="o.id === c.lane.id"
												width="16"
												height="16"
												viewBox="0 0 24 24"
												fill="none"
												stroke="currentColor"
												stroke-width="2.4"
												stroke-linecap="round"
												stroke-linejoin="round"
												aria-hidden="true"
											><path d="M5 12l5 5 9-10" /></svg>
										</button>
									</div>
								</div>
							</div>
						</li>
					</ol>
				</section>

				<footer
					v-if="selected.parsed.meta.length"
					class="rp-footer"
				>
					<svg
						width="16"
						height="16"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="1.9"
						stroke-linecap="round"
						stroke-linejoin="round"
						aria-hidden="true"
					><path d="M6 3v12M18 9a3 3 0 100-6 3 3 0 000 6zM6 21a3 3 0 100-6 3 3 0 000 6zM18 9a9 9 0 01-9 9" /></svg>
					<span
						v-for="m in selected.parsed.meta"
						:key="m"
					>{{ m }}</span>
				</footer>
			</article>
		</div>
	</div>
</template>

<script lang="ts" setup>
import {computed, ref, watch, type ComponentPublicInstance} from 'vue'
import {useRoute, useRouter} from 'vue-router'
import {useI18n} from 'vue-i18n'
import {useQuery, useQueries} from '@tanstack/vue-query'
import {onClickOutside} from '@vueuse/core'

import {useProjects} from '@/composables/useProjects'
import {useTitle} from '@/composables/useTitle'
import {allTasksQuery, type TaskResponse} from '@/client/queries/tasks'
import {bucketsQuery} from '@/client/queries/kanban'
import {useMoveTaskMutation, useUpdateTaskMutation} from '@/client/queries/taskMutations'
import {createProjectDraft, useCreateProjectMutation, type ProjectResponse} from '@/client/queries/projects'
import {REPORTS_PROJECT_TITLE, isReportsProject, parseReport, type ParsedReport, type ReportCard} from '@/helpers/reports'

const {t, locale} = useI18n({useScope: 'global'})
useTitle(() => t('reports.title'))
const route = useRoute()
const router = useRouter()
const projectList = useProjects()

const reportsProject = computed(() =>
	(projectList.projectsArray as ProjectResponse[]).find(p => isReportsProject(p)) ?? null)

// Reports = every task of the «Reportes» project, newest first
const reportsQuery = useQuery(computed(() => ({
	...allTasksQuery({
		project: reportsProject.value?.id ?? 0,
		params: {sort_by: ['created', 'id'], order_by: ['desc', 'desc'], filter: '', filter_include_nulls: false, q: '', expand: []},
	}),
	enabled: !!reportsProject.value,
})))

type Report = TaskResponse & {parsed: ParsedReport}
const reports = computed<Report[]>(() => ((reportsQuery.data.value ?? []) as TaskResponse[])
	.map(task => ({...task, parsed: parseReport(task.description)})))

// All linked cards in one request, with their buckets across views
const cardIds = computed(() => [...new Set(reports.value.flatMap(r => r.parsed.cards.map(c => c.taskId)))].sort((a, b) => a - b))
const cardsQuery = useQuery(computed(() => ({
	...allTasksQuery({
		params: {
			filter: `id in ${cardIds.value.join(', ')}`,
			filter_include_nulls: false,
			sort_by: ['id'],
			order_by: ['asc'],
			q: '',
			expand: ['buckets'],
		},
	}),
	enabled: cardIds.value.length > 0,
})))
const taskById = computed(() => new Map(((cardsQuery.data.value ?? []) as TaskResponse[]).map(task => [task.id, task])))

const intlLocale = computed(() => String(locale.value || 'es').replace('_', '-'))
function whenShort(iso?: string) {
	if (!iso) return ''
	const d = new Date(iso)
	const today = new Date()
	const sameDay = d.toDateString() === today.toDateString()
	const time = new Intl.DateTimeFormat(intlLocale.value, {hour: '2-digit', minute: '2-digit'}).format(d)
	if (sameDay) return t('reports.todayAt', {time})
	return `${new Intl.DateTimeFormat(intlLocale.value, {day: 'numeric', month: 'short'}).format(d)}, ${time}`
}
function whenLong(iso?: string) {
	if (!iso) return ''
	return new Intl.DateTimeFormat(intlLocale.value, {day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'}).format(new Date(iso))
}

const PALETTE = ['var(--primary)', 'var(--coral)', 'var(--teal)', 'var(--amber)', 'var(--green)']
function projectColor(project: ProjectResponse | undefined, index: number) {
	const hex = project?.hex_color?.replace('#', '')
	return hex ? `#${hex}` : PALETTE[index % PALETTE.length]
}

function progressOf(r: Report) {
	const total = r.parsed.cards.length
	const done = r.parsed.cards.filter(c => taskById.value.get(c.taskId)?.done).length
	return {done, total, pct: total ? Math.round(100 * done / total) : 0}
}

// A report belongs to the project of its first card that still exists
function groupIdOf(r: Report): number {
	for (const c of r.parsed.cards) {
		const task = taskById.value.get(c.taskId)
		if (task) return task.project_id
	}
	return 0
}

const projectOrder = computed(() => {
	const ids: number[] = []
	for (const r of reports.value) {
		const id = groupIdOf(r)
		if (!ids.includes(id)) ids.push(id)
	}
	return ids
})
function groupInfo(id: number) {
	const project = (projectList.projects as Record<number, ProjectResponse>)[id]
	return {
		key: id,
		name: project?.title ?? t('reports.noProject'),
		color: projectColor(project, Math.max(0, projectOrder.value.indexOf(id))),
	}
}

type Filter = 'all' | 'unread' | 'open'
const filter = ref<Filter>('all')
const isOpen = (r: Report) => {
	const p = progressOf(r)
	return p.done < p.total
}
const filters = computed(() => [
	{id: 'all' as const, label: t('reports.filters.all'), count: reports.value.length},
	{id: 'unread' as const, label: t('reports.filters.unread'), count: reports.value.filter(r => !r.done).length},
	{id: 'open' as const, label: t('reports.filters.open'), count: reports.value.filter(isOpen).length},
])
const shown = computed(() => reports.value.filter(r =>
	filter.value === 'unread' ? !r.done : filter.value === 'open' ? isOpen(r) : true))

const groups = computed(() => projectOrder.value
	.map(id => {
		const items = shown.value.filter(r => groupIdOf(r) === id).map(r => ({
			id: r.id,
			title: r.title,
			done: r.done,
			when: whenShort(r.created),
			progress: progressOf(r),
		}))
		const pending = items.reduce((sum, r) => sum + r.progress.total - r.progress.done, 0)
		const summary = t('reports.groupSummary', {count: items.length}, items.length)
			+ (pending ? ` · ${t('reports.groupPending', {count: pending}, pending)}` : '')
		return {...groupInfo(id), summary, items}
	})
	.filter(g => g.items.length))

// Selected report: ?r=<id>, else the newest one shown
const selectedId = computed(() => {
	const fromRoute = Number(route.query.r)
	if (fromRoute && reports.value.some(r => r.id === fromRoute)) return fromRoute
	return groups.value[0]?.items[0]?.id ?? reports.value[0]?.id ?? 0
})

// Kanban view + lanes of every project the selected report touches
function kanbanViewOf(projectId: number) {
	const project = (projectList.projects as Record<number, ProjectResponse>)[projectId]
	return project?.views.find(v => v.view_kind === 'kanban') ?? null
}
const selectedReport = computed(() => reports.value.find(r => r.id === selectedId.value) ?? null)
const boardRefs = computed(() => {
	const seen = new Map<number, {project: number, view: number}>()
	for (const c of selectedReport.value?.parsed.cards ?? []) {
		const task = taskById.value.get(c.taskId)
		if (!task || seen.has(task.project_id)) continue
		const view = kanbanViewOf(task.project_id)
		if (view?.id) seen.set(task.project_id, {project: task.project_id, view: view.id})
	}
	return [...seen.values()]
})
const bucketQueries = useQueries({
	queries: computed(() => boardRefs.value.map(b => bucketsQuery(b.project, b.view))),
})
const bucketsByView = computed(() => {
	const map = new Map<number, {id: number, title: string, position: number}[]>()
	boardRefs.value.forEach((b, i) => {
		const data = bucketQueries.value[i]?.data
		if (data) map.set(b.view, data
			.filter(x => typeof x.id === 'number')
			.map(x => ({id: x.id as number, title: x.title ?? '', position: x.position ?? 0}))
			.sort((a, c) => a.position - c.position))
	})
	return map
})

type Tone = 'green' | 'teal' | 'amber' | 'primary' | 'coral'
function toneOf(title: string, id: number, view: {done_bucket_id?: number, default_bucket_id?: number}): Tone {
	if (id === view.done_bucket_id) return 'green'
	if (/reproc|bloque|error|fall/i.test(title)) return 'coral'
	if (/rev|qa|aprob|aprove|approv|duda/i.test(title)) return 'primary'
	if (id === view.default_bucket_id || /to-?do|por hacer|propuest|idea|backlog/i.test(title)) return 'teal'
	return 'amber'
}

type CardLane = {id: number, name: string, tone: Tone, canMove: boolean, project: number, view: number, options: {id: number, name: string, tone: Tone}[]}
function laneOf(task: TaskResponse | undefined): CardLane | null {
	if (!task) return null
	const view = kanbanViewOf(task.project_id)
	if (!view?.id) return null
	const current = task.buckets?.find(b => b.project_view_id === view.id)
	const lanes = bucketsByView.value.get(view.id) ?? []
	const options = lanes.map(l => ({id: l.id, name: l.title, tone: toneOf(l.title, l.id, view)}))
	const id = current?.id ?? 0
	const name = current?.title ?? lanes.find(l => l.id === id)?.title ?? ''
	if (!id && !name) return null
	return {
		id,
		name,
		tone: toneOf(name, id, view),
		canMove: view.bucket_configuration_mode === 'manual' && options.length > 1,
		project: task.project_id,
		view: view.id,
		options,
	}
}

type SelectedCard = ReportCard & {task: TaskResponse | undefined, lane: CardLane | null}
const selected = computed(() => {
	const r = selectedReport.value
	if (!r) return null
	const gid = groupIdOf(r)
	return {
		id: r.id,
		title: r.title,
		done: r.done,
		task: r,
		parsed: r.parsed,
		whenLong: whenLong(r.created),
		group: groupInfo(gid),
		cards: r.parsed.cards.map<SelectedCard>(c => {
			const task = taskById.value.get(c.taskId)
			return {...c, task, lane: laneOf(task)}
		}),
	}
})

const selectedKanban = computed(() => {
	const first = selected.value?.cards.find(c => c.lane)
	return first?.lane ? {project: first.lane.project, view: first.lane.view} : null
})

const laneCounts = computed(() => {
	const counts = new Map<string, {key: string, name: string, tone: Tone, count: number, position: number}>()
	for (const c of selected.value?.cards ?? []) {
		if (!c.lane) continue
		const key = `${c.lane.view}:${c.lane.id}`
		const entry = counts.get(key) ?? {key, name: c.lane.name, tone: c.lane.tone, count: 0, position: c.lane.options.findIndex(o => o.id === c.lane!.id)}
		entry.count++
		counts.set(key, entry)
	}
	return [...counts.values()].sort((a, b) => a.position - b.position)
})

// Lane menu
const openMenu = ref<number | null>(null)
const menuRefs = new Map<number, HTMLElement>()
function setMenuRef(id: number, el: Element | ComponentPublicInstance | null) {
	if (el instanceof HTMLElement) menuRefs.set(id, el)
	else menuRefs.delete(id)
}
const openMenuEl = computed(() => (openMenu.value === null ? null : menuRefs.get(openMenu.value) ?? null))
onClickOutside(openMenuEl, () => { openMenu.value = null })
watch(selectedId, () => { openMenu.value = null })

const moveTask = useMoveTaskMutation()
type Toast = {report: number, card: SelectedCard, title: string, from: number, fromName: string, toName: string}
const toast = ref<Toast | null>(null)

async function moveTo(card: SelectedCard, bucket: number) {
	const lane = card.lane
	if (!card.task || !lane) return
	await moveTask.mutateAsync({project: lane.project, view: lane.view, bucket, task: card.task})
	await cardsQuery.refetch()
}

async function moveCard(card: SelectedCard, bucket: number) {
	openMenu.value = null
	const lane = card.lane
	if (!lane || bucket === lane.id || !selected.value) return
	const report = selected.value.id
	const fromName = lane.name
	const toName = lane.options.find(o => o.id === bucket)?.name ?? ''
	await moveTo(card, bucket)
	toast.value = {report, card, title: card.task?.title ?? card.title, from: lane.id, fromName, toName}
}

async function undoMove() {
	const tt = toast.value
	if (!tt) return
	const fresh = selected.value?.cards.find(c => c.taskId === tt.card.taskId) ?? tt.card
	await moveTo(fresh, tt.from)
	toast.value = null
}

// Read = the report task is done
const updateTask = useUpdateTaskMutation()
async function toggleRead() {
	const s = selected.value
	if (!s) return
	await updateTask.mutateAsync({...s.task, done: !s.done})
	await reportsQuery.refetch()
}

const createProject = useCreateProjectMutation()
async function createReportsProject() {
	await createProject.mutateAsync(createProjectDraft({title: REPORTS_PROJECT_TITLE, description: t('reports.setup.projectDescription')}))
	router.replace({name: 'reports'})
}
</script>

<style lang="scss" scoped>
.reports-page {
	--rp-surface: var(--scheme-main, #fff);
	--rp-surface2: var(--scheme-main-bis, #f5eee6);
	--rp-border: var(--border, #e9dfd3);
	--rp-muted: var(--text-muted, #6b6275);
	--rp-shadow: var(--shadow-sm, 0 2px 8px rgba(60, 40, 90, .10));

	display: flex;
	flex-direction: column;
	gap: 24px;
	padding: 8px 0 48px;
	color: var(--text);
	text-align: start;
}

h1, h2, h3 {
	font-family: var(--brisa-heading, 'Varela Round', sans-serif);
	font-weight: 400;
	margin: 0;
	color: var(--text);
}

.rp-muted { color: var(--rp-muted); font-size: 13px; }
.rp-label {
	font-size: 12px;
	font-weight: 700;
	letter-spacing: .06em;
	text-transform: uppercase;
	color: var(--rp-muted);
}
.rp-dot {
	inline-size: 8px;
	block-size: 8px;
	border-radius: 50%;
	flex-shrink: 0;
	&--lg { inline-size: 10px; block-size: 10px; }
}

.rp-header {
	display: flex;
	flex-wrap: wrap;
	align-items: flex-end;
	gap: 16px;
	.rp-title { flex-grow: 1; min-inline-size: 240px; }
	.rp-kicker { margin: 0; font-size: 14px; font-weight: 700; color: var(--rp-muted); }
	h1 { font-size: 36px; line-height: 1.2; }
}

.rp-filters { display: flex; flex-wrap: wrap; gap: 8px; }
.rp-filter {
	display: flex;
	align-items: center;
	gap: 8px;
	min-block-size: 44px;
	padding: 0 16px;
	border-radius: 999px;
	border: 1.5px solid var(--rp-border);
	background: var(--rp-surface);
	color: var(--text);
	font: inherit;
	font-size: 15px;
	font-weight: 700;
	cursor: pointer;
	&__count {
		font-size: 13px;
		padding: 0 8px;
		border-radius: 999px;
		background: var(--rp-surface2);
		color: var(--rp-muted);
	}
	&.is-on {
		border-color: transparent;
		background: var(--primary);
		color: var(--primary-invert, #fff);
		.rp-filter__count { background: rgba(255, 255, 255, .22); color: inherit; }
	}
}

.rp-btn {
	display: inline-flex;
	align-items: center;
	gap: 8px;
	min-block-size: 44px;
	padding: 0 18px;
	border: 1.5px solid var(--rp-border);
	border-radius: 999px;
	background: var(--rp-surface);
	color: var(--text);
	font: inherit;
	font-weight: 700;
	cursor: pointer;
	text-decoration: none;
	transition: filter .18s ease;
	&:hover { filter: brightness(1.05); color: var(--text); }
	&:disabled { opacity: .6; cursor: progress; }
	&--primary {
		border-color: transparent;
		background: var(--primary);
		color: var(--primary-invert, #fff);
		box-shadow: 0 6px 16px rgba(60, 40, 90, .18);
		&:hover { color: var(--primary-invert, #fff); }
	}
	&--small { min-block-size: 40px; padding: 0 16px; border: 0; }
}

.rp-empty {
	max-inline-size: 640px;
	padding: 28px;
	border-radius: 24px;
	border: 1px solid var(--rp-border);
	background: var(--rp-surface);
	box-shadow: var(--rp-shadow);
	display: flex;
	flex-direction: column;
	align-items: flex-start;
	gap: 12px;
	h2 { font-size: 22px; }
	p { margin: 0; color: var(--rp-muted); }
}

.rp-layout {
	display: flex;
	flex-wrap: wrap;
	gap: 24px;
	align-items: flex-start;
}

.rp-groups {
	flex: 1 1 300px;
	max-inline-size: 400px;
	min-inline-size: 0;
	display: flex;
	flex-direction: column;
	gap: 20px;
}
.rp-group {
	display: flex;
	flex-direction: column;
	gap: 10px;
	&__head {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 0 4px;
		h2 {
			flex-grow: 1;
			font-family: inherit;
			font-size: 13px;
			font-weight: 700;
			letter-spacing: .06em;
			text-transform: uppercase;
			color: var(--rp-muted);
		}
	}
}
.rp-report {
	display: flex;
	flex-direction: column;
	gap: 8px;
	padding: 14px 16px;
	border-radius: 20px;
	border: 1.5px solid var(--rp-border);
	background: var(--rp-surface);
	color: var(--text);
	text-decoration: none;
	transition: border-color .18s ease, box-shadow .18s ease;
	&:hover { border-color: var(--primary); color: var(--text); }
	&.is-current {
		border: 2px solid var(--primary);
		box-shadow: var(--shadow-md, 0 6px 16px rgba(60, 40, 90, .12));
	}
	&__top { display: flex; align-items: flex-start; gap: 8px; }
	&__title { flex-grow: 1; font-weight: 700; font-size: 16px; line-height: 1.35; }
	&__meta { display: flex; justify-content: space-between; gap: 10px; font-size: 13px; color: var(--rp-muted); }
}
.rp-new {
	padding: 2px 10px;
	border-radius: 999px;
	background: var(--primary);
	color: var(--primary-invert, #fff);
	font-size: 12px;
	font-weight: 700;
	white-space: nowrap;
}
.rp-bar {
	display: block;
	block-size: 6px;
	border-radius: 99px;
	background: var(--rp-surface2);
	overflow: hidden;
	span { display: block; block-size: 100%; border-radius: 99px; background: var(--green); transition: width .3s ease; }
}

.rp-reader {
	flex: 999 1 520px;
	min-inline-size: 0;
	box-sizing: border-box;
	padding: 28px;
	border-radius: 24px;
	border: 1px solid var(--rp-border);
	background: var(--rp-surface);
	box-shadow: var(--rp-shadow);
	display: flex;
	flex-direction: column;
	gap: 22px;
	&__head { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 16px; }
	&__title {
		flex-grow: 1;
		min-inline-size: 240px;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 6px;
		h2 { font-size: 28px; line-height: 1.25; }
		p { margin: 0; font-size: 14px; }
	}
}
.rp-actions { display: flex; flex-wrap: wrap; gap: 8px; }

.rp-chip {
	display: inline-flex;
	align-items: center;
	gap: 6px;
	padding: 4px 12px;
	border-radius: 999px;
	font-size: 13px;
	font-weight: 700;
	background: var(--primary-soft);
	color: var(--text);
	&--plain { background: var(--rp-surface2); font-weight: 600; }
}

.rp-summary {
	padding: 16px 18px;
	border-radius: 18px;
	background: var(--primary-soft);
	display: flex;
	flex-direction: column;
	gap: 4px;
	.rp-label { color: var(--text); }
	p { margin: 0; }
}

.rp-cards__head {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	justify-content: space-between;
	gap: 10px 16px;
	margin-block-end: 12px;
	h3 { font-size: 20px; }
}
.rp-lanecounts { display: flex; flex-wrap: wrap; gap: 6px; }

.rp-toast {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 8px 12px;
	margin-block-end: 14px;
	padding: 8px 10px 8px 16px;
	border-radius: 16px;
	background: var(--green-soft);
	color: var(--text);
	span { flex-grow: 1; font-size: 15px; }
}

.rp-steps { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; }
.rp-step { display: flex; gap: 14px; margin: 0; }
.rp-step__rail {
	display: flex;
	flex-direction: column;
	align-items: center;
	flex-shrink: 0;
	inline-size: 32px;
}
.rp-num {
	display: flex;
	align-items: center;
	justify-content: center;
	box-sizing: border-box;
	inline-size: 32px;
	block-size: 32px;
	margin-block-start: 14px;
	border-radius: 50%;
	border: 1.5px solid var(--rp-border);
	background: var(--rp-surface2);
	font-weight: 700;
	font-size: 14px;
	flex-shrink: 0;
	&.is-done { border-color: transparent; background: var(--green); color: var(--rp-surface); }
}
.rp-line { inline-size: 2px; flex-grow: 1; border-radius: 2px; background: var(--rp-border); }

.rp-card {
	flex-grow: 1;
	min-inline-size: 0;
	margin-block-end: 12px;
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 10px 14px;
	min-block-size: 60px;
	box-sizing: border-box;
	padding: 10px 12px 10px 16px;
	border: 1.5px solid var(--rp-border);
	border-radius: 18px;
	background: var(--rp-surface);
	transition: border-color .18s ease;
	&:hover { border-color: var(--primary); }
	&.is-done { background: var(--rp-surface2); }
	&.is-open { position: relative; z-index: 4; }
	&__text { flex: 1 1 220px; min-inline-size: 0; display: flex; flex-direction: column; line-height: 1.35; }
	&__title {
		font-weight: 700;
		color: var(--text);
		text-decoration: none;
		&:hover { color: var(--primary); text-decoration: underline; }
	}
}

.rp-lane-wrap { position: relative; flex-shrink: 0; }
.rp-lane {
	display: inline-flex;
	align-items: center;
	gap: 8px;
	min-block-size: 44px;
	padding: 0 12px 0 14px;
	border: 0;
	border-radius: 999px;
	color: var(--text);
	font: inherit;
	font-size: 14px;
	font-weight: 700;
	cursor: pointer;
	transition: box-shadow .18s ease;
	&:hover { box-shadow: 0 0 0 2px var(--primary); }
	&--static { cursor: default; padding: 0 14px; &:hover { box-shadow: none; } }
}
.rp-menu {
	position: absolute;
	inset-inline-end: 0;
	inset-block-start: calc(100% + 6px);
	z-index: 5;
	min-inline-size: 220px;
	box-sizing: border-box;
	padding: 6px;
	border-radius: 16px;
	border: 1px solid var(--rp-border);
	background: var(--rp-surface);
	box-shadow: var(--shadow-lg, 0 12px 28px rgba(60, 40, 90, .14));
	display: flex;
	flex-direction: column;
	.rp-label { padding: 6px 12px 4px; }
	&__item {
		display: flex;
		align-items: center;
		gap: 10px;
		min-block-size: 44px;
		padding: 0 12px;
		border: 0;
		border-radius: 12px;
		background: transparent;
		color: var(--text);
		font: inherit;
		font-size: 15px;
		font-weight: 600;
		text-align: start;
		cursor: pointer;
		&:hover, &:focus-visible { background: var(--rp-surface2); }
		svg { color: var(--primary); }
	}
	&__name { flex-grow: 1; }
}

.rp-footer {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 8px 16px;
	padding-block-start: 16px;
	border-block-start: 1px solid var(--rp-border);
	font-size: 13px;
	color: var(--rp-muted);
}

button:focus-visible, a:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }

@media (prefers-reduced-motion: reduce) {
	* { transition: none !important; }
}
</style>
