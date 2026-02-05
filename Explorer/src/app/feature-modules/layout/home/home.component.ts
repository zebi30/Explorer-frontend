import { AfterViewInit, Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { animate, style, transition, trigger } from '@angular/animations';
import { Router } from '@angular/router';
import { Subscription, of } from 'rxjs';
import { catchError, finalize, take } from 'rxjs/operators';
import { AuthService } from '../../../infrastructure/auth/auth.service';
import { PublishedTour } from '../../tour-authoring/model/published-tours.model';
import { PublishedToursService } from '../../tour-authoring/published-tours/published-tours.service';
import { ToursApiService } from 'src/app/shared/tours-api.service';
import { Tour } from '../../tour-authoring/authoring/model/tour.model';
import { NotificationUiService } from 'src/app/shared/notification-ui.service';

type UserRole = 'tourist' | 'author' | 'administrator' | '';

interface HeroSlide {
  video: string;
  title: string;
  subtitle: string;
  cta: string;
  ctaLink: string;
}

interface BlogPreview {
  id: number;
  title: string;
  subtitle: string;
  description: string;
  author: string;
  date: string;
  image: string;
  liked: boolean;
}

interface InfoCard {
  title: string;
  description: string;
  icon: string;
}

@Component({
  selector: 'xp-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss'],
  animations: [
    trigger('heroTextFade', [
      transition('* => *', [
        style({ opacity: 0, transform: 'translateY(12px)' }),
        animate('450ms ease-out', style({ opacity: 1, transform: 'translateY(0)' }))
      ])
    ])
  ]
})
export class HomeComponent implements AfterViewInit, OnInit, OnDestroy {

  @ViewChild('heroVideo') videoElement?: ElementRef<HTMLVideoElement>;
  @ViewChild('heroSection') heroSectionRef?: ElementRef<HTMLElement>;
  @ViewChild('blogScroller') blogScrollerRef?: ElementRef<HTMLDivElement>;
  @ViewChild('toursSection') toursSection?: ElementRef<HTMLElement>;

  currentYear: number = new Date().getFullYear();
  activeSlide = 0;
  private slideInterval: ReturnType<typeof setInterval> | null = null;
  private userSubscription?: Subscription;

  isLoading = false;
  errorMessage: string | null = null;
  homeTours: PublishedTour[] = [];
  isNavigating = false;

  recommendedTours: Tour[] = [];
  recommendedLoading = false;
  recommendedError: string | null = null;

  isAuthenticated = false;
  currentUserRole: UserRole = '';

  heroSlides: HeroSlide[] = [];

  howItWorks: InfoCard[] = [
    {
      title: 'Discover tours',
      description: 'Browse curated routes created by locals and seasoned authors.',
      icon: 'travel_explore'
    },
    {
      title: 'Create tours',
      description: 'Authors publish memorable trips with key points and stories.',
      icon: 'edit_location_alt'
    },
    {
      title: 'Share experiences',
      description: 'Post blogs and connect with travelers who love to explore.',
      icon: 'groups'
    }
  ];

