// Imprime docs/informes/cargotectura-director.html a PDF con el Chromium del entorno (Playwright). Sin dependencias nuevas.
const { chromium } = require('playwright')
const path = require('path')

;(async () => {
  const raiz = path.resolve(__dirname, '../..')
  const nombre = process.argv[2] || 'cargotectura-director'   // informe a imprimir (docs/informes/<nombre>.html)
  const html = path.join(raiz, `docs/informes/${nombre}.html`)
  const pdf = path.join(raiz, `docs/informes/${nombre}.pdf`)
  const b = await chromium.launch()
  const p = await b.newPage()
  await p.goto('file://' + html, { waitUntil: 'load' })
  await p.pdf({
    path: pdf, format: 'A4', printBackground: true, displayHeaderFooter: true,
    headerTemplate: '<span></span>',
    footerTemplate: '<div style="font-size:8px;width:100%;padding:0 14mm;color:#8a8794;display:flex;justify-content:space-between"><span>321 · informe de dirección · confidencial</span><span class="pageNumber"></span></div>',
    margin: { top: '16mm', bottom: '16mm', left: '14mm', right: '14mm' },
  })
  await b.close()
  console.log(pdf)
})()
