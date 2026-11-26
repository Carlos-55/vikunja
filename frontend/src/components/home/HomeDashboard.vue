<template>
	<div class="home-dashboard">
		<header class="hd-header">
			<div class="hd-title">
				<p class="hd-date">
					{{ dateLabel }}
				</p>
				<h1 v-if="salutation">
					{{ salutation }}
				</h1>
			</div>
			<label class="hd-search">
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
				><path d="M11 4a7 7 0 100 14 7 7 0 000-14zM21 21l-4.3-4.3" /></svg>
				<span class="is-sr-only">{{ $t('home.dashboard.searchLabel') }}</span>
				<input
					type="search"
					:placeholder="$t('home.dashboard.searchPlaceholder')"
					@focus="openSearch"
					@click="openSearch"
				>
			</label>
			<button
				type="button"
				class="hd-new"
				@click="focusNewTask"
			>
				<svg
					width="18"
					height="18"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2.4"
					stroke-linecap="round"
					aria-hidden="true"
				><path d="M12 5v14M5 12h14" /></svg>
				{{ $t('home.dashboard.newTask') }}
			</button>
		</header>

		<section
			class="hd-stats"
			:aria-label="$t('home.dashboard.summary')"
		>
			<div
				v-for="s in stats"
				:key="s.key"
				class="hd-stat"
				:class="`hd-stat--${s.tone}`"
			>
				<span class="hd-stat__label">{{ s.label }}</span>
				<span class="hd-stat__value">{{ s.value }}</span>
				<span class="hd-stat__hint">{{ s.hint }}</span>
			</div>
		</section>

		<div class="hd-grid">
			<section class="hd-card hd-today">
				<slot name="today" />
			</section>

			<section
				class="hd-card hd-week"
				aria-labelledby="hd-week-title"
			>
				<h2
					id="hd-week-title"
					class="hd-card__title"
				>
					{{ $t('home.dashboard.thisWeek') }}
				</h2>
				<div class="hd-days">
					<div
						v-for="d in week"
						:key="d.key"
						class="hd-day"
						:class="{'is-today': d.isToday}"
					>
						<span class="hd-day__name">{{ d.name }}</span>
						<span class="hd-day__num">{{ d.num }}</span>
						<span
							class="hd-day__dot"
							:class="{'has-due': d.hasDue}"
						/>
					</div>
				</div>
				<ul
					v-if="upcoming.length > 0"
					class="hd-upcoming"
				>
					<li
						v-for="u in upcoming"
						:key="u.id"
					>
						<RouterLink
							:to="{name: 'task.detail', params: {id: u.id}}"
							class="hd-upcoming__item"
						>
							<span
								class="hd-upcoming__bar"
								:class="`is-${u.tone}`"
							/>
							<span class="hd-upcoming__text">
								<span class="hd-upcoming__title">{{ u.title }}</span>
								<span class="hd-upcoming__when">{{ u.when }}</span>
							</span>
						</RouterLink>
					</li>
				</ul>
				<p
					v-else
					class="hd-empty"
				>
					{{ $t('home.dashboard.nothingUpcoming') }}
				</p>
			</section>
		</div>
	</div>
</template>

<script lang="ts" setup>
import {computed} from 'vue'
import {useI18n} from 'vue-i18n'

import {useDaytimeSalutation} from '@/composables/useDaytimeSalutation'
import {useTasks} from '@/composables/useTasks'
import {useAuthStore} from '@/stores/auth'
import {useBaseStore} from '@/stores/base'
import type {TaskFilterParams} from '@/client/queries/tasks'

const {t, locale} = useI18n({useScope: 'global'})
const authStore = useAuthStore()
const baseStore = useBaseStore()
const salutation = useDaytimeSalutation()

const now = new Date()
const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
const endToday = new Date(startToday.getFullYear(), startToday.getMonth(), startToday.getDate() + 1)
const endTomorrow = new Date(startToday.getFullYear(), startToday.getMonth(), startToday.getDate() + 2)
const monday = new Date(startToday.getFullYear(), startToday.getMonth(), startToday.getDate() - ((startToday.getDay() + 6) % 7))

