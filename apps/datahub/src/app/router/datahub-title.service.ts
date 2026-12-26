import { Injectable } from '@angular/core'
import { BehaviorSubject } from 'rxjs'

@Injectable({
  providedIn: 'root',
})
export class TitleService {
  private titleSubject = new BehaviorSubject<string | null>('')
  title$ = this.titleSubject.asObservable()

  setTitle(newTitle: string | null) {
    this.titleSubject.next(newTitle)
  }
}
