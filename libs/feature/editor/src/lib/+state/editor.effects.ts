import { CatalogRecord } from '@geonetwork-ui/common/domain/model/record'
import { inject, Injectable } from '@angular/core'
import { Actions, createEffect, ofType } from '@ngrx/effects'
import { debounceTime, EMPTY, filter, of, withLatestFrom } from 'rxjs'
import { catchError, map, switchMap } from 'rxjs/operators'
import * as EditorActions from './editor.actions'
import { EditorService } from '../services/editor.service'
import { Action, Store } from '@ngrx/store'
import {
  selectEditorConfig,
  selectRecord,
  selectRecordSource,
} from './editor.selectors'
import { RecordsRepositoryInterface } from '@geonetwork-ui/common/domain/repository/records-repository.interface'
import { PlatformServiceInterface } from '@geonetwork-ui/common/domain/platform.service.interface'
@Injectable()
export class EditorEffects {
  private actions$ = inject(Actions)
  private editorService = inject(EditorService)
  private recordsRepository = inject(RecordsRepositoryInterface)
  private plateformService = inject(PlatformServiceInterface)
  private store = inject(Store)

  saveRecord$ = createEffect(() =>
    this.actions$.pipe(
      ofType(EditorActions.saveRecord),
      withLatestFrom(
        this.store.select(selectRecord),
        this.store.select(selectRecordSource),
        this.store.select(selectEditorConfig)
      ),
      switchMap(([{ publish }, record, recordSource, fieldsConfig]) =>
        this.editorService
          .saveRecord(
            record as CatalogRecord,
            recordSource,
            fieldsConfig,
            publish
          )
          .pipe(
            switchMap(([savedRecord, savedRecordSource]) => {
              const actions: Action[] = [EditorActions.saveRecordSuccess()]

              if (publish) {
                // saving without publishing doesn't unpublish
                actions.push(EditorActions.isPublished({ isPublished: true }))
              }

              if (!record?.uniqueIdentifier) {
                actions.push(
                  EditorActions.openRecord({
                    record: savedRecord,
                    recordSource: savedRecordSource,
                  })
                )
              }

              return of(...actions)
            }),
            catchError((error) =>
              of(
                EditorActions.saveRecordFailure({
                  error,
                })
              )
            )
          )
      )
    )
  )

  cleanRecordAttachments$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(EditorActions.saveRecordSuccess),
        withLatestFrom(this.store.select(selectRecord)),
        switchMap(([_, record]) => {
          if (record!.uniqueIdentifier !== null) {
            this.plateformService
              .cleanRecordAttachments(record as CatalogRecord)
              .subscribe({
                next: (_) => undefined,
                error: (err) => {
                  console.error(err)
                },
              })
          }
          return EMPTY
        }),
        catchError((error) => {
          console.error(error)
          return EMPTY
        })
      ),
    { dispatch: false }
  )

  markAsChanged$ = createEffect(() =>
    this.actions$.pipe(
      ofType(
        EditorActions.updateRecordField,
        EditorActions.updateRecordLanguages
      ),
      map(() => EditorActions.markRecordAsChanged())
    )
  )

  saveRecordDraft$ = createEffect(() =>
    this.actions$.pipe(
      ofType(
        EditorActions.updateRecordField,
        EditorActions.updateRecordLanguages
      ),
      debounceTime(1000),
      withLatestFrom(
        this.store.select(selectRecord),
        this.store.select(selectRecordSource)
      ),
      switchMap(([, record, recordSource]) =>
        this.editorService.saveRecordAsDraft(
          record as CatalogRecord,
          recordSource
        )
      ),
      map(() => EditorActions.draftSaveSuccess())
    )
  )

  undoRecordDraft$ = createEffect(() =>
    this.actions$.pipe(
      ofType(EditorActions.undoRecordDraft),
      withLatestFrom(this.store.select(selectRecord)),
      switchMap(([, record]) =>
        this.editorService.undoRecordDraft(record as CatalogRecord)
      ),
      map(([record, recordSource]) =>
        EditorActions.openRecord({
          record,
          recordSource,
        })
      )
    )
  )

  checkHasChangesOnOpen$ = createEffect(() =>
    this.actions$.pipe(
      ofType(EditorActions.openRecord),
      map(({ record }) =>
        this.recordsRepository.recordHasDraft(record.uniqueIdentifier)
      ),
      filter((hasDraft) => hasDraft),
      map(() => EditorActions.markRecordAsChanged())
    )
  )

  hasRecordChangedSinceDraft$ = createEffect(() =>
    this.actions$.pipe(
      ofType(EditorActions.hasRecordChangedSinceDraft),
      switchMap(({ record }) =>
        this.editorService
          .hasRecordChangedSinceDraft(record)
          .pipe(
            map((changes) =>
              EditorActions.hasRecordChangedSinceDraftSuccess({ changes })
            )
          )
      )
    )
  )

  checkIsRecordPublished$ = createEffect(() =>
    this.actions$.pipe(
      ofType(EditorActions.openRecord),
      map(({ record }) => record.uniqueIdentifier),
      switchMap((uniqueIdentifier) =>
        this.recordsRepository.getRecordPublicationStatus(uniqueIdentifier)
      ),
      map((isPublished) =>
        EditorActions.isPublished({
          isPublished: isPublished,
        })
      )
    )
  )

  checkCanEditRecord$ = createEffect(() =>
    this.actions$.pipe(
      ofType(EditorActions.openRecord),
      map(({ record }) => record.uniqueIdentifier),
      switchMap((uniqueIdentifier) =>
        this.recordsRepository.canEditRecord(uniqueIdentifier)
      ),
      map((canEditRecord) =>
        EditorActions.canEditRecord({
          canEditRecord: canEditRecord,
        })
      )
    )
  )
}