  blogs: BlogPreview[] = [
    {
      id: 1,
      title: 'Taksim Passage',
      subtitle: 'Historic arcade in Istanbul',
      description: "Istanbul's 1875 funicular and arcade offer bookstores, restaurants, and wine bars amid historic buildings with a unique atmosphere.",
      author: 'Aysim',
      date: 'Nov 24, 2025',
      image: 'assets/avionTrip.jfif',
      liked: true
    },
    {
      id: 2,
      title: '270 Rooftop',
      subtitle: 'Best view over the city',
      description: 'Breathtaking view over Valencia and great cocktails make this rooftop a memorable sunset spot.',
      author: 'Olga',
      date: 'Nov 24, 2025',
      image: 'assets/tours/Veneciji.jfif',
      liked: false
    },
    {
      id: 3,
      title: 'Votsalakia Beach',
      subtitle: 'A beach at downtown Piraeus',
      description: 'Relax near Athens with a view, sports courts, a cafe, an open pool, and even a summer cinema.',
      author: 'Marlena',
      date: 'Nov 20, 2025',
      image: 'assets/tours/Indija.jfif',
      liked: true
    },
    {
      id: 4,
      title: 'VseProsto',
      subtitle: 'Relax here',
      description: 'A cozy spot in Minsk with soft music, comfy furniture, skilled hookah, and a relaxing vibe.',
      author: 'Ilya',
      date: 'Nov 17, 2025',
      image: 'assets/tours/Indija.jfif',
      liked: false
    },
    {
      id: 5,
      title: 'Saint Petersburg',
      subtitle: 'City to fall in love with',
      description: "Walk along the canals and explore the museums and palaces of Russia's cultural capital.",
      author: 'Anna',
      date: 'Nov 16, 2025',
      image: 'assets/tours/Veneciji.jfif',
      liked: false
    },
    {
      id: 6,
      title: 'Golden Ring',
      subtitle: 'Ancient towns northeast of Moscow',
      description: 'Discover a network of ancient towns with unique churches and wooden architecture.',
      author: 'Dmitri',
      date: 'Nov 15, 2025',
      image: 'assets/tours/Indija.jfif',
      liked: true
    },
    {
      id: 7,
      title: 'Primrose Hill',
      subtitle: 'Best views over London skyline',
      description: 'A cozy spot with stunning sunsets and a relaxed vibe for locals and tourists alike.',
      author: 'Daniela',
      date: 'Nov 14, 2025',
      image: 'assets/avionTrip.jfif',
      liked: false
    }
  ];

  constructor(
    private router: Router,
    private authService: AuthService,
    private publishedToursService: PublishedToursService,
    private toursApi: ToursApiService,
    private notifier: NotificationUiService
  ) { }

  ngOnInit(): void {
    this.heroSlides = this.buildHeroSlides();

    this.userSubscription = this.authService.user$.subscribe(user => {
      this.isAuthenticated = !!user?.username;
      this.currentUserRole = (user?.role || '').toLowerCase() as UserRole;
      if (this.isAuthenticated && this.currentUserRole === 'tourist') {
        this.loadRecommendedTours();
      } else {
        this.recommendedTours = [];
        this.recommendedError = null;
      }
    });

    this.authService.checkIfUserExists();

    this.loadHomeTours();
    this.startSlideShow();
  }

  ngOnDestroy(): void {
    if (this.slideInterval) {
      clearInterval(this.slideInterval);
    }
    if (this.userSubscription) {
      this.userSubscription.unsubscribe();
    }
  }

  ngAfterViewInit(): void {
    if (this.videoElement) {
      const video = this.videoElement.nativeElement;
      video.muted = true;
      video.playsInline = true;
      video.play().catch(error => {
        console.error('Video autoplay was prevented:', error);
      });
    }

    if (this.blogScrollerRef) {
      this.blogScrollerRef.nativeElement.scrollTo({ left: 0 });
    }
  }

  private buildHeroSlides(): HeroSlide[] {
    return [
      {
        video: 'assets/main.mp4',
        title: 'Explorer. Tours built by locals.',
        subtitle: 'Discover curated routes and stories you can actually follow.',
        cta: 'Explore tours',
        ctaLink: '/published-tours'
      },
      {
        video: 'assets/main.mp4',
        title: 'Explore with confidence.',
        subtitle: 'For tourists and authors who want more than a list.',
        cta: 'Explore tours',
        ctaLink: '/published-tours'
      }
    ];
  }

  loadHomeTours(): void {
    this.isLoading = true;
    this.errorMessage = null;

    this.publishedToursService.getPublishedTours().pipe(take(1)).subscribe({
      next: (tours: PublishedTour[]) => {
        this.homeTours = tours.slice(0, 6);
        this.isLoading = false;
      },
      error: () => {
        this.homeTours = [];
        this.errorMessage = 'Unable to load tours right now. Please try again.';
        this.isLoading = false;
      }
    });
  }

  retryLoad(): void {
    this.loadHomeTours();
  }

  get hasTours(): boolean {
    return this.homeTours.length > 0;
  }

