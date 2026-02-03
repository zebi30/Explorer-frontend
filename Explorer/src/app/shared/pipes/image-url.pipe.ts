import { Pipe, PipeTransform } from '@angular/core';
import { environment } from 'src/env/environment';

@Pipe({
  name: 'imageUrl'
})
export class ImageUrlPipe implements PipeTransform {
  transform(path: string | undefined | null): string {
    if (!path) {
      return 'https://www.shareicon.net/data/512x512/2016/05/24/770137_man_512x512.png'; // Default avatar
    }

    if (path.startsWith('http')) {
      return path;
    }

    const baseUrl = environment.apiHost.replace(/\/api\/?$/, '/');

    const cleanPath = path.startsWith('/') ? path.substring(1) : path;

    return `${baseUrl}${cleanPath}`;
  }
}