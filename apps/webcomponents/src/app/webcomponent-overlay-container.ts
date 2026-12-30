import { OverlayContainer } from '@angular/cdk/overlay'
import { Injectable } from '@angular/core'

@Injectable()
export class WebcomponentOverlayContainer extends OverlayContainer {
  private componentRoot: HTMLElement

  setRoot(componentRoot: HTMLElement) {
    this.componentRoot = componentRoot
  }

  protected _createContainer(): void {
    const container: HTMLDivElement = this._document.createElement('div')
    container.classList.add('gn-ui-overlay-container')
    if (!this.componentRoot) {
      throw new Error(
        'Angular CDK OverlayContainer was used without proper initialization.'
      )
    }
    this.componentRoot.appendChild(container)
    this._containerElement = container
  }
}
