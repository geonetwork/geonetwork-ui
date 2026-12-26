import { HttpClient, HttpEventType } from '@angular/common/http'
import { inject } from '@angular/core'
import { CatalogRecord } from '@geonetwork-ui/common/domain/model/record'
import { UploadEvent } from '@geonetwork-ui/common/domain/platform.service.interface'
import { RecordsApiService } from '@geonetwork-ui/data-access/gn4'
import { noDuplicateFileName } from '@geonetwork-ui/util/shared'
import {
  combineLatest,
  forkJoin,
  Observable,
  of,
  switchMap,
  throwError,
} from 'rxjs'
import { catchError, filter, map, mergeMap } from 'rxjs/operators'

/**
 * The files attached to a record. Internal part of Gn4PlatformService, which has to create it in an injection context.
 */
export class Gn4RecordAttachments {
  private httpClient = inject(HttpClient)
  private recordsApiService = inject(RecordsApiService)

  getAll(recordUuid: string) {
    return this.recordsApiService.getAllResources(recordUuid).pipe(
      map((resources) =>
        resources.map((r) => ({
          url: new URL(r.url as string),
          fileName: r.filename as string,
        }))
      )
    )
  }

  deleteUnused(record: CatalogRecord): Observable<void> {
    return combineLatest([
      this.recordsApiService.getAssociatedResources(record.uniqueIdentifier),
      this.recordsApiService.getAllResources(record.uniqueIdentifier),
    ]).pipe(
      map(([associated, attachments]) => {
        const { onlines, thumbnails } = associated

        const urlsToKeep = [
          ...(Array.isArray(onlines) ? onlines : []),
          ...(Array.isArray(thumbnails) ? thumbnails : []),
        ].map((resource) => Object.values(resource.url)[0])
        const fileToDelete = attachments.reduce<string[]>((acc, attachment) => {
          if (
            !urlsToKeep.includes(attachment.url) &&
            attachment.filename !== 'datavizConfig.json'
          ) {
            acc.push(attachment.filename as string)
          }
          return acc
        }, [])

        return fileToDelete
      }),
      mergeMap((filesToDelete) =>
        filesToDelete.length
          ? forkJoin(
              filesToDelete.map((filename) =>
                this.recordsApiService.delResource(
                  record.uniqueIdentifier,
                  filename
                )
              )
            ).pipe(map((): void => undefined))
          : of(undefined)
      ),
      catchError((error) => {
        console.error('Error while cleaning attachments:', error)
        throw error
      })
    )
  }

  getContent(url: URL | string): Observable<string> {
    return this.httpClient.get(url.toString(), { responseType: 'text' })
  }

  add(
    recordUuid: string,
    file: File,
    removeDuplicate = false
  ): Observable<UploadEvent> {
    return this.getAll(recordUuid).pipe(
      map((recordAttachments) => recordAttachments.map((r) => r.fileName)),
      switchMap((fileNames) => {
        const fileName = file.name

        if (removeDuplicate && fileNames.includes(file.name)) {
          return this.recordsApiService.delResource(recordUuid, fileName).pipe(
            switchMap(() => {
              const fileCopy = new File([file], fileName, { type: file.type })
              return this.uploadFile(recordUuid, fileCopy)
            })
          )
        } else {
          const finalFileName = noDuplicateFileName(
            fileName,
            fileNames as string[]
          )
          const fileCopy = new File([file], finalFileName, { type: file.type })
          return this.uploadFile(recordUuid, fileCopy)
        }
      })
    )
  }

  private uploadFile(recordUuid: string, file: File): Observable<UploadEvent> {
    let sizeBytes = -1
    return this.recordsApiService
      .putResource(recordUuid, file, 'public', undefined, 'events', true)
      .pipe(
        map((event) => {
          if (event.type === HttpEventType.UploadProgress) {
            sizeBytes = event.total as number
            return {
              type: 'progress',
              progress: event.total
                ? Math.round((100 * event.loaded) / event.total)
                : 0,
            } as UploadEvent
          }
          if (event.type === HttpEventType.Response) {
            const { url, filename } = event.body!
            return {
              type: 'success',
              attachment: {
                url: new URL(url as string),
                fileName: filename,
              },
              sizeBytes,
            } as UploadEvent
          }
          return undefined
        }),
        filter((event) => !!event),
        catchError((error) => {
          return throwError(
            () => new Error(error.error?.message ?? error.message)
          )
        })
      )
  }
}

export function decodeBase64(base64: string) {
  const text = atob(base64)
  const length = text.length
  const bytes = new Uint8Array(length)
  for (let i = 0; i < length; i++) {
    bytes[i] = text.charCodeAt(i)
  }
  const decoder = new TextDecoder()
  return decoder.decode(bytes)
}
