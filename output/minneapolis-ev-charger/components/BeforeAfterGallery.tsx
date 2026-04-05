import { GalleryImage } from "@/lib/siteConfig";
import ServiceImage from "./ServiceImage";

interface EVImageGalleryProps {
  images: GalleryImage[];
  priorityCount?: number;
}

export default function EVImageGallery({ images, priorityCount = 0 }: EVImageGalleryProps) {
  if (images.length === 0) return null;

  const card = (image: GalleryImage, idx: number) => (
    <div key={idx} className="rounded-xl overflow-hidden shadow-sm border border-gray-100 flex-shrink-0 w-[85vw] snap-start md:w-auto">
      {/* Image with Before / After overlay labels */}
      <div className="relative">
        <ServiceImage
          src={image.src}
          alt={image.alt}
          className="w-full h-52 md:h-64"
          priority={idx < priorityCount}
        />
        {/* Before label — left side */}
        <span className="absolute bottom-3 left-3 bg-red-600/85 text-white text-xs font-bold uppercase tracking-wide px-2.5 py-1 rounded">
          Before
        </span>
        {/* After label — right side */}
        <span className="absolute bottom-3 right-3 bg-green-600/85 text-white text-xs font-bold uppercase tracking-wide px-2.5 py-1 rounded">
          After
        </span>
      </div>
      {/* Caption below the image */}
      {image.caption && (
        <div className="px-4 py-3 bg-white">
          <p className="text-sm text-gray-600 text-center">{image.caption}</p>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Mobile: horizontal snap-scroll slider with peek */}
      <div className="md:hidden -mx-4 px-4">
        <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory pb-4 scrollbar-hide pr-[15vw]">
          {images.map((image, idx) => card(image, idx))}
        </div>
        <p className="text-center text-xs text-gray-400 mt-1">Swipe for more →</p>
      </div>

      {/* Desktop: standard grid */}
      <div className="hidden md:grid grid-cols-2 lg:grid-cols-3 gap-6">
        {images.map((image, idx) => (
          <div key={idx} className="rounded-xl overflow-hidden shadow-sm border border-gray-100">
            <div className="relative">
              <ServiceImage
                src={image.src}
                alt={image.alt}
                className="w-full h-64"
                priority={idx < priorityCount}
              />
              <span className="absolute bottom-3 left-3 bg-red-600/85 text-white text-xs font-bold uppercase tracking-wide px-2.5 py-1 rounded">
                Before
              </span>
              <span className="absolute bottom-3 right-3 bg-green-600/85 text-white text-xs font-bold uppercase tracking-wide px-2.5 py-1 rounded">
                After
              </span>
            </div>
            {image.caption && (
              <div className="px-4 py-3 bg-white">
                <p className="text-sm text-gray-600 text-center">{image.caption}</p>
              </div>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
