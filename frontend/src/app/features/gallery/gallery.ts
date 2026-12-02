
import {
  Component,
  HostListener,
  computed,
  signal
} from '@angular/core';

import { RouterLink } from '@angular/router';

type GalleryCategory =
  | 'terem'
  | 'gepek'
  | 'cardio'
  | 'kozosseg';

type GalleryFilter = GalleryCategory | 'osszes';

interface GalleryPhoto {
  id: number;
  title: string;
  category: GalleryCategory;
  categoryLabel: string;
  image: string;
}

@Component({
  selector: 'app-gallery',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './gallery.html',
  styleUrl: './gallery.css'
})
export class GalleryComponent {

  readonly categories: {
    id: GalleryFilter;
    label: string;
  }[] = [
    { id: 'osszes', label: 'Összes' },
    { id: 'terem', label: 'Terem' },
    { id: 'gepek', label: 'Gépek' },
    { id: 'cardio', label: 'Cardio' },
    { id: 'kozosseg', label: 'Közösség' }
  ];

  readonly photos: GalleryPhoto[] = [
    {
      id: 1,
      title: 'A terem belülről',
      category: 'terem',
      categoryLabel: 'Terem',
      image: '/assets/images/gallery/galeria-01.jpg'
    },
    {
      id: 2,
      title: 'Szabad súlyos részleg',
      category: 'gepek',
      categoryLabel: 'Gépek',
      image: '/assets/images/gallery/galeria-02.jpg'
    },
    {
      id: 3,
      title: 'Cardio részleg',
      category: 'cardio',
      categoryLabel: 'Cardio',
      image: '/assets/images/gallery/galeria-03.jpg'
    },
    {
      id: 4,
      title: 'Edzőgépek',
      category: 'gepek',
      categoryLabel: 'Gépek',
      image: '/assets/images/gallery/galeria-04.jpg'
    },
    {
      id: 5,
      title: 'Edzőtér',
      category: 'terem',
      categoryLabel: 'Terem',
      image: '/assets/images/gallery/galeria-05.jpg'
    },
    {
      id: 6,
      title: 'Közösségi tér',
      category: 'kozosseg',
      categoryLabel: 'Közösség',
      image: '/assets/images/gallery/galeria-06.jpg'
    },
    {
      id: 7,
      title: 'Futópadok',
      category: 'cardio',
      categoryLabel: 'Cardio',
      image: '/assets/images/gallery/galeria-07.jpg'
    },
    {
      id: 8,
      title: 'Erősítő gépek',
      category: 'gepek',
      categoryLabel: 'Gépek',
      image: '/assets/images/gallery/galeria-08.jpg'
    }
  ];

  readonly activeFilter = signal<GalleryFilter>('osszes');

  readonly visiblePhotos = computed(() => {
    const filter = this.activeFilter();

    if (filter === 'osszes') {
      return this.photos;
    }

    return this.photos.filter(
      photo => photo.category === filter
    );
  });

  setFilter(filter: GalleryFilter): void {
    this.activeFilter.set(filter);
    this.closePhoto();
  }

  readonly selectedPhotoId = signal<number | null>(null);

  readonly selectedPhoto = computed(() => {
    const id = this.selectedPhotoId();

    return this.visiblePhotos().find(
      photo => photo.id === id
    ) ?? null;
  });

  openPhoto(id: number): void {
    this.selectedPhotoId.set(id);
  }

  closePhoto(): void {
    this.selectedPhotoId.set(null);
  }

  changePhoto(direction: -1 | 1): void {
    const photos = this.visiblePhotos();
    const selectedId = this.selectedPhotoId();

    if (photos.length === 0 || selectedId === null) {
      return;
    }

    const currentIndex = photos.findIndex(
      photo => photo.id === selectedId
    );

    if (currentIndex === -1) {
      return;
    }

    const nextIndex =
      (currentIndex + direction + photos.length) %
      photos.length;

    this.selectedPhotoId.set(photos[nextIndex].id);
  }

  @HostListener('document:keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (this.selectedPhotoId() === null) {
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      this.closePhoto();
    }

    if (event.key === 'ArrowRight') {
      event.preventDefault();
      this.changePhoto(1);
    }

    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      this.changePhoto(-1);
    }
  }

  onImageError(event: Event): void {
    const image = event.target as HTMLImageElement;

    image.style.display = 'none';
  }
}