const enabled = () => authStore.authenticated

function params(filter: string, sort: 'due_date' | 'done_at' = 'due_date', order: 'asc' | 'desc' = 'asc'): TaskFilterParams {
	return {
		sort_by: [sort, 'id'],
		order_by: [order, 'desc'],
		filter,
		filter_include_nulls: false,
		q: '',
		expand: [],
	}
}

const dueToday = useTasks(() => ({
	params: params(`due_date >= '${startToday.toISOString()}' && due_date < '${endToday.toISOString()}'`),
}), {enabled})
const started = useTasks(() => ({
	params: params(`done = false && start_date <= '${now.toISOString()}'`),
}), {enabled})
const upcomingQuery = useTasks(() => ({
	params: params(`done = false && due_date >= '${startToday.toISOString()}'`),
}), {enabled})
const doneThisWeek = useTasks(() => ({
	params: params(`done = true && done_at >= '${monday.toISOString()}'`, 'done_at', 'desc'),
}), {enabled})

const intlLocale = computed(() => String(locale.value || 'es').replace('_', '-'))

function capitalize(s: string) {
	return s.charAt(0).toUpperCase() + s.slice(1)
}

const dateLabel = computed(() => capitalize(new Intl.DateTimeFormat(intlLocale.value, {
	weekday: 'long',
	day: 'numeric',
	month: 'long',
}).format(now)))

const stats = computed(() => {
	const today = dueToday.tasks.value
	const todayDone = today.filter(task => task.done).length
	const todayOpen = today.length - todayDone
	const tomorrowDue = upcomingQuery.tasks.value.filter(task => {
		const due = task.due_date ? new Date(task.due_date) : null
		return due !== null && due >= endToday && due < endTomorrow
	}).length
	return [
		{key: 'today', tone: 'primary', label: t('home.dashboard.stats.today'), value: todayOpen, hint: t('home.dashboard.stats.todayHint', {count: todayDone}, todayDone)},
		{key: 'started', tone: 'amber', label: t('home.dashboard.stats.started'), value: started.total.value, hint: t('home.dashboard.stats.startedHint', {count: tomorrowDue}, tomorrowDue)},
		{key: 'done', tone: 'green', label: t('home.dashboard.stats.doneWeek'), value: doneThisWeek.total.value, hint: t('home.dashboard.stats.doneWeekHint')},
	]
})

const week = computed(() => {
	const dueDays = new Set(
		upcomingQuery.tasks.value
			.filter(task => task.due_date)
			.map(task => new Date(task.due_date as string).toDateString()),
	)
	const weekday = new Intl.DateTimeFormat(intlLocale.value, {weekday: 'short'})
	return Array.from({length: 5}, (_, i) => {
		const day = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i)
		return {
			key: day.toISOString(),
			name: capitalize(weekday.format(day).replace('.', '')),
			num: day.getDate(),
			isToday: day.toDateString() === startToday.toDateString(),
			hasDue: dueDays.has(day.toDateString()),
		}
	})
})

function priorityTone(priority?: number) {
	if (!priority) return 'primary'
	if (priority >= 3) return 'coral'
	if (priority === 2) return 'amber'
	return 'teal'
}

function whenLabel(date: Date) {
	const diffDays = Math.round((new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime() - startToday.getTime()) / 86_400_000)
	const time = new Intl.DateTimeFormat(intlLocale.value, {hour: '2-digit', minute: '2-digit'}).format(date)
	const day = diffDays <= 1
		? new Intl.RelativeTimeFormat(intlLocale.value, {numeric: 'auto'}).format(diffDays, 'day')
		: new Intl.DateTimeFormat(intlLocale.value, {weekday: 'long'}).format(date)
	return `${capitalize(day)}, ${time}`
}

