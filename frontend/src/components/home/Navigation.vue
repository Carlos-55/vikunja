<template>
	<aside
		:class="{'is-active': baseStore.menuActive, 'is-resizing': isResizing}"
		class="menu-container"
		:style="{'--sidebar-width': sidebarWidthStyle}"
	>
		<nav
			class="menu top-menu"
			:aria-label="$t('navigation.main')"
		>
			<RouterLink
				:to="{name: 'home'}"
				class="sidebar-brand"
				:aria-label="$t('navigation.home')"
			>
				<span
					class="sidebar-brand__mark"
					aria-hidden="true"
				>
					<svg
						width="22"
						height="22"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2.2"
						stroke-linecap="round"
						stroke-linejoin="round"
					><path d="M5 12l5 5 9-10" /></svg>
				</span>
				<span class="sidebar-brand__name">{{ brandName }}</span>
			</RouterLink>
			<RouterLink
				:to="{name: 'home'}"
				class="logo"
				:aria-label="$t('navigation.home')"
			>
				<Logo
					width="164"
					height="48"
				/>
			</RouterLink>
			<menu class="menu-list other-menu-items">
				<li>
					<RouterLink
						v-shortcut="SHORTCUTS.navigation.overview"
						:to="{ name: 'home'}"
					>
						<svg class="menu-item-svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10" /></svg>
						<span class="menu-item-label">{{ $t('navigation.overview') }}</span>
					</RouterLink>
				</li>
				<li>
					<RouterLink
						:to="todayRoute"
						active-class=""
						exact-active-class=""
						:class="{'is-active': isTodayView}"
					>
						<svg class="menu-item-svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 7a5 5 0 100 10 5 5 0 000-10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4" /></svg>
						<span class="menu-item-label">{{ $t('navigation.today') }}</span>
						<span
							v-if="todayCount > 0"
							class="menu-item-count"
						>{{ todayCount }}</span>
					</RouterLink>
				</li>
				<li>
					<RouterLink
						v-shortcut="SHORTCUTS.navigation.upcoming"
						:to="{ name: 'tasks.range'}"
						active-class=""
						exact-active-class=""
						:class="{'is-active': isUpcomingView}"
					>
						<svg class="menu-item-svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l3 2" /></svg>
						<span class="menu-item-label">{{ $t('navigation.upcoming') }}</span>
						<span
							v-if="upcomingCount > 0"
							class="menu-item-count"
						>{{ upcomingCount }}</span>
					</RouterLink>
				</li>
				<li v-if="reportsProject">
					<RouterLink :to="{name: 'reports'}">
						<svg class="menu-item-svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6" /></svg>
						<span class="menu-item-label">{{ $t('navigation.reports') }}</span>
						<span
							v-if="unreadReports > 0"
							class="menu-item-count"
						>{{ unreadReports }}</span>
					</RouterLink>
				</li>
			</menu>
			<!-- Keyboard shortcuts for the pages that moved to the user menu -->
			<div
				class="nav-shortcuts"
				hidden
			>
				<RouterLink
					v-shortcut="SHORTCUTS.navigation.projects"
					:to="{ name: 'projects.index'}"
					tabindex="-1"
				/>
				<RouterLink
					v-shortcut="SHORTCUTS.navigation.labels"
					:to="{ name: 'labels.index'}"
					tabindex="-1"
				/>
				<RouterLink
					v-shortcut="SHORTCUTS.navigation.teams"
					:to="{ name: 'teams.index'}"
					tabindex="-1"
				/>
			</div>
		</nav>

		<Loading
			v-if="projectList.isLoading"
			variant="small"
		/>
		<template v-else>
			<div class="sidebar-section">
				<span class="sidebar-section__title">{{ $t('navigation.sectionProjects') }}</span>
				<RouterLink
					:to="{name: 'project.create'}"
					class="sidebar-section__add"
					:aria-label="$t('navigation.newProject')"
				>
					<svg
						width="18"
						height="18"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						stroke-linecap="round"
						aria-hidden="true"
					><path d="M12 5v14M5 12h14" /></svg>
				</RouterLink>
			</div>
			<nav
				class="menu"
				:aria-label="$t('project.projects')"
			>
				<ProjectsNavigation
					:model-value="projects"
					:can-edit-order="true"
					:can-collapse="true"
				/>
			</nav>
			<nav
				v-if="savedFilterProjects.length"
				class="menu"
				:aria-label="$t('navigation.savedFilters')"
			>
				<ProjectsNavigation
					:model-value="savedFilterProjects"
					:can-edit-order="false"
					:can-collapse="false"
				/>
			</nav>
		</template>

		<div
			v-if="authStore.authenticated"
			class="sidebar-user mbs-auto"
		>
			<span
				class="sidebar-user__avatar"
				aria-hidden="true"
			>{{ userInitial }}</span>
			<span class="sidebar-user__text">
				<strong>{{ authStore.userDisplayName }}</strong>
				<small>{{ $t('navigation.personalAccount') }}</small>
			</span>
			<button
				type="button"
				class="sidebar-user__theme"
				:aria-label="$t('navigation.changeTheme')"
				@click="toggleTheme"
			>
				<svg
					width="18"
					height="18"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="1.8"
					stroke-linecap="round"
					stroke-linejoin="round"
					aria-hidden="true"
				><path d="M20 14A8 8 0 0110 4a8 8 0 1010 10z" /></svg>
			</button>
		</div>

		<div
			v-if="!isMobile"
			class="resize-handle"
			@mousedown="startResize"
			@touchstart="startResize"
		/>
	</aside>
