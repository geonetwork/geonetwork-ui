import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  Input,
  OnDestroy,
  OnInit,
  inject,
} from '@angular/core'
import { catchError, filter, switchMap, takeUntil, map } from 'rxjs/operators'
import { BehaviorSubject, combineLatest, Observable, of, Subject } from 'rxjs'
import {
  UserFeedback,
  UserFeedbackViewModel,
} from '@geonetwork-ui/common/domain/model/record'
import { PlatformServiceInterface } from '@geonetwork-ui/common/domain/platform.service.interface'
import { UserModel } from '@geonetwork-ui/common/domain/model/user'
import {
  ButtonComponent,
  DropdownChoice,
  DropdownSelectorComponent,
  TextAreaComponent,
} from '@geonetwork-ui/ui/inputs'
import { MdViewFacade } from '@geonetwork-ui/feature/record'
import {
  TranslateDirective,
  TranslatePipe,
  TranslateService,
} from '@ngx-translate/core'
import { AuthService, Gn4PlatformMapper } from '@geonetwork-ui/api/repository'
import { SpinningLoaderComponent } from '@geonetwork-ui/ui/widgets'
import { NgIcon, provideIcons } from '@ng-icons/core'
import {
  matAccountBoxOutline,
  matEditOffOutline,
  matEditOutline,
  matSendOutline,
} from '@ng-icons/material-icons/outline'
import { CommonModule } from '@angular/common'
import { UserFeedbackItemComponent } from '@geonetwork-ui/ui/elements'

type UserFeedbackSortingFunction = (
  userFeedbackA: UserFeedback,
  userFeedbackB: UserFeedback
) => number

@Component({
  selector: 'datahub-record-user-feedbacks',
  templateUrl: './record-user-feedbacks.component.html',
  styleUrls: ['./record-user-feedbacks.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [
    CommonModule,
    DropdownSelectorComponent,
    SpinningLoaderComponent,
    NgIcon,
    ButtonComponent,
    TextAreaComponent,
    TranslateDirective,
    TranslatePipe,
    UserFeedbackItemComponent,
  ],
  viewProviders: [
    provideIcons({
      matEditOffOutline,
      matEditOutline,
      matSendOutline,
      matAccountBoxOutline,
    }),
  ],
})
export class RecordUserFeedbacksComponent implements OnInit, OnDestroy {
  private readonly translate = inject(TranslateService)
  private readonly authService = inject(AuthService)
  private readonly metadataViewFacade = inject(MdViewFacade)
  private readonly cdr = inject(ChangeDetectorRef)
  private readonly mapper = inject(Gn4PlatformMapper)
  private readonly platformServiceInterface = inject(PlatformServiceInterface)

  @Input() organisationName$: Observable<string>
  @Input() metadataUuid: string

  destroy$ = new Subject<void>()

  userFeedbacksParents: UserFeedbackViewModel[] = []
  userFeedBacksAnswers: Map<string, UserFeedbackViewModel[]> = new Map()

  newComment = ''

  isNewCommentEmpty = true

  activeUser$: Observable<UserModel | null>
  activeUser: UserModel | null | undefined
  isActiveUserMetadaEditor = false

  loginUrl = this.authService.loginUrl

  get showAuthUI(): boolean {
    return this.platformServiceInterface.supportsAuthentication()
  }

  sortingStrategyList: Array<DropdownChoice<UserFeedbackSortingFunction>> = [
    {
      value: this.sortByDateFromNewestToOldest,
      label: this.translate.instant(
        'record.metadata.userFeedbacks.sortSelector.choices.newestFirst'
      ),
    },
    {
      value: this.sortByDateFromOldestToNewest,
      label: this.translate.instant(
        'record.metadata.userFeedbacks.sortSelector.choices.oldestFirst'
      ),
    },
  ]

  selectedSortingStrategy$ = new BehaviorSubject<UserFeedbackSortingFunction>(
    this.sortByDateFromNewestToOldest
  )

  isAllUserFeedbackLoading = false
  isAddUserFeedbackLoading = false

  constructor() {
    this.activeUser$ = this.platformServiceInterface.getMe()
  }

