import {
  Overlay,
  OverlayModule,
  OverlayRef,
  ScrollStrategyOptions,
} from '@angular/cdk/overlay'
import { CdkTrapFocus } from '@angular/cdk/a11y'
import { TemplatePortal } from '@angular/cdk/portal'
import { LocationStrategy } from '@angular/common'
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  InjectionToken,
  input,
  OnDestroy,
  signal,
  TemplateRef,
  viewChild,
  ViewContainerRef,
} from '@angular/core'
import { toSignal } from '@angular/core/rxjs-interop'
import { MatProgressSpinner } from '@angular/material/progress-spinner'
import { marker } from '@biesbjerg/ngx-translate-extract-marker'
import {
  CatalogRecord,
  Individual,
  OnlineLinkResource,
  ReuseRecord,
} from '@geonetwork-ui/common/domain/model/record'
import { PlatformServiceInterface } from '@geonetwork-ui/common/domain/platform.service.interface'
import { RecordsRepositoryInterface } from '@geonetwork-ui/common/domain/repository/records-repository.interface'
import { NOT_KNOWN_CONSTRAINT } from '@geonetwork-ui/feature/editor'
import { NotificationsService } from '@geonetwork-ui/feature/notifications'
import { ButtonComponent, TextInputComponent } from '@geonetwork-ui/ui/inputs'
import { NgIcon, provideIcons, provideNgIconsConfig } from '@ng-icons/core'
import { iconoirAppWindow, iconoirPlusCircle } from '@ng-icons/iconoir'
import { matCloseOutline } from '@ng-icons/material-icons/outline'
import {
  TranslateDirective,
  TranslatePipe,
  TranslateService,
} from '@ngx-translate/core'
import { navigateToLightEdit } from '../utils/url'

marker('notify.reuse.form.error.title')
marker('notify.reuse.form.error.body')

export const REUSE_FORM_URL = new InjectionToken<string>('reuseFormUrl')
// language assigned to the created reuse record; falls back to the current UI language
export const NEW_RECORD_DEFAULT_LANGUAGE = new InjectionToken<string>(
  'newRecordDefaultLanguage'
)

let nextFormId = 0

@Component({
  selector: 'gn-ui-notify-reuse-form',
  standalone: true,
  imports: [
    OverlayModule,
    CdkTrapFocus,
    TextInputComponent,
    ButtonComponent,
    TranslatePipe,
    TranslateDirective,
    NgIcon,
    MatProgressSpinner,
  ],
  templateUrl: './notify-reuse-form.component.html',
  styleUrl: './notify-reuse-form.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  viewProviders: [
    provideIcons({
      iconoirAppWindow,
      iconoirPlusCircle,
      matCloseOutline,
    }),
    provideNgIconsConfig({
      size: '1.5em',
    }),
  ],
})
export class NotifyReuseFormComponent implements OnDestroy {
  private overlay = inject(Overlay)
  private viewContainerRef = inject(ViewContainerRef)
  private scrollStrategies = inject(ScrollStrategyOptions)
  private overlayRef: OverlayRef | null = null
  private recordsRepository = inject(RecordsRepositoryInterface)
  private readonly translate = inject(TranslateService)
  private readonly notificationsService = inject(NotificationsService)
  private readonly platformServiceInterface = inject(PlatformServiceInterface)
  reuseFormUrl = inject(REUSE_FORM_URL, { optional: true })
  private newRecordDefaultLanguage = inject(NEW_RECORD_DEFAULT_LANGUAGE, {
    optional: true,
  })
  private locationStrategy = inject(LocationStrategy)

  me = toSignal(this.platformServiceInterface.getMe())
  initialEmail = computed(() => this.me()?.email)
  templateRef = viewChild<TemplateRef<HTMLElement>>('notifyReuseForm')
  record = input<Partial<CatalogRecord | null>>(null)

  // TODO: use a form() signal once migrated to Angular 22
  title = signal('')
  url = signal('')
  email = signal(this.initialEmail() ?? '')