  loadRecommendedTours(): void {
    if (!this.isAuthenticated || this.currentUserRole !== 'tourist') {
      return;
    }
    this.recommendedLoading = true;
    this.recommendedError = null;

    this.toursApi.getRecommendedTours(6).pipe(
      catchError(error => {
        this.notifier.handleHttpError(error);
        this.recommendedError = 'Ne mogu da ucitam preporuke. Pokusajte ponovo.';
        return of([]);
      }),
      finalize(() => {
        this.recommendedLoading = false;
      })
    ).subscribe(tours => {
      this.recommendedTours = tours || [];
    });
  }

  retryRecommended(): void {
    this.loadRecommendedTours();
  }

  get hasRecommendedTours(): boolean {
    return this.recommendedTours.length > 0;
  }

  navigateTo(route: string, fallbackRoute: string = '/published-tours'): void {
    if (this.isNavigating) {
      return;
    }
    this.isNavigating = true;
    this.router.navigateByUrl(route)
      .catch(() => this.router.navigateByUrl(fallbackRoute))
      .finally(() => this.isNavigating = false);
  }

  openTourDetails(tourId: number): void {
    this.navigateTo(`/published-tours/${tourId}`, '/published-tours');
  }

  openRecommendedAll(): void {
    this.navigateTo('/available-tours?applyPreferences=true', '/available-tours');
  }

  formatDuration(minutes: number | undefined): string {
    if (minutes === undefined || minutes === null) {
      return '';
    }
    if (minutes < 60) return `${minutes} min`;
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m ? `${h}h ${m}min` : `${h}h`;
  }

  getFirstDurationMinutes(tour: Tour): number | undefined {
    const first = tour.durations && tour.durations.length > 0 ? tour.durations[0] : undefined;
    return first ? first.minutes : undefined;
  }

  scrollToNextSection(): void {
    const heroBottom = this.heroSectionRef?.nativeElement.getBoundingClientRect().bottom;
    const targetY = heroBottom !== undefined
      ? Math.max(heroBottom + window.scrollY - 64, 0)
      : undefined;

    if (targetY !== undefined) {
      window.scrollTo({ top: targetY, behavior: 'smooth' });
      return;
    }

    if (this.toursSection) {
      this.toursSection.nativeElement.scrollIntoView({ behavior: 'smooth' });
    }
  }

  scrollToTop(): void {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  scrollBlogs(direction: 'left' | 'right'): void {
    const el = this.blogScrollerRef?.nativeElement;
    if (!el) return;
    const amount = Math.min(520, el.clientWidth * 0.85);
    const to = direction === 'left' ? el.scrollLeft - amount : el.scrollLeft + amount;
    el.scrollTo({ left: to, behavior: 'smooth' });
  }

  openBlog(blogId: number): void {
    const fallbackRoute = this.isAuthenticated ? '/blog' : '/login';
    if (blogId) {
      this.navigateTo(`/blog/${blogId}`, fallbackRoute);
    } else {
      this.navigateTo('/blog', fallbackRoute);
    }
  }

  toggleBlogLike(blog: BlogPreview, event: Event): void {
    event.stopPropagation();
    blog.liked = !blog.liked;
  }

  startSlideShow(): void {
    if (!this.heroSlides.length) {
      return;
    }

    if (this.slideInterval) {
      clearInterval(this.slideInterval);
    }
    this.slideInterval = setInterval(() => {
      this.changeSlide(1, false);
    }, 10000);
  }

  resetSlideShow(): void {
    this.startSlideShow();
  }

  changeSlide(direction: number, manual: boolean = true): void {
    if (!this.heroSlides.length) {
      return;
    }
    this.activeSlide = (this.activeSlide + direction + this.heroSlides.length) % this.heroSlides.length;
    if (manual) {
      this.resetSlideShow();
    }
  }

  selectSlide(index: number): void {
    if (!this.heroSlides.length) {
      return;
    }
    this.activeSlide = index;
    this.resetSlideShow();
  }

  get currentSlide(): HeroSlide | undefined {
    return this.heroSlides[this.activeSlide] || this.heroSlides[0];
  }

}

