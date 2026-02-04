import { Pipe, PipeTransform } from '@angular/core';
import { environment } from 'src/env/environment';
import { DomSanitizer, SafeUrl } from '@angular/platform-browser';

@Pipe({
  name: 'imageUrl'
})
export class ImageUrlPipe implements PipeTransform {

  constructor(private sanitizer: DomSanitizer) {}

  transform(path: string | undefined | null): SafeUrl {
    const defaultImage = 'https://www.shareicon.net/data/512x512/2016/05/24/770137_man_512x512.png';
    
    if (!path) {
      return this.sanitizer.bypassSecurityTrustUrl(defaultImage);
    }

    let finalPath = path;

    if (path.startsWith('{')) {
      try {
        const obj = JSON.parse(path);
        finalPath = obj.url || path;
      } catch (e) {
        console.error("Error parsing image JSON path", e);
      }
    }

    let fullUrl = '';
    if (finalPath.startsWith('http')) {
      fullUrl = finalPath;
    } else {
      const baseUrl = environment.apiHost.replace(/\/api\/?$/, '/');
      const cleanPath = finalPath.startsWith('/') ? finalPath.substring(1) : finalPath;
      fullUrl = `${baseUrl}${cleanPath}`;
    }

    return this.sanitizer.bypassSecurityTrustUrl(fullUrl);
  }
}