</template>

<script setup lang="ts">
import {computed} from 'vue'
import {useRoute} from 'vue-router'

import {SHORTCUTS} from '@/constants/shortcuts'
import Logo from '@/components/home/Logo.vue'
import Loading from '@/components/misc/Loading.vue'

import {useBaseStore} from '@/stores/base'
import {useAuthStore} from '@/stores/auth'
import {useProjects} from '@/composables/useProjects'
import ProjectsNavigation from '@/components/home/ProjectsNavigation.vue'
import {useSidebarResize} from '@/composables/useSidebarResize'
import {useCurrentProject} from '@/composables/useCurrentProject'
import {useTasks} from '@/composables/useTasks'
import {useColorScheme} from '@/composables/useColorScheme'
import {useUpdateFrontendSettingsMutation} from '@/client/queries/account'
import {isReportsProject} from '@/helpers/reports'

const baseStore = useBaseStore()
const authStore = useAuthStore()
const userInitial = computed(() => (authStore.userDisplayName ?? '?').trim().charAt(0).toUpperCase())
const projectList = useProjects()


const {sidebarWidthStyle, isResizing, startResize, isMobile} = useSidebarResize()

// The «Reportes» project is reached through its own page, not the project list
const projects = computed(() => projectList.notArchivedRootProjects.filter(p => !isReportsProject(p)))
const reportsProject = computed(() => projectList.notArchivedRootProjects.find(p => isReportsProject(p)) ?? null)
const savedFilterProjects = computed(() => projectList.savedFilterProjects)

// Brand: the selected project's name, else the default one
const DEFAULT_BRAND = 'Sabia'
const {currentProject} = useCurrentProject()
const route = useRoute()
const brandName = computed(() => {
	const inProject = String(route.name ?? '').startsWith('project.') || String(route.name ?? '').startsWith('task.')
	return (inProject && currentProject.value?.title) ? currentProject.value.title : DEFAULT_BRAND
})

// Hoy / Próximas with open-task counters
const todayRoute = {name: 'tasks.range', query: {from: 'now/d', to: 'now/d+1d', showOverdue: 'true'}}
const isTodayView = computed(() => route.name === 'tasks.range' && route.query.to === 'now/d+1d')
const isUpcomingView = computed(() => route.name === 'tasks.range' && !isTodayView.value)
const startOfToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d }
const daysFrom = (base: Date, n: number) => new Date(base.getFullYear(), base.getMonth(), base.getDate() + n)
const countParams = (filter: string) => ({params: {sort_by: ['id'], order_by: ['desc'], filter, filter_include_nulls: false, q: '', expand: []}})
const countsEnabled = () => authStore.authenticated && !authStore.isLinkShareAuth
const todayQuery = useTasks(() => countParams(`done = false && due_date < '${daysFrom(startOfToday(), 1).toISOString()}'`), {enabled: countsEnabled})
const upcomingQuery = useTasks(() => countParams(`done = false && due_date >= '${startOfToday().toISOString()}' && due_date < '${daysFrom(startOfToday(), 7).toISOString()}'`), {enabled: countsEnabled})
const todayCount = computed(() => todayQuery.total.value)
const upcomingCount = computed(() => upcomingQuery.total.value)
const unreadReportsQuery = useTasks(() => ({project: reportsProject.value?.id ?? 0, ...countParams('done = false')}), {enabled: () => countsEnabled() && !!reportsProject.value})
const unreadReports = computed(() => unreadReportsQuery.total.value)

// Theme toggle (light <-> dark), saved in the user's settings
const {isDark} = useColorScheme()
const updateFrontendSettings = useUpdateFrontendSettingsMutation()
function toggleTheme() {
	const session = authStore.session
	if (!session || authStore.isLinkShareAuth) return
	updateFrontendSettings.mutate({id: session.id, type: session.type, frontendSettings: {color_schema: isDark.value ? 'light' : 'dark'}})
}
</script>

