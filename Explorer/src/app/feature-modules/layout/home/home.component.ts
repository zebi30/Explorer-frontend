import { AfterViewInit, Component, ElementRef, HostListener, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { animate, style, transition, trigger } from '@angular/animations';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { take } from 'rxjs/operators';
import { AuthService } from '../../../infrastructure/auth/auth.service';
import { PublishedTour } from '../../tour-authoring/model/published-tours.model';
import { PublishedToursService } from '../../tour-authoring/published-tours/published-tours.service';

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

interface QuickAction {
  label: string;
  description: string;
  route: string;
  fallbackRoute?: string;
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
  isFabVisible = false;
  private userSubscription?: Subscription;

  isLoading = false;
  errorMessage: string | null = null;
  homeTours: PublishedTour[] = [];
  isNavigating = false;

  isAuthenticated = false;
  currentUserRole: UserRole = '';

  heroSlides: HeroSlide[] = [];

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

  clubs = [
    {
      title: 'Find your travel crew',
      description: 'Join people who love the same destinations and adventures - you will never travel alone again.'
    },
    {
      title: 'Community that shares experiences',
      description: 'Exchange pictures, tips, and recommendations; inspire each other through real travel stories.'
    },
    {
      title: 'Meet new people around the world',
      description: 'Each club opens doors to new friendships, cultures, and unique perspectives.'
    },
    {
      title: 'Create your own club and lead your community',
      description: 'Make a group tailored to you - your rules, your topics, your travel values.'
    }
  ];

  constructor(
    private router: Router,
    private authService: AuthService,
    private publishedToursService: PublishedToursService
  ) { }

  @HostListener('window:scroll', [])
  onWindowScroll(): void {
    this.isFabVisible = window.scrollY > 0;
  }

  ngOnInit(): void {
    this.heroSlides = this.buildHeroSlides(this.currentUserRole);

    this.userSubscription = this.authService.user$.subscribe(user => {
      this.isAuthenticated = !!user?.username;
      this.currentUserRole = (user?.role || '').toLowerCase() as UserRole;
      this.heroSlides = this.buildHeroSlides(this.currentUserRole);
    });

    this.authService.checkIfUserExists();

    this.loadHomeTours();
    this.startSlideShow();
    this.onWindowScroll();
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

  private buildHeroSlides(role: UserRole): HeroSlide[] {
    const browseRoute = this.getBrowseRoute(role);
    const authorRoute = role === 'author' ? '/author-tours' : browseRoute;

    return [
      {
        video: 'assets/main.mp4',
        title: 'Your Adventure Starts Here',
        subtitle: 'Find unique tours and uncover the hidden gems of the world.',
        cta: 'Explore Tours',
        ctaLink: browseRoute
      },
      {
        video: 'assets/main.mp4',
        title: 'Create Unforgettable Journeys',
        subtitle: 'Design tours that inspire travelers and showcase your favorite places.',
        cta: role === 'author' ? 'Manage My Tours' : 'Discover Tours',
        ctaLink: authorRoute
      }
    ];
  }

  private getBrowseRoute(role: UserRole): string {
    return role === 'tourist' ? '/available-tours' : '/published-tours';
  }

  private getSearchRoute(role: UserRole): string {
    if (role === 'tourist') return '/tourist-map';
    if (role === 'author') return '/published-tours';
    return '/published-tours';
  }

  get quickActions(): QuickAction[] {
    if (!this.isAuthenticated) {
      return [];
    }

    switch (this.currentUserRole) {
      case 'tourist':
        return [
          { label: 'Browse tours', description: 'See available tours', route: '/available-tours', fallbackRoute: '/published-tours' },
          { label: 'Search tours', description: 'Filter or view on map', route: '/tourist-map', fallbackRoute: '/available-tours' },
          { label: 'Profile', description: 'View your traveler profile', route: '/stakeholders/profile', fallbackRoute: '/home' }
        ];
      case 'author':
        return [
          { label: 'My tours', description: 'Manage and edit your tours', route: '/author-tours', fallbackRoute: '/published-tours' },
          { label: 'Create tour', description: 'Start a new tour', route: '/author-tours/form', fallbackRoute: '/author-tours' },
          { label: 'Published tours', description: 'Preview public tours', route: '/published-tours' }
        ];
      case 'administrator':
        return [
          { label: 'Admin map', description: 'Manage monuments and facilities', route: '/admin-map', fallbackRoute: '/published-tours' },
          { label: 'Requests', description: 'Handle pending requests', route: '/admin/requests', fallbackRoute: '/admin-map' },
          { label: 'Problems', description: 'Review reported problems', route: '/admin/problems', fallbackRoute: '/admin-map' }
        ];
      default:
        return [
          { label: 'Browse tours', description: 'See available tours', route: this.getBrowseRoute(''), fallbackRoute: '/published-tours' },
          { label: 'Search tours', description: 'Find your next trip', route: this.getSearchRoute(''), fallbackRoute: '/published-tours' }
        ];
    }
  }

  loadHomeTours(): void {
    this.isLoading = true;
    this.errorMessage = null;

    this.publishedToursService.getPublishedTours().pipe(take(1)).subscribe({
      next: (tours: PublishedTour[]) => {
        this.homeTours = tours.slice(0, 3);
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

  get browseRoute(): string {
    return this.getBrowseRoute(this.currentUserRole);
  }

  get searchRoute(): string {
    return this.getSearchRoute(this.currentUserRole);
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

  goToBrowse(): void {
    this.navigateTo(this.getBrowseRoute(this.currentUserRole));
  }

  goToSearch(): void {
    this.navigateTo(this.getSearchRoute(this.currentUserRole), this.getBrowseRoute(this.currentUserRole));
  }

  handleQuickAction(action: QuickAction): void {
    this.navigateTo(action.route, action.fallbackRoute || '/published-tours');
  }

  openTourDetails(tourId: number): void {
    this.navigateTo(`/published-tours/${tourId}`, '/published-tours');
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