const upcoming = computed(() => upcomingQuery.tasks.value
	.filter(task => task.due_date && new Date(task.due_date) >= now)
	.slice(0, 3)
	.map(task => ({
		id: task.id,
		title: task.title,
		tone: priorityTone(task.priority),
		when: whenLabel(new Date(task.due_date as string)),
	})))

function openSearch(event: Event) {
	(event.target as HTMLInputElement).blur()
	baseStore.setQuickActionsActive(true)
}

function focusNewTask() {
	const field = document.querySelector<HTMLTextAreaElement>('.home-dashboard .add-task-textarea')
	field?.scrollIntoView({behavior: 'smooth', block: 'center'})
	field?.focus()
}
</script>

<style lang="scss">
.home-dashboard {
	--hd-surface: var(--scheme-main, #fff);
	--hd-surface2: var(--scheme-main-bis, #f5eee6);
	--hd-border: var(--border, #e9dfd3);
	--hd-muted: var(--text-muted, #6b6275);
	--hd-shadow: 0 2px 8px rgba(60, 40, 90, .10);

	display: flex;
	flex-direction: column;
	gap: 28px;
	max-inline-size: none;
	inline-size: 100%;
	margin-inline: 0;
	padding: 8px 0 48px;
	text-align: start;

	.hd-header {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 16px;
	}
	.hd-title { flex: 1 1 240px; min-inline-size: 240px; }
	.hd-date { margin: 0; font-size: 14px; font-weight: 700; color: var(--hd-muted); }
	.hd-title h1 {
		margin: 0;
		font-family: var(--brisa-heading, 'Varela Round', sans-serif);
		font-weight: 400;
		font-size: 36px;
		line-height: 1.2;
	}

	.hd-search {
		display: flex;
		align-items: center;
		gap: 10px;
		min-block-size: 48px;
		box-sizing: border-box;
		padding: 0 16px;
		border-radius: 999px;
		background: var(--hd-surface);
		border: 1px solid var(--hd-border);
		color: var(--hd-muted);
		min-inline-size: 240px;
		cursor: text;
		input {
			border: 0 !important;
			outline: 0;
			background: transparent !important;
			box-shadow: none !important;
			color: var(--text);
			font: inherit;
			flex: 1;
			min-inline-size: 0;
			min-block-size: 0 !important;
			padding: 0 !important;
		}
	}

	.hd-new {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		min-block-size: 48px;
		padding: 0 22px;
		border: 0;
		border-radius: 999px;
		background: var(--primary);
		color: var(--primary-invert, #fff);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
		box-shadow: 0 6px 16px rgba(60, 40, 90, .10);
		transition: filter .18s ease;
		&:hover { filter: brightness(1.08); }
	}

	.hd-stats {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 16px;
	}
	.hd-stat {
		display: flex;
		flex-direction: column;
		gap: 4px;
		padding: 20px 22px;
		border-radius: 24px;
		color: var(--text);
		&--primary { background: var(--primary-soft, #ece8fb); }
		&--amber { background: var(--amber-soft, #fcefc7); }
		&--green { background: var(--green-soft, #ddf3e7); }
	}
	.hd-stat__label { font-size: 14px; font-weight: 700; }
	.hd-stat__value {
		font-family: var(--brisa-heading, 'Varela Round', sans-serif);
		font-size: 40px;
		line-height: 1.1;
	}
	.hd-stat__hint { font-size: 14px; color: var(--hd-muted); }

	.hd-grid {
		display: grid;
		grid-template-columns: minmax(0, 1fr) clamp(360px, 32%, 480px);
		gap: 24px;
		align-items: start;

		@media screen and (max-width: 1100px) { grid-template-columns: minmax(0, 1fr); }
	}
	.hd-card {
		background: var(--hd-surface);
		border: 1px solid var(--hd-border);
		border-radius: 24px;
		padding: 24px;
		box-shadow: var(--hd-shadow);
		box-sizing: border-box;
	}
	.hd-today { min-inline-size: 0; }
	.hd-week {
		min-inline-size: 0;
		position: sticky;
		inset-block-start: 88px;
		max-block-size: calc(100vh - 112px);
		overflow-y: auto;
		@media screen and (max-width: 1100px) { position: static; max-block-size: none; }
		display: flex;
		flex-direction: column;
		gap: 16px;
	}
	.hd-card__title {
		margin: 0;
		font-family: var(--brisa-heading, 'Varela Round', sans-serif);
		font-weight: 400;
		font-size: 22px;
	}

	.hd-days { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 8px; }
	.hd-day {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 2px;
		padding: 10px 0;
		border-radius: 16px;
		background: var(--hd-surface2);
		color: var(--text);
		&.is-today { background: var(--primary); color: var(--primary-invert, #fff); }
	}
	.hd-day__name { font-size: 12px; font-weight: 700; }
	.hd-day__num { font-family: var(--brisa-heading, 'Varela Round', sans-serif); font-size: 20px; }
	.hd-day__dot { inline-size: 6px; block-size: 6px; border-radius: 50%; background: transparent; }
	.hd-day__dot.has-due { background: var(--coral, #e8573a); }
	.hd-day.is-today .hd-day__dot.has-due { background: var(--primary-invert, #fff); }

	.hd-upcoming { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
	.hd-upcoming__item {
		display: flex;
		gap: 12px;
		align-items: stretch;
		padding: 12px 14px;
		color: inherit;
		text-decoration: none;
		border-radius: 16px;
		background: var(--hd-surface2);
		transition: background-color .18s ease;
		&:hover { background: var(--primary-soft, #ece8fb); }
		&:hover .hd-upcoming__title { color: var(--primary); }
	}
	.hd-upcoming__bar {
		inline-size: 4px;
		align-self: stretch;
		min-block-size: 32px;
		border-radius: 99px;
		flex-shrink: 0;
		background: var(--primary);
		&.is-coral { background: var(--coral, #e8573a); }
		&.is-amber { background: var(--amber, #e0a100); }
		&.is-teal { background: var(--teal, #1e9e94); }
	}
	.hd-upcoming__text { display: flex; flex-direction: column; line-height: 1.35; min-inline-size: 0; }
	.hd-upcoming__title { font-weight: 700; font-size: 15px; }
	.hd-upcoming__when { font-size: 13px; color: var(--hd-muted); }
	.hd-empty { margin: 0; font-size: 14px; color: var(--hd-muted); }

	// Today list: the existing task rows, flattened to the design's rows
	.hd-today {
		.show-tasks, > div { margin: 0 !important; max-inline-size: none; }
		.title, h2.title {
			margin: 0 0 8px;
			font-family: var(--brisa-heading, 'Varela Round', sans-serif);
			font-weight: 400;
			font-size: 22px;
		}
		.card, .box {
			border: 0 !important;
			box-shadow: none !important;
			border-radius: 0 !important;
			background: transparent !important;
		}
		ul.tasks { padding: 0 !important; margin: 0; list-style: none; }
		.task.single-task, .single-task {
			border: 0 !important;
			box-shadow: none !important;
			background: transparent !important;
			min-block-size: 56px;
			padding: 8px 12px !important;
			margin: 0 !important;
			border-radius: 16px !important;
			&:hover { background: var(--hd-surface2) !important; }
		}
		.task-add, .add-task {
			margin-block-start: 16px !important;
			padding: 16px 0 0 !important;
			border-block-start: 1px solid var(--hd-border);
		}
	}
}

@media (max-width: 768px) {
	.home-dashboard {
		gap: 20px;
		.hd-title h1 { font-size: 28px; }
		.hd-search, .hd-new { flex: 1 1 100%; justify-content: center; }
		.hd-stats { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
		.hd-stat { padding: 14px 12px; border-radius: 18px; gap: 2px; }
		.hd-stat__value { font-size: 30px; }
		.hd-stat__hint { font-size: 12px; }
		.hd-card { padding: 18px; border-radius: 20px; }
	}
}
@media (max-width: 480px) {
	.home-dashboard .hd-stats { grid-template-columns: 1fr; }
}
</style>
