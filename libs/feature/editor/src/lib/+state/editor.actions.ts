import { createAction, props } from '@ngrx/store'
import {
  CatalogRecord,
  CatalogRecordKeys,
  LanguageCode,
} from '@geonetwork-ui/common/domain/model/record'
import { SaveRecordError } from './editor.models'
import { EditorConfig, EditorFieldIdentification } from '../models'

export const openRecord = createAction(
  '[Editor] Open record',
  props<{
    record: CatalogRecord
    recordSource?: string | null
  }>()
)

export const updateRecordField = createAction(
  '[Editor] Update record field',
  props<{ field: string; value: unknown }>()
)

export const updateRecordLanguages = createAction(
  '[Editor] Update record languages',
  props<{ defaultLanguage: LanguageCode; otherLanguages: LanguageCode[] }>()
)

export const markRecordAsChanged = createAction(
  '[Editor] Mark record as changed'
)

export const saveRecord = createAction(
  '[Editor] Save record',
  props<{ publish: boolean }>()
)
export const saveRecordSuccess = createAction('[Editor] Save record success')
export const saveRecordFailure = createAction(
  '[Editor] Save record failure',
  props<{ error: SaveRecordError }>()
)

export const draftSaveSuccess = createAction('[Editor] Draft save success')

export const undoRecordDraft = createAction('[Editor] Undo record draft')

export const setEditorConfiguration = createAction(
  '[Editor] Set editor configuration',
  props<{ configuration: EditorConfig }>()
)

export const setCurrentPage = createAction(
  '[Editor] Set current page',
  props<{ page: number }>()
)

export const setFieldVisibility = createAction(
  '[Editor] Set field visibility',
  props<{ field: EditorFieldIdentification; visible: boolean }>()
)

export const hasRecordChangedSinceDraft = createAction(
  '[Editor] Has Record Changed Since Draft',
  props<{ record: CatalogRecord }>()
)

export const hasRecordChangedSinceDraftSuccess = createAction(
  '[Editor] Has Record Changed Since Draft Success',
  props<{
    changes: { user: string | undefined; date: Date | undefined }
  }>()
)

export const isPublished = createAction(
  '[Editor] Record Saved But Not Published',
  props<{ isPublished: boolean }>()
)

export const canEditRecord = createAction(
  '[Editor] User can edit record',
  props<{ canEditRecord: boolean }>()
)

export const setFocusedField = createAction(
  '[Editor] Set focused field',
  props<{ model: CatalogRecordKeys }>()
)
