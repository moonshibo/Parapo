// Run after next build with node tests/mobile-location.cjs [build directory]
// The browser only sees compiled local files. No device coordinates leave the test.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const {chromium} = require('playwright')
const routes = require('../lib/demo.json')
const root = path.resolve(process.argv[2] || '.', '.next')

async function run() {
  const browser = await chromium.launch()
  try {
    const stop = routes.find(r => r.id === 'sample-tropical').stops.find(s => s[0] === 'Taytay Tiangge')
    const [longitude, latitude] = stop[2]
    const point = {longitude, latitude, accuracy: 11}
    const page = await browser.newPage({
      viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true,
      serviceWorkers: 'block', permissions: ['geolocation'], geolocation: point
    })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    page.setDefaultTimeout(6000)
    await page.route('**/*', route => {
      const url = new URL(route.request().url())
      if (url.host !== 'local.test') return route.abort()
      const file = url.pathname === '/' ? 'server/app/index.html' : url.pathname.replace(/^\/_next\//, '')
      const target = path.resolve(root, file)
      return target.startsWith(root + path.sep) && fs.existsSync(target)
        ? route.fulfill({path:target}) : route.abort()
    })
    const button = name => page.getByRole('button', {name,exact:true})
    const from = page.getByRole('textbox', {name:'From',exact:true})
    const to = page.getByRole('textbox', {name:'To',exact:true})
    await page.goto('https://local.test/')
    await page.locator('.ride-screen .leaflet-container').waitFor()
    const examples = page.locator('.sample-strip')
    await examples.waitFor()
    await button('Next example').click()
    assert.match(await examples.innerText(), /Sierra Valley/)
    await button('Previous example').click()
    await page.locator('.sample-try').click()
    await button('Mark done · Next').waitFor()
    const checkScript = async () => {
      await page.evaluate(() => document.fonts.ready)
      const box=await page.locator('.guide-say').boundingBox()
      const actions=await page.locator('.guide-actions').boundingBox()
      assert.ok(box.y>0 && box.y+box.height<=actions.y, JSON.stringify({box,actions}))
      assert.equal(await page.locator('.trip-sheet').evaluate(el=>el.scrollTop),0)
      for(const selector of ['.trip-sheet','.ride-choices']){
        assert.equal(await page.locator(selector).evaluate(el=>getComputedStyle(el).scrollbarWidth),'none')
      }
    }
    await checkScript()
    await button('Edit trip').click()
    await from.fill('SM City Taytay')
    await to.fill('SM City Cubao')
    await button('Find ride').click()
    await button('Mark done · Next').waitFor()
    assert.ok(await page.locator('.ride-choices button').count()>=2)
    await checkScript()
    await button('Edit trip').click()
    await from.fill('Puregold Taytay')
    await to.fill('RTU Pasig')
    await button('Find ride').click()
    await button('Mark done · Next').waitFor()
    await checkScript()
    assert.match(await page.locator('.next-ride-card > strong').innerText(), /Puregold/)
    assert.match(await page.locator('.guide-say').innerText(), /Jenny/)
    await button('Mark done · Next').click()
    const checkpoint=page.locator('.next-ride-card')
    assert.match(await checkpoint.innerText(),/under Jenny’s Bridge.*Marikina.*turn right/s)
    await button('Mark done · Next').click()
    assert.match(await checkpoint.innerText(),/black JRFMTODA/i)
    await button('Mark done · Next').click()
    assert.match(await checkpoint.innerText(),/eskinita.*walk straight/s)
    for(let i=0;i<3;i++)await button('Previous').click()
    await page.getByText('Other boarding landmarks').click()
    await page.locator('.boarding-options button').filter({hasText:'Taytay Tiangge'}).click()
    await page.locator('.next-ride-card > strong').filter({hasText:'Tiangge'}).waitFor()
    await button('Edit trip').click()
    assert.equal(await from.inputValue(),'Puregold Taytay')
    await from.fill('Don Mariano')
    await to.fill('Cubao')
    await button('Find ride').click()
    await button('Mark done · Next').waitFor()
    await checkScript()
    assert.match(await page.locator('.next-ride-card > strong').innerText(), /STI/)
    await button('Edit trip').click()
    for(const [start,end,expected] of [
      ['SM Angono','Crossing',/outer mall exit/],
      ['Karangalan','Parola',/toward Cainta Junction/],
      ['Karangalan','Taytay Bayan',/toward Cainta Junction/],
      ['Muzon','Cubao',/TROPICAL/],
      ['Jenny’s','Marikina Stoplight',/Marikina-bound/],
      ['SM East Ortigas','Tropical',/Junction/i],
      ['RTU Pasig','SM City Taytay',/JRFMTODA/],
      ['RTU Pasig','Puregold Taytay',/₱17/]
    ]){
      await from.fill(start)
      await to.fill(end)
      await button('Find ride').click()
      await button('Mark done · Next').waitFor()
      assert.match(await checkpoint.innerText(),expected)
      if(start==='Karangalan'){
        await button('Mark done · Next').click()
        assert.match(await checkpoint.innerText(),/footbridge toward Puregold Cainta/)
      }
      if(start==='Muzon'){
        const choices=await page.locator('.ride-choices').innerText()
        assert.match(choices,/TROPICAL → Cubao/i)
        assert.match(choices,/TROPICAL → LRT-2/i)
      }
      if(start==='SM East Ortigas'){
        await button('Mark done · Next').click()
        assert.match(await checkpoint.innerText(),/Felix Avenue side/)
      }
      if(start==='RTU Pasig'){
        if(end==='SM City Taytay'){
          const choices=await page.locator('.ride-choices').innerText()
          for(const pattern of [/BINANGONAN/,/RRCG/,/G-Liner/])assert.match(choices,pattern)
        }
        await button('Mark done · Next').click()
        assert.match(await checkpoint.innerText(),/Walk left/)
        await button('Mark done · Next').click()
        assert.match(await checkpoint.innerText(),/Lifehomes/)
      }
      await button('Edit trip').click()
    }
    const samples = page.getByRole('checkbox',{name:'Show sample routes'})
    await button('Map options').click()
    if (await samples.count()) await samples.check()
    await button('Done').click()
    await button('Use my location').click()
    await page.waitForFunction(() => document.querySelector('.point-row input').value === 'Your location')
    await to.fill('Sta. Lucia East Grand Mall')
    await button('Find ride').click()
    await button('Mark done · Next').waitFor()
    const sheet = page.locator('.trip-sheet')
    await checkScript()
    assert.match(await sheet.innerText(), /TROPICAL/)
    assert.doesNotMatch(await sheet.innerText(), /QUIAPO/)
    await button('Track my ride').click()
    await button('Use as start').waitFor()
    await button('Mark done · Next').click()
    assert.match(await sheet.innerText(), /Hotel Sogo/)
    await button('Use as start').click()
    assert.equal(await from.inputValue(), 'Your location')
    await button('Swap start and destination').click()
    assert.equal(await to.inputValue(), 'Your location')
    await button('Swap start and destination').click()
    await button('Pin start').click()
    await page.locator('.map-stage').click({position:{x:152,y:160}})
    assert.match(await from.inputValue(), /^14\./)
    await page.context().setGeolocation({...point,accuracy:1500})
    await button('Use my location').click()
    await button('Use estimate').waitFor()
    assert.notEqual(await from.inputValue(), 'Your location')
    await button('Use estimate').click()
    assert.equal(await from.inputValue(),'Your location')
    await button('Use my location').click()
    await button('Use estimate').waitFor()
    await from.fill('Taytay Tiangge')
    await page.context().setGeolocation(point)
    await page.getByRole('button',{name:/Taytay Tiangge/}).first().waitFor()
    assert.equal(await from.inputValue(),'Taytay Tiangge')
    await page.context().setGeolocation(null)
    await button('Use my location').click()
    await page.getByText(/Location unavailable/).waitFor()
    await page.context().clearPermissions()
    await button('Use my location').click()
    await page.getByText(/Allow location/).waitFor()
    assert.equal(await from.inputValue(),'Taytay Tiangge')
    await button('Dark mode').click()
    for (const width of [320,360,390,430]) {
      await page.setViewportSize({width,height:740})
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth),width)
    }
    await button('ParaPo · Open standard planner').click()
    await button('Full-screen map').click()
    assert.equal(await from.inputValue(),'Taytay Tiangge')
    await page.setViewportSize({width:1280,height:800})
    await page.reload()
    await page.locator('.desktop-canvas .leaflet-tile').first().waitFor({state:'attached'})
    await examples.waitFor()
    await page.locator('.sample-try').click()
    await page.locator('.steps').waitFor()
    assert.doesNotMatch(await page.locator('.map-caption').innerText(),/Gray/)
    assert.doesNotMatch(await page.locator('.steps').innerText(),/About 0 m/)
    assert.equal((await page.locator('.steps').innerText()).match(/Hotel Sogo/g)?.length,1)
    assert.equal(await page.locator('.legend-line').evaluate(el=>getComputedStyle(el).borderTopStyle),'dashed')
    await from.fill('Puregold Taytay')
    await to.fill('RTU Pasig')
    await button('Find ride').click()
    await page.locator('.steps').filter({hasText:'JRFMTODA'}).waitFor()
    assert.match(await page.locator('.steps').innerText(),/under Jenny’s Bridge.*turn right.*black JRFMTODA.*eskinita.*walk straight/s)
    for (let i=0;i<6;i++){
      await page.reload()
      await examples.waitFor()
      if(!i)await button('Pause examples').click()
      for(let j=0;j<i;j++)await button('Next example').click()
      const sign=await page.locator('.sample-try b').innerText()
      await page.locator('.sample-try').click()
      await page.locator('.steps').waitFor()
      assert.ok((await page.locator('.steps').innerText()).toUpperCase().includes(sign), sign)
    }
    assert.deepEqual(errors,[])
    console.log('Mobile location and ride checks passed')
  } finally {
    await browser.close()
  }
}
run().catch(error => {console.error(error);process.exitCode=1})
