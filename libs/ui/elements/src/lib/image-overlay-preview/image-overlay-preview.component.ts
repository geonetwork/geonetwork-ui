import {
  Component,
  inject,
  input,
  output,
  TemplateRef,
  viewChild,
  ViewContainerRef,
  ChangeDetectionStrategy,
} from '@angular/core'
import { ContentGhostComponent } from '../content-ghost/content-ghost.component'
import { ThumbnailComponent } from '../thumbnail/thumbnail.component'
import { ButtonComponent } from '@geonetwork-ui/ui/inputs'
import { NgIcon, provideIcons, provideNgIconsConfig } from '@ng-icons/core'
import { matZoomOutMap } from '@ng-icons/material-icons/baseline'
import { Overlay, OverlayRef } from '@angular/cdk/overlay'
import { A11yModule } from '@angular/cdk/a11y'
import { TemplatePortal } from '@angular/cdk/portal'
import { TranslatePipe } from '@ngx-translate/core'
import { filter } from 'rxjs/operators'

@Component({
  selector: 'gn-ui-image-overlay-preview',
  templateUrl: './image-overlay-preview.component.html',
  styleUrls: ['./image-overlay-preview.component.css'],
  standalone: true,
  imports: [
    TranslatePipe,
    ContentGhostComponent,
    ThumbnailComponent,
    ButtonComponent,
    NgIcon,
    A11yModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  viewProviders: [
    provideIcons({ matZoomOutMap }),
    provideNgIconsConfig({
      size: '1.5em',
    }),
  ],
})
export class ImageOverlayPreviewComponent {
  imageUrl = input<string>()
  isPlaceholderShown = output<boolean>({})

  private imageTemplate = viewChild<TemplateRef<HTMLElement>>('imageTemplate')
  private overlay = inject(Overlay)
  private viewContainerRef = inject(ViewContainerRef)
  private overlayRef: OverlayRef

  openLightbox() {
    const positionStrategy = this.overlay
      .position()
      .global()
      .centerHorizontally()
      .centerVertically()
    const scrollStrategy = this.overlay.scrollStrategies.block()

    this.overlayRef = this.overlay.create({
      hasBackdrop: true,
      backdropClass: 'bg-black/80',
      positionStrategy,
      scrollStrategy,
    })
    this.overlayRef.backdropClick().subscribe(() => this.overlayRef.dispose())
    this.overlayRef
      .keydownEvents()
      .pipe(filter((event) => event.key === 'Escape'))
      .subscribe(() => this.overlayRef.dispose())
    const portal = new TemplatePortal(
      this.imageTemplate() as TemplateRef<HTMLElement>,
      this.viewContainerRef
    )
    this.overlayRef.attach(portal)
  }

  closeLightbox() {
    this.overlayRef?.dispose()
  }
}
