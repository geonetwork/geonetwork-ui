import {
  DatasetServiceDistribution,
  RecordStatus,
  Role,
  ServiceEndpoint,
  UpdateFrequencyCode,
  UpdateFrequencyCustom,
} from '@geonetwork-ui/common/domain/model/record'

export function getProgressCode(status: RecordStatus): string {
  switch (status) {
    case 'completed':
      return 'completed'
    case 'deprecated':
      return 'deprecated'
    case 'ongoing':
      return 'onGoing'
    case 'removed':
      return 'removed'
    case 'under_development':
      return 'underDevelopment'
    case 'planned':
      return 'planned'
    case 'required':
      return 'required'
    default:
      throw new Error(
        `Could not determine progress code from status: ${status}`
      )
  }
}

export function getRoleCode(role: Role): string {
  switch (role) {
    case 'author':
      return 'author'
    case 'collaborator':
      return 'collaborator'
    case 'contributor':
      return 'contributor'
    case 'custodian':
      return 'custodian'
    case 'distributor':
      return 'distributor'
    case 'editor':
      return 'editor'
    case 'funder':
      return 'funder'
    case 'mediator':
      return 'mediator'
    case 'originator':
      return 'originator'
    case 'other':
      return 'other'
    case 'owner':
      return 'owner'
    case 'point_of_contact':
      return 'pointOfContact'
    case 'principal_investigator':
      return 'principalInvestigator'
    case 'processor':
      return 'processor'
    case 'publisher':
      return 'publisher'
    case 'resource_provider':
      return 'resourceProvider'
    case 'rights_holder':
      return 'rightsHolder'
    case 'sponsor':
      return 'sponsor'
    case 'stakeholder':
      return 'stakeholder'
    case 'unspecified':
      return 'unspecified'
    case 'user':
      return 'user'
    default:
      throw new Error(`Could not determine role code from role: ${role}`)
  }
}

export function getServiceDistributionProtocol(
  distribution: DatasetServiceDistribution
): string {
  switch (distribution.accessServiceProtocol.toLowerCase()) {
    case 'ogcfeatures':
      return 'OGC API Features'
    case 'wfs':
      return 'OGC:WFS'
    case 'wms':
      return 'OGC:WMS'
    case 'wps':
      return 'OGC:WPS'
    default:
      return distribution.accessServiceProtocol
  }
}

export function getMaintenanceFrequencyCode(
  updateFrequency: UpdateFrequencyCode
): string | null {
  switch (updateFrequency) {
    case 'asNeeded':
      return 'asNeeded'
    case 'unknown':
      return 'unknown'
    case 'irregular':
      return 'irregular'
    case 'notPlanned':
      return 'notPlanned'
    case 'continual':
      return 'continual'
    case 'periodic':
      return 'periodic'
    case 'daily':
      return 'daily'
    case 'weekly':
      return 'weekly'
    case 'fortnightly':
      return 'fortnightly'
    case 'monthly':
      return 'monthly'
    case 'quarterly':
      return 'quarterly'
    case 'biannually':
      return 'biannually'
    case 'annually':
      return 'annually'
    case 'semimonthly':
      return 'semimonthly'
    case 'biennially':
      return 'biennially'
  }
}

export function getISODuration(updateFrequency: UpdateFrequencyCustom): string {
  const duration = {
    years: 0,
    months: 0,
    weeks: 0,
    days: 0,
    hours: 0,
  }
  switch (updateFrequency.per) {
    case 'day':
      if (updateFrequency.updatedTimes <= 1) duration.days = 1
      else duration.hours = Math.round(24 / updateFrequency.updatedTimes)
      break
    case 'week':
      duration.days = Math.round(7 / updateFrequency.updatedTimes - 0.0001) // this is to make sure that '2 times per week' = 'every 3 days'
      break
    case 'month':
      if (updateFrequency.updatedTimes <= 1) duration.months = 1
      else duration.days = Math.round(30 / updateFrequency.updatedTimes)
      break
    case 'year':
      if (updateFrequency.updatedTimes <= 1) duration.years = 1
      else duration.months = Math.round(12 / updateFrequency.updatedTimes)
      break
  }
  const hours = duration.hours > 0 ? `T${duration.hours}H` : ''
  return `P${duration.years}Y${duration.months}M${duration.days}D${hours}`
}

export function getServiceEndpointProtocol(endpoint: ServiceEndpoint): string {
  switch (endpoint.accessServiceProtocol.toLowerCase()) {
    case 'wfs':
      return 'OGC:WFS'
    case 'wms':
      return 'OGC:WMS'
    case 'wps':
      return 'OGC:WPS'
    default:
      return endpoint.accessServiceProtocol
  }
}
