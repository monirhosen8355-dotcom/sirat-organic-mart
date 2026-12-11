import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const themesPath = fileURLToPath(new URL('../src/styles/themes.css', import.meta.url))
const css = readFileSync(themesPath, 'utf8')
const themeBlocks = [...css.matchAll(/html\[data-theme=['"]([^'"]+)['"]\]\s*\{([^}]*)\}/gs)]

function getColor(block, token, theme) {
  const match = block.match(new RegExp(`--theme-${token}:\\s*([^;]+);`))
  if (!match) throw new Error(`Theme "${theme}" is missing --theme-${token}`)

  const color = match[1].trim()
  const hex = color.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i)
  if (hex) {
    const value = hex[1].length === 3
      ? [...hex[1]].map((channel) => channel + channel).join('')
      : hex[1]
    return [0, 2, 4].map((offset) => Number.parseInt(value.slice(offset, offset + 2), 16))
  }

  const rgb = color.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i)
  if (rgb) return rgb.slice(1, 4).map(Number)

  throw new Error(`Unsupported --theme-${token} color in "${theme}": ${color}`)
}

function luminance([red, green, blue]) {
  const channels = [red, green, blue].map((value) => {
    const normalized = value / 255
    return normalized <= 0.04045
      ? normalized / 12.92
      : ((normalized + 0.055) / 1.055) ** 2.4
  })

  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722
}

function contrast(foreground, background) {
  const [lighter, darker] = [luminance(foreground), luminance(background)].sort((a, b) => b - a)
  return (lighter + 0.05) / (darker + 0.05)
}

const checks = [
  ['text/bg', 'text', 'background'],
  ['text/surface', 'text', 'surface'],
  ['muted/surface', 'muted-text', 'surface'],
  ['button/primary', 'button-text', 'primary'],
  ['footer/footer-bg', 'footer-text', 'footer-background'],
]
const rows = themeBlocks.map(([, theme, block]) => {
  const results = checks.map(([label, foreground, background]) => {
    const ratio = contrast(getColor(block, foreground, theme), getColor(block, background, theme))
    return { label, ratio, status: ratio >= 4.5 ? 'PASS' : 'FAIL' }
  })

  return { theme, results }
})

if (rows.length !== 21) {
  throw new Error(`Expected 21 themes in themes.css, found ${rows.length}`)
}

const columnWidths = [12, 14, 14, 15, 17, 18]
const formatCell = (value, width) => value.padEnd(width)
const header = ['Theme', ...checks.map(([label]) => label)]
console.log(header.map((cell, index) => formatCell(cell, columnWidths[index])).join(' | '))
console.log(columnWidths.map((width) => '-'.repeat(width)).join('-+-'))

for (const { theme, results } of rows) {
  const cells = [
    theme,
    ...results.map(({ ratio, status }) => `${ratio.toFixed(2)} ${status}`),
  ]
  console.log(cells.map((cell, index) => formatCell(cell, columnWidths[index])).join(' | '))
}

if (rows.some(({ results }) => results.some(({ status }) => status === 'FAIL'))) {
  process.exitCode = 1
}