  titleInput = viewChild<TextInputComponent>('titleInput')
  urlInput = viewChild<TextInputComponent>('urlInput')
  emailInput = viewChild<TextInputComponent>('emailInput')

  loading = signal(false)
  isOpen = signal(false)

  private readonly formId = `gn-ui-notify-reuse-form-${nextFormId++}`
  readonly titleId = `${this.formId}-title`
  readonly titleFieldId = `${this.formId}-title-field`
  readonly urlFieldId = `${this.formId}-url-field`
  readonly emailFieldId = `${this.formId}-email-field`

  isFormValid = computed(
    () =>
      this.titleInput()!.isValid() &&
      this.urlInput()!.isValid() &&
      this.emailInput()!.isValid()
  )

  clearInputs() {
    this.title.set('')
    this.url.set('')
    this.email.set(this.initialEmail() ?? '')
  }

  toggleOverlay() {
    if (this.overlayRef) {
      this.closeOverlay()
    } else {
      this.openOverlay()
    }
  }

  openOverlay() {
    const positionStrategy = this.overlay
      .position()
      .global()
      .centerVertically()
      .right('16px')

    this.overlayRef = this.overlay.create({
      positionStrategy,
      hasBackdrop: false,
      backdropClass: 'cdk-overlay-transparent-backdrop',
      scrollStrategy: this.scrollStrategies.noop(),
    })

    this.overlayRef.attach(
      new TemplatePortal(
        this.templateRef() as TemplateRef<HTMLElement>,
        this.viewContainerRef
      )
    )
    this.overlayRef.backdropClick().subscribe(() => this.closeOverlay())
    this.isOpen.set(true)
  }

  closeOverlay() {
    this.clearInputs()
    this.overlayRef?.dispose()
    this.overlayRef = null
    this.isOpen.set(false)
  }

  handleFormKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      event.preventDefault()
      this.closeOverlay()
    }
  }

  ngOnDestroy() {
    this.closeOverlay()
  }

  submit() {
    if (!this.isFormValid()) return
    const defaultLang =
      this.newRecordDefaultLanguage ?? this.translate.currentLang
    const onlineResource: OnlineLinkResource = {
      type: 'link',
      url: new URL(this.url()),
      description: this.translate.instant('notify.reuse.link.description'),
    }
    const contact: Individual = {
      email: this.email(),
      role: 'point_of_contact',
      organization: { name: this.me()?.organisation as string },
    }
    const reuseRecord: ReuseRecord = {
      kind: 'reuse',
      reuseType: 'application',
      uniqueIdentifier: null as unknown as string,
      title: this.title(),
      abstract: '',
      overviews: [],
      ownerOrganization: {
        name: 'Owner organization',
      },
      recordUpdated: new Date(),
      updateFrequency: 'unknown',
      otherLanguages: [],
      defaultLanguage: defaultLang,
      topics: [],
      keywords: [],
      licenses: [],
      legalConstraints: [NOT_KNOWN_CONSTRAINT],
      securityConstraints: [],
      otherConstraints: [],
      contacts: [],
      contactsForResource: [contact],
      lineage: '',
      sourceRecords: [
        {
          uuid: this.record()?.uniqueIdentifier ?? '',
          title: this.record()?.title ?? '',
        },
      ],
      associatedRecords: [],
      onlineResources: [onlineResource],
      spatialExtents: [],
      temporalExtents: [],
    }
    this.loading.set(true)
    this.recordsRepository.saveRecord(reuseRecord, undefined, false).subscribe({
      next: (uniqueIdentifier) => {
        this.loading.set(false)
        this.closeOverlay()
        navigateToLightEdit(
          this.reuseFormUrl as string,
          this.locationStrategy.getBaseHref(),
          uniqueIdentifier
        )
      },
      error: (err) => {
        this.loading.set(false)
        this.notificationsService.showNotification(
          {
            type: 'error',
            title: this.translate.instant('notify.reuse.form.error.title'),
            text: this.translate.instant('notify.reuse.form.error.body'),
          },
          undefined,
          err
        )
      },
    })
  }
}
