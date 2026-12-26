import {
  getArrayItem,
  getAsArray,
  getAsUrl,
  getFirstValue,
  mapContact,
  mapKeywords,
  selectFallback,
  selectFallbackFields,
  selectField,
  selectTranslatedField,
  selectTranslatedValue,
  SourceWithUnknownProps,
  toDate,
} from './atomic-operations'
import { MetadataUrlService } from './metadata-url.service'
import { inject, Injectable } from '@angular/core'
import { getAssociationTypeFromCode } from '../iso19139/utils/association-type.mapper'
import { getStatusFromStatusCode } from '../iso19139/utils/status.mapper'
import { getUpdateFrequencyFromFrequencyCode } from '../iso19139/utils/update-frequency.mapper'
import {
  AssociatedRecord,
  CatalogRecord,
  Constraint,
  DatasetFeatureType,
  DatasetSpatialExtent,
  OnlineResource,
  OnlineResourceType,
} from '@geonetwork-ui/common/domain/model/record'
import { matchProtocol } from '../common/distribution.mapper'
import { FeatureType, REFERENCE_DATASET_CATEGORY, Thesaurus } from './types'
import {
  getResourceType,
  getReusePresentationForm,
  getReuseType,
} from '../common/resource-types'
import { TranslateService } from '@ngx-translate/core'
import { toLang2, toLang3 } from '@geonetwork-ui/util/i18n'

type ESResponseSource = SourceWithUnknownProps

type EsFieldMapperFn = (
  output: Partial<CatalogRecord>,
  source: ESResponseSource
) => Partial<CatalogRecord>

@Injectable({
  providedIn: 'root',
})
export class Gn4FieldMapper {
  private metadataUrlService = inject(MetadataUrlService)
  private translateService = inject(TranslateService)

  private get getLocalizedIndexKey() {
    return `lang${toLang3(this.translateService.getCurrentLang())}`
  }

