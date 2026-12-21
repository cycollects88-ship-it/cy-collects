import React, { useState } from "react";
import { useServiceContext } from "../contexts/ServiceContext";
import { useCartContext } from "../contexts/CartContext";
import { useAuthContext } from "../contexts/AuthContext";
import Toast from "./Toast";
import AddToCartButton from "./shop/AddToCartButton";
import { CardEntrance, ENTRANCE_CARD_CAP, useFirstReveal } from "./shop/CardEntrance";
import { ServiceGridSkeleton } from "./shop/ShopSkeletons";

/**
 * ServiceGrid component displaying available services
 * Card-shaped loading skeletons, one-time staggered entrance, and an add to
 * cart button that morphs in place (busy, check, "Added", back).
 */
const ServiceGrid: React.FC = () => {
  const { services, loading: servicesLoading } = useServiceContext();
  const { addServiceToCart } = useCartContext();
  const { user } = useAuthContext();
  const [showToast, setShowToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
  // True only while the first batch of cards is revealed (never replays later).
  const isFirstReveal = useFirstReveal(!servicesLoading);

  /**
   * Handle adding service to cart.
   * Success shows inside the button; only failures use the Toast backup channel.
   *
   * @param serviceId - The service to add.
   * @returns True when the service was added.
   */
  const handleAddToCart = async (serviceId: string): Promise<boolean> => {
    const result = await addServiceToCart(serviceId, 1);

    if (result.error) {
      setShowToast({
        message: user
          ? "Couldn't add that to your cart. Please try again."
          : "Please log in to add services to your cart.",
        type: "error",
      });
      return false;
    }

    return true;
  };

  return (
    <section className="py-10 sm:py-16 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8 sm:mb-12">
          <div>
            <h2 className="text-3xl font-bold text-gray-900 mb-2">Our Services</h2>
            <p className="text-gray-600">Professional services for your Pokemon card needs</p>
          </div>
        </div>

        {/* Services Grid: card-shaped skeletons instead of a lone spinner */}
        {servicesLoading && <ServiceGridSkeleton label="Loading services" />}

        {!servicesLoading && services.length === 0 && (
          <div className="text-center py-16">
            <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <p className="text-gray-500 text-lg">No services available at the moment</p>
          </div>
        )}

        {!servicesLoading && services.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {services.map((service, index) => (
              <CardEntrance
                key={service.id}
                enabled={isFirstReveal && index < ENTRANCE_CARD_CAP}
                index={index}
                className="bg-white rounded-xl shadow-md hover:shadow-lg transition-shadow duration-300 overflow-hidden group"
              >
                {/* Service Image (box reserved by aspect ratio) */}
                <div className="relative aspect-video overflow-hidden">
                  {service.media_url ? (
                    <img
                      src={service.media_url}
                      alt={service.name || "Service"}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-[#7D78A3] to-[#A29CBB] flex items-center justify-center">
                      <svg className="w-16 h-16 text-white/50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                    </div>
                  )}
                </div>

                {/* Service Info */}
                <div className="p-6">
                  <h3 className="font-semibold text-gray-900 mb-3 text-lg min-h-[2rem]">
                    {service.name || "Unnamed Service"}
                  </h3>

                  <div className="flex items-center justify-between mb-4">
                    <span className="text-2xl font-bold text-[#7D78A3]">
                      BND ${(service.price || 0).toLocaleString()}
                    </span>
                  </div>

                  <AddToCartButton
                    idleLabel="Book Service"
                    busyLabel="Adding"
                    successLabel="Added"
                    onAdd={() => handleAddToCart(service.id)}
                    className="w-full rounded-lg bg-cy-brand px-4 font-medium text-white transition-colors duration-200 hover:bg-cy-soft"
                  />
                </div>
              </CardEntrance>
            ))}
          </div>
        )}
      </div>

      {/* Toast Notification (backup channel; used for failures) */}
      {showToast && (
        <Toast
          message={showToast.message}
          type={showToast.type}
          onClose={() => setShowToast(null)}
        />
      )}
    </section>
  );
};

export default ServiceGrid;