<style lang="scss" scoped>
.logo {
	display: block;

	padding-inline-start: 1rem;
	margin-inline-end: 1rem;
	margin-block-end: 1rem;

	@media screen and (min-width: $tablet) {
		display: none;
	}
}

.menu-container {
	--sidebar-width: #{$navbar-width};

	display: flex;
	flex-direction: column;
	background: var(--site-background);
	color: $vikunja-nav-color;
	padding: 1rem 0;
	transition: transform $transition-duration ease-in;
	position: fixed;
	inset-block-start: $navbar-height;
	inset-block-end: 0;
	inset-inline-start: 0;
	transform: translateX(-100%);
	inline-size: var(--sidebar-width);
	overflow-y: auto;

	[dir="rtl"] & {
		transform: translateX(100%);
	}

	@media screen and (max-width: $tablet) {
		inset-block-start: 0;
		inline-size: 70vw;
		z-index: 20;
	}

	&.is-active {
		transform: translateX(0);
		transition: transform $transition-duration ease-out;
	}

	&.is-resizing {
		transition: none;
	}
}

.resize-handle {
	position: absolute;
	inset-block-start: 0;
	inset-block-end: 0;
	inset-inline-end: 0;
	inline-size: 4px;
	cursor: ew-resize;
	background: transparent;
	transition: background-color $transition-duration ease;
	touch-action: none;

	&:hover,
	&:active {
		background-color: var(--primary);
	}
}

.top-menu .menu-list {
	li {
		font-weight: 600;
		font-family: $vikunja-font;
	}

	.list-menu-link,
	li > a {
		padding-inline-start: 2rem;
		display: inline-block;

		.icon {
			padding-block-end: .25rem;
		}
	}
}

.menu + .menu {
	padding-block-start: math.div($navbar-padding, 2);
}
</style>