  protected fields: Record<string, EsFieldMapperFn> = {
    id: (output, source) =>
      this.addExtra({ id: selectField(source, 'id') }, output),
    uuid: (output, source) => {
      const uuid = selectField<string>(source, 'uuid')
      const landingPage = getAsUrl(
        this.metadataUrlService.getUrl(uuid as string)
      )
      return {
        ...output,
        uniqueIdentifier: uuid,
        landingPage,
      } as Partial<CatalogRecord>
    },
    qualityScore: (output, source) =>
      this.addExtra(
        { qualityScore: selectField(source, 'qualityScore') },
        output
      ),
    resourceTitleObject: (output, source) => ({
      ...output,
      title: selectFallback(
        selectTranslatedField<string>(
          source,
          'resourceTitleObject',
          this.getLocalizedIndexKey
        ),
        'no title'
      ),
    }),
    resourceAbstractObject: (output, source) => ({
      ...output,
      abstract: selectFallback(
        selectTranslatedField(
          source,
          'resourceAbstractObject',
          this.getLocalizedIndexKey
        ),
        this.translateService.instant('record.metadata.abstract.empty')
      ),
    }),
    overview: (output, source) => {
      const firstOverview = getFirstValue(selectField(source, 'overview'))
      const description = selectTranslatedValue<string>(
        selectField(firstOverview, 'text'),
        this.getLocalizedIndexKey
      )
      return {
        ...output,
        overviews: [
          {
            url: getAsUrl(selectFallbackFields(firstOverview, 'url', 'data')),
            ...(description ? { description } : {}),
          },
        ],
      } as Partial<CatalogRecord>
    },
    cl_topic: (output, source) => ({
      ...output,
      topics: [
        ...(output.topics || []),
        ...getAsArray(
          selectField<SourceWithUnknownProps[]>(source, 'cl_topic')
        ).map(
          (topic) =>
            selectTranslatedValue<string>(
              topic,
              this.getLocalizedIndexKey
            ) as string
        ),
      ],
    }),
    cl_status: (output, source) => ({
      ...output,
      status: getStatusFromStatusCode(
        selectField(getFirstValue(selectField(source, 'cl_status')), 'key')
      ),
    }),
    cl_maintenanceAndUpdateFrequency: (output, source) =>
      ({
        ...output,
        updateFrequency: getUpdateFrequencyFromFrequencyCode(
          selectField(
            getFirstValue(
              selectField(source, 'cl_maintenanceAndUpdateFrequency')
            ),
            'key'
          )
        ),
      }) as Partial<CatalogRecord>,
    creationDateForResource: (output, source) => ({
      ...output,
      resourceCreated: toDate(
        getFirstValue(selectField<string>(source, 'creationDateForResource'))
      ),
    }),
    revisionDateForResource: (output, source) => ({
      ...output,
      resourceUpdated: toDate(
        getFirstValue(selectField<string>(source, 'revisionDateForResource'))
      ),
    }),
    publicationDateForResource: (output, source) => ({
      ...output,
      resourcePublished: toDate(
        selectField<string>(source, 'publicationDateForResource')
      ),
    }),
    createDate: (output, source) => ({
      ...output,
      recordCreated: toDate(selectField<string>(source, 'createDate')),
    }),
    changeDate: (output, source) => ({
      ...output,
      recordUpdated: toDate(selectField<string>(source, 'changeDate')),
    }),
    publicationDate: (output, source) => ({
      ...output,
      recordPublished: toDate(selectField<string>(source, 'publicationDate')),
    }),
    resourceLanguage: (output, source) => {
      const langList = getAsArray(
        selectField<string>(source, 'resourceLanguage')
      )
      const languages = langList.map(toLang2)
      const defaultLanguage = output.defaultLanguage ?? languages[0] ?? null // set the first language as main one as fallback

      return {
        ...output,
        defaultLanguage,
      } as Partial<CatalogRecord>
    },
    otherLanguage: (output, source) => {
      const langList = getAsArray(selectField<string>(source, 'otherLanguage'))
      const languages = langList.map(toLang2)
      const defaultLanguage = output.defaultLanguage ?? languages[0] ?? null
      const otherLanguages = languages.filter(
        (lang) => lang !== defaultLanguage
      )

      return {
        ...output,
        otherLanguages,
      } as Partial<CatalogRecord>
    },
    mainLanguage: (output, source) => {
      const language = selectField<string>(source, 'mainLanguage')
      return {
        ...output,
        defaultLanguage: language ? toLang2(language) : null,
      }
    },
    link: (output, source) => {
      const rawLinks = getAsArray(
        selectField<SourceWithUnknownProps[]>(source, 'link')
      )
      const onlineResources = rawLinks
        .map((link) => this.mapLink(link))
        .filter((v) => v !== null)
      return {
        ...output,
        onlineResources,
      } as CatalogRecord
    },
    contact: (output, source) => ({
      ...output,
      contacts: [
        mapContact(
          getFirstValue(selectField(source, 'contact')),
          this.getLocalizedIndexKey
        ),
      ],
    }),
    contactForResource: (output, source) => ({
      ...output,
      contactsForResource: [
        ...('contactsForResource' in output &&
        Array.isArray(output.contactsForResource)
          ? output.contactsForResource
          : []),
        ...getAsArray(selectField(source, 'contactForResource')).map(
          (contact) => mapContact(contact, this.getLocalizedIndexKey)
        ),
      ],
    }),
    sourceCatalogue: (output, source) => {
      return this.addExtra(
        {
          catalogUuid: selectFallback(
            selectField(source, 'sourceCatalogue'),
            'no title'
          ),
        },
        output
      )
    },
    allKeywords: (output, source) => ({
      ...output,
      keywords: mapKeywords(
        selectField<Record<string, Thesaurus>>(source, 'allKeywords'),
        this.getLocalizedIndexKey,
        source
      ),
    }),
    inspireTheme: (output, source) => ({
      ...output,
      topics: [
        ...(output.topics || []),
        ...getAsArray(selectField(source, 'inspireTheme_syn')),
      ],
    }),
    MD_ConstraintsUseLimitationObject: (output, source) =>
      this.constraintField(
        'other',
        output,
        getAsArray(selectField(source, 'MD_ConstraintsUseLimitationObject'))
      ),
    MD_LegalConstraintsUseLimitationObject: (output, source) =>
      this.constraintField(
        'legal',
        output,
        getAsArray(
          selectField(source, 'MD_LegalConstraintsUseLimitationObject')
        )
      ),
    MD_LegalConstraintsOtherConstraintsObject: (output, source) =>
      this.constraintField(
        'legal',
        output,
        getAsArray(
          selectField(source, 'MD_LegalConstraintsOtherConstraintsObject')
        )
      ),
    MD_SecurityConstraintsUseLimitationObject: (output, source) =>
      this.constraintField(
        'security',
        output,
        getAsArray(
          selectField(source, 'MD_SecurityConstraintsUseLimitationObject')
        )
      ),
    licenseObject: (output, source) =>
      this.constraintField(
        'license',
        output,
        getAsArray(selectField(source, 'licenseObject'))
      ),
    lineageObject: (output, source) =>
      ({
        ...output,
        lineage: selectTranslatedField(
          source,
          'lineageObject',
          this.getLocalizedIndexKey
        ),
      }) as Partial<CatalogRecord>,
    userSavedCount: (output, source) =>
      this.addExtra(
        {
          favoriteCount: parseInt(
            selectField<string>(source, 'userSavedCount') as string
          ),
        },
        output
      ),
    isOpenData: (output, source) =>
      this.addExtra(
        {
          isOpenData: selectField(source, 'isOpenData') !== 'false',
        },
        output
      ),
    featureTypes: (output, source) => {
      const featureTypes = getAsArray(selectField(source, 'featureTypes'))
      if (!featureTypes.length) return output
      return {
        ...output,
        featureTypeDescriptions: this.featureTypesField(featureTypes),
      }
    },
    related: (output, source) => {
      const related = <SourceWithUnknownProps>selectField(source, 'related')
      const fcatSource = selectField(
        getFirstValue(selectField(related, 'fcats')) ?? {},
        '_source'
      )
      const featureCatalogIdentifier = selectField<string>(
        <SourceWithUnknownProps>fcatSource,
        'uuid'
      )
      const sourceOfLinks = getAsArray(selectField(related, 'hassources'))
      const sourceOfIdentifiers: string[] = sourceOfLinks
        .filter((link) => link['origin'] === 'catalog')
        .map((link) => {
          return selectField<string>(
            selectField(<SourceWithUnknownProps>link, '_source'),
            'uuid'
          ) as string
        })
      const siblingLinks = getAsArray(selectField(related, 'siblings'))
      const siblings: AssociatedRecord[] = siblingLinks
        .filter((link) => link['origin'] === 'catalog')
        .map((link) => ({
          uniqueIdentifier: selectField<string>(
            selectField(<SourceWithUnknownProps>link, '_source'),
            'uuid'
          ) as string,
          associationType: getAssociationTypeFromCode(
            selectField<string>(
              selectField(<SourceWithUnknownProps>link, 'properties'),
              'associationType'
            )
          ),
        }))
      const associatedLinks = getAsArray(selectField(related, 'associated'))
      const associatedIdentifiers: string[] = associatedLinks
        .filter((link) => link['origin'] === 'catalog')
        .map((link) => {
          return selectField<string>(
            selectField(<SourceWithUnknownProps>link, '_source'),
            'uuid'
          ) as string
        })
        .filter(
          (uuid) =>
            !siblings.some((sibling) => sibling.uniqueIdentifier === uuid)
        )
      const extraValues: Record<
        string,
        string | string[] | AssociatedRecord[]
      > = {}
      if (featureCatalogIdentifier) {
        extraValues.featureCatalogIdentifier = featureCatalogIdentifier
      }
      if (sourceOfIdentifiers && sourceOfIdentifiers.length > 0) {
        extraValues.sourceOfIdentifiers = sourceOfIdentifiers
      }
      if (associatedIdentifiers && associatedIdentifiers.length > 0) {
        extraValues.associatedIdentifiers = associatedIdentifiers
      }
      if (siblings && siblings.length > 0) {
        extraValues.siblings = siblings
      }
      return Object.keys(extraValues).length > 0
        ? this.addExtra(extraValues, output)
        : output
    },
    recordLink: (output, source) => {
      const recordLinks = getAsArray(
        selectField<SourceWithUnknownProps[]>(source, 'recordLink')
      )
      const sourcesIdentifiers: string[] = recordLinks
        .filter(
          (link) => link['origin'] === 'catalog' && link['type'] === 'sources'
        )
        .map(
          (link) =>
            selectField<string>(<SourceWithUnknownProps>link, 'to') as string
        )

      return sourcesIdentifiers && sourcesIdentifiers.length > 0
        ? this.addExtra(
            {
              sourcesIdentifiers,
            },
            output
          )
        : output
    },
    isPublishedToAll: (output, source) =>
      this.addExtra(
        {
          isPublishedToAll: selectField(source, 'isPublishedToAll'),
        },
        output
      ),
    isHarvested: (output, source) =>
      this.addExtra(
        {
          isHarvested: selectField(source, 'isHarvested') !== 'false',
        },
        output
      ),
    edit: (output, source) =>
      this.addExtra(
        {
          edit: selectField(source, 'edit'),
        },
        output
      ),
    cat: (output, source) =>
      this.addExtra(
        {
          isReferenceDataset: getAsArray(selectField(source, 'cat')).includes(
            REFERENCE_DATASET_CATEGORY
          ),
        },
        output
      ),
    userinfo: (output, source) =>
      this.addExtra(
        {
          ownerInfo: selectField(source, 'userinfo'),
        },
        output
      ),
    resourceType: (output, source) => {
      const resourceType = getFirstValue(selectField(source, 'resourceType'))
      const presentationForms = getAsArray(
        selectField(source, 'cl_presentationForm')
      ).map((presentationForm) => presentationForm.key) as string[]
      const type = getReusePresentationForm(presentationForms) || resourceType
      const kind = getResourceType(type)
      const reuseType = getReuseType(type)
      return {
        ...output,
        kind,
        ...(reuseType && { reuseType }),
      } as CatalogRecord
    },
    geom: (output, source) => {
      const geoms = getAsArray(selectField(source, 'geom'))
      const shapes = getAsArray(selectField(source, 'shape'))
      const extentDescriptions = getAsArray(
        selectField(source, 'extentDescriptionObject')
      )
      const spatialExtents = getAsArray(selectField(source, 'spatialExtents'))
      return {
        ...output,
        spatialExtents: [
          ...spatialExtents,
          ...geoms.map((geom, index) => {
            const description = selectTranslatedValue(
              getArrayItem(extentDescriptions, index),
              this.getLocalizedIndexKey
            )
            const geometry = shapes[index] ?? geom
            return {
              ...(description !== null ? { description } : null),
              geometry,
            } as DatasetSpatialExtent
          }),
        ],
      }
    },
    resourceTemporalExtentDateRange: (output, source) => {
      const ranges = getAsArray(
        selectField(source, 'resourceTemporalExtentDateRange')
      )
      return {
        ...output,
        temporalExtents: ranges.map((range) => {
          const start = selectField(range, 'gte')
          const end = selectField(range, 'lte')
          return {
            ...(start !== null ? { start: toDate(start) } : null),
            ...(end !== null ? { end: toDate(end) } : null),
          }
        }),
      } as Partial<CatalogRecord>
    },
    resourceIdentifier: (output, source) => {
      const identifiers = getAsArray(selectField(source, 'resourceIdentifier'))

      if (!identifiers.length) return output

      const mappedIdentifiers = identifiers
        .map((id) => {
          const code = selectField<string>(id, 'code')
          const codeSpace = selectField<string>(id, 'codeSpace')
          const link = selectField<string>(id, 'link')

          return {
            code,
            ...(codeSpace && { codeSpace }),
            ...(link && { url: link }),
          }
        })
        .filter((id) => id !== null)

      if (!mappedIdentifiers.length) return output

      return {
        ...output,
        resourceIdentifiers: mappedIdentifiers,
      } as Partial<CatalogRecord>
    },
  }

