import { test } from 'node:test'
import assert from 'node:assert/strict'
import { SAMPLE, clock, makePlan, parseTranscript, toSrt } from '../src/plan.js'

test('reads timestamps, and spaces out lines that have none', () => {
  const rows = parseTranscript('[00:05] One\n1:10 Two\nThree words here')
  assert.deepEqual(rows.map(r => r.start), [5, 70, 72])
  assert.ok(rows.every(r => r.end > r.start))
})
test('the sample plan cuts the aside and opens on a strong line', () => {
  const plan = makePlan({ ...SAMPLE, platforms: ['youtube', 'tiktok'] })
  assert.ok(plan.scenes.some(s => s.action === 'Cut'))
  assert.ok(plan.target < plan.duration)
  assert.equal(plan.chapters[0].at, '0:00')
  assert.equal(plan.platforms.length, 2)
})
test('captions stay within 42 characters and run in order', () => {
  const srt = toSrt(parseTranscript(SAMPLE.transcript))
  for (const line of srt.split('\n').filter(l => l && !/-->|^\d+$/.test(l))) assert.ok(line.length <= 42, line)
  assert.match(srt, /^1\n00:00:00,000 --> /)
})
test('formats times', () => { assert.equal(clock(75), '1:15'); assert.equal(clock(3661), '1:01:01') })
test('works without a transcript', () => { const p = makePlan({ title: 'T', about: 'a thing', transcript: '', platforms: ['tiktok'] }); assert.equal(p.duration, 0); assert.equal(p.srt, '') })
