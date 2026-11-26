import {describe, expect, it} from 'vitest'
import {isReportsProject, parseReport} from './reports'

describe('parseReport', () => {
	it('reads summary, ordered cards and meta lines', () => {
		const html = `
			<p>Se cerró la revisión.</p>
			<p>Quedan dos pendientes.</p>
			<ol>
				<li><a href="/tasks/84">Reconectar Chrome</a> — hecho por Carlos</li>
				<li><a href="https://host.example/tasks/79">Revisión independiente</a>: espera aprobación</li>
				<li><a href="/tasks/84">duplicada</a></li>
				<li><a href="/projects/4/20">no es tarjeta</a></li>
			</ol>
			<p>Rama: brisa · commit abc123</p>`
		const r = parseReport(html)
		expect(r.summary).toBe('Se cerró la revisión.\n\nQuedan dos pendientes.')
		expect(r.cards).toEqual([
			{taskId: 84, title: 'Reconectar Chrome', note: 'hecho por Carlos'},
			{taskId: 79, title: 'Revisión independiente', note: 'espera aprobación'},
		])
		expect(r.meta).toEqual(['Rama: brisa · commit abc123'])
	})

	it('handles empty descriptions', () => {
		expect(parseReport('')).toEqual({summary: '', cards: [], meta: []})
		expect(parseReport(null)).toEqual({summary: '', cards: [], meta: []})
	})
})

describe('isReportsProject', () => {
	it('matches the title regardless of case, ignoring archived and pseudo projects', () => {
		expect(isReportsProject({id: 6, title: 'reportes'})).toBe(true)
		expect(isReportsProject({id: 6, title: 'Reportes', is_archived: true})).toBe(false)
		expect(isReportsProject({id: -1, title: 'Reportes'})).toBe(false)
		expect(isReportsProject({id: 2, title: 'Abarrotes'})).toBe(false)
	})
})