  private genericField = (output: Partial<CatalogRecord>) => output

  private featureTypesField = (
    featureTypes: FeatureType[]
  ): Array<DatasetFeatureType> =>
    featureTypes.map((featureType) => ({
      name: featureType.typeName ?? '',
      ...(featureType.definition && {
        description: featureType.definition,
      }),
      attributes: getAsArray<FeatureType['attributeTable'][number]>(
        featureType.attributeTable ?? []
      ).map((attr) => {
        const values = (attr.values ?? [])
          .filter((value) => value.code || value.label)
          .map((value) => ({
            value: value.code || '',
            ...(value.label && { label: value.label }),
          }))
        return {
          name: attr.name ?? '',
          ...(attr.definition && { description: attr.definition }),
          ...(attr.code && { code: attr.code }),
          ...(attr.type && { type: attr.type }),
          ...(values.length > 0 && { values }),
        }
      }),
    }))

  private constraintField = (
    type: 'license' | 'legal' | 'security' | 'other',
    output: Partial<CatalogRecord>,
    constraintArray: SourceWithUnknownProps[]
  ) => {
    let outputField:
      | 'licenses'
      | 'legalConstraints'
      | 'securityConstraints'
      | 'otherConstraints'
    switch (type) {
      case 'license':
        outputField = 'licenses'
        break
      case 'legal':
        outputField = 'legalConstraints'
        break
      case 'security':
        outputField = 'securityConstraints'
        break
      case 'other':
        outputField = 'otherConstraints'
        break
    }
    const outputArray = (
      outputField in output ? output[outputField] : []
    ) as Constraint[]
    outputArray.push(
      ...constraintArray.map((item) => {
        const text = selectTranslatedValue(
          item,
          this.getLocalizedIndexKey
        ) as string
        const url = getAsUrl(selectField(item, 'link'))
        return {
          text,
          ...(url ? { url } : {}),
        }
      })
    )
    const result = {
      ...output,
      [outputField]: outputArray,
    }
    return result
  }

