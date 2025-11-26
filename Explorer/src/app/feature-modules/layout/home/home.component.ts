import { Component, ViewChild, ElementRef, AfterViewInit } from '@angular/core';

@Component({
  selector: 'xp-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css']
})
export class HomeComponent implements AfterViewInit {

  @ViewChild('heroVideo') videoElement: ElementRef<HTMLVideoElement> | undefined;

  ngAfterViewInit(): void {
    if (this.videoElement) {
      this.videoElement.nativeElement.play().catch(error => {
        console.error("Video autoplay was prevented:", error);
      });
    }
  }
}
