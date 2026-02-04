import { AfterViewInit, Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { animate, style, transition, trigger } from '@angular/animations';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { take } from 'rxjs/operators';
import { AuthService } from '../../../infrastructure/auth/auth.service';
import { PublishedTour } from '../../tour-authoring/model/published-tours.model';
import { PublishedToursService } from '../../tour-authoring/published-tours/published-tours.service';
import { BlogService } from '../../blog/blog.service';
import { Blog } from '../../blog/model/blog.model';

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

  isAuthenticated = false;
  currentUserRole: UserRole = '';

  heroSlides: HeroSlide[] = [];

  howItWorks: InfoCard[] = [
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

  blogs: BlogPreview[] = [];
  displayBlogs: BlogPreview[] = [];

  constructor(
    private router: Router,
    private authService: AuthService,
    private publishedToursService: PublishedToursService,
    private blogService: BlogService
  ) { }

  ngOnInit(): void {
    this.heroSlides = this.buildHeroSlides();

    this.userSubscription = this.authService.user$.subscribe(user => {
      this.isAuthenticated = !!user?.username;
      this.currentUserRole = (user?.role || '').toLowerCase() as UserRole;
    });

    this.authService.checkIfUserExists();

    this.loadHomeTours();
    this.loadBlogs();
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

  loadBlogs(): void {
    this.blogService.getPublicBlogs().pipe(take(1)).subscribe({
      next: (blogs: Blog[]) => {
        this.blogs = blogs.map(blog => this.mapBlogToBlogPreview(blog));
        this.displayBlogs = [...this.blogs, ...this.blogs, ...this.blogs];
      },
      error: (error) => {
        console.error('Error loading blogs:', error);
        this.blogs = [];
        this.displayBlogs = [];
      }
    });
  }

  private mapBlogToBlogPreview(blog: Blog): BlogPreview {
    const locationText = blog.location 
      ? `${blog.location.city}, ${blog.location.country}` 
      : '';
    
    return {
      id: blog.id,
      title: blog.title,
      subtitle: locationText,
      description: blog.description,
      author: blog.username,
      date: this.formatDate(blog.createdAt),
      image: blog.images && blog.images.length > 0 ? blog.images[0] : 'assets/avionTrip.jfif',
      liked: false
    };
  }

  private formatDate(dateString: string): string {
    const date = new Date(dateString);
    const options: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'short', day: 'numeric' };
    return date.toLocaleDateString('en-US', options);
  }

  get hasTours(): boolean {
    return this.homeTours.length > 0;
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
    const maxScroll = el.scrollWidth - el.clientWidth;
    
    if (direction === 'left') {
      if (el.scrollLeft <= 0) {
        el.scrollTo({ left: maxScroll, behavior: 'smooth' });
      } else {
        el.scrollTo({ left: el.scrollLeft - amount, behavior: 'smooth' });
      }
    } else {
      if (el.scrollLeft >= maxScroll - 5) {
        el.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        el.scrollTo({ left: el.scrollLeft + amount, behavior: 'smooth' });
      }
    }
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

