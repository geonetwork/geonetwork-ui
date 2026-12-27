---
outline: deep
---

# Organizations

Applications show a list of organizations, along with their name, logo, description and number of records. Each record also belongs to an organization, called `ownerOrganization` in the [pivot format](./pivot-format.md).

GeoNetwork does not manage organizations as such: this information has to be deduced either from the content of the metadata, or from the GeoNetwork groups. This is what the **organizations strategy** defines.

## Strategies

|                                          | `metadata` (default)                                                                                | `groups`                                             |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| **Where do organizations come from?**    | Organizations of the resource contacts, in all records                                              | GeoNetwork groups that own at least one record       |
| **Name**                                 | As written in the metadata                                                                          | Label of the group, in the language of the interface |
| **Description, website, logo and email** | GeoNetwork group matching the organization, if any; otherwise only the logo present in the metadata | GeoNetwork group                                     |
| **Organization of a record**             | Organization of the first resource contact or, if there is none, of the first metadata contact      | Group which owns the record                          |
| **Search criteria**                      | Name of the organization (`OrgForResourceObject.default`)                                           | Identifier of the group (`groupOwner`)               |

Use `groups` if each organization has its own group in GeoNetwork and if records are always created in the right group. Otherwise keep `metadata`, which relies on the content of the records only.

### Completing organizations with groups

With the `metadata` strategy, a GeoNetwork group is used to complete an organization if:

1. its English label (or its name, if it has no English label) is the same as the name of the organization, regardless of case, accents, spaces and punctuation;
2. otherwise, if its email is the one of a contact of the organization.

To add a logo or a description to an organization in the Datahub, create a group with the same name in the GeoNetwork administration and fill in these fields.

## Changing the strategy

The Datahub and the Metadata Editor always use the `metadata` strategy: there is no such setting in the configuration file.

In a [custom application](../guide/custom-app.md), provide the `ORGANIZATIONS_STRATEGY` token:

```ts
import { ORGANIZATIONS_STRATEGY, provideGn4 } from '@geonetwork-ui/api/repository'

const providers = [provideGn4(), { provide: ORGANIZATIONS_STRATEGY, useValue: 'groups' }]
```

For any other logic, write a service that implements `OrganizationsServiceInterface` (from `@geonetwork-ui/common/domain/organizations.service.interface`) and provide it after `provideGn4()`.

## Using organizations in the code

Inject `OrganizationsServiceInterface`, which works in the same way with all strategies:

- `organisations$` and `organisationsCount$`: the list of organizations and their number
- `getFiltersForOrgs(organisations)`: the search filters which give the records of these organizations
- `getOrgsFromFilters(filters)`: the opposite, i.e. the organizations present in the current filters

## Search fields

Only the [`organization` search field](../guide/search-fields.md#organization) depends on the strategy. The `producerOrg` and `publisherOrg` fields always rely on the metadata: they target the organizations of the resource contacts with the _originator_ and _distributor_ roles, respectively.
