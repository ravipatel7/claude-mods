import { expect, test } from 'claude-code/testing'

const BAND = {
  plugin: 'usage-bar',
  component: 'AbovePrompt',
  surface: 'desktop',
  props: { hasSurvey: false, bodyColumns: 100, maxRows: 10, scroll: { offset: 0, bodyRows: 10 }, view: {} },
} as const

const withLimits = (limits: unknown[]) => (_: unknown, e: { plugin: string; key: string }) => ({
  value: { value: e.plugin !== 'usage-bar' ? undefined : e.key === 'limits' ? limits : 0, version: 1 },
})

test('no limits yet: the band draws no svg', async ($, on) => {
  on('state.get', withLimits([]) as never)
  // Stands for the engine: the mod passes the row on.
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)
    return <Text>engine</Text>
  })
  const ui = await $.ui.mount(BAND as never)
  expect(await ui.find({ type: 'Svg' } as never)).toBeUndefined()
  expect((await ui.find({ type: 'Text' }))?.text).toBe('engine')
  await ui.unmount()
})

test('with limits the band draws the pills', async ($, on) => {
  on('state.get', withLimits([{ kind: 'five_hour', percentUsed: 40 }]) as never)
  const ui = await $.ui.mount(BAND as never)
  expect(await ui.find({ type: 'Svg' } as never)).toBeDefined()
  expect(JSON.stringify(await ui.find({ type: 'Svg' } as never))).toContain('Pip')
  await ui.unmount()
})
