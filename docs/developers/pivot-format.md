---
outline: deep
---

# Pivot Format

GeoNetwork-UI never handles metadata in its original standard (ISO 19139, DCAT-AP...). Every record is first converted to a common model, the **pivot format**. Components, applications and state management only know this model, so they work in the same way whatever the standard of the record.

```
ISO 19139     ─┐                        ┌─ Datahub
ISO 19115-3   ─┤                        ├─ Metadata Editor
DCAT-AP       ─┼── CatalogRecord ───────┼─ Web Components
Search index  ─┘    (pivot format)      └─ Custom applications
```

- The model is a set of TypeScript types named `CatalogRecord`, in [`common/domain`](https://github.com/geonetwork/geonetwork-ui/blob/main/libs/common/domain/src/lib/model/record/metadata.model.ts).
- The conversions are in the [`api/metadata-converter`](https://github.com/geonetwork/geonetwork-ui/tree/main/libs/api/metadata-converter) library.

## The model

### Three kinds of records

A `CatalogRecord` has a `kind`, which defines the available fields:

| Kind      | Type            | Description                                                                 |
| --------- | --------------- | --------------------------------------------------------------------------- |
| `dataset` | `DatasetRecord` | Data                                                                        |
| `service` | `ServiceRecord` | Service giving access to data (WMS, WFS...)                                 |
| `reuse`   | `ReuseRecord`   | Application, map or any other work based on data; see its `reuseType` field |

See the [classification system](../guide/record-kind.md) to know how this kind is determined.

Testing the kind lets TypeScript know which fields can be used:

```ts
if (record.kind === 'dataset') {
  console.log(record.temporalExtents) // not available on a service
}
```

### Fields

These fields exist for all kinds, unless specified otherwise:

| Topic                | Fields                                                                                                                                                                           |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Identification       | `uniqueIdentifier`, `resourceIdentifiers`, `kind`, `reuseType` (reuse)                                                                                                           |
| Description          | `title`, `abstract`, `overviews`, `topics`, `keywords`, `landingPage`                                                                                                            |
| Contacts             | `ownerOrganization`, `contacts` (for the metadata), `contactsForResource` (for the data itself)                                                                                  |
| Dates of the record  | `recordCreated`, `recordPublished`, `recordUpdated`                                                                                                                              |
| Dates of the data    | `resourceCreated`, `resourcePublished`, `resourceUpdated`, `updateFrequency`, `temporalExtents` (dataset, reuse)                                                                 |
| Terms of use         | `licenses`, `legalConstraints`, `securityConstraints`, `otherConstraints`                                                                                                        |
| Location             | `spatialExtents`, `spatialRepresentation` (dataset)                                                                                                                              |
| Access to the data   | `onlineResources`                                                                                                                                                                |
| Origin and relations | `lineage`, `sourceRecords`, `associatedRecords` (dataset, reuse)                                                                                                                 |
| Data structure       | `status`, `featureTypeDescriptions` (dataset)                                                                                                                                    |
| Languages            | `defaultLanguage`, `otherLanguages`, `translations`                                                                                                                              |
| Other                | `extras`: values without an equivalent in the model, e.g. the quality score or the number of users who added the record to their favorites; they are never written in a document |

### Conventions

- **Dates** are `Date` objects and **addresses** are `URL` objects, not strings.
- **Languages** are two-letter codes (`en`, `fr`).
- **Codes** (contact roles, status, update frequency...) are the ones of the model, not those of the original standard. For instance the `pointOfContact` role of ISO 19139 becomes `point_of_contact`.
- **Texts** are always in the default language of the record. Translations are stored apart, next to the text they translate:

  ```ts
  {
    defaultLanguage: 'en',
    otherLanguages: ['fr'],
    title: 'Forests',
    translations: { title: { fr: 'Forêts' } },
    keywords: [
      { label: 'forest', type: 'theme', translations: { label: { fr: 'forêt' } } }
    ],
    // ...
  }
  ```

- **Online resources** have a `type`, which tells what can be done with them: `download` (a file), `service` (a service giving access to the dataset), `endpoint` (the address of the service described by the record) or `link` (a web page or anything else).

## Converters

| Converter            | Format                       | Read | Write                                           |
| -------------------- | ---------------------------- | ---- | ----------------------------------------------- |
| `Iso19139Converter`  | ISO 19139 (XML)              | yes  | yes                                             |
| `Iso191153Converter` | ISO 19115-3 (XML)            | yes  | yes                                             |
| `DcatApConverter`    | DCAT-AP (RDF/XML by default) | yes  | only `uniqueIdentifier`, `title` and `abstract` |
| `Gn4Converter`       | GeoNetwork 4 search index    | yes  | no                                              |

Search results are read from the index, which is faster but less complete: the application only asks for the fields it needs. The Metadata Editor reads and writes the original document.

### Reading and writing a document

```ts
import { findConverterForDocument } from '@geonetwork-ui/api/metadata-converter'

const converter = findConverterForDocument(xml) // the standard is detected from the content
const record = await converter.readRecord(xml)

const updatedXml = await converter.writeRecord({ ...record, title: 'New title' }, xml)
```

**Always give the original document as second argument of `writeRecord()` when there is one.** Only the fields that changed are then written, and everything that the pivot format does not know is kept as is. Without it, a new document is created with the content of the record only.

To create a document in a given standard, use `findConverterForStandard('iso19115-3')`.

### Limits

Some fields cannot be written in an ISO document:

| Field                                      | ISO 19139     | ISO 19115-3 |
| ------------------------------------------ | ------------- | ----------- |
| `ownerOrganization`                        | not written   | not written |
| `landingPage`                              | not supported | read only   |
| `recordCreated`, `recordPublished`         | not supported | supported   |
| `featureTypeDescriptions`                  | not supported | supported   |
| `overviews`, `spatialExtents` of a service | read only     | read only   |
| `updateFrequency` of a service or a reuse  | not read      | not read    |

`ownerOrganization` is deduced from the contacts, or from the GeoNetwork groups: see [Organizations](./organizations.md).

## Adding a field

1. Add it to the types in `common/domain`, with a comment if its meaning is not obvious. Make it optional if some standards do not support it.
2. Each converter based on a document has a list of `readers` and a list of `writers`. TypeScript reports an error as long as the new field is missing from one of them. Use `() => undefined` if a standard does not support the field.
3. Read the field in `readRecord()` and write it in `writeRecord()`. This is not checked by TypeScript.
4. Add the corresponding index fields in `Gn4FieldMapper`, if the field is present in the GeoNetwork index.
5. Complete the test records in `libs/api/metadata-converter/src/lib/fixtures`: they make sure that a record can be written and read again without loss.

Avoid adding a field that only makes sense for one standard: the pivot format is meant to stay common to all of them.
