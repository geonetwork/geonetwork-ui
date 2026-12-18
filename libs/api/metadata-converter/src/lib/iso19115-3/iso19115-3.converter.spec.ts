/* eslint-disable @typescript-eslint/ban-ts-comment */
import { Iso191153Converter } from './iso19115-3.converter'
import LINKED_CONTACTS from '../fixtures/linked-contacts.iso19115-3.xml'
import { parseXmlString, xmlToString } from '../xml-utils'
// @ts-ignore
import GENERIC_DATASET from '../fixtures/generic-dataset.iso19115-3.xml'
// @ts-ignore
import GENERIC_DATASET_PLUS_METAWAL_DATASET from '../fixtures/generic-dataset+metawal.iso19115-3.xml'
// @ts-ignore
import METAWAL_DATASET from '../fixtures/metawal.iso19115-3.dataset.xml'
// @ts-ignore
import METAWAL_SERVICE from '../fixtures/metawal.iso19115-3.service.xml'
// @ts-ignore
import SEXTANT_CURRENTS_DATASET from '../fixtures/sextant.iso19115-3.dataset.xml'
// @ts-ignore
import { WALLONIE_SERVICE_NAPITSWALLONIA_RECORD } from '../fixtures/wallonie.records.service+napitswallonia'
// @ts-ignore
import WALLONIE_SERVICE_NAPITSWALLONIA from '../fixtures/wallonie.iso19115-3.service+napitswallonia.xml'
// @ts-ignore
import WALLONIE_REUSE_SPW from '../fixtures/wallonie.iso19115-3.reuse+spw.xml'
// @ts-ignore
import { WALLONIE_REUSE_SPW_RECORD } from '../fixtures/wallonie.records.reuse'
// @ts-ignore
import MEL_FEATURECATALOG_DATASET from '../fixtures/mel.iso19115-3.dataset+featurecatalog.xml'
// @ts-ignore
import MEL_FEATURECATALOG_DATASET_EDITED from '../fixtures/mel.iso19115-3.dataset+featurecatalog-edited.xml'
import {
  MEL_FEATURECATALOG_DATASET_RECORD,
  MEL_FEATURECATALOG_DATASET_RECORD_EDITED,
} from '../fixtures/mel.records.dataset+featurecatalog'

import {
  METAWAL_DATASET_RECORD,
  METAWAL_SERVICE_RECORD,
} from '../fixtures/metawal.records'
import { GENERIC_DATASET_RECORD } from '../fixtures/generic.records'
import { SEXTANT_CURRENTS_DATASET_RECORD } from '../fixtures/sextant.records'

// this makes the xml go through the same formatting as the converter
function formatXml(xmlString: string) {
  return xmlToString(parseXmlString(xmlString))
}

