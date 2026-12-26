import { HttpClient } from '@angular/common/http'
import { inject } from '@angular/core'
import {
  KeywordApiResponse,
  ThesaurusApiResponse,
} from '@geonetwork-ui/api/metadata-converter'
import { Keyword } from '@geonetwork-ui/common/domain/model/record'
import { KeywordType } from '@geonetwork-ui/common/domain/model/thesaurus'
import { RegistriesApiService } from '@geonetwork-ui/data-access/gn4'
import { toLang3 } from '@geonetwork-ui/util/i18n'
import { TranslateService } from '@ngx-translate/core'
import { combineLatest, Observable, of, switchMap } from 'rxjs'
import { map, shareReplay } from 'rxjs/operators'
import { Gn4PlatformMapper } from './gn4-platform.mapper'

/**
 * The keywords of the thesauri of GeoNetwork. Internal part of Gn4PlatformService, which has to create it in an injection context.
 */
export class Gn4Thesauri {
  private registriesApiService = inject(RegistriesApiService)
  private translateService = inject(TranslateService)
  private httpClient = inject(HttpClient)
  private mapper = inject(Gn4PlatformMapper)

  private keywordsByThesauri: Record<string, Observable<Keyword[]>> = {}

  private allThesaurus$ = this.httpClient
    .get<ThesaurusApiResponse[][]>(
      `${this.registriesApiService.configuration.basePath}/thesaurus?_content_type=json`
    )
    .pipe(
      map((thesaurus) => {
        return thesaurus[0]
      }),
      shareReplay(1)
    )

  private get lang3() {
    return toLang3(this.translateService.getCurrentLang())
  }

  searchKeywords(
    query: string,
    keywordTypes: KeywordType[]
  ): Observable<Keyword[]> {
    const keywords$: Observable<KeywordApiResponse[]> = this.allThesaurus$.pipe(
      switchMap((thesaurus) => {
        const selectedThesauri: ThesaurusApiResponse[] = []
        keywordTypes.map((keywordType) => {
          selectedThesauri.push(
            ...thesaurus.filter((thes) => thes.dname === keywordType)
          )
        })

        return this.registriesApiService.searchKeywords(
          query,
          this.lang3,
          10,
          0,
          undefined,
          selectedThesauri.map((thes) => thes.key as string),
          undefined,
          `*${query}*`
        ) as Observable<KeywordApiResponse[]>
      })
    )

    return combineLatest([keywords$, this.allThesaurus$]).pipe(
      map(([keywords, thesaurus]) => {
        return this.mapper.keywordsFromApi(keywords, thesaurus, this.lang3)
      })
    )
  }

  getKeywordsByUri(uri: string): Observable<Keyword[]> {
    if (this.keywordsByThesauri[uri]) {
      return this.keywordsByThesauri[uri]
    }
    const keywords$ = this.registriesApiService.searchKeywords(
      undefined,
      this.lang3,
      1000,
      0,
      undefined,
      undefined,
      undefined,
      `${uri}*`
    ) as Observable<KeywordApiResponse[]>

    this.keywordsByThesauri[uri] = combineLatest([
      keywords$,
      this.allThesaurus$,
    ]).pipe(
      map(([keywords, thesaurus]) => {
        return this.mapper.keywordsFromApi(keywords, thesaurus, this.lang3)
      }),
      shareReplay(1)
    )

    return this.keywordsByThesauri[uri]
  }

  searchKeywordsInThesaurus(query: string, thesaurusId: string) {
    return this.allThesaurus$.pipe(
      switchMap((thesauri) => {
        const strippedThesaurusId = thesaurusId.replace(
          'geonetwork.thesaurus.',
          ''
        )
        if (!thesauri.find((thes) => thes.key === strippedThesaurusId))
          return of([])
        return this.registriesApiService
          .searchKeywords(
            query,
            this.lang3,
            100,
            0,
            undefined,
            [strippedThesaurusId],
            undefined
          )
          .pipe(
            map((keywords) =>
              this.mapper.keywordsFromApi(
                keywords as KeywordApiResponse[],
                thesauri,
                this.lang3
              )
            )
          )
      })
    )
  }
}
