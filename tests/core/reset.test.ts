import { expect, it } from 'vitest'
import { cleared } from '../../src/core/reset'

it('takes all progress, old copies too, and leaves settings and other apps alone', () => {
  expect(cleared(['study.progress.v1', 'study.progress.v2', 'study.progress.before-split', 'study.days.v1', 'study.paused.v1', 'study.settings.v1', 'study.welcome.v1', 'study.lessons.split', 'other.app']))
    .toEqual(['study.progress.v1', 'study.progress.v2', 'study.progress.before-split', 'study.days.v1', 'study.paused.v1'])
})
