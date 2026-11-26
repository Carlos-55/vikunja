<template>
	<header
		v-if="project && project.id > 0"
		class="project-view-header"
	>
		<span
			class="project-view-header__icon"
			:style="{'--project-color': projectColor}"
			aria-hidden="true"
		><span class="project-view-header__dot" /></span>
		<div class="project-view-header__text">
			<h1 class="project-view-header__title">
				{{ getProjectTitle(project) }}
			</h1>
			<p
				v-if="subtitle"
				class="project-view-header__subtitle"
			>
				{{ subtitle }}
			</p>
		</div>
	</header>
</template>

<script setup lang="ts">
// Brisa: page header shared by the List and Kanban views (design «Lista» / «Tablero Kanban»)
import {computed} from 'vue'
import type {ProjectResponse} from '@/client/queries/projects'
import {getProjectTitle} from '@/helpers/getProjectTitle'
import {getHexColor} from '@/helpers/task'

const props = defineProps<{
	project?: ProjectResponse | null
	subtitle?: string
}>()

const projectColor = computed(() => getHexColor(props.project?.hex_color ?? '') || 'var(--primary)')
</script>

<style lang="scss" scoped>
.project-view-header {
	display: flex;
	align-items: center;
	gap: 14px;
}
.project-view-header__icon {
	inline-size: 52px;
	block-size: 52px;
	border-radius: 18px;
	flex-shrink: 0;
	display: flex;
	align-items: center;
	justify-content: center;
	background: color-mix(in srgb, var(--project-color) 16%, var(--scheme-main, #fff));
}
.project-view-header__dot {
	inline-size: 18px;
	block-size: 18px;
	border-radius: 50%;
	background: var(--project-color);
}
.project-view-header__text { min-inline-size: 0; }
.project-view-header__title {
	margin: 0;
	font-family: var(--brisa-heading, 'Varela Round', sans-serif);
	font-weight: 400;
	font-size: 34px;
	line-height: 1.2;
	overflow-wrap: anywhere;
}
.project-view-header__subtitle { margin: 0; font-size: 14px; color: var(--text-muted, #6b6275); }

@media (max-width: 768px) {
	.project-view-header__icon { inline-size: 44px; block-size: 44px; border-radius: 14px; }
	.project-view-header__title { font-size: 26px; }
}
</style>

<style lang="scss">
// the page header already names the project: hide the duplicate title in the top bar (keep its menu)
@media screen and (min-width: 769px) {
	body:has(.project-view-header) .navbar .project-title-wrapper .project-title { visibility: hidden; }
}
</style>
