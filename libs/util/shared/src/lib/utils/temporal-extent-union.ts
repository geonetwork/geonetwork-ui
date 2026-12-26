import { DateService } from '../services'

export function getTemporalRangeUnion(
  ranges: {
    start?: Date | null
    end?: Date | null
  }[],
  dateService: DateService
) {
  let earliestStartDate = Infinity
  let latestEndDate = -Infinity
  if (ranges.length) {
    for (const { start, end } of ranges) {
      const rangeStart = start ? new Date(start).getTime() : -Infinity
      const rangeEnd = end ? new Date(end).getTime() : Infinity
      if (rangeStart < earliestStartDate) {
        earliestStartDate = rangeStart
      }
      if (rangeEnd > latestEndDate) {
        latestEndDate = rangeEnd
      }
    }
    return {
      start:
        earliestStartDate !== -Infinity
          ? dateService.formatDate(new Date(earliestStartDate))
          : undefined,
      end:
        latestEndDate !== Infinity
          ? dateService.formatDate(new Date(latestEndDate))
          : undefined,
    }
  } else {
    return undefined
  }
}
