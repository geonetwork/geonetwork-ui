import { firstValueFrom, Observable, of, switchMap } from 'rxjs'
import { map } from 'rxjs/operators'
import { Injector } from '@angular/core'
import { TranslateService } from '@ngx-translate/core'
import { marker } from '@biesbjerg/ngx-translate-extract-marker'
import { OrganizationsServiceInterface } from '@geonetwork-ui/common/domain/organizations.service.interface'
import { RecordsRepositoryInterface } from '@geonetwork-ui/common/domain/repository/records-repository.interface'
import { PlatformServiceInterface } from '@geonetwork-ui/common/domain/platform.service.interface'
import {
  AggregationBuckets,
  AggregationsParams,
  FieldFilter,
  FieldFilterByExpression,
  FieldFilterByValues,
  FieldFilters,
  TermBucket,
} from '@geonetwork-ui/common/domain/model/search'
import {
  DateRange,
  ElasticsearchService,
  isDateRange,
  METADATA_LANGUAGE,
} from '@geonetwork-ui/api/repository'
import {
  BoundingBox,
  formatUserInfo,
  isBoundingBox,
} from '@geonetwork-ui/util/shared'
import {
  categoryToFlag,
  flagToCategory,
  PossibleResourceTypes,
  PossibleResourceTypesDefinition,
} from '@geonetwork-ui/api/metadata-converter'
import { RECORD_FLAGS } from '@geonetwork-ui/common/domain/model/record'

export type FieldType = 'values' | 'dateRange' | 'spatialExtent'

export type FieldValue = string | number
export interface FieldAvailableValue {
  value: FieldValue
  label: string
  count?: number
}

/** the keys which are selected in a filter by values */
function getActiveValues(filter: FieldFilter): string[] {
  return Object.entries(filter)
    .filter(([, isActive]) => isActive)
    .map(([value]) => value)
}

export abstract class AbstractSearchField {
  abstract getAvailableValues(): Observable<FieldAvailableValue[] | DateRange[]>
  abstract getFiltersForValues(
    values: FieldValue[] | DateRange[]
  ): Observable<FieldFilters | string>
  abstract getValuesForFilter(
    filters: FieldFilters
  ): Observable<FieldValue[] | FieldValue | DateRange>
  abstract getType(): FieldType
}

export class SimpleSearchField implements AbstractSearchField {
  protected repository = this.injector.get(RecordsRepositoryInterface)

  // FIXME: this is required to register runtime fields; abstract this as well
  protected esService = this.injector.get(ElasticsearchService)

  private customIdentifier?: string

  protected get fieldIdentifier(): string {
    return this.customIdentifier ?? this.esFieldName
  }

  public includeValues: string[] = []
  public excludeValues: string[] = []

  constructor(
    protected esFieldName: string,
    protected injector: Injector,
    protected order: 'asc' | 'desc' = 'asc',
    protected orderType: 'key' | 'count' = 'key'
  ) {}

  public setFieldIdentifier(fieldIdentifier: string) {
    this.customIdentifier = fieldIdentifier
    this.esService.registerFieldAlias(fieldIdentifier, this.esFieldName)
  }

  protected getAggregations(): AggregationsParams {
    return {
      [this.fieldIdentifier]: {
        type: 'terms',
        field: this.esFieldName,
        limit: 1000,
        sort: [this.order, this.orderType],
        ...(this.includeValues?.length && {
          includeValues: this.includeValues,
        }),
        ...(this.excludeValues?.length && {
          excludeValues: this.excludeValues,
        }),
      },
    }
  }

  protected async getBucketLabel(bucket: TermBucket): Promise<string> {
    return bucket.term.toString()
  }