  getMappingFn(fieldName: string) {
    return fieldName in this.fields ? this.fields[fieldName] : this.genericField
  }

  getLinkType(url: string, protocol?: string | null): OnlineResourceType {
    if (!protocol) {
      return 'link'
    }
    if (
      (/^ESRI:REST/.test(protocol) && /FeatureServer/.test(url)) ||
      /^OGC:WMS/.test(protocol) ||
      /^OGC:WFS/.test(protocol) ||
      /^OGC:WMTS/.test(protocol) ||
      /TMS/i.test(protocol) ||
      /ogc\W*api\W*features/i.test(protocol) ||
      /^DB:POSTGIS/i.test(protocol) ||
      /stac\W*items/i.test(protocol) ||
      (/^WWW:DOWNLOAD-/.test(protocol) && /data.geopf.fr/.test(url)) // TO DO : change with the good protocol when decided
    ) {
      return 'service'
    }
    if (/^WWW:DOWNLOAD/.test(protocol)) {
      return 'download'
    }
    return 'link'
  }

  mapLink = (sourceLink: SourceWithUnknownProps): OnlineResource | null => {
    const url = getAsUrl(
      selectFallback(
        selectTranslatedField<string>(
          sourceLink,
          'urlObject',
          this.getLocalizedIndexKey
        ),
        selectField<string>(sourceLink, 'url')
      )
    )
    const name = selectFallback(
      selectTranslatedField<string>(
        sourceLink,
        'nameObject',
        this.getLocalizedIndexKey
      ),
      selectField<string>(sourceLink, 'name')
    )
    const description = selectFallback(
      selectTranslatedField<string>(
        sourceLink,
        'descriptionObject',
        this.getLocalizedIndexKey
      ),
      selectField<string>(sourceLink, 'description')
    )
    const descriptionLink = selectField<{ link: string }>(
      sourceLink,
      'descriptionObject'
    )
    const accessRestricted =
      descriptionLink &&
      'link' in descriptionLink &&
      descriptionLink.link.toString().includes('#MD_RestrictionCode_restricted')
    // no url: fail early
    if (url === null) {
      // TODO: collect errors at the record level?
      console.warn('A link without valid URL was found', sourceLink)
      return null
    }

    const protocol = selectField<string>(sourceLink, 'protocol')
    const type = this.getLinkType(url.toString(), protocol)
    const accessServiceProtocol = matchProtocol(protocol)
    const mimeTypeMatches =
      protocol && protocol.match(/^WWW:DOWNLOAD:(.+\/.+)$/)
    const mimeType = mimeTypeMatches && mimeTypeMatches[1]

    const distribution = {
      ...(name && { name }),
      ...(description && { description }),
    }
    switch (type) {
      case 'service':
        return {
          ...distribution,
          type,
          url: url,
          accessServiceProtocol,
          accessRestricted: accessRestricted as boolean,
        }
      case 'link':
        return {
          ...distribution,
          type,
          url: url,
        }
      case 'download':
        return {
          ...distribution,
          type,
          url: url,
          ...(mimeType && { mimeType }),
        }
      case 'endpoint':
        return {
          ...distribution,
          type,
          url: url,
          accessServiceProtocol: accessServiceProtocol,
        }
    }
  }

  private addExtra = (value: object, output: Partial<CatalogRecord>) => ({
    ...output,
    extras: { ...(output.extras || {}), ...value },
  })
}
