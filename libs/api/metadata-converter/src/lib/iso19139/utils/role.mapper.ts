import { Role } from '@geonetwork-ui/common/domain/model/record'

const ROLES = new Map<string, Role>([
  ['author', 'author'],
  ['coAuthor', 'author'],
  ['originator', 'originator'],
  ['principalInvestigator', 'principal_investigator'],
  ['resourceProvider', 'resource_provider'],
  ['processor', 'processor'],
  ['custodian', 'custodian'],
  ['owner', 'owner'],
  ['pointOfContact', 'point_of_contact'],
  ['publisher', 'publisher'],
  ['distributor', 'distributor'],
  ['user', 'user'],
  ['collaborator', 'collaborator'],
  ['editor', 'editor'],
  ['contributor', 'contributor'],
  ['stakeholder', 'stakeholder'],
  ['sponsor', 'sponsor'],
  ['funder', 'funder'],
  ['rightsHolder', 'rights_holder'],
  ['mediator', 'mediator'],
])

export function getRoleFromRoleCode(roleCode: string | null): Role {
  if (!roleCode) return 'unspecified'
  return ROLES.get(roleCode as string) ?? 'other'
}