  getAvailableValues(): Observable<FieldAvailableValue[]> {
    return this.repository.aggregate(this.getAggregations()).pipe(
      map(
        (response) =>
          ((response[this.fieldIdentifier] as AggregationBuckets).buckets ||
            []) as TermBucket[]
      ),
      switchMap((buckets) => {
        const bucketPromises = buckets.map(async (bucket) => ({
          label: `${await this.getBucketLabel(bucket)} (${bucket.count})`,
          value: bucket.term.toString(),
          count: bucket.count,
        }))
        return Promise.all(bucketPromises)
      })
    )
  }
  getFiltersForValues(
    values: FieldValue[] | DateRange[]
  ): Observable<FieldFilters | string> {
    // FieldValue[]
    if (this.getType() === 'values') {
      return of({
        [this.fieldIdentifier]: (values as FieldValue[]).reduce((acc, val) => {
          const value = val.toString()
          if (value !== '') {
            return { ...acc, [value]: true }
          }
          return acc
        }, {}),
      })
    }
    // DateRange
    return of({
      [this.fieldIdentifier]: values[0] !== '' ? values[0] : {},
    })
  }
  getValuesForFilter(
    filters: FieldFilters
  ): Observable<FieldValue[] | FieldValue | DateRange> {
    const filter = filters[this.fieldIdentifier]
    if (!filter) return of([])
    // filter by expression
    if (typeof filter === 'string') {
      return of([filter])
    }
    // filter by date range
    if (isDateRange(filter)) {
      return of(filter)
    }
    // filter by values
    return of(getActiveValues(filter))
  }

  getType(): FieldType {
    return 'values'
  }

  clone(): typeof this {
    return Object.create(this)
  }
}

export class TranslatedSearchField extends SimpleSearchField {
  protected platformService = this.injector.get(PlatformServiceInterface)

  constructor(
    protected esFieldName: string,
    protected injector: Injector,
    protected order: 'asc' | 'desc' = 'asc',
    protected orderType: 'key' | 'count' = 'key'
  ) {
    super(esFieldName, injector, order, orderType)
  }

  protected async getTranslation(key: string) {
    return firstValueFrom(this.platformService.translateKey(key))
  }

  protected async getBucketLabel(bucket: TermBucket) {
    return (await this.getTranslation(bucket.term)) || bucket.term
  }

  getAvailableValues(): Observable<FieldAvailableValue[]> {
    if (this.orderType === 'count') return super.getAvailableValues()
    // sort values by alphabetical order
    return super
      .getAvailableValues()
      .pipe(
        map((values) =>
          values.sort((a, b) => new Intl.Collator().compare(a.label, b.label))
        )
      )
  }
}

/**
 * This search field will either target the `.default` field, or a specific `.langxyz` field according
 * to the defined METADATA_LANGUAGE token
 * The provided ES field name should not include any prefix such as `.langeng`
 */
export class MultilingualSearchField extends SimpleSearchField {
  // we're using a getter in case the token value changes over time
  private get searchLanguage() {
    const language = this.injector.get(METADATA_LANGUAGE, null)
    return typeof language === 'function' ? language() : language
  }

  constructor(
    protected esFieldName: string,
    protected injector: Injector,
    protected order: 'asc' | 'desc' = 'asc',
    protected orderType: 'key' | 'count' = 'key'
  ) {
    super(esFieldName, injector, order, orderType)
    // note: we're excluding the metadata language "current" value because that would produce
    // permalinks that might not work for different users
    if (this.searchLanguage && this.searchLanguage !== 'current') {
      this.esFieldName += `.lang${this.searchLanguage}`
    } else {
      this.esFieldName += '.default'
    }
  }
}

export class FullTextSearchField implements AbstractSearchField {
  getAvailableValues(): Observable<FieldAvailableValue[]> {
    return of([])
  }
  getFiltersForValues(values: FieldValue[]): Observable<FieldFilters> {
    return of({
      any: values[0] as string,
    })
  }
  getValuesForFilter(filters: FieldFilters): Observable<FieldValue[]> {
    return of(filters.any ? [filters.any as FieldFilterByExpression] : [])
  }
  getType(): FieldType {
    return 'values'
  }
}

marker('search.filters.isSpatial.yes')
marker('search.filters.isSpatial.no')

