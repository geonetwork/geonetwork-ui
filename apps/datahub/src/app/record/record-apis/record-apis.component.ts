import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnInit,
  ViewChild,
  inject,
} from '@angular/core'
import { DatasetServiceDistribution } from '@geonetwork-ui/common/domain/model/record'
import { GpfApiDlComponent, MdViewFacade } from '@geonetwork-ui/feature/record'
import {
  BlockListComponent,
  CarouselComponent,
  PreviousNextButtonsComponent,
} from '@geonetwork-ui/ui/layout'
import {
  ApiCardComponent,
  RecordApiFormComponent,
} from '@geonetwork-ui/ui/elements'
import { CommonModule, DOCUMENT } from '@angular/common'
import { NgIcon, provideIcons } from '@ng-icons/core'
import { matCloseOutline } from '@ng-icons/material-icons/outline'
import { TranslateDirective } from '@ngx-translate/core'
import { marker } from '@biesbjerg/ngx-translate-extract-marker'
import { map } from 'rxjs'
import { shareReplay, switchMap } from 'rxjs/operators'
import { DataService } from '@geonetwork-ui/feature/dataviz'
import { getIsMobile } from '@geonetwork-ui/util/shared'

marker('record.metadata.api.form.title.gpf')
marker('record.metadata.api.form.title')

@Component({
  selector: 'datahub-record-apis',
  templateUrl: './record-apis.component.html',
  styleUrls: ['./record-apis.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [
    BlockListComponent,
    CommonModule,
    CarouselComponent,
    PreviousNextButtonsComponent,
    ApiCardComponent,
    RecordApiFormComponent,
    NgIcon,
    TranslateDirective,
    GpfApiDlComponent,
  ],
  viewProviders: [
    provideIcons({
      matCloseOutline,
    }),
  ],
})
export class RecordApisComponent implements OnInit {
  private facade = inject(MdViewFacade)
  private changeDetector = inject(ChangeDetectorRef)
  private dataService = inject(DataService)
  private document = inject(DOCUMENT)

  @ViewChild(CarouselComponent) carousel: CarouselComponent
  @ViewChild(BlockListComponent) list: BlockListComponent

  maxHeight = '0px'
  opacity = 0
  selectedApiLink: DatasetServiceDistribution | undefined
  hasBeenOpened = false

  apiLinks$ = this.facade.apiLinks$.pipe(
    switchMap(async (apiLinks) => {
      const linksPromises = apiLinks.map((link) => {
        if (link.type === 'service' && link.accessServiceProtocol === 'tms') {
          // WARNING: when using "getGeodataLinksFromTms", make sure to add error handling to prevent the rest of the logic from failing
          // this may happen when TMS endpoint is in error
          return this.dataService
            .getGeodataLinksFromTms(link, true)
            .catch(() => {
              return link
            })
        }
        return Promise.resolve(link)
      })
      const processedLinks = await Promise.all(linksPromises)
      return processedLinks.flat() as DatasetServiceDistribution[]
    }),
    map((links) =>
      (links || []).sort((a, b) => {
        const aIsGPFDL =
          'accessServiceProtocol' in a && a.accessServiceProtocol === 'GPFDL'
        const bIsGPFDL =
          'accessServiceProtocol' in b && b.accessServiceProtocol === 'GPFDL'
        if (aIsGPFDL) return -1
        if (bIsGPFDL) return 1
        return 0
      })
    ),
    shareReplay(1)
  )

  get apiLinksCount$() {
    return this.apiLinks$?.pipe(map((links) => links.length))
  }

  isMobile$ = getIsMobile()

  ngOnInit(): void {
    this.setStyle(undefined)
    this.selectedApiLink = undefined
  }

  updateView() {
    this.changeDetector.detectChanges()
  }

  private openedFrom: HTMLElement | null = null

  openRecordApiForm(link: DatasetServiceDistribution) {
    if (!this.selectedApiLink) {
      this.openedFrom = this.document.activeElement as HTMLElement
    }
    this.selectedApiLink = link
    this.hasBeenOpened = true
    this.setStyle(link)
  }

  closeRecordApiForm() {
    this.selectedApiLink = undefined
    this.setStyle(undefined)
    this.openedFrom?.focus()
    this.openedFrom = null
  }

  setStyle(link: DatasetServiceDistribution | undefined) {
    this.maxHeight = link === undefined ? '0px' : '700px'
    this.opacity = link === undefined ? 0 : 1
  }
}