<style lang="scss">
// Drawer: follows the "Barra lateral" artboard of the Claude design.
.menu-container {
	background: var(--scheme-main, #fff);
	border-inline-end: 1px solid var(--border, #e9dfd3);
	padding: 24px 16px !important;
	gap: 12px;

	.sidebar-brand {
		display: none;
		align-items: center;
		gap: 12px;
		padding: 0 8px;
		margin-block-end: 20px;
		text-decoration: none;
		color: var(--text, #2b2433);

		@media screen and (min-width: 769px) { display: flex; }
	}
	.sidebar-brand__mark {
		inline-size: 40px;
		block-size: 40px;
		border-radius: 14px;
		background: var(--primary);
		color: var(--primary-invert, #fff);
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
	}
	.sidebar-brand__name {
		font-family: var(--brisa-heading, 'Varela Round', sans-serif);
		font-size: 22px;
		line-height: 1;
	}

	.top-menu .menu-list { gap: 4px; display: flex; flex-direction: column; }
	.menu-list li > a,
	.menu-list .list-menu-link,
	.menu-list .navigation-link {
		display: flex;
		align-items: center;
		gap: 12px;
		min-block-size: 44px;
		padding: 0 12px !important;
		border-radius: 14px !important;
		font-size: 15px;
		font-weight: 600;
		color: var(--text, #2b2433);
	}
	.menu-item-icon, .menu-item-icon svg { inline-size: 20px; block-size: 20px; font-size: 18px; }
	.menu-list a.router-link-exact-active,
	.menu-list a.is-active {
		background: var(--primary-soft, #ece8fb) !important;
		color: var(--primary) !important;
		font-weight: 700;
	}

	.sidebar-section {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 0 12px;
		margin-block-start: 12px;
	}
	.sidebar-section__title {
		font-size: 13px;
		font-weight: 700;
		letter-spacing: .06em;
		text-transform: uppercase;
		color: var(--text-muted, #6b6275);
	}
	.sidebar-section__add {
		inline-size: 44px;
		block-size: 44px;
		margin: -10px -10px -10px 0;
		border-radius: 12px;
		color: var(--text-muted, #6b6275);
		display: flex;
		align-items: center;
		justify-content: center;
		&:hover { background: var(--scheme-main-bis, #f5eee6); color: var(--primary); }
	}

	.sidebar-user {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 12px;
		border-radius: 18px;
		background: var(--scheme-main-bis, #f5eee6);
	}
	.sidebar-user__avatar {
		inline-size: 40px;
		block-size: 40px;
		border-radius: 50%;
		background: var(--coral-soft, #fde4dc);
		color: var(--text, #2b2433);
		display: flex;
		align-items: center;
		justify-content: center;
		font-weight: 700;
		flex-shrink: 0;
	}
	.sidebar-user__text {
		flex: 1;
		min-inline-size: 0;
		display: flex;
		flex-direction: column;
		line-height: 1.3;
		strong { font-size: 15px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
		small { font-size: 13px; color: var(--text-muted, #6b6275); }
	}
	.sidebar-user__theme {
		inline-size: 44px;
		block-size: 44px;
		border-radius: 14px;
		background: var(--scheme-main, #fff);
		color: var(--text, #2b2433);
		box-shadow: 0 1px 2px rgba(60, 40, 90, .10);
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
	}
}
// Drawer project/favorite/filter rows: align with the top items (dot at 12px, text 12px after it)
.menu-container {
	.menu { margin: 0; }
	.menu + .menu { padding-block-start: 0; }
	.menu-list li > div {
		block-size: auto;
		min-block-size: 44px;
		border-radius: 14px;
		&:hover { background: var(--scheme-main-bis, #f5eee6); }
	}
	.menu-list .collapse-project-button-placeholder { display: none; }
	.menu-list .collapse-project-button {
		padding: 0 0 0 6px !important;
		flex-shrink: 0;
		svg { inline-size: 14px; }
	}
	.menu-list .color-bubble-wrapper {
		inline-size: 20px;
		margin: 0;
		justify-content: center;
	}
	.menu-list .color-bubble { margin: 0 !important; }
	.menu-list .project-menu-title {
		min-inline-size: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.menu-list .favorite,
	.menu-list .menu-list-dropdown-trigger { flex-shrink: 0; padding-inline: 6px; }
}
// Design-exact details: counters, icons, hidden stars, theme button
.menu-container {
	.menu-item-svg { flex-shrink: 0; color: currentColor; }
	.menu-item-label { flex: 1; min-inline-size: 0; }
	.menu-item-count { font-size: 13px; font-weight: 600; color: var(--text-muted, #6b6275); }
	.other-menu-items li > a { inline-size: 100%; }
	.menu-list .favorite,
	.menu-list .favorite.is-favorite { opacity: 0; }
	.menu-list li > div:hover > .favorite,
	.menu-list .favorite:focus-visible { opacity: 1; }
	.nav-shortcuts { display: none; }
	button.sidebar-user__theme { border: 0; cursor: pointer; padding: 0; font: inherit; }
}
// v5 layout fixes (measured with Playwright): one grid for every row of the drawer
// row = 44px, radius 14px, padding 0 12px, icon/dot column 20px, gap 12px, count right-aligned
.menu-container.menu-container {
	.top-menu .menu-list.other-menu-items li > a {
		display: flex !important;
		align-items: center;
		gap: 12px;
		inline-size: 100%;
		min-block-size: 44px;
		padding: 0 12px !important;
		line-height: 1.2;
	}
	.menu-item-svg { display: block; inline-size: 20px; block-size: 20px; }
	.menu-item-count {
		margin-inline-start: auto;
		min-inline-size: 24px;
		text-align: end;
		font-variant-numeric: tabular-nums;
	}

	// project rows: link spans the full row, star + menu float over its right edge
	.navigation-item {
		position: relative;
		inline-size: 100%;
		> .list-menu-link {
			inline-size: 100%;
			padding: 0 12px !important;
			gap: 12px;
		}
		> .favorite,
		> .menu-list-dropdown {
			position: absolute;
			inset-block: 0;
			display: flex;
			align-items: center;
		}
		> .favorite { inset-inline-end: 36px; }
		> .menu-list-dropdown { inset-inline-end: 4px; }
		&:hover > .list-menu-link { padding-inline-end: 76px !important; }
	}
	// every project gets a dot, like the design; uncoloured ones use a neutral tone
	.color-bubble-wrapper:not(:has(.color-bubble)):not(:has(.saved-filter-icon))::before {
		content: '';
		inline-size: 12px;
		block-size: 12px;
		border-radius: 50%;
		background: var(--grey-300, #d8cbbb);
	}
	.color-bubble-wrapper .color-bubble { inline-size: 12px; block-size: 12px; flex-basis: 12px; }
	.saved-filter-icon { color: var(--text-muted, #6b6275) !important; }
	.saved-filter-icon svg { inline-size: 16px; block-size: 16px; }
	.list-menu-link.router-link-exact-active .project-menu-title { font-weight: 700; }

	.sidebar-user { margin-block-start: auto; flex-shrink: 0; }
}
// hover: the drag handle replaces the dot (same 20px slot), never both
.menu-container.menu-container .navigation-item:hover .color-bubble-wrapper::before,
.menu-container.menu-container .navigation-item:focus-within .color-bubble-wrapper:has(.drag-handle)::before { opacity: 0; }
.menu-container.menu-container .color-bubble-wrapper::before { transition: opacity .15s ease; }
.menu-container.menu-container .color-bubble-wrapper .drag-handle {
	inset: 0; inline-size: 20px !important; display: flex; align-items: center; justify-content: center;
	color: var(--text-muted, #6b6275);
	svg { inline-size: 14px; block-size: 14px; }
}
</style>
