import { CdkTrapFocus } from '@angular/cdk/a11y'
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  EventEmitter,
  Input,
  Output,
  ViewChild,
  inject,
} from '@angular/core'
import {
  CdkConnectedOverlay,
  CdkOverlayOrigin,
  ConnectedPosition,
  OverlayModule,
  ScrollStrategyOptions,
} from '@angular/cdk/overlay'

import { ButtonComponent } from '../button/button.component'
import { NgIcon, provideIcons } from '@ng-icons/core'
import {
  iconoirCheckCircle,
  iconoirSquareDashed,
  iconoirTrash,
  iconoirUpload,
} from '@ng-icons/iconoir'
import {
  matClose,
  matExpandLess,
  matExpandMore,
} from '@ng-icons/material-icons/baseline'
import { TranslatePipe } from '@ngx-translate/core'
import { marker } from '@biesbjerg/ngx-translate-extract-marker'
import {
  BoundingBox,
  getGeometryBoundingBox,
  getGeometryFromGeoJSON,
  isBoundingBoxWithinWorldExtent,
  propagateToDocumentOnly,
  readFileAsText,
} from '@geonetwork-ui/util/shared'
import {
  DragAndDropFileInputComponent,
  DragAndDropFileInputError,
} from '../drag-and-drop-file-input/drag-and-drop-file-input.component'

marker('search.filters.spatialExtent.import')
marker('search.filters.spatialExtent.helpText')
marker('search.filters.spatialExtent.error.title')
marker('search.filters.spatialExtent.error.outOfBounds')

const LABEL_FROM_FILE = marker('search.filters.spatialExtent.bboxFromFile')
const LABEL_FROM_FILE_DELETE = marker(
  'search.filters.spatialExtent.bboxFromFileDelete'
)
const LABEL_FROM_LOCATION = marker(
  'search.filters.spatialExtent.bboxFromLocation'
)
const LABEL_FROM_LOCATION_DELETE = marker(
  'search.filters.spatialExtent.bboxFromLocationDelete'
)
const LABEL_INITIAL = marker('search.filters.spatialExtent.bboxInitial')
const LABEL_INITIAL_DELETE = marker(
  'search.filters.spatialExtent.bboxInitialDelete'
)

export interface SpatialExtentDropdownError {
  key: string
  params?: Record<string, string | number>
}

let nextPanelId = 0

@Component({
  selector: 'gn-ui-spatial-extent-dropdown',
  standalone: true,
  imports: [
    CdkTrapFocus,
    ButtonComponent,
    NgIcon,
    OverlayModule,
    TranslatePipe,
    DragAndDropFileInputComponent,
  ],
  providers: [
    provideIcons({
      iconoirCheckCircle,
      iconoirSquareDashed,
      iconoirTrash,
      iconoirUpload,
      matClose,
      matExpandLess,
      matExpandMore,
    }),
  ],
  templateUrl: './spatial-extent-dropdown.component.html',
  styleUrls: ['./spatial-extent-dropdown.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SpatialExtentDropdownComponent {
  readonly panelId = `gn-ui-spatial-extent-dropdown-panel-${nextPanelId++}`
  private cd = inject(ChangeDetectorRef)
  private scrollStrategies = inject(ScrollStrategyOptions)

  @Input() title: string
  @Input() maxFileSizeMb: number | null = null
  @Input() set initialBbox(value: BoundingBox | null) {
    if (!this.bbox && value) {
      this.bbox = value
    }
  }

  @Output() bboxChange = new EventEmitter<BoundingBox | null>()
  @Output() errorChange = new EventEmitter<SpatialExtentDropdownError>()

  bbox: BoundingBox | null = null
  fileName = ''
  locationName = ''

  @ViewChild('overlayOrigin') overlayOrigin: CdkOverlayOrigin
  @ViewChild(CdkConnectedOverlay) overlay: CdkConnectedOverlay
  @ViewChild(DragAndDropFileInputComponent)
  fileInput: DragAndDropFileInputComponent

  overlayPositions: ConnectedPosition[] = [
    {
      originX: 'start',
      originY: 'bottom',
      overlayX: 'start',
      overlayY: 'top',
      offsetY: 8,
    },
    {
      originX: 'start',
      originY: 'top',
      overlayX: 'start',
      overlayY: 'bottom',
      offsetY: -8,
    },
  ]
  scrollStrategy = this.scrollStrategies.reposition()
  overlayOpen = false
  overlayMinWidth = 'none'

  errorKey: string | null = null

  get hasSelection() {
    return !!this.bbox
  }

  get selectionLabelKey() {
    if (this.fileName) return LABEL_FROM_FILE
    if (this.locationName) return LABEL_FROM_LOCATION
    return LABEL_INITIAL
  }

  get selectionDeleteLabelKey() {
    if (this.fileName) return LABEL_FROM_FILE_DELETE
    if (this.locationName) return LABEL_FROM_LOCATION_DELETE
    return LABEL_INITIAL_DELETE
  }

  get selectionLabelParams() {
    return { fileName: this.fileName, locationName: this.locationName }
  }

  openOverlay() {
    this.overlayMinWidth =
      this.overlayOrigin.elementRef.nativeElement.getBoundingClientRect()
        .width + 'px'
    this.overlayOpen = true
  }

  closeOverlay() {
    this.overlayOpen = false
  }

  focusTrigger() {
    this.overlayOrigin.elementRef.nativeElement.querySelector('button')?.focus()
  }

  toggleOverlay() {
    if (this.overlayOpen) {
      this.closeOverlay()
    } else {
      this.openOverlay()
    }
  }

  async handleFileSelected(file: File) {
    this.errorKey = null
    let content: string
    try {
      content = await readFileAsText(file)
      const parsed = JSON.parse(content)
      const geometry = getGeometryFromGeoJSON(parsed)
      if (!geometry) {
        this.setError(marker('search.filters.spatialExtent.error.noGeometry'))
        return
      }
      const bbox = getGeometryBoundingBox(geometry)
      if (!isBoundingBoxWithinWorldExtent(bbox)) {
        this.setError(marker('search.filters.spatialExtent.error.outOfBounds'))
        return
      }
      this.bbox = bbox
      this.fileName = file.name
      this.locationName = ''
      this.bboxChange.emit(bbox)
      this.cd.markForCheck()
    } catch {
      this.setError(marker('search.filters.spatialExtent.error.invalidFormat'))
      return
    }
  }

  setLocationBbox(bbox: BoundingBox, name: string) {
    this.errorKey = null
    this.bbox = bbox
    this.locationName = name
    this.fileName = ''
    this.fileInput?.clear()
    this.bboxChange.emit(bbox)
    this.cd.markForCheck()
  }

  handleFileError(error: DragAndDropFileInputError) {
    if (error === 'file-too-large') {
      this.setError(marker('search.filters.spatialExtent.error.fileTooLarge'), {
        maxSize: this.maxFileSizeMb as number,
      })
    } else {
      this.setError(marker('search.filters.spatialExtent.error.invalidFormat'))
    }
  }

  private setError(errorKey: string, params?: Record<string, string | number>) {
    this.errorKey = errorKey
    this.errorChange.emit({ key: errorKey, params })
    this.cd.markForCheck()
  }

  removeSelection(event: Event) {
    this.bbox = null
    this.fileName = ''
    this.locationName = ''
    this.errorKey = null
    this.fileInput?.clear()
    this.bboxChange.emit(null)
    propagateToDocumentOnly(event)
  }
}
