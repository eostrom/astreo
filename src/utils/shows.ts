import _ from 'lodash/fp'
import {getCollection} from 'astro:content'
import type {CollectionEntry} from 'astro:content'

/**
 * Pretend all shows are happening in Samoa, because midnight in Pago Pago
 * is the same day all through the Americas and Europe, which are the
 * locales I'm most likely to perform in for the foreseeable future.
 */
const DAY_DIVIDER_TIME_ZONE = 'Pacific/Pago_Pago'

/** YYYY-MM-DD date formatter so we can compare dates lexicographically. */
const LEXICOGRAPHICAL_DATE_FORMATTER = new Intl.DateTimeFormat('en-CA', {
  timeZone: DAY_DIVIDER_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

/*
  Divide shows into "coming up" (today or after, sorted by start date)
  and "gone down" (yesterday or before, sorted by end date).

  Static site generation means a show that happened after the last build
  but before today will still be listed as "coming up." Nightly checks
  (run at 12:30 AM in `DAY_DIVIDER_TIME_ZONE`) can fix that.

  Ideally we would sort "coming up" not by start date but by next
  occurrence, which is not available in the current data.
 */
export const getShowGroups = async (): Promise<{
  comingUp: CollectionEntry<'shows'>[]
  goneDown: CollectionEntry<'shows'>[]
}> => {
  const today = LEXICOGRAPHICAL_DATE_FORMATTER.format(new Date())
  const allShows = await getCollection('shows')
  const isShowOver = (show: CollectionEntry<'shows'>) =>
    show.data.lastDate.toISOString().slice(0, 10) >= today
  const [futureShows, pastShows] = _.partition(isShowOver)(allShows)
  const goneDown = [...pastShows].sort(
    (a, b) =>
      b.data.lastDate.getTime() - a.data.lastDate.getTime() ||
      b.data.firstDate.getTime() - a.data.firstDate.getTime() ||
      b.id.localeCompare(a.id),
  )
  const comingUp = [...futureShows].sort(
    (a, b) =>
      a.data.firstDate.getTime() - b.data.firstDate.getTime() ||
      a.data.lastDate.getTime() - b.data.lastDate.getTime() ||
      a.id.localeCompare(b.id),
  )

  return {comingUp, goneDown}
}
