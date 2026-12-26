import { HttpErrorResponse } from '@angular/common/http'
import { inject, Injectable, InjectionToken } from '@angular/core'
import {
  AggregationsResults,
  BaseConverter,
  findConverterForDocument,
  Gn4Converter,
  Gn4SearchResults,
  Iso19139Converter,
} from '@geonetwork-ui/api/metadata-converter'
import { PublicationVersionError } from '@geonetwork-ui/common/domain/model/error'
import {
  AssociatedRecord,
  CatalogRecord,
  DatasetFeatureCatalog,
  LanguageCode,
  LinkedRecord,
  RecordFlag,
  RecordRelation,
} from '@geonetwork-ui/common/domain/model/record'
import {
  Aggregations,
  AggregationsParams,
  FieldFilters,
} from '@geonetwork-ui/common/domain/model/search'
import {
  SearchParams,
  SearchResults,
} from '@geonetwork-ui/common/domain/model/search/search.model'
import { PlatformServiceInterface } from '@geonetwork-ui/common/domain/platform.service.interface'
import { RecordsRepositoryInterface } from '@geonetwork-ui/common/domain/repository/records-repository.interface'
import {
  LanguagesApiService,
  RecordsApiService,
  SearchApiService,
} from '@geonetwork-ui/data-access/gn4'
import {
  combineLatest,
  exhaustMap,
  forkJoin,
  from,
  Observable,
  of,
  Subject,
  switchMap,
  throwError,
} from 'rxjs'
import { catchError, map, tap } from 'rxjs/operators'
import { lt } from 'semver'
import { ElasticsearchService } from './elasticsearch'
import { toLang2 } from '@geonetwork-ui/util/i18n'
import { Gn4RecordFlags } from './records/gn4-record-flags'
import { Gn4RecordPermissions } from './records/gn4-record-permissions'
import { Gn4RecordXml } from './records/gn4-record-xml'

const minPublicationApiVersion = '4.2.5'

const TEMPORARY_ID_PREFIX = 'TEMP-ID-'

export type RecordAsXml = string

export const DISABLE_DRAFT = new InjectionToken<boolean>('gnDisableDraft', {
  factory: () => false,
})

export const DEFAULT_RECORD_CONVERTER = new InjectionToken<
  BaseConverter<string>
>('defaultRecordConverter', {
  factory: () => new Iso19139Converter(),
})

@Injectable()
export class Gn4Repository implements RecordsRepositoryInterface {
  private gn4SearchApi = inject(SearchApiService)
  private gn4SearchHelper = inject(ElasticsearchService)
  private gn4Mapper = inject(Gn4Converter)
  private gn4RecordsApi = inject(RecordsApiService)
  private platformService = inject(PlatformServiceInterface)
  private gn4LanguagesApi = inject(LanguagesApiService)
  private disableDraft = inject(DISABLE_DRAFT, { optional: true }) ?? false
  private permissions = new Gn4RecordPermissions()
  private flags = new Gn4RecordFlags()
  private recordXml = new Gn4RecordXml(inject(DEFAULT_RECORD_CONVERTER))

  categoriesIdentifierForFlags = this.flags.categoriesIdentifiers$

  _draftsChanged = new Subject<void>()
  draftsChanged$ = this._draftsChanged.asObservable()

  search({
    filters,
    fields,
    offset,
    limit,
    sort,
    filterIds,
    filterGeometry,
  }: SearchParams): Observable<SearchResults> {
    return this.gn4SearchApi
      .search(
        'bucket',
        undefined,
        JSON.stringify(
          this.gn4SearchHelper.getSearchRequestBody(
            {},
            limit,
            offset,
            sort,
            fields,
            filters,
            undefined,
            filterIds,
            filterGeometry
          )
        )
      )
      .pipe(
        switchMap((results: Gn4SearchResults) =>
          this.gn4Mapper.readRecords(results.hits.hits).then((records) => ({
            count: results.hits.total?.value || 0,
            records,
          }))
        )
      )
  }

  getMatchesCount(filters: FieldFilters): Observable<number> {
    return this.gn4SearchApi
      .search(
        'records-count',
        undefined,
        JSON.stringify({
          ...this.gn4SearchHelper.getSearchRequestBody(
            {},
            0,
            0,
            undefined,
            undefined,
            filters
          ),
          track_total_hits: true,
        })
      )
      .pipe(map((results: Gn4SearchResults) => results.hits.total?.value || 0))
  }

