import { inject, Injectable } from '@angular/core'
import { Observable, switchMap } from 'rxjs'
import { map, tap } from 'rxjs/operators'
import { CatalogRecord } from '@geonetwork-ui/common/domain/model/record'
import { EditorConfig } from '../models/'
import { evaluate } from '../expressions'
import { RecordsRepositoryInterface } from '@geonetwork-ui/common/domain/repository/records-repository.interface'

@Injectable({
  providedIn: 'root',
})
export class EditorService {
  private recordsRepository = inject(RecordsRepositoryInterface)

  // returns the record as it was when saved, alongside its source
  saveRecord(
    record: CatalogRecord,
    recordSource: string | null,
    fieldsConfig: EditorConfig,
    publish: boolean
  ): Observable<[CatalogRecord, string]> {
    const savedRecord = { ...record }

    const fields = fieldsConfig.pages.flatMap((page) =>
      page.sections.flatMap((section) => section.fields)
    )

    // run onSave processes
    for (const field of fields) {
      if (field.onSaveProcess && field.model) {
        const { evaluator } = evaluate(field.onSaveProcess)
        ;(savedRecord as Record<string, unknown>)[field.model] = evaluator({
          globals: {
            record,
          },
        })
      }
    }

    return this.recordsRepository
      .saveRecord(savedRecord, recordSource as string, publish)
      .pipe(
        switchMap((uniqueIdentifier) =>
          this.recordsRepository.openRecordForEdition(uniqueIdentifier)
        ),
        tap(() => {
          // if saving was successful, the original draft can be discarded
          this.recordsRepository.clearRecordDraft(record.uniqueIdentifier)
        }),
        map((opened) => {
          const [record, recordSource] = opened as [
            CatalogRecord,
            string,
            boolean,
          ]
          return [record, recordSource]
        })
      )
  }

  // emits and completes once saving is done
  // note: onSave processes are not run for drafts
  saveRecordAsDraft(
    record: CatalogRecord,
    recordSource: string | null
  ): Observable<void> {
    record.recordUpdated = new Date()
    return this.recordsRepository
      .saveRecordAsDraft(record, recordSource as string)
      .pipe(map((): void => undefined))
  }

  undoRecordDraft(
    record: CatalogRecord
  ): Observable<[CatalogRecord, string, boolean]> {
    this.recordsRepository.clearRecordDraft(record.uniqueIdentifier)
    return this.recordsRepository.openRecordForEdition(
      record.uniqueIdentifier
    ) as Observable<[CatalogRecord, string, boolean]>
  }

  hasRecordChangedSinceDraft(
    localRecord: CatalogRecord
  ): Observable<{ user: string | undefined; date: Date | undefined }> {
    return this.recordsRepository.hasRecordChangedSinceDraft(localRecord)
  }
}
