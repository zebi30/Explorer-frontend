import { Component, ViewChild, ElementRef, AfterViewInit, OnInit, OnDestroy, HostListener } from '@angular/core';
import { animate, style, transition, trigger } from '@angular/animations';
import { Router } from '@angular/router';
import { AuthService } from '../../../infrastructure/auth/auth.service'; 
import { Subscription } from 'rxjs'; 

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

  @ViewChild('heroVideo') videoElement: ElementRef<HTMLVideoElement> | undefined;
  @ViewChild('heroSection') heroSectionRef: ElementRef<HTMLElement> | undefined;
  @ViewChild('blogScroller') blogScrollerRef: ElementRef<HTMLDivElement> | undefined;
  @ViewChild('toursSection') toursSection: ElementRef;

  currentYear: number = new Date().getFullYear();
  activeSlide: number = 0;
  private slideInterval: any;
  isFabVisible: boolean = false;
  private userSubscription: Subscription; 
  currentUserRole: string = ''; 
  
  @HostListener('window:scroll', [])
  onWindowScroll(): void {
    this.isFabVisible = window.scrollY > 0;
  }

  heroSlides: any[] = [];
  ngOnInit(): void {
    this.userSubscription = this.authService.user$.subscribe(user => {
      this.currentUserRole = user.role;
      
      this.heroSlides = [
    {
      video: 'assets/main.mp4',
      title: 'Your Adventure Starts Here',
      subtitle: 'Find unique tours and uncover the hidden gems of the world.',
      cta: 'Explore Tours',
      ctaLink: '/blog'
    },
    {
      video: 'assets/main.mp4',
      title: 'Create Unforgettable Journeys',
      subtitle: 'Design tours that inspire travelers and showcase the beauty of your favorite places.',
      cta: 'See Author Tours',
      ctaLink: this.currentUserRole.toLowerCase() === 'author' ? '/author-tours' : '/published-tours'    }
  ];

  
    });
    
    this.authService.checkIfUserExists();
    
    this.startSlideShow();
    this.onWindowScroll();
  }

  tours = [
    {
      title: 'Venice Escape',
      description: 'Lagoon sunsets, gondolas, and bridges for a quick getaway to Italy.',
      tag: '#Venice',
      image: 'assets/tours/Veneciji.jfif'
    },
    {
      title: 'Sumadija Heritage',
      description: 'Monasteries, wine routes, and rolling hills of central Serbia for a calm weekend.',
      tag: '#Sumadija',
      image: 'assets/tours/Crkva.jpg'
    },
    {
      title: 'India Highlights',
      description: 'Colorful bazaars, palaces, and coasts blending tradition with energy.',
      tag: '#India',
      image: 'assets/tours/Indija.jfif'
    }
  ];

  clubs = [
    {
      title: 'Find your travel crew',
      description: 'Join people who love the same destinations and adventures—you’ll never travel alone again.'
    },
    {
      icon: '📸',
      title: 'Community that shares experiences',
      description: 'Exchange pictures, tips, and recommendations; inspire each other through real travel stories.'
    },
    {
      icon: '🤝',
      title: 'Meet new people around the world',
      description: 'Each club opens doors to new friendships, cultures, and unique perspectives.'
    },
    {
      icon: '✏️',
      title: 'Create your own club and lead your community',
      description: 'Make a group tailored to you—your rules, your topics, your travel values.'
    }
  ];

  constructor(private router: Router,  private authService: AuthService) {}

 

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
        console.error("Video autoplay was prevented:", error);
      });
    }

    if (this.blogScrollerRef) {
      this.blogScrollerRef.nativeElement.scrollTo({ left: 0 });
    }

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
    const to = direction === 'left' ? el.scrollLeft - amount : el.scrollLeft + amount;
    el.scrollTo({ left: to, behavior: 'smooth' });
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
