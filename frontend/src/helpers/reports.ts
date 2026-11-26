// Session reports: tasks in the «Reportes» project written by a separate work session.
// The description holds a summary, the cards it worked on (links to /tasks/<id>, in order)
// and optional meta lines such as «Rama: …».

export const REPORTS_PROJECT_TITLE = 'Reportes'

export type ReportCard = {
	taskId: number
	title: string
	note: string
}

export type ParsedReport = {
	summary: string
	cards: ReportCard[]
	meta: string[]
}

const TASK_LINK = /\/tasks\/(\d+)(?:[/?#]|$)/
const META_LINE = /^(rama|commit|sesi[oó]n|duraci[oó]n|branch|session)\s*:/i
const NOTE_PREFIX = /^[\s—–\-:·|]+/

export function isReportsProject(project: {title?: string, is_archived?: boolean, id?: number} | null | undefined): boolean {
	return !!project
		&& (project.id ?? 0) > 0
		&& !project.is_archived
		&& (project.title ?? '').trim().toLowerCase() === REPORTS_PROJECT_TITLE.toLowerCase()
}

function clean(text: string | null | undefined): string {
	return (text ?? '').replace(/\s+/g, ' ').trim()
}

export function parseReport(html: string | null | undefined): ParsedReport {
	const doc = new DOMParser().parseFromString(html ?? '', 'text/html')
	const cards: ReportCard[] = []
	const seen = new Set<number>()

	for (const link of Array.from(doc.querySelectorAll('a[href]'))) {
		const match = (link.getAttribute('href') ?? '').match(TASK_LINK)
		if (!match) continue
		const taskId = Number(match[1])
		if (!taskId || seen.has(taskId)) continue
		seen.add(taskId)

		const title = clean(link.textContent)
		const container = link.closest('li') ?? link.parentElement
		const whole = clean(container?.textContent)
		const rest = title && whole.startsWith(title) ? whole.slice(title.length) : whole.replace(title, '')
		cards.push({taskId, title, note: clean(rest).replace(NOTE_PREFIX, '')})
	}

	const summary: string[] = []
	const meta: string[] = []
	for (const p of Array.from(doc.querySelectorAll('p'))) {
		if (p.closest('li')) continue
		const hasTaskLink = Array.from(p.querySelectorAll('a[href]'))
			.some(a => TASK_LINK.test(a.getAttribute('href') ?? ''))
		if (hasTaskLink) continue
		const text = clean(p.textContent)
		if (!text) continue
		if (META_LINE.test(text)) meta.push(text)
		else summary.push(text)
	}

	return {summary: summary.join('\n\n'), cards, meta}
}