export class IsSpatialSearchField extends SimpleSearchField {
  private translateService = this.injector.get(TranslateService)

  constructor(injector: Injector) {
    super('isSpatial', injector, 'asc')
    this.esService.registerRuntimeField(
      'isSpatial',
      `String result = 'no';
String formats = doc.format.join('|').toLowerCase();
if (formats.contains('geojson') || formats.contains('arcgis') || formats.contains('ogc') || formats.contains('shp')) result = 'yes';
String protocols = doc.linkProtocol.join('|').toLowerCase();
if (protocols.contains('esri') || protocols.contains('ogc')) result = 'yes';
emit(result);`
    )
  }

  protected getAggregations(): AggregationsParams {
    return {
      isSpatial: {
        type: 'terms',
        limit: 2,
        field: 'isSpatial',
        sort: ['asc', 'key'],
      },
    }
  }

  protected async getBucketLabel(bucket: TermBucket) {
    return firstValueFrom(
      this.translateService.get(`search.filters.isSpatial.${bucket.term}`)
    )
  }

  getFiltersForValues(values: FieldValue[]): Observable<FieldFilters> {
    const isSpatial: FieldFilterByValues = {}
    if (values.length > 0) isSpatial[values[values.length - 1]] = true
    return of({
      isSpatial,
    })
  }

  getValuesForFilter(filters: FieldFilters): Observable<FieldValue[]> {
    const filter = filters.isSpatial
    if (!filter) return of([])
    const keys = Object.keys(filter)
    return of(keys.length ? [keys[0]] : [])
  }
}

marker('editor.record.form.field.flags.IS_REFERENCE_DATASET')

export class RecordFlagsSearchField extends SimpleSearchField {
  private translateService = this.injector.get(TranslateService)

  constructor(injector: Injector) {
    super('cat.keyword', injector, 'asc')
    this.includeValues = RECORD_FLAGS.map(flagToCategory)
  }

  protected async getBucketLabel(bucket: TermBucket) {
    return firstValueFrom(
      this.translateService.get(
        `editor.record.form.field.flags.${categoryToFlag(bucket.term.toString())}`
      )
    )
  }

  getAvailableValues(): Observable<FieldAvailableValue[]> {
    return super.getAvailableValues().pipe(
      map((values) =>
        values
          .map((v) => ({
            ...v,
            value: categoryToFlag(v.value.toString()) as string,
          }))
          .filter((v) => v.value !== null)
      )
    )
  }

  getFiltersForValues(values: FieldValue[]): Observable<FieldFilters | string> {
    return super.getFiltersForValues(
      values.filter((v) => v !== '').map((v) => flagToCategory(v.toString()))
    )
  }

  getValuesForFilter(filters: FieldFilters): Observable<FieldValue[]> {
    return super
      .getValuesForFilter(filters)
      .pipe(
        map((values) =>
          (values as string[])
            .map(categoryToFlag)
            .filter((flag) => flag !== null)
        )
      )
  }
}

marker('search.filters.license.pddl')
marker('search.filters.license.odbl')
marker('search.filters.license.odc-by')
marker('search.filters.license.cc-by-sa')
marker('search.filters.license.cc-by')
marker('search.filters.license.cc-zero')
marker('search.filters.license.etalab-v2')
marker('search.filters.license.etalab')
marker('search.filters.license.unknown')

// Note: values are inspired from https://doc.data.gouv.fr/moissonnage/licences/
export class LicenseSearchField extends SimpleSearchField {
  private translateService = this.injector.get(TranslateService)

