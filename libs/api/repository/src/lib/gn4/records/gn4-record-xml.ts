import {
  HttpClient,
  HttpErrorResponse,
  HttpHeaders,
} from '@angular/common/http'
import { inject } from '@angular/core'
import {
  assertValidXml,
  BaseConverter,
  findConverterForDocument,
} from '@geonetwork-ui/api/metadata-converter'
import { CatalogRecord } from '@geonetwork-ui/common/domain/model/record'
import { RecordsApiService } from '@geonetwork-ui/data-access/gn4'
import { from, Observable, of, throwError } from 'rxjs'
import { catchError, map } from 'rxjs/operators'

/**
 * Reads and saves the XML source of the records. Internal part of Gn4Repository, which has to create it in an injection context.
 */
export class Gn4RecordXml {
  private httpClient = inject(HttpClient)
  private gn4RecordsApi = inject(RecordsApiService)

  constructor(private defaultConverter: BaseConverter<string>) {}

  load(uniqueIdentifier: string): Observable<string | null> {
    return this.gn4RecordsApi
      .getRecordAs(
        uniqueIdentifier,
        undefined,
        false,
        undefined,
        undefined,
        undefined,
        'application/xml',
        'response',
        undefined,
        { httpHeaderAccept: 'text/xml,application/xml' as 'application/xml' } // this is to make sure that the response is parsed as text
      )
      .pipe(
        map((response) => response.body),
        catchError((error: HttpErrorResponse) =>
          error.status === 404 ? of(null) : throwError(() => error)
        )
      )
  }

  write(
    record: CatalogRecord,
    referenceRecordSource?: string
  ): Observable<string> {
    // if there's a reference record, use that standard; otherwise, use standard based on configuration or default
    const converter = referenceRecordSource
      ? findConverterForDocument(referenceRecordSource)
      : this.defaultConverter
    return from(converter.writeRecord(record, referenceRecordSource))
  }

  loadExternal(recordDownloadUrl: string): Observable<string> {
    let headers = new HttpHeaders()
    const responseType_ = 'text'
    headers = headers.set('Accept', 'text/xml,application/xml')

    return this.httpClient
      .get<string>(recordDownloadUrl, {
        responseType: <any>responseType_,
        headers: headers,
        observe: 'body',
      })
      .pipe(
        map((recordAsXmlFile) => {
          assertValidXml(recordAsXmlFile)

          return recordAsXmlFile
        })
      )
  }

  save(recordXml: string, publishToAll: boolean): Observable<string> {
    return this.gn4RecordsApi
      .insert(
        'METADATA',
        undefined,
        undefined,
        undefined,
        publishToAll,
        undefined,
        'OVERWRITE',
        undefined,
        undefined,
        undefined,
        '_none_',
        undefined,
        undefined,
        undefined,
        recordXml
      )
      .pipe(
        map((response) => {
          const [metadataInfo] = Object.values(
            response.metadataInfos as NonNullable<typeof response.metadataInfos>
          )
          return metadataInfo[0].uuid as string
        })
      )
  }

  duplicate(uniqueIdentifier: string, groupId: string): Observable<string> {
    return this.gn4RecordsApi.create(
      uniqueIdentifier,
      groupId,
      'METADATA',
      '',
      false,
      undefined,
      true,
      false,
      undefined,
      'body',
      false,
      {
        httpHeaderAccept: 'application/json',
        httpContentTypeSelected: 'application/json;charset=UTF-8',
      }
    )
  }
}
