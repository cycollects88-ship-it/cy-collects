import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useProductContext } from "../contexts/ProductContext";
import { useServiceContext } from "../contexts/ServiceContext";
import { useMotionPreference } from "./motion";
import heroBackgroundImage from "../assets/image/image.png";

/** One hero slide. `action` decides whether the primary CTA scrolls or navigates. */
type HeroSlide = {
  id: number;
  title: string;
  subtitle: string;
  description: string;
  image: string | undefined;
  gradient: string;
  cta: string;
  action: "scroll" | "link";
  link: string;
};

/** Props for HeroImage. */
type HeroImageProps = {
  src: string;
  alt: string;
};

/**
 * Hero photo that fades up (with a short blur-up) once it has loaded.
 * The parent box is reserved by a fixed height, so the image arriving never
 * shifts the layout. Keyed by src so each slide gets its own fade.
 * Reduced motion: transitions are removed (motion-reduce utilities).
 */
const HeroImage: React.FC<HeroImageProps> = ({ src, alt }) => {
  const [loaded, setLoaded] = useState<boolean>(false);
  const imageRef = useRef<HTMLImageElement | null>(null);

  // A cached image can finish loading before React attaches onLoad.
  useEffect(() => {
    if (imageRef.current?.complete) {
      setLoaded(true);
    }
  }, [src]);

  return (
    <img
      ref={imageRef}
      src={src}
      alt={alt}
      onLoad={() => setLoaded(true)}
      className={`w-full h-full object-cover transition-[opacity,filter] duration-300 ease-out motion-reduce:transition-none ${
        loaded ? "opacity-100 blur-0" : "opacity-0 blur-md"
      }`}
    />
  );
};

/**
 * Hero Banner component with promotional content and carousel
 * One clear primary CTA on phone, a reserved image box, and 44px carousel controls.
 */
