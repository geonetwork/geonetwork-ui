import { DatasetServiceDistribution } from '@geonetwork-ui/common/domain/model/record'
import {
  ChangeDetectorRef,
  Component,
  Input,
  OnInit,
  inject,
  ChangeDetectionStrategy,
} from '@angular/core'

import {
  TranslateDirective,
  TranslatePipe,
  TranslateService,
} from '@ngx-translate/core'
import { getLayers } from '@geonetwork-ui/util/shared'
import { ButtonComponent, TextInputComponent } from '@geonetwork-ui/ui/inputs'
import { NgIcon, provideIcons } from '@ng-icons/core'
import { iconoirSearch } from '@ng-icons/iconoir'
import { marker } from '@biesbjerg/ngx-translate-extract-marker'
import { matInfoOutline } from '@ng-icons/material-icons/outline'
import {
  PopoverComponent,
  SpinningLoaderComponent,
} from '@geonetwork-ui/ui/widgets'
import {
  WfsFeatureTypeFull,
  WmsLayerFull,
  WmtsLayer,
} from '@camptocamp/ogc-client'
import { matClose } from '@ng-icons/material-icons/baseline'

marker(`service.metadata.search`)
marker(`service.metadata.capabilities.title`)
marker(`service.metadata.capabilities.abstract`)
marker(`service.metadata.capabilities.name`)
marker(`service.metadata.capabilities.defaultCrs`)
marker(`service.metadata.capabilities.availableCrs`)
marker(`service.metadata.capabilities.otherCrs`)
marker(`service.metadata.capabilities.objectCount`)
marker(`service.metadata.capabilities.geometryName`)
marker(`service.metadata.capabilities.geometryType`)
marker(`service.metadata.capabilities.keywords`)
marker(`service.metadata.capabilities.outputFormats`)
marker(`service.metadata.capabilities.resourceLinks`)
marker(`service.metadata.capabilities.attribution`)

type Layer = (WfsFeatureTypeFull | WmsLayerFull | WmtsLayer) & {
  title?: string
  abstract?: string
}
interface LayerInformation {
  displayName: string
  value: string | string[]
}

@Component({
  selector: 'gn-ui-service-capabilities',
  standalone: true,
  imports: [
    TranslateDirective,
    TranslatePipe,
    ButtonComponent,
    TextInputComponent,
    NgIcon,
    PopoverComponent,
    SpinningLoaderComponent,
  ],
  viewProviders: [
    provideIcons({
      iconoirSearch,
      matInfoOutline,
      matClose,
    }),
  ],
  templateUrl: './service-capabilities.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './service-capabilities.component.css',
})
export class ServiceCapabilitiesComponent implements OnInit {
  private cdr = inject(ChangeDetectorRef)
  private translateService = inject(TranslateService)

  @Input() apiLinks: DatasetServiceDistribution[] = []
  availableLayers: Layer[] = []
  filteredLayers: Layer[] = []
  selectedLayer: Layer | null = null
  layerInformation: LayerInformation[] = []
  searchQuery = ''
  loading = false
  searchActive: boolean

  capabilitiesKeys = [
    'title',
    'abstract',
    'name',
    'defaultCrs',
    'availableCrs',
    'otherCrs',
    'objectCount',
    'geometryName',
    'geometryType',
    'keywords',
    'outputFormats',
    'resourceLinks',
    'attribution',
  ]

  ngOnInit() {
    this.loadLayers()
  }

  onSearchChange(event: Event) {
    const input = event.target as HTMLInputElement
    this.searchQuery = input.value
    if (!input.value) {
      this.searchActive = false
      this.filteredLayers = this.availableLayers
    }
  }

  onSearchEnter(event: Event) {
    if ((event as KeyboardEvent).key === 'Enter') {
      this.searchActive = true
      this.searchLayers()
    }
  }

  clearSearch() {
    this.searchActive = false
    this.searchQuery = ''
    this.filteredLayers = this.availableLayers
  }

  async loadLayers() {
    if (
      this.apiLinks.length > 0 &&
      this.apiLinks[0].accessServiceProtocol !== 'ogcFeatures'
    ) {
      this.loading = true
      this.availableLayers = (await getLayers(
        this.apiLinks[0].url.href,
        this.apiLinks[0].accessServiceProtocol,
        true
      )) as Layer[]
      this.loading = false
      this.filteredLayers = this.availableLayers
      this.cdr.detectChanges()
    } else {
      this.availableLayers = []
    }
  }

  selectLayer(layer: Layer) {
    this.selectedLayer = layer
    const filteredInfo: LayerInformation[] = []
    Object.entries(layer).map(([key, value]) => {
      if (this.capabilitiesKeys.includes(key)) {
        const displayName = this.translateService.instant(
          `service.metadata.capabilities.${key}`
        )
        if (value?.length) {
          filteredInfo.push({ displayName, value })
        }
      }
    })

    this.layerInformation = filteredInfo
  }

  isList(value: string | string[]) {
    return Array.isArray(value)
  }

  getExtraInputClass() {
    if (this.searchActive) {
      return 'h-14 border rounded-lg border-primary text-primary focus:border-primary hover:border-primary'
    }
    return 'h-14 border rounded-lg'
  }

  searchLayers() {
    this.searchActive = true
    this.filteredLayers = this.availableLayers.filter((layer) => {
      const query = this.searchQuery.toLowerCase()
      if ('title' in layer && layer.title) {
        return (
          layer.title.toLowerCase().includes(query) ||
          layer.abstract?.toLowerCase().includes(query)
        )
      } else {
        return layer.name!.toLowerCase().includes(query)
      }
    })
    if (!this.filteredLayers.includes(this.selectedLayer as Layer)) {
      this.selectedLayer = null
      this.layerInformation = []
    }
  }

  getExtraClass(layerItem: Layer) {
    return layerItem === this.selectedLayer
      ? `h-8 rounded-lg bg-primary-darker text-white hover:text-primary-darker hover:bg-white`
      : `h-8 rounded-lg`
  }
}
