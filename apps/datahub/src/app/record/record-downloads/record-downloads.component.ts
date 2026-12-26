import { ChangeDetectionStrategy, Component, inject } from '@angular/core'
import { DataService } from '@geonetwork-ui/feature/dataviz'
import {
  getFileFormat,
  getLinkPriority,
  getMimeTypePriority,
} from '@geonetwork-ui/util/shared'
import { forkJoin, Observable, of } from 'rxjs'
import { catchError, map, switchMap } from 'rxjs/operators'
import {
  DatasetDownloadDistribution,
  DatasetOnlineResource,
  DatasetServiceDistribution,
} from '@geonetwork-ui/common/domain/model/record'
import { MdViewFacade } from '@geonetwork-ui/feature/record'
import { CommonModule } from '@angular/common'
import { DownloadsListComponent } from '@geonetwork-ui/ui/elements'

@Component({
  selector: 'datahub-record-downloads',
  templateUrl: './record-downloads.component.html',
  styleUrls: ['./record-downloads.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [CommonModule, DownloadsListComponent],
})
export class RecordDownloadsComponent {
  facade = inject(MdViewFacade)
  private dataService = inject(DataService)

  error: string | null = null

  links$ = this.facade.downloadLinks$.pipe(
    switchMap((links) => {
      const wfsLinks = links.filter(
        (link) =>
          link.type === 'service' && link.accessServiceProtocol === 'wfs'
      )
      const esriRestLinks = links
        .filter(
          (link) =>
            link.type === 'service' && link.accessServiceProtocol === 'esriRest'
        )
        .flatMap((link) =>
          this.dataService.getDownloadLinksFromEsriRest(
            link as DatasetServiceDistribution
          )
        )
      const ogcLinks = links.filter(
        (link) =>
          link.type === 'service' &&
          link.accessServiceProtocol === 'ogcFeatures'
      )

      const otherLinks = links.filter(
        (link) =>
          link.type !== 'service' ||
          (link.type === 'service' &&
            link.accessServiceProtocol !== 'esriRest' &&
            link.accessServiceProtocol !== 'wfs' &&
            link.accessServiceProtocol !== 'ogcFeatures')
      )

      this.error = null

      return forkJoin([
        ...(wfsLinks.length > 0
          ? wfsLinks.map((link) =>
              this.dataService
                .getDownloadLinksFromWfs(link as DatasetServiceDistribution)
                .pipe(
                  catchError((e) => {
                    this.error = e.message
                    return of([] as DatasetOnlineResource[])
                  })
                )
            )
          : [of([] as DatasetOnlineResource[])]),
        ...(ogcLinks.length > 0
          ? ogcLinks.map((link) =>
              this.dataService
                .getDownloadLinksFromOgcApiFeatures(
                  link as DatasetServiceDistribution
                )
                .catch((e) => {
                  this.error = e.message
                  return Promise.resolve([])
                })
            )
          : [of([] as DatasetOnlineResource[])]),
      ]).pipe(
        map(flattenArray),
        map(removeLinksWithUnknownFormat),
        map((downloadLinks) => {
          return [
            ...otherLinks,
            ...downloadLinks,
            ...esriRestLinks,
          ] as DatasetOnlineResource[]
        }),
        map(sortLinks),
        map(removeDuplicateLinks),
        catchError((e) => {
          this.error = e.message
          return of([...otherLinks, ...esriRestLinks])
        })
      )
    })
  ) as Observable<DatasetDownloadDistribution[]>
}

const flattenArray = (arrayOfLinks: DatasetOnlineResource[][]) =>
  arrayOfLinks.flat()

const removeLinksWithUnknownFormat = (downloadLinks: DatasetOnlineResource[]) =>
  downloadLinks.filter((link) => !!getFileFormat(link))

const removeDuplicateLinks = (downloadLinks: DatasetOnlineResource[]) =>
  downloadLinks.filter(
    (link, i, links) =>
      links.findIndex(
        (firstLink) =>
          getFileFormat(firstLink) === getFileFormat(link) &&
          firstLink.name === link.name &&
          firstLink.type === link.type
      ) === i
  )

const sortLinks = (allLinks: DatasetOnlineResource[]) =>
  allLinks.sort((a, b): number => {
    const diffPriority = getLinkPriority(b) - getLinkPriority(a)
    if (diffPriority !== 0) {
      return diffPriority
    }
    return getMimeTypePriority(a) - getMimeTypePriority(b)
  })
