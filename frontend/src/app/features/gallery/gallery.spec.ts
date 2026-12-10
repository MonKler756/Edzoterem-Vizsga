import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { GalleryComponent } from './gallery';

describe('GalleryComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GalleryComponent],
      providers: [provideRouter([])]
    }).compileComponents();
  });

  it('létrejön a galéria', () => {
    const fixture = TestBed.createComponent(GalleryComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('kategória alapján szűri a képeket', () => {
    const component = TestBed.createComponent(GalleryComponent).componentInstance;
    component.setFilter('cardio');
    expect(component.visiblePhotos().length).toBeGreaterThan(0);
    expect(component.visiblePhotos().every(photo => photo.category === 'cardio')).toBe(true);
  });

  it('szűrőváltáskor bezárja a megnyitott képet', () => {
    const component = TestBed.createComponent(GalleryComponent).componentInstance;
    component.openPhoto(1);
    expect(component.selectedPhotoId()).toBe(1);
    component.setFilter('gepek');
    expect(component.selectedPhotoId()).toBeNull();
  });
});