  getRecord(uniqueIdentifier: string): Observable<CatalogRecord | null> {
    return this.gn4SearchApi
      .search(
        'bucket',
        ['fcats', 'hassources', 'siblings', 'associated'],
        JSON.stringify(
          this.gn4SearchHelper.getMetadataByIdsPayload([uniqueIdentifier])
        )
      )
      .pipe(
        map((results: Gn4SearchResults) => results.hits.hits[0]),
        switchMap((record) =>
          record ? this.gn4Mapper.readRecord(record) : of(null)
        )
      )
  }

  getMultipleRecords(
    uniqueIdentifiers: string[]
  ): Observable<CatalogRecord[] | null> {
    return this.gn4SearchApi
      .search(
        'bucket',
        undefined,
        JSON.stringify(
          this.gn4SearchHelper.getMetadataByIdsPayload(uniqueIdentifiers)
        )
      )
      .pipe(
        map((results: Gn4SearchResults) => results.hits.hits),
        switchMap((records) =>
          records && records.length > 0
            ? this.gn4Mapper.readRecords(records)
            : of(null)
        )
      )
  }

  queryLinkedFeatureCatalog(
    record: CatalogRecord,
    visited: Set<string> = new Set() // prevent looping
  ): Observable<DatasetFeatureCatalog | null> {
    if (
      'featureTypeDescriptions' in record &&
      record.featureTypeDescriptions?.length
    ) {
      return of({ featureTypes: record.featureTypeDescriptions })
    }

    const featureCatalogIdentifier = record.extras![
      'featureCatalogIdentifier'
    ] as string
    if (featureCatalogIdentifier && !visited.has(featureCatalogIdentifier)) {
      visited.add(featureCatalogIdentifier)
      return this.getRecord(featureCatalogIdentifier).pipe(
        switchMap((record) =>
          record ? this.queryLinkedFeatureCatalog(record, visited) : of(null)
        )
      )
    }

    return of(null)
  }

  getSimilarRecords(similarTo: CatalogRecord): Observable<CatalogRecord[]> {
    return this.gn4SearchApi
      .search(
        'bucket',
        undefined,
        JSON.stringify(
          this.gn4SearchHelper.getRelatedRecordPayload(similarTo, 3)
        )
      )
      .pipe(
        switchMap((results: Gn4SearchResults) =>
          this.gn4Mapper.readRecords(results.hits.hits)
        )
      )
  }

  getLinkedRecords(record: CatalogRecord): Observable<LinkedRecord[]> {
    const siblings = (record.extras?.['siblings'] ?? []) as AssociatedRecord[]
    const relations: Array<[RecordRelation, string[]]> = [
      ['source', (record.extras?.['sourcesIdentifiers'] ?? []) as string[]],
      ['sourceOf', (record.extras?.['sourceOfIdentifiers'] ?? []) as string[]],
      ['sibling', siblings.map(({ uniqueIdentifier }) => uniqueIdentifier)],
      [
        'associated',
        (record.extras?.['associatedIdentifiers'] ?? []) as string[],
      ],
    ]
    const requested = relations.filter(
      ([, identifiers]) => identifiers.length > 0
    )
    if (requested.length === 0) {
      return of([])
    }
    return forkJoin(
      requested.map(([relation, identifiers]) =>
        this.getMultipleRecords(identifiers).pipe(
          map((records) =>
            (records ?? []).map((record) => ({
              record,
              relation,
              associationType:
                relation === 'sibling'
                  ? siblings.find(
                      ({ uniqueIdentifier }) =>
                        uniqueIdentifier === record.uniqueIdentifier
                    )?.associationType
                  : undefined,
            }))
          ),
          catchError(() => of([]))
        )
      )
    ).pipe(map((groups) => groups.flat()))
  }

  aggregate(params: AggregationsParams): Observable<Aggregations> {
    // if aggregations are empty, return an empty object right away
    if (Object.keys(params).length === 0) return of({})

    const aggregations = this.gn4SearchHelper.buildAggregationsPayload(params)
    return this.gn4SearchApi
      .search(
        'bucket',
        undefined,
        JSON.stringify(this.gn4SearchHelper.getSearchRequestBody(aggregations))
      )
      .pipe(
        map((response: Gn4SearchResults) =>
          Object.entries(response.aggregations as AggregationsResults).reduce(
            (prev, [curr, result]) => ({
              ...prev,
              [curr]: this.gn4SearchHelper.parseAggregationResult(
                result,
                params[curr]
              ),
            }),
            {}
          )
        )
      )
  }

