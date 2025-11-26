import { Component, ViewChild, ElementRef, AfterViewInit } from '@angular/core';

@Component({
  selector: 'xp-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css']
})
export class HomeComponent implements AfterViewInit {

  @ViewChild('heroVideo') videoElement: ElementRef<HTMLVideoElement> | undefined;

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

  ngAfterViewInit(): void {
    if (this.videoElement) {
      this.videoElement.nativeElement.play().catch(error => {
        console.error("Video autoplay was prevented:", error);
      });
    }
  }
}