const HeroBanner: React.FC = () => {
  const [currentSlide, setCurrentSlide] = useState<number>(0);
  const { products } = useProductContext();
  const { services } = useServiceContext();
  const { reduced } = useMotionPreference();

  // Get latest product (most recently created)
  const latestProduct = useMemo(() => {
    if (products.length === 0) return null;
    return [...products].sort((a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    )[0];
  }, [products]);

  // Get latest service
  const latestService = useMemo(() => {
    if (services.length === 0) return null;
    return [...services].sort((a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    )[0];
  }, [services]);

  const slides = useMemo((): HeroSlide[] => [
    {
      id: 1,
      title: latestProduct?.name || "New Arrivals",
      subtitle: "Latest Pokemon Card",
      description: latestProduct ? `BND $${latestProduct.price?.toLocaleString()}` : "Discover the latest additions to our collection",
      image: latestProduct?.media_url_front || undefined,
      gradient: "from-purple-500 to-pink-500",
      cta: "Browse this month's finds",
      // The grid is on this same page, so the CTA scrolls to it instead of linking to "/".
      action: "scroll",
      link: "/",
    },
    {
      id: 2,
      title: latestService?.name || "Premium Services",
      subtitle: "Professional Card Services",
      description: latestService ? `BND $${latestService.price?.toLocaleString()}` : "Authentication, grading, and consultation services",
      image: latestService?.media_url || undefined,
      gradient: "from-blue-500 to-cyan-500",
      cta: "View Services",
      action: "link",
      link: "/services",
    },
  ], [latestProduct, latestService]);

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % slides.length);
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const goToSlide = (index: number) => {
    setCurrentSlide(index);
  };

  /** Scrolls to the product grid on this page. */
  const scrollToProducts = () => {
    const section = document.querySelector("#products-section");
    if (section) {
      section.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    }
  };

  const slide = slides[currentSlide];

  /** Primary CTA look: solid white, 44px minimum, press response. */
  const primaryClass =
    "cy-press inline-flex min-h-touch items-center justify-center rounded-lg bg-white px-8 py-3 font-semibold text-[#7D78A3] shadow-lg transition-colors duration-200 hover:bg-[#A29CBB] hover:text-white";

  /** Controls (prev/next) share a 44px hit area. */
  const arrowClass =
    "cy-press flex min-h-touch min-w-touch items-center justify-center rounded-full bg-white/20 backdrop-blur-sm transition-colors duration-200 hover:bg-white/30";

  return (
    <section className="relative bg-[#7D78A3] overflow-hidden">
      {/* Background Image */}
      <div
        className="absolute inset-0 opacity-50"
        style={{
          backgroundImage: `url(${heroBackgroundImage})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
          transform: "scaleX(-1)"
        }}
      />

      {/* Gradient Overlay */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#7D78A3]/50 to-[#7D78A3]/40" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
        <div className="relative">
          {/* Content */}
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center">
            {/* Text Content */}
            <div className="text-white">
              <div className="mb-4">
                <span className="inline-block px-4 py-2 bg-white/20 rounded-full text-sm font-medium backdrop-blur-sm">
                  {slide.subtitle}
                </span>
              </div>

              <h1 className="text-4xl md:text-6xl font-bold mb-4 sm:mb-6 leading-tight break-words">
                {slide.title}
              </h1>

              <p className="text-lg sm:text-xl text-white/90 mb-6 sm:mb-8 max-w-lg">
                {slide.description}
              </p>

              <div className="flex flex-col sm:flex-row gap-2 sm:gap-4">
                {/* ONE primary CTA */}
                {slide.action === "scroll" ? (
                  <button type="button" onClick={scrollToProducts} className={primaryClass}>
                    {slide.cta}
                  </button>
                ) : (
                  <Link to={slide.link} className={primaryClass}>
                    {slide.cta}
                  </Link>
                )}
                {/* Secondary: a quiet text link on phone, outlined button from sm up */}
                <Link
                  to="/want-to-buy"
                  className="cy-press inline-flex min-h-touch items-center justify-center text-white/85 underline underline-offset-4 transition-colors duration-200 hover:text-white sm:rounded-lg sm:border-2 sm:border-white sm:px-8 sm:py-3 sm:font-semibold sm:text-white sm:no-underline sm:hover:border-[#A29CBB] sm:hover:bg-[#A29CBB]"
                >
                  Request a Card
                </Link>
              </div>
            </div>

            {/* Image Content: the box height is fixed so the photo loading never shifts layout */}
            <div className="relative">
              <div className="relative rounded-2xl overflow-hidden shadow-2xl">
                {slide.image ? (
                  <div className="relative w-full h-64 sm:h-80 bg-white/10">
                    <HeroImage key={slide.image} src={slide.image} alt={slide.title} />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent pointer-events-none"></div>
                  </div>
                ) : (
                  <div className={`w-full h-64 sm:h-80 bg-gradient-to-br ${slide.gradient} flex items-center justify-center`}>
                    <div className="text-center text-white">
                      <svg className="w-32 h-32 mx-auto opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                      </svg>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Carousel Controls */}
          <div className="relative z-10 mt-6 sm:mt-8 flex items-center justify-center gap-2">
            {/* Previous Button */}
            <button type="button" onClick={prevSlide} aria-label="Previous slide" className={arrowClass}>
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>

            {/* Slide Indicators: 44px hit areas around small dots */}
            <div className="flex">
              {slides.map((item, index) => (
                <button
                  type="button"
                  key={`slide-${item.id}`}
                  onClick={() => goToSlide(index)}
                  aria-label={`Show slide ${index + 1}`}
                  aria-current={index === currentSlide}
                  className="flex min-h-touch min-w-touch items-center justify-center"
                >
                  <span
                    className={`block w-3 h-3 rounded-full transition-colors duration-200 ${
                      index === currentSlide ? "bg-white" : "bg-white/40"
                    }`}
                  />
                </button>
              ))}
            </div>

            {/* Next Button */}
            <button type="button" onClick={nextSlide} aria-label="Next slide" className={arrowClass}>
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroBanner;