  ngOnInit(): void {
    this.metadataViewFacade.isAllUserFeedbackLoading$
      .pipe(
        takeUntil(this.destroy$),
        catchError((error) => {
          console.error('Error while loading all the user feedbacks:', error)
          return of(false)
        })
      )
      .subscribe((isLoading) => (this.isAllUserFeedbackLoading = isLoading))

    this.metadataViewFacade.isAddUserFeedbackLoading$
      .pipe(
        takeUntil(this.destroy$),
        catchError((error) => {
          console.error('Error while adding the user feedback:', error)
          return of(false)
        })
      )
      .subscribe((isLoading) => (this.isAddUserFeedbackLoading = isLoading))

    try {
      this.metadataViewFacade.loadUserFeedbacks(this.metadataUuid)
    } catch (error) {
      console.error('Error while loading the user feedbacks:', error)
    }

    combineLatest([
      this.metadataViewFacade.userFeedbacks$,
      this.selectedSortingStrategy$,
      this.activeUser$,
    ])
      .pipe(
        filter(([userFeedbacks]) => Boolean(userFeedbacks)),
        takeUntil(this.destroy$),
        switchMap(
          async ([userFeedbacks, selectedSortingStrategy, activeUser]) => {
            try {
              this.activeUser = activeUser

              const userFeedbacksParents = userFeedbacks!
                .filter((feedback) => !feedback.parentUuid)
                .sort(selectedSortingStrategy)

              const userFeedbacksAnswers = userFeedbacks!
                .filter((feedback) => feedback.parentUuid)
                .sort(this.sortByDateFromOldestToNewest)

              const userFeedbacksParentsViewModels = await Promise.all(
                userFeedbacksParents.map((feedback) =>
                  this.mapper.createUserFeedbackViewModel(feedback)
                )
              )

              const userFeedbacksAnswersViewModels = await Promise.all(
                userFeedbacksAnswers.map((feedback) =>
                  this.mapper.createUserFeedbackViewModel(feedback)
                )
              )

              const userFeedBacksAnswersMap = new Map()
              userFeedbacksAnswersViewModels.forEach(
                (userFeedbackAnswerViewModel) => {
                  const parentUuid = userFeedbackAnswerViewModel.parentUuid
                  if (userFeedBacksAnswersMap.has(parentUuid)) {
                    userFeedBacksAnswersMap
                      .get(parentUuid)
                      .push(userFeedbackAnswerViewModel)
                  } else {
                    userFeedBacksAnswersMap.set(parentUuid, [
                      userFeedbackAnswerViewModel,
                    ])
                  }
                }
              )

              return {
                parentsViewModels: userFeedbacksParentsViewModels,
                answersMap: userFeedBacksAnswersMap,
              }
            } catch (error) {
              console.error('Error processing user feedbacks:', error)
              throw error
            }
          }
        ),
        catchError((error) => {
          console.error('Error combining feedbacks and answers:', error)
          return of({ parentsViewModels: [], answersMap: new Map() })
        })
      )
      .subscribe({
        next: ({ parentsViewModels, answersMap }) => {
          this.userFeedbacksParents = parentsViewModels
          this.userFeedBacksAnswers = answersMap
          this.cdr.markForCheck()
        },
        error: (err) => {
          console.error(
            'Error during the subscription to user feedback data:',
            err
          )
        },
      })
  }

  onNewCommentValueChange() {
    this.isNewCommentEmpty = this.newComment.length === 0
  }

  onNewUserFeedbackAnswer(newUserFeedback: UserFeedback) {
    const userFeedBack = this.mapper.userFeedbacksFromApi(newUserFeedback)
    this.newUserFeedback(userFeedBack)
  }

  publishNewComment() {
    if (this.newComment.trim() === '') return

    const newUserFeedback: UserFeedback = {
      uuid: undefined as unknown as string,
      comment: this.newComment,
      metadataUUID: this.metadataUuid,
      parentUuid: null as unknown as undefined,
      published: true,
      date: new Date(),
      authorUserId: this.activeUser?.id as string,
      authorEmail: this.activeUser?.email as string,
      authorName: `${this.activeUser?.name} ${this.activeUser?.surname}`,
    }

    this.newUserFeedback(newUserFeedback)
    this.newComment = ''
    this.onNewCommentValueChange()
  }

  changeSort(selectedSortingStrategy: UserFeedbackSortingFunction) {
    this.selectedSortingStrategy$.next(selectedSortingStrategy)
  }

  private newUserFeedback(newUserFeedback: UserFeedback) {
    this.metadataViewFacade.addUserFeedback(newUserFeedback)
  }

  private sortByDateFromNewestToOldest(
    userFeedbackA: UserFeedback,
    userFeedbackB: UserFeedback
  ): number {
    return userFeedbackB.date.getTime() - userFeedbackA.date.getTime()
  }

  private sortByDateFromOldestToNewest(
    userFeedbackA: UserFeedback,
    userFeedbackB: UserFeedback
  ): number {
    return userFeedbackA.date.getTime() - userFeedbackB.date.getTime()
  }

  ngOnDestroy(): void {
    this.destroy$.next()
    this.destroy$.complete()
  }
}