  constructor(injector: Injector) {
    super('license', injector, 'asc')
    this.esService.registerRuntimeField(
      'license',
      `String raw = '';
if (doc.containsKey('licenseObject.default.keyword') && doc['licenseObject.default.keyword'].length > 0)
  raw += doc['licenseObject.default.keyword'].join('|').toLowerCase();
if (doc.containsKey('MD_LegalConstraintsUseLimitationObject.default.keyword') && doc['MD_LegalConstraintsUseLimitationObject.default.keyword'].length > 0)
  raw += doc['MD_LegalConstraintsUseLimitationObject.default.keyword'].join('|').toLowerCase();

boolean unknown = true;
if (raw.contains('pddl') || raw.contains('public domain dedication and licence')) {
  unknown = false;
  emit('pddl');
}
if (raw.contains('odbl') || raw.contains('open database license')) {
  unknown = false;
  emit('odbl');
}
if (raw.contains('odc-by') || raw.contains('opendatacommons.org/licenses/by/summary/"')) {
  unknown = false;
  emit('odc-by');
}

if (raw.contains('cc-by-sa') || raw.contains('creative commons attribution share-alike')) {
  unknown = false;
  emit('cc-by-sa');
} else if (raw.contains('cc-by') || raw.contains('cc by') || raw.contains('creative commons attribution')) {
  unknown = false;
  emit('cc-by');
} else if (raw.contains('cc0') || raw.contains('cc-0') || raw.contains('cczero') || raw.contains('cc-zero')) {
  unknown = false;
  emit('cc-zero');
}

if (raw.contains('etalab') && (raw.contains('v2') || raw.contains('2.0'))) {
  unknown = false;
  emit('etalab-v2');
} else if (raw.contains('open licence') || raw.contains('licence ouverte') || raw.contains('licence_ouverte')) {
  unknown = false;
  emit('etalab');
}

if(unknown) emit('unknown');`
    )
  }

  protected getAggregations(): AggregationsParams {
    return {
      license: {
        type: 'terms',
        limit: 10,
        field: 'license',
        sort: ['desc', 'count'],
      },
    }
  }

  protected async getBucketLabel(bucket: TermBucket) {
    return firstValueFrom(
      this.translateService.get(`search.filters.license.${bucket.term}`)
    )
  }
}

// This will use the OrganizationsServiceInterface
// Field values are the organization names
export class OrganizationSearchField implements AbstractSearchField {
  private orgsService = this.injector.get(OrganizationsServiceInterface)

  constructor(private injector: Injector) {}

  getFiltersForValues(values: FieldValue[]): Observable<FieldFilters> {
    const organisations$ = values.length
      ? this.orgsService.organisations$
      : of([])
    return organisations$.pipe(
      map((orgs) =>
        values
          .map((name) => orgs.find((org) => org.name === name))
          .filter((org) => org !== undefined)
      ),
      switchMap((selectedOrgs) =>
        this.orgsService.getFiltersForOrgs(selectedOrgs)
      )
    )
  }

  getValuesForFilter(filters: FieldFilters): Observable<FieldValue[]> {
    return this.orgsService
      .getOrgsFromFilters(filters)
      .pipe(map((orgs) => orgs.map((org) => org.name)))
  }

  getAvailableValues(): Observable<FieldAvailableValue[]> {
    // sort values by alphabetical order
    return this.orgsService.organisations$.pipe(
      map((organisations) =>
        organisations.map((org) => ({
          label: `${org.name} (${org.recordCount})`,
          value: org.name,
        }))
      ),
      map((values) =>
        values.sort((a, b) => new Intl.Collator().compare(a.label, b.label))
      )
    )
  }

  getType(): FieldType {
    return 'values'
  }
}
export class OwnerSearchField extends SimpleSearchField {
  constructor(injector: Injector) {
    super('owner', injector, 'asc')
  }

  getAvailableValues(): Observable<FieldAvailableValue[]> {
    return of([])
  }
}

export class UserSearchField extends SimpleSearchField {
  constructor(injector: Injector) {
    super('userinfo.keyword', injector, 'asc')
  }

  getAvailableValues(): Observable<FieldAvailableValue[]> {
    return super.getAvailableValues().pipe(
      map((values) =>
        values.map((v) => ({
          ...v,
          label: formatUserInfo(v.label, true) as string,
        }))
      )
    )
  }
}