describe('ISO19115-3 converter', () => {
  let converter: Iso191153Converter

  beforeEach(() => {
    converter = new Iso191153Converter()
  })

  describe('from XML to model', () => {
    it('produces the corresponding record (metawal dataset)', async () => {
      const record = await converter.readRecord(METAWAL_DATASET)
      expect(record).toStrictEqual(METAWAL_DATASET_RECORD)
    })
    it('produces the corresponding record (metawal service)', async () => {
      const record = await converter.readRecord(METAWAL_SERVICE)
      expect(record).toStrictEqual(METAWAL_SERVICE_RECORD)
    })
    it('produces the corresponding record (sextant dataset)', async () => {
      const record = await converter.readRecord(SEXTANT_CURRENTS_DATASET)
      expect(record).toStrictEqual(SEXTANT_CURRENTS_DATASET_RECORD)
    })
    it('produces the corresponding record (wallonie napitswallonia service)', async () => {
      const record = await converter.readRecord(WALLONIE_SERVICE_NAPITSWALLONIA)
      expect(record).toStrictEqual(WALLONIE_SERVICE_NAPITSWALLONIA_RECORD)
    })
    it('produces the corresponding record (wallonie spw reuse)', async () => {
      const record = await converter.readRecord(WALLONIE_REUSE_SPW)
      expect(record).toStrictEqual(WALLONIE_REUSE_SPW_RECORD)
    })
    it('produces the corresponding record (mel dataset with feature catalog)', async () => {
      const record = await converter.readRecord(MEL_FEATURECATALOG_DATASET)
      expect(record).toStrictEqual(MEL_FEATURECATALOG_DATASET_RECORD)
    })
    it('produces the corresponding record (edited mel dataset with feature catalog)', async () => {
      const record = await converter.readRecord(
        MEL_FEATURECATALOG_DATASET_EDITED
      )
      expect(record).toStrictEqual(MEL_FEATURECATALOG_DATASET_RECORD_EDITED)
    })
    it('produces the corresponding record (generic dataset)', async () => {
      const record = await converter.readRecord(GENERIC_DATASET)
      // exclude unsupported fields
      expect(record).toStrictEqual({
        ...GENERIC_DATASET_RECORD,
        ownerOrganization: {
          name: GENERIC_DATASET_RECORD.ownerOrganization.name,
          website: GENERIC_DATASET_RECORD.ownerOrganization.website,
          translations: GENERIC_DATASET_RECORD.ownerOrganization.translations,
        },
        contacts: GENERIC_DATASET_RECORD.contacts.map((c) => ({
          ...c,
          organization: {
            name: c.organization.name,
            website: c.organization.website,
            translations: c.organization.translations,
          },
        })),
        contactsForResource: GENERIC_DATASET_RECORD.contactsForResource.map(
          (c) => ({
            ...c,
            organization: {
              name: c.organization.name,
              website: c.organization.website,
              translations: c.organization.translations,
            },
          })
        ),
      })
    })
  })

  describe('from model to XML', () => {
    it('produces a valid XML document based on a generic record', async () => {
      // parse and output xml to guarantee identical formatting
      const ref = xmlToString(parseXmlString(GENERIC_DATASET))
      const xml = await converter.writeRecord(GENERIC_DATASET_RECORD)
      expect(xml).toStrictEqual(ref)
    })
    it('produces a valid XML document by combining a generic record and a third-party XML', async () => {
      // parse and output xml to guarantee identical formatting
      const ref = xmlToString(
        parseXmlString(GENERIC_DATASET_PLUS_METAWAL_DATASET)
      )
      const xml = await converter.writeRecord(
        GENERIC_DATASET_RECORD,
        METAWAL_DATASET
      )
      expect(xml).toStrictEqual(ref)
    })
    it('rewrites the feature types of the embedded feature catalog of a third-party XML', async () => {
      const xml = await converter.writeRecord(
        MEL_FEATURECATALOG_DATASET_RECORD_EDITED,
        MEL_FEATURECATALOG_DATASET
      )
      expect(xml).toStrictEqual(formatXml(MEL_FEATURECATALOG_DATASET_EDITED))
    })
    it('writes an embedded feature catalog with the ISO19115-3 gfc namespace', async () => {
      const featureTypeDescriptions =
        MEL_FEATURECATALOG_DATASET_RECORD_EDITED.featureTypeDescriptions
      const xml = await converter.writeRecord({
        ...GENERIC_DATASET_RECORD,
        featureTypeDescriptions,
      })
      expect(xml).toContain(
        'xmlns:gfc="http://standards.iso.org/iso/19110/gfc/1.1"'
      )
      const record = await converter.readRecord(xml)
      expect(record).toHaveProperty(
        'featureTypeDescriptions',
        featureTypeDescriptions
      )
    })
  })

  describe('idempotency', () => {
    describe('with a third-party XML record', () => {
      describe('when converting to a native record and back to XML', () => {
        it('keeps the record unchanged (dataset)', async () => {
          const backAndForth = await converter.writeRecord(
            await converter.readRecord(METAWAL_DATASET),
            METAWAL_DATASET
          )
          expect(backAndForth).toStrictEqual(formatXml(METAWAL_DATASET))
        })
        it('keeps the record unchanged (service)', async () => {
          const backAndForth = await converter.writeRecord(
            await converter.readRecord(METAWAL_SERVICE),
            METAWAL_SERVICE
          )
          expect(backAndForth).toStrictEqual(formatXml(METAWAL_SERVICE))
        })
        it('keeps the record unchanged (wallonie napitswallonia service)', async () => {
          const backAndForth = await converter.writeRecord(
            await converter.readRecord(WALLONIE_SERVICE_NAPITSWALLONIA),
            WALLONIE_SERVICE_NAPITSWALLONIA
          )
          expect(backAndForth).toStrictEqual(
            formatXml(WALLONIE_SERVICE_NAPITSWALLONIA)
          )
        })
        it('keeps the record unchanged (mel dataset with feature catalog)', async () => {
          const backAndForth = await converter.writeRecord(
            await converter.readRecord(MEL_FEATURECATALOG_DATASET),
            MEL_FEATURECATALOG_DATASET
          )
          expect(backAndForth).toStrictEqual(
            formatXml(MEL_FEATURECATALOG_DATASET)
          )
        })
      })
    })
    describe('with a native record', () => {
      describe('when converting to XML and back', () => {
        it('keeps the record unchanged', async () => {
          const backAndForth = await converter.readRecord(
            await converter.writeRecord(GENERIC_DATASET_RECORD)
          )
          expect(backAndForth).toStrictEqual({
            ...GENERIC_DATASET_RECORD,
            ownerOrganization: {
              name: GENERIC_DATASET_RECORD.ownerOrganization.name,
              website: GENERIC_DATASET_RECORD.ownerOrganization.website,
              translations:
                GENERIC_DATASET_RECORD.ownerOrganization.translations,
            },
            contacts: GENERIC_DATASET_RECORD.contacts.map((c) => ({
              ...c,
              organization: {
                name: c.organization.name,
                website: c.organization.website,
                translations: c.organization.translations,
              },
            })),
            contactsForResource: GENERIC_DATASET_RECORD.contactsForResource.map(
              (c) => ({
                ...c,
                organization: {
                  name: c.organization.name,
                  website: c.organization.website,
                  translations: c.organization.translations,
                },
              })
            ),
          })
        })
      })
    })
  })

  describe('linked contacts', () => {
    it('reads back the linked contacts it writes, as in a draft', async () => {
      const record = await converter.readRecord(LINKED_CONTACTS)
      const newLink = {
        ...record.contacts[1],
        role: 'author' as const,
        linkTo: 'local://srv/api/registries/entries/entry-new',
      }
      const modified = {
        ...record,
        contacts: [...record.contacts].reverse(),
        contactsForResource: [newLink, ...record.contactsForResource],
      }
      const xml = await converter.writeRecord(modified, LINKED_CONTACTS)
      const readBack = await converter.readRecord(xml)
      expect(readBack.contacts).toEqual(modified.contacts)
      expect(readBack.contactsForResource).toEqual([
        {
          ...newLink,
          linkTo:
            'local://srv/api/registries/entries/entry-new?process=cit:role/cit:CI_RoleCode/@codeListValue~author&schema=iso19115-3.2018',
        },
        ...record.contactsForResource,
      ])
    })
    it('reads a record without contacts', async () => {
      const record = await converter.readRecord(
        `<mdb:MD_Metadata xmlns:mdb="http://standards.iso.org/iso/19115/-3/mdb/2.0"></mdb:MD_Metadata>`
      )
      expect(record.contacts).toEqual([])
    })
  })
})
