import { inject } from '@angular/core'
import {
  categoryToFlag,
  flagToCategory,
} from '@geonetwork-ui/api/metadata-converter'
import { RecordFlag } from '@geonetwork-ui/common/domain/model/record'
import {
  RecordsApiService,
  TagsApiService,
} from '@geonetwork-ui/data-access/gn4'
import { combineLatest, Observable, of, switchMap } from 'rxjs'
import { map, shareReplay } from 'rxjs/operators'

/**
 * The flags of a record, stored as categories in GeoNetwork (named "tags" in the GN4 API). Internal part of Gn4Repository, which has to
 * create it in an injection context.
 */
export class Gn4RecordFlags {
  private gn4RecordsApi = inject(RecordsApiService)
  private gn4TagsApi = inject(TagsApiService)

  readonly categoriesIdentifiers$: Observable<Record<RecordFlag, number>> =
    this.gn4TagsApi.getTags().pipe(
      map((categories) =>
        categories.reduce(
          (acc, category) => {
            const flag = categoryToFlag(category.name as string)
            if (flag !== null) acc[flag as RecordFlag] = category.id as number
            return acc
          },
          {} as Record<RecordFlag, number>
        )
      ),
      shareReplay(1)
    )

  private getCategoryIdForFlag(
    flagName: RecordFlag
  ): Observable<number | null> {
    return this.categoriesIdentifiers$.pipe(
      map((categories) => {
        const categoryId = categories[flagName]
        if (categoryId === undefined) {
          console.warn(
            `The record flag ${flagName} is not created on GeoNetwork backend; please create a category with the name ${flagToCategory(flagName)} for this to work.`
          )
          return null
        }
        return categoryId
      })
    )
  }

  set(
    uniqueIdentifier: string,
    flagName: RecordFlag,
    value: boolean
  ): Observable<void> {
    return this.getCategoryIdForFlag(flagName).pipe(
      switchMap((categoryId) => {
        if (categoryId === null) return of()
        return value
          ? this.gn4RecordsApi.tagRecord(uniqueIdentifier, [categoryId], false)
          : this.gn4RecordsApi.deleteTags(uniqueIdentifier, [categoryId])
      })
    )
  }

  get(uniqueIdentifier: string, flagName: RecordFlag): Observable<boolean> {
    return combineLatest([
      this.getCategoryIdForFlag(flagName),
      this.gn4RecordsApi.getRecordTags(uniqueIdentifier),
    ]).pipe(
      map(([categoryId, tags]) => {
        if (categoryId === null) return false
        return Array.from(tags).some((tag) => tag.id === categoryId)
      })
    )
  }
}