export class DateRangeSearchField extends SimpleSearchField {
  constructor(
    protected esFieldName: string,
    protected injector: Injector,
    protected order: 'asc' | 'desc' = 'asc',
    protected orderType: 'key' | 'count' = 'key'
  ) {
    super(esFieldName, injector, order, orderType)
  }

  getAvailableValues(): Observable<FieldAvailableValue[]> {
    // TODO: return an array of dates to show which one are available in the date picker
    return of([])
  }

  getType(): FieldType {
    return 'dateRange'
  }
}

// treats a resource's creation/revision dates as an interval (its min and max), so a record matches
// when that interval intersects the filter range, not just when a single date falls inside it
export class ResourceCreationRevisionDateSearchField extends DateRangeSearchField {
  constructor(injector: Injector, order: 'asc' | 'desc' = 'desc') {
    super('resourceCreationRevisionDate', injector, order)
    const dateSourceFields = [
      'creationDateForResource',
      'revisionDateForResource',
    ]
    const collectSortedDates = dateSourceFields
      .map(
        (field) => `if (doc.containsKey('${field}')) {
  for (def date : doc['${field}']) { dates.add(date.millis); }
}`
      )
      .join('\n')

    this.esService.registerRuntimeField(
      'resourceCreationRevisionDateMin',
      `def dates = [];
${collectSortedDates}
if (dates.length > 0) { dates.sort(null); emit(dates[0]); }`,
      'date'
    )
    this.esService.registerRuntimeField(
      'resourceCreationRevisionDateMax',
      `def dates = [];
${collectSortedDates}
if (dates.length > 0) { dates.sort(null); emit(dates[dates.length - 1]); }`,
      'date'
    )
  }
}

export class BoundingBoxSearchField extends SimpleSearchField {
  getAvailableValues(): Observable<FieldAvailableValue[]> {
    return of([])
  }

  getFiltersForValues(values: FieldValue[]): Observable<FieldFilters> {
    return of({
      [this.fieldIdentifier]: values.map(Number) as BoundingBox,
    })
  }

  getValuesForFilter(filters: FieldFilters): Observable<FieldValue[]> {
    const filter = filters[this.fieldIdentifier]
    return of(isBoundingBox(filter) ? filter : [])
  }

  getType(): FieldType {
    return 'spatialExtent'
  }
}

marker('search.filters.availableServices.view')
marker('search.filters.availableServices.download')

export class AvailableServicesField extends SimpleSearchField {
  private translateService = this.injector.get(TranslateService)

  constructor(injector: Injector) {
    super('availableServices', injector, 'asc')
  }

  linkProtocolViewFilter = '/OGC:WMT?S.*/'
  linkProtocolDownloadFilter = '/OGC:WFS.*/'

  protected async getBucketLabel(bucket: TermBucket) {
    return firstValueFrom(
      this.translateService.get(
        `search.filters.availableServices.${bucket.term}`
      )
    )
  }

  protected getAggregations(): AggregationsParams {
    return {
      availableServices: {
        type: 'filters',
        filters: {
          view: `+linkProtocol:${this.linkProtocolViewFilter}`,
          download: `+linkProtocol:${this.linkProtocolDownloadFilter}`,
        },
      },
    }
  }

  getFiltersForValues(values: FieldValue[]): Observable<FieldFilters> {
    const filters: FieldFilterByValues = {}
    if (values.includes('view')) filters[this.linkProtocolViewFilter] = true
    if (values.includes('download'))
      filters[this.linkProtocolDownloadFilter] = true

    return of({
      linkProtocol: filters,
    })
  }

  getValuesForFilter(filters: FieldFilters): Observable<FieldValue[]> {
    const linkFilter = filters.linkProtocol as FieldFilterByValues
    if (!linkFilter) return of([])
    const values: FieldValue[] = []
    if (linkFilter[this.linkProtocolViewFilter]) values.push('view')
    if (linkFilter[this.linkProtocolDownloadFilter]) values.push('download')
    return of(values)
  }
}

