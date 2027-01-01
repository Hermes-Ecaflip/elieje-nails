// Gera os PNGs do PWA e da prévia de links a partir do favicon. Uso: npm run assets
import { chromium } from '@playwright/test'
import { readFile } from 'node:fs/promises'

const pub = new URL('../public/', import.meta.url)
const svg = (await readFile(new URL('favicon.svg', pub), 'utf8'))
const square = svg.replace('rx="14" ', '').replace(/ clip-path="[^"]+"/, '') // o sistema aplica o próprio recorte
const font = (await readFile(new URL('../node_modules/@fontsource-variable/imbue/files/imbue-latin-opsz-normal.woff2', import.meta.url))).toString('base64')
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? (process.platform === 'win32' ? 'msedge' : undefined) })
const page = await browser.newPage()
async function shot(name, width, height, html, transparent = false) {
  await page.setViewportSize({ width, height })
  await page.setContent(`<style>*{margin:0}svg{display:block;width:100%;height:100%}</style>${html}`)
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: new URL(name, pub).pathname.replace(/^\/([A-Z]:)/, '$1'), omitBackground: transparent })
  console.log(name)
}
await shot('icon-192.png', 192, 192, svg, true)
await shot('icon-512.png', 512, 512, svg, true)
await shot('apple-touch-icon.png', 180, 180, square)
await shot('icon-maskable-512.png', 512, 512, `<div style="background:#2e1b17;padding:64px;box-sizing:border-box;height:512px">${square}</div>`)
await shot('og.png', 1200, 630, `<style>@font-face{font-family:I;src:url(data:font/woff2;base64,${font});font-weight:100 900}</style>
<div style="position:relative;height:630px;background:#fcf8f6;color:#33201c;font-family:I">
<div style="position:absolute;left:0;bottom:84px;width:1010px;height:150px;border-radius:0 75px 75px 0;background:#cf9b9b"></div>
<p style="position:absolute;left:64px;top:78px;font-size:346px;line-height:.9;white-space:nowrap">Elieje Nails</p>
<p style="position:absolute;right:238px;bottom:122px;font-size:64px;line-height:1">Agende seu horário</p></div>`)
await browser.close()