  fuzzySearch(query: string): Observable<SearchResults> {
    return this.gn4SearchApi
      .search(
        'bucket',
        undefined,
        JSON.stringify(this.gn4SearchHelper.buildAutocompletePayload(query))
      )
      .pipe(
        switchMap((results: Gn4SearchResults) =>
          this.gn4Mapper.readRecords(results.hits.hits).then((records) => ({
            count: results.hits.total?.value || 0,
            records,
          }))
        )
      )
  }

  getRecordPublicationStatus(uniqueIdentifier: string): Observable<boolean> {
    return uniqueIdentifier
      ? this.getRecord(uniqueIdentifier).pipe(
          map((record) => record!.extras!['isPublishedToAll'] as boolean)
        )
      : of(true)
  }

  canDuplicate(record: CatalogRecord): boolean {
    return record.kind === 'dataset'
  }

  canDelete(record: CatalogRecord): Observable<boolean> {
    return this.canEditIndexedRecord(record)
  }

  canEditRecord(uniqueIdentifier: string): Observable<boolean> {
    return this.permissions.canEdit(this.getRecord(uniqueIdentifier))
  }

  canEditIndexedRecord(record: CatalogRecord): Observable<boolean> {
    return this.permissions.canEdit(of(record))
  }

  openRecordForEdition(
    uniqueIdentifier: string,
    disableDraft?: boolean
  ): Observable<[CatalogRecord, string, boolean] | null> {
    this.disableDraft = disableDraft ?? this.disableDraft
    const draft$ = this.disableDraft
      ? of(null)
      : of(this.getRecordFromLocalStorage(uniqueIdentifier))
    const recordAsXml$ = this.recordXml.load(uniqueIdentifier)

    return combineLatest([draft$, recordAsXml$]).pipe(
      switchMap(([draft, recordAsXml]) => {
        const xml = (draft ?? recordAsXml) as string
        const isSavedAlready = recordAsXml !== null
        return findConverterForDocument(xml)
          .readRecord(xml)
          .then(
            (record) =>
              [record, xml, isSavedAlready] as [CatalogRecord, string, boolean]
          )
      })
    )
  }

  openRecordForDuplication(
    uniqueIdentifier: string
  ): Observable<[CatalogRecord, string, true] | null> {
    return this.permissions.getGroupToDuplicateInto().pipe(
      switchMap((groupId) =>
        this.recordXml.duplicate(uniqueIdentifier, groupId).pipe(
          switchMap((uniqueIdentifier) => {
            return this.recordXml.load(uniqueIdentifier)
          }),
          switchMap((xml) => {
            return from(
              findConverterForDocument(xml as string)
                .readRecord(xml as string)
                .then((record) => {
                  return [record, xml, true] as [CatalogRecord, string, true]
                })
            )
          })
        )
      )
    )
  }

  saveRecord(
    record: CatalogRecord,
    referenceRecordSource?: string,
    publishToAll = true
  ): Observable<string> {
    return this.platformService.getApiVersion().pipe(
      map((version) => {
        if (lt(version, minPublicationApiVersion)) {
          throw new PublicationVersionError(version)
        }
      }),
      switchMap(() => this.recordXml.write(record, referenceRecordSource)),
      switchMap((recordXml) => this.recordXml.save(recordXml, publishToAll))
    )
  }

  duplicateExternalRecord(recordDownloadUrl: string): Observable<string> {
    return this.recordXml.loadExternal(recordDownloadUrl).pipe(
      exhaustMap(async (fetchedRecordAsXml: string) => {
        const converter = findConverterForDocument(fetchedRecordAsXml)
        const record = await converter.readRecord(fetchedRecordAsXml)

        record.title = `${record.title} (Copy)`
        const recordAsXml = await converter.writeRecord(
          record,
          fetchedRecordAsXml
        )

        return this.saveRecord(record, recordAsXml, false)
      }),
      exhaustMap((uuidObservable: Observable<string>) => uuidObservable),
      catchError((error: HttpErrorResponse) => {
        return throwError(() => error)
      })
    )
  }

  deleteRecord(uniqueIdentifier: string): Observable<void> {
    return this.gn4RecordsApi.deleteRecord(uniqueIdentifier)
  }

  generateTemporaryId(): string {
    return `${TEMPORARY_ID_PREFIX}${Date.now()}`
  }

