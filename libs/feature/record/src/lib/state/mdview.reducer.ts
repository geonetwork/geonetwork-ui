import { Action, createReducer, on } from '@ngrx/store'
import * as MetadataViewActions from './mdview.actions'
import { DatavizChartConfigModel } from '@geonetwork-ui/common/domain/model/dataviz/dataviz-configuration.model'
import {
  CatalogRecord,
  DatasetFeatureCatalog,
  LinkedRecord,
  UserFeedback,
} from '@geonetwork-ui/common/domain/model/record'

export const METADATA_VIEW_FEATURE_STATE_KEY = 'metadataView'

export interface MetadataViewState {
  loadingFull: boolean
  error: { notFound?: boolean; otherError?: string } | null
  metadata?: CatalogRecord
  related?: CatalogRecord[]
  linkedRecords?: LinkedRecord[]
  userFeedbacks?: UserFeedback[]
  allUserFeedbacksLoading: boolean
  addUserFeedbackLoading: boolean
  chartConfig?: DatavizChartConfigModel
  featureCatalog?: DatasetFeatureCatalog | null
  featureCatalogLoading: boolean
  featureCatalogError: string | null | undefined
}

export const initialMetadataViewState: MetadataViewState = {
  error: null,
  loadingFull: false,
  allUserFeedbacksLoading: false,
  addUserFeedbackLoading: false,
  featureCatalogLoading: false,
  featureCatalogError: null,
}

const metadataViewReducer = createReducer(
  initialMetadataViewState,

  /*
    Metadata reducers
  */
  on(MetadataViewActions.loadFullMetadata, (state) => ({
    ...state,
    error: null,
    loadingFull: true,
  })),
  on(MetadataViewActions.setIncompleteMetadata, (state, { incomplete }) => ({
    ...state,
    error: null,
    metadata: incomplete as CatalogRecord,
  })),
  on(MetadataViewActions.loadFullMetadataSuccess, (state, { full }) => ({
    ...state,
    error: null,
    metadata: full,
    loadingFull: false,
  })),
  on(
    MetadataViewActions.loadFullMetadataFailure,
    (state, { otherError, notFound }) => ({
      ...state,
      error: { otherError, notFound },
      loadingFull: false,
    })
  ),
  on(MetadataViewActions.closeMetadata, (state) => {
    const { metadata, related, userFeedbacks, ...stateWithoutMetadata } = state
    return stateWithoutMetadata
  }),

  /*
    Related reducers
  */
  on(MetadataViewActions.setRelated, (state, { related }) => ({
    ...state,
    related,
  })),

  on(MetadataViewActions.setLinkedRecords, (state, { linkedRecords }) => ({
    ...state,
    linkedRecords,
  })),

  /*
    ChartConfig reducers
  */
  on(MetadataViewActions.setChartConfig, (state, { chartConfig }) => ({
    ...state,
    chartConfig,
  })),

  /*
    UserFeedbacks reducers
  */
  on(MetadataViewActions.loadUserFeedbacks, (state) => ({
    ...state,
    allUserFeedbacksLoading: true,
  })),
  on(MetadataViewActions.addUserFeedback, (state) => ({
    ...state,
    addUserFeedbackLoading: true,
  })),
  on(
    MetadataViewActions.loadUserFeedbacksSuccess,
    (state, { userFeedbacks }) => ({
      ...state,
      userFeedbacks: userFeedbacks,
      addUserFeedbackLoading: false,
      allUserFeedbacksLoading: false,
    })
  ),
  on(
    MetadataViewActions.loadUserFeedbacksFailure,
    (state, { otherError, notFound }) => ({
      ...state,
      error: { otherError, notFound },
      addUserFeedbackLoading: false,
      allUserFeedbacksLoading: false,
    })
  ),

  /**
   * FeatureCatalog reducers
   */

  on(MetadataViewActions.loadFeatureCatalog, (state) => ({
    ...state,
    featureCatalogError: null,
    featureCatalogLoading: true,
  })),
  on(
    MetadataViewActions.loadFeatureCatalogSuccess,
    (state, { datasetCatalog }) => ({
      ...state,
      featureCatalog: datasetCatalog,
      featureCatalogLoading: false,
    })
  ),
  on(MetadataViewActions.loadFeatureCatalogFailure, (state, { error }) => ({
    ...state,
    featureCatalogError: error,
    featureCatalogLoading: false,
  }))
)

export function reducer(
  metadataViewState: MetadataViewState | undefined,
  action: Action
) {
  return metadataViewReducer(metadataViewState, action)
}
