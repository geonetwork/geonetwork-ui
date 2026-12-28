---
outline: deep
---

# Elasticsearch

## Index

## Search

GeoNetwork-UI provides multiple pathways to retrieve records based on specific criteria: **Main Search**, **Suggestion Search** (autocomplete), and **Similar Record Search**.

> **Note:** This documentation excludes search by _organization_, which functions as an exact match search.

All search requests are routed to **GeoNetwork/ElasticSearch**.

## 1. Main Search

**Query Type:** `query_string`

This is the primary search function. It queries the following fields with specific importance weightings (boosts):

| Target Field   | Boost Value |
| -------------- | ----------- |
| **Title**      | 5           |
| **Abstract**   | 3           |
| **Lineage**    | 2           |
| **All Fields** | 1           |
| **UUID**       | 1           |

Only the best matching field counts: the scores of the different fields are not added up.

These boosts are then added to the text score:

| Record                                                                                        | Added to the score |
| --------------------------------------------------------------------------------------------- | ------------------ |
| One of its keywords is the whole search text (case is ignored)                                | 10                 |
| It is marked as [reference dataset](../apps/editor.md#marking-a-dataset-as-reference-dataset) | 10                 |
| It is close to the [filter geometry](../guide/configure.md)                                   | up to 12           |

Keywords are not part of the full-text fields because GeoNetwork indexes each of them as a single, case-sensitive value (`keyword` type).

> **Source Definition:**
>
> - `geonetwork-ui/libs/api/repository/src/lib/gn4/elasticsearch/elasticsearch.service.ts`
>   - `buildPayloadQuery`
>   - `KEYWORD_BOOST` and `REFERENCE_DATASET_BOOST`
> - `geonetwork-ui/libs/api/repository/src/lib/gn4/elasticsearch/constant.ts`
>   - `ES_QUERY_FIELDS_PRIORITY`

## 2. Suggestion Search (Autocomplete)

**Query Type:** `multi_match` (type: `bool_prefix`)

Used for autocomplete functionality. It prioritizes the title significantly but excludes general fields and lineage.

| Target Field            | Boost Value |
| ----------------------- | ----------- |
| **Title**               | 4           |
| **Abstract**            | 3           |
| **Keywords**            | 2           |
| **Resource Identifier** | 1           |

Keywords match when they start with the search text (case is ignored). Reference datasets get the same boost as in the main search.

> **Source Definition:**
>
> - `geonetwork-ui/libs/api/repository/src/lib/gn4/elasticsearch/elasticsearch.service.ts`
>   - `buildAutocompletePayload`

## 3. Similar Record Search

**Query Type:** `more_like_this`

This search generates a list of related records. It operates by creating a "virtual document" containing only the specific fields listed below and comparing this virtual document against all documents indexed by ElasticSearch.

**Fields considered:**

- Title
- Abstract
- Keywords

> **Source Definition:**
>
> - `geonetwork-ui/libs/api/repository/src/lib/gn4/elasticsearch/elasticsearch.service.ts`
>   - `getRelatedRecordPayload`
