import { Component, ViewChild, ElementRef, AfterViewInit, OnInit, OnDestroy, HostListener } from '@angular/core';
import { animate, style, transition, trigger } from '@angular/animations';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { take } from 'rxjs/operators';
import { AuthService } from '../../../infrastructure/auth/auth.service';
import { PublishedTour } from '../../tour-authoring/model/published-tours.model';
import { PublishedToursService } from '../../tour-authoring/published-tours/published-tours.service';
import { BlogService } from '../../blog/blog.service';
import { Blog } from '../../blog/model/blog.model';
import { PublicEntityRequestService } from '../../tour-authoring/public-entity-request.service';
import { PurchasedToursService } from '../../tour-authoring/purchased-tours.service';
import { PurchasedTour } from '../../tour-authoring/model/purchased-tour.model';
import * as L from 'leaflet';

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

interface KeyPoint {
  id: number;
  name: string;
  description: string;
  latitude: number;
  longitude: number;
  tourId?: number;
  order?: number;
}

@Component({
  selector: 'xp-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css'],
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
  @ViewChild('mapContainer') mapContainer?: ElementRef<HTMLDivElement>;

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
  keyPoints: KeyPoint[] = [];
  map?: L.Map;
  markers: L.Marker[] = [];
  purchasedTourIds: number[] = [];

  constructor(
    private router: Router,
    private authService: AuthService,
    private publishedToursService: PublishedToursService,
    private blogService: BlogService,
    private publicEntityService: PublicEntityRequestService,
    private purchasedToursService: PurchasedToursService
  ) { }

  ngOnInit(): void {
    this.heroSlides = this.buildHeroSlides();

    this.userSubscription = this.authService.user$.subscribe(user => {
      this.isAuthenticated = !!user?.username;
      this.currentUserRole = (user?.role || '').toLowerCase() as UserRole;
      
      if (this.currentUserRole === 'tourist') {
        this.loadPurchasedTours();
      }
    });

    this.authService.checkIfUserExists();

    this.loadHomeTours();
    this.loadBlogs();
    this.loadKeyPoints();
    this.startSlideShow();

    window.addEventListener('navigate-to-tour', ((event: CustomEvent) => {
      const tourId = event.detail;
      if (this.currentUserRole === 'tourist' && this.purchasedTourIds.includes(tourId)) {
        this.navigateTo('/my-tours', '/published-tours');
      } else {
        this.navigateTo(`/published-tours/${tourId}`, '/published-tours');
      }
    }) as EventListener);
  }

  ngOnDestroy(): void {
    if (this.slideInterval) {
      clearInterval(this.slideInterval);
    }
    if (this.userSubscription) {
      this.userSubscription.unsubscribe();
    }
    if (this.map) {
      this.map.off();
      this.map.remove();
      this.map = undefined;
    }
    window.removeEventListener('navigate-to-tour', (() => {}) as EventListener);
  }

  ngAfterViewInit(): void {
    if (this.videoElement) {
      const video = this.videoElement.nativeElement;
      video.muted = true;
      video.playsInline = true;
      video.play().catch(error => {
        console.error("Video autoplay was prevented:", error);
      });
    }

    if (this.blogScrollerRef) {
      this.blogScrollerRef.nativeElement.scrollTo({ left: 0 });
    }

    this.initMap();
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

    this.publishedToursService.getPublicPublishedTours().pipe(take(1)).subscribe({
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
    
    // Parse description to extract text and images
    let extractedText = '';
    let extractedImage = '';
    
    try {
      const content = JSON.parse(blog.description);
      if (Array.isArray(content)) {
        // Extract text from content blocks
        const textBlocks = content
          .filter((block: any) => block.type === 'text' && block.content)
          .map((block: any) => {
            // Strip HTML tags for preview
            return block.content.replace(/<[^>]*>/g, '');
          });
        extractedText = textBlocks.join(' ').substring(0, 150);
        
        // Extract first image from content blocks
        const imageBlock = content.find((block: any) => block.type === 'image' && block.content);
        if (imageBlock) {
          extractedImage = imageBlock.content;
        }
      }
    } catch (e) {
      // If description is not JSON, use it as plain text
      extractedText = blog.description.substring(0, 150);
    }
    
    // Fallback for image: content image > blog.images[0] > default
    const finalImage = extractedImage || 
                      (blog.images && blog.images.length > 0 ? blog.images[0] : 'assets/avionTrip.jfif');
    
    return {
      id: blog.id,
      title: blog.title,
      subtitle: locationText,
      description: extractedText || 'No description available',
      author: blog.username,
      date: this.formatDate(blog.createdAt),
      image: finalImage,
      liked: false
    };
  }

  private formatDate(dateString: string): string {
    const date = new Date(dateString);
    const options: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'short', day: 'numeric' };
    return date.toLocaleDateString('en-US', options);
  }

  loadKeyPoints(): void {
    this.publicEntityService.getAllPublicKeyPoints().pipe(take(1)).subscribe({
      next: (keyPoints: KeyPoint[]) => {
        this.keyPoints = keyPoints;
        if (this.map) {
          this.addKeyPointsToMap();
        }
      },
      error: (error) => {
        console.error('Error loading key points:', error);
        this.keyPoints = [];
      }
    });
  }

  private initMap(): void {
    if (!this.mapContainer) return;

    this.map = L.map(this.mapContainer.nativeElement, {
      center: [44.0, 21.0],
      zoom: 7,
      zoomControl: true
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap contributors'
    }).addTo(this.map);

    if (this.keyPoints.length > 0) {
      this.addKeyPointsToMap();
    }
  }

  private addKeyPointsToMap(): void {
    if (!this.map) return;

    this.markers.forEach(marker => marker.remove());
    this.markers = [];

    const uniqueTours = new Map<number, KeyPoint>();
    this.keyPoints.forEach(kp => {
      if (kp.tourId && !uniqueTours.has(kp.tourId)) {
        uniqueTours.set(kp.tourId, kp);
      }
    });

    const icon = L.icon({
      iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
      iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
      shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
      iconSize: [25, 41],
      iconAnchor: [12, 41],
      popupAnchor: [1, -34],
      shadowSize: [41, 41]
    });

    uniqueTours.forEach((keyPoint) => {
      const marker = L.marker([keyPoint.latitude, keyPoint.longitude], { icon })
        .addTo(this.map!);

      this.getTourInfo(keyPoint.tourId!).then(tourInfo => {
        const popupContent = `
          <div style="min-width: 200px;">
            <h3 style="margin: 0 0 8px 0; font-size: 16px; font-weight: 600;">${tourInfo.name}</h3>
            <p style="margin: 0 0 12px 0; font-size: 14px; color: #666;">${tourInfo.description}</p>
            <button 
              onclick="window.dispatchEvent(new CustomEvent('navigate-to-tour', { detail: ${keyPoint.tourId} }))"
              style="
                background: #4a90e2;
                color: white;
                border: none;
                padding: 8px 16px;
                border-radius: 4px;
                cursor: pointer;
                font-size: 14px;
                width: 100%;
              "
            >
              View details
            </button>
          </div>
        `;
        marker.bindPopup(popupContent);
      });

      this.markers.push(marker);
    });

    if (this.markers.length > 0) {
      const group = L.featureGroup(this.markers);
      this.map!.fitBounds(group.getBounds().pad(0.1));
    }
  }

  private async getTourInfo(tourId: number): Promise<{ name: string; description: string }> {
    try {
      const tours = await this.publishedToursService.getPublicTours().pipe(take(1)).toPromise();
      const tour = tours?.find(t => t.id === tourId);
      return {
        name: tour?.name || 'Tour',
        description: tour?.description || 'Explore this amazing tour'
      };
    } catch (error) {
      console.error('Error getting tour info:', error);
      return {
        name: 'Tour',
        description: 'Explore this amazing tour'
      };
    }
  }

  loadPurchasedTours(): void {
    this.purchasedToursService.getPurchasedTours(1, 1000).pipe(take(1)).subscribe({
      next: (result) => {
        this.purchasedTourIds = result.results.map(tour => tour.tourId);
      },
      error: (error) => {
        console.error('Error loading purchased tours:', error);
        this.purchasedTourIds = [];
      }
    });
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
    if (this.currentUserRole === 'tourist' && this.purchasedTourIds.includes(tourId)) {
      this.navigateTo('/my-tours', '/published-tours');
    } else {
      this.navigateTo(`/published-tours/${tourId}`, '/published-tours');
    }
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

  blogs = [
    {
      id: 1,
      title: 'Tünel Geçidi Pasajı',
      subtitle: 'arcade in taksim',
      description: "Istanbul's 1875 funicular, and its 1883 arcade offer bookstores, restaurants and wine bars amid historic buildings with a unique atmosphere.",
      author: 'Aysim',
      date: 'Nov 24, 2025',
      image: 'assets/avionTrip.jfif',
      liked: true
    },
    {
      id: 2,
      title: '270° rooftop',
      subtitle: 'best view over the city',
      description: 'Going there, I suspected it would be great, but my visit exceeded expectations. 270° rooftop has a breathtaking view over Valencia and cocktails.',
      author: 'Olga',
      date: 'Nov 24, 2025',
      image: 'assets/tours/Veneciji.jfif',
      liked: false
    },
    {
      id: 3,
      title: 'Votsalakia beach',
      subtitle: 'a beach at downtown piraeus!',
      description: 'Votsalakia beach is one of my favourite spots to relax near Athens. Enjoy the view, its sports courts, a café, an open pool, and even a summer cinema.',
      author: 'Marlena',
      date: 'Nov 20, 2025',
      image: 'assets/tours/Indija.jfif',
      liked: true
    },
    {
      id: 4,
      title: 'VseProsto',
      subtitle: 'relax here',
      description: 'VseProsto, meaning "Everything is Easy", is a cozy spot in Minsk with soft music, comfy furniture, skilled hookah and a relaxing vibe.',
      author: 'Ilya',
      date: 'Nov 17, 2025',
      image: 'assets/tours/Indija.jfif',
      liked: false
    },
    {
      id: 5,
      title: 'Saint Petersburg',
      subtitle: 'the city you will fall in love',
      description: 'Walk along the canals and explore the museums and palaces of Russia’s cultural capital.',
      author: 'Anna',
      date: 'Nov 16, 2025',
      image: 'assets/tours/Veneciji.jfif',
      liked: false
    },
    {
      id: 6,
      title: 'Golden Ring',
      subtitle: 'ancient towns northeast of Moscow',
      description: 'Discover the network of ancient towns with unique churches and wooden architecture.',
      author: 'Dmitri',
      date: 'Nov 15, 2025',
      image: 'assets/tours/Indija.jfif',
      liked: true
    },
    {
      id: 7,
      title: 'Primrose Hill',
      subtitle: 'best views over London skyline',
      description: 'A cosy spot with stunning sunsets and a relaxed vibe for locals and tourists alike.',
      author: 'Daniela',
      date: 'Nov 14, 2025',
      image: 'assets/avionTrip.jfif',
      liked: false
    }
  ];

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
    if (blogId) {
      this.router.navigate(['/blog', blogId]).catch(() => this.router.navigate(['/blog']));
    } else {
      this.router.navigate(['/blog']);
    }
  }

  startSlideShow(): void {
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
    this.activeSlide = (this.activeSlide + direction + this.heroSlides.length) % this.heroSlides.length;
    if (manual) {
      this.resetSlideShow();
    }
  }

  selectSlide(index: number): void {
    this.activeSlide = index;
    this.resetSlideShow();
  }

  get currentSlide() {
    return this.heroSlides[this.activeSlide];
  }
}
