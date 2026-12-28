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

**Query Type:** `dis_max` (the best of the queries below is kept)

Used for autocomplete functionality. The suggestions are ordered like the results of the main search:

1. **Complete words** use the same fields, boosts and additional boosts as the main search. This part is a `multi_match` query, because the `query_string` of the main search fails on unfinished input such as an unclosed quote.
2. **The word being typed** is searched in the title, the abstract and the beginning of keywords. This score is reduced (`PARTIAL_MATCH_BOOST`), so that records found only this way come after the others.

All the words are required, as in the main search.

The two lists can still differ: the suggestions do not use the active filters, the chosen sort order, nor the [filter geometry](../guide/configure.md).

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