  saveRecordAsDraft(
    record: CatalogRecord,
    referenceRecordSource?: string
  ): Observable<string> {
    if (this.disableDraft) return of('')
    return this.recordXml.write(record, referenceRecordSource).pipe(
      tap((recordXml) => {
        this.saveRecordToLocalStorage(recordXml, record.uniqueIdentifier)
        this._draftsChanged.next()
      })
    )
  }

  clearRecordDraft(uniqueIdentifier: string): void {
    if (this.disableDraft) return
    this.removeRecordFromLocalStorage(uniqueIdentifier)
    this._draftsChanged.next()
  }

  recordHasDraft(uniqueIdentifier: string): boolean {
    if (this.disableDraft) return false
    return this.getRecordFromLocalStorage(uniqueIdentifier) !== null
  }

  // generated by copilot
  getAllDrafts(): Observable<CatalogRecord[]> {
    if (this.disableDraft) return of([])
    const items = { ...window.localStorage }
    const drafts = Object.keys(items)
      .filter((key) => key.startsWith('geonetwork-ui-draft-'))
      .map((key) => window.localStorage.getItem(key))
      .filter((draft) => draft !== null)
    return from(
      Promise.all(
        drafts.map((draft) => {
          return findConverterForDocument(draft).readRecord(draft)
        })
      )
    )
  }

  getDraftsCount(): Observable<number> {
    if (this.disableDraft) return of(0)
    const items = { ...window.localStorage }
    const draftCount = Object.keys(items)
      .filter((key) => key.startsWith('geonetwork-ui-draft-'))
      .map((key) => window.localStorage.getItem(key))
      .filter((draft) => draft !== null).length
    return of(draftCount)
  }

  hasRecordChangedSinceDraft(
    localRecord: CatalogRecord
  ): Observable<{ user: string | undefined; date: Date | undefined }> {
    return of({
      isUnsaved: !localRecord.uniqueIdentifier,
      hasDraft: this.recordHasDraft(localRecord.uniqueIdentifier),
    }).pipe(
      switchMap(({ isUnsaved, hasDraft }) => {
        if (isUnsaved || !hasDraft) {
          return of({ user: undefined, date: undefined })
        }
        return forkJoin([
          this.getAllDrafts().pipe(
            map((drafts) => {
              const matchingRecord = drafts.find(
                (draft) =>
                  draft.uniqueIdentifier === localRecord.uniqueIdentifier
              )
              return matchingRecord?.recordUpdated || null
            })
          ),
          this.getRecord(localRecord.uniqueIdentifier),
        ]).pipe(
          map(([draftRecordUpdated, recentRecord]) => {
            if (
              recentRecord &&
              (recentRecord.recordUpdated as Date) >
                (draftRecordUpdated as Date)
            ) {
              const user = recentRecord.extras?.['ownerInfo']
                ?.toString()
                ?.split('|') as string[]
              return {
                user: `${user[2]} ${user[1]}`,
                date: recentRecord.recordUpdated as Date,
              }
            }
            return { user: undefined, date: undefined }
          })
        )
      })
    )
  }

  getApplicationLanguages(): Observable<LanguageCode[]> {
    return this.gn4LanguagesApi
      .getApplicationLanguages()
      .pipe(
        map((languages) =>
          languages
            .map((lang) => toLang2(lang.id))
            .filter((code): code is string => !!code)
        )
      )
  }

  private getLocalStorageKeyForRecord(recordId: string): string {
    return `geonetwork-ui-draft-${recordId}` // Never change this prefix as it is a breaking change
  }

  private saveRecordToLocalStorage(recordAsXml: RecordAsXml, recordId: string) {
    window.localStorage.setItem(
      this.getLocalStorageKeyForRecord(recordId),
      recordAsXml
    )
  }

  private getRecordFromLocalStorage(recordId: string): RecordAsXml {
    return window.localStorage.getItem(
      this.getLocalStorageKeyForRecord(recordId)
    ) as RecordAsXml
  }

  private removeRecordFromLocalStorage(recordId: string): void {
    window.localStorage.removeItem(this.getLocalStorageKeyForRecord(recordId))
  }

  setRecordFlag(
    uniqueIdentifier: string,
    flagName: RecordFlag,
    value: boolean
  ): Observable<void> {
    return this.flags.set(uniqueIdentifier, flagName, value)
  }

  getRecordFlag(
    uniqueIdentifier: string,
    flagName: RecordFlag
  ): Observable<boolean> {
    return this.flags.get(uniqueIdentifier, flagName)
  }
}