/**
 * This class is meant to be used with the legacy filter on `resourceType` (now deprecated, the use of `recordKind` field is recommended).
 * Since creating filters on the same ES field is not possible, in order to make the resource type filter still working,
 * we create an ES on the fly: `resourceTypeLegacy` that references the `resourceType` under the hood.
 * @deprecated Use `recordKind` field instead.
 */
export class ResourceTypeLegacyField extends TranslatedSearchField {
  constructor(injector: Injector) {
    super('resourceTypeLegacy', injector, 'asc')

    // Ask ES to create a field on the fly: 'resourceTypeLegacy' that is in fact, 'resourceType'
    this.esService.registerRuntimeField(
      'resourceTypeLegacy',
      `for (resourceType in doc.resourceType) { emit(resourceType) }`
    )
  }
}

export class RecordKindField extends SimpleSearchField {
  TYPE_MAPPING: Record<string, string[]> = {
    dataset: [...PossibleResourceTypesDefinition.dataset, 'featureCatalog'],
    service: ['service'],
    reuse: [
      ...Object.entries(PossibleResourceTypes)
        .filter(([_, v]) => v === 'reuse')
        .map(([k]) => k), // = ['application', 'map', 'staticMap', 'interactiveMap', ...]
      'dataset', // allow datasets and documents to be filtered as 'reuse' by cl_presentationForm
      'document',
    ],
  }

  constructor(injector: Injector) {
    super('resourceType', injector, 'asc')
  }

  getAvailableValues(): Observable<FieldAvailableValue[]> {
    // simplified as available values now depend on 'resourceType' and 'cl_presentationForm' fields
    return of([
      {
        label: 'dataset',
        value: 'dataset',
      },
      {
        label: 'service',
        value: 'service',
      },
      {
        label: 'reuse',
        value: 'reuse',
      },
    ])
  }

  getFiltersForValues(values: FieldValue[]): Observable<FieldFilters | string> {
    const filters: FieldFilters = {
      [this.fieldIdentifier]: values.reduce<FieldFilterByValues>(
        (acc, value) => {
          if (value === '') return { ...acc, [value]: true }

          const keysToAdd = this.TYPE_MAPPING[value] || [value]
          keysToAdd.forEach((key) => (acc[key] = true))

          return acc
        },
        {}
      ),
    }

    const presentationFormFilter: FieldFilterByValues = {}
    if (values.includes('reuse') && !values.includes('dataset')) {
      filters['gn-ui-crossFieldFilter'] =
        `(resourceType:("dataset" OR "document") AND cl_presentationForm.key:("mapDigital" OR "mapHardcopy")) OR resourceType:("application" OR "interactiveMap" OR "map" OR "map/static" OR "map/interactive" OR "map-interactive" OR "map-static" OR "mapDigital" OR "mapHardcopy" OR "staticMap")`
    } else if (values.includes('dataset') && !values.includes('reuse')) {
      presentationFormFilter['mapDigital'] = false
      presentationFormFilter['mapHardcopy'] = false
    }

    if (Object.keys(presentationFormFilter).length > 0) {
      filters['cl_presentationForm.key'] = presentationFormFilter
    }

    return of(filters)
  }

  getValuesForFilter(filters: FieldFilters): Observable<FieldValue[]> {
    const filter = filters[this.fieldIdentifier]
    if (!filter) return of([])

    const activeValues = getActiveValues(filter)
    const activeTypes = Object.keys(this.TYPE_MAPPING).filter((type) =>
      this.TYPE_MAPPING[type].every((t) => activeValues.includes(t))
    )

    // Allow unknown values eg. 'type=somethingnotexist' (for UI to select none)
    const allTypes = Object.values(this.TYPE_MAPPING).flat()
    const unknownValues = activeValues.filter(
      (value) => !allTypes.includes(value)
    )

    return of([...activeTypes, ...unknownValues])
  }
}
