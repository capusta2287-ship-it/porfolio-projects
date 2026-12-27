import { expect, test } from '@playwright/test'

for (const width of [1440, 768, 375]) {
  test('MOTORLAB at ' + width, async ({ page }, testInfo) => {
    const errors: string[] = []
    page.on('pageerror', e => errors.push(e.message))
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
    page.on('response', r => { if (!r.ok() && r.status() >= 400) errors.push(r.url()) })
    await page.setViewportSize({ width, height: width === 375 ? 812 : 960 })
    await page.goto('/')
    await page.locator('h1').waitFor()
    await page.evaluate(async () => {
      await document.fonts.ready
      await Promise.all([...document.images].map(img => {
        img.loading = 'eager'
        return img.decode()
      }))
    })
    await page.screenshot({path: testInfo.outputPath(width + '.jpg'), quality: 87, fullPage: true})
    const capture = (name: string) => page.screenshot({
      path: testInfo.outputPath('review-' + width + '-' + name + '.jpg'), quality: 92,
    })
    await capture('home')
    const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    expect(await overflow()).toBe(0)
    await expect(page.locator('.catalog article')).toHaveCount(8)
    await page.locator('.hero').getByLabel('Вперёд').click()
    await expect(page.locator('.hero-art img')).toHaveAttribute('src', '/media/workshop.webp')
    await page.getByText('Записаться на диагностику', {exact: true}).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog.locator('select')).toHaveValue('0')
    await capture('form')
    await expect(dialog.locator('button[type=submit]')).toBeInViewport({ratio: 1})
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    if (width < 991) {
      await page.getByLabel('Открыть меню').click()
      await expect(page.locator('nav')).toBeVisible()
    }
    await page.locator('nav').getByText('Услуги').click()
    await expect(page).toHaveURL(/#services$/)
    if (width < 991) await expect(page.locator('nav')).toBeHidden()
    await page.locator('.catalog button').nth(3).click()
    await expect(dialog.locator('select')).toHaveValue('3')
    await dialog.getByLabel('Закрыть').click()
    const calc = page.locator('#calculator')
    await calc.locator('select').first().selectOption('2')
    await calc.locator('select').last().selectOption('1')
    await expect(calc.locator('output')).toHaveText('от 7 150 ₽')
    await calc.getByRole('button').click()
    await expect(dialog.locator('select')).toHaveValue('1')
    await dialog.locator('[type="submit"]').click()
    await expect(dialog.locator('[role="alert"]')).toHaveCount(4)
    await dialog.locator('[name=name]').fill('Иван')
    await dialog.locator('[name=phone]').fill('12345')
    await dialog.locator('[name=car]').fill('Audi A4')
    await dialog.locator('[name=date]').fill('2000-01-01')
    await dialog.locator('[type="submit"]').click()
    await expect(dialog.locator('[role="alert"]')).toHaveCount(2)
    await dialog.locator('[name=phone]').fill('+7 (000) 000-00-00')
    await dialog.locator('[name=date]').fill('2099-12-24')
    await dialog.locator('[type="submit"]').click()
    await expect(dialog.getByRole('status')).toContainText('время не забронировано')
    await dialog.getByText('Готово').click()
    await page.locator('.gear-list button').nth(1).click()
    await expect(page.locator('.gear-photo img')).toHaveAttribute('src', '/media/workshop.webp')
    await page.locator('.gallery button').first().click()
    await page.keyboard.press('ArrowRight')
    await expect(dialog.locator('img')).toHaveAttribute('src', '/media/mechanic.webp')
    await dialog.getByLabel('Назад').click()
    await expect(dialog.locator('img')).toHaveAttribute('src', '/media/workshop.webp')
    await page.keyboard.press('Escape')
    await page.locator('#reviews').getByLabel('Вперёд').click()
    await expect(page.locator('blockquote')).toContainText('Михаил')
    const faq = page.locator('#faq button').first()
    await faq.click()
    await expect(faq).toHaveAttribute('aria-expanded', 'true')
    await expect(page.locator('#answer0')).toBeVisible()
    await faq.click()
    await expect(faq).toHaveAttribute('aria-expanded', 'false')
    const form = page.locator('#contacts form')
    await form.getByRole('button').click()
    await expect(form.locator('[role="alert"]')).toHaveCount(3)
    await form.locator('[name=name]').fill('Анна')
    await form.locator('[name=phone]').fill('80000000000')
    await form.locator('textarea').fill('Можно приехать на ТО?')
    await form.getByRole('button').click()
    await expect(page.locator('#contacts [role="status"]')).toContainText('Данные не отправлены')
    expect(await overflow()).toBe(0)
    expect(errors).toEqual([])
  })
}

test('Responsive layout, motion and keyboard interaction', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'no-preference'})
  await page.goto('/')
  await page.locator('h1').waitFor()
  await page.evaluate(() => document.fonts.ready)
  for (const width of [320, 360, 375, 414, 521, 680, 760, 768, 834, 990, 991, 1024, 1161, 1280, 1341, 1440, 1920]) {
    await page.setViewportSize({width, height: 850})
    const issues = await page.evaluate(() => {
      const bad: string[] = []
      const elements = document.querySelectorAll<HTMLElement>('.bar, nav, .pitch, .catalog article, h1, h2, h3, .btn, .fields, .process li, .map')
      for (const el of elements) {
        const rect = el.getBoundingClientRect()
        if (el.scrollWidth > el.clientWidth + 2 || rect.right > innerWidth + 1 || rect.left < -1) bad.push(el.className || el.tagName)
      }
      if (document.documentElement.scrollWidth > innerWidth) bad.push('page')
      return bad
    })
    expect.soft(issues, 'width ' + width).toEqual([])
  }
  await page.locator('.hero-buttons a').click()
  await expect(page).toHaveURL(/#services$/)
  await expect(page.locator('#services h2')).toBeInViewport()
  await page.locator('.catalog button').first().focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.locator('.catalog button').first()).toBeFocused()
})

test('All service estimates and transfer to the booking form', async ({page}) => {
  await page.goto('/')
  const calculator = page.locator('#calculator')
  const prices = [1800, 5500, 2200, 2500, 1500, 6500, 2800, 2000]
  for (const [car, factor] of [1, 1.15, 1.3, 1.2].entries()) {
    await calculator.locator('select').first().selectOption(String(car))
    for (const [option, base] of prices.entries()) {
      await calculator.locator('select').last().selectOption(String(option))
      const result = await calculator.locator('output').innerText()
      expect(Number(result.replace(/\D/g, ''))).toBe(Math.round(base * factor))
    }
  }
  await calculator.getByRole('button').click()
  await expect(page.locator('dialog select')).toHaveValue('7')
})
