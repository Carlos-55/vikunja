import type {Label} from '@/client/generated'

export function getLabelColor(label: Label): string {
	const color = label.hex_color ?? ''
	if (color === '' || color.startsWith('#') || color.startsWith('var(')) {
		return color
	}

	return `#${color}`
}

export function useLabelStyles() {
	function getLabelStyles(label: Label) {
		const color = getLabelColor(label)
		// Brisa: soft chip tinted with the label colour + a solid dot (design «Sistema»)
		const base = color || 'var(--grey-400)'
		return {
			'--label-color': base,
			'background': `color-mix(in srgb, ${base} 18%, var(--scheme-main, #fff))`,
			'color': 'var(--text, #2b2433)',
		}
	}

	return {
		getLabelStyles,
	}
}
