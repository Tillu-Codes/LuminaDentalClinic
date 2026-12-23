/// <reference types="@types/google.maps" />

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

declare global {
  interface Window {
    google?: typeof google;
  }
}

function loadMapScript() {
  const config = window.__MANUS_CONFIG__;
  if (!config?.apiUrl || !config.apiBrowserKey) {
    return Promise.reject(new Error("Maps is not configured"));
  }
  const API_KEY = encodeURIComponent(config.apiBrowserKey);
  const MAPS_PROXY_URL = `${config.apiUrl.replace(/\/$/, "")}/v1/maps/proxy`;
  return new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `${MAPS_PROXY_URL}/maps/api/js?key=${API_KEY}&v=weekly&libraries=marker,places,geocoding,geometry`;
    script.async = true;
    script.crossOrigin = "anonymous";
    script.onload = () => {
      resolve();
      script.remove();
    };
    script.onerror = () => reject(new Error("Failed to load Google Maps script"));
    document.head.appendChild(script);
  });
}

interface MapViewProps {
  className?: string;
  initialCenter?: google.maps.LatLngLiteral;
  initialZoom?: number;
  onMapReady?: (map: google.maps.Map) => void;
}

export function MapView({
  className,
  initialCenter = { lat: 37.7749, lng: -122.4194 },
  initialZoom = 12,
  onMapReady,
}: MapViewProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const config = window.__MANUS_CONFIG__;
    // Outside of the Manus hosting environment there is no Maps proxy config.
    // Use the keyless Google Maps embed instead of crashing the page.
    if (!config?.apiUrl || !config.apiBrowserKey) {
      setFallback(true);
      return;
    }

    let cancelled = false;
    loadMapScript()
      .then(() => {
        if (cancelled || !mapContainer.current || !window.google?.maps) {
          if (!cancelled) setFallback(true);
          return;
        }
        const map = new window.google.maps.Map(mapContainer.current, {
          zoom: initialZoom,
          center: initialCenter,
          mapTypeControl: true,
          fullscreenControl: true,
          zoomControl: true,
          streetViewControl: true,
          mapId: "DEMO_MAP_ID",
        });
        onMapReady?.(map);
      })
      .catch(() => {
        if (!cancelled) setFallback(true);
      });

    return () => {
      cancelled = true;
    };
    // Center/zoom are static configuration for this clinic map.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (fallback) {
    const src = `https://www.google.com/maps?q=${initialCenter.lat},${initialCenter.lng}&z=${initialZoom}&output=embed`;
    return (
      <iframe
        title="Clinic location map"
        src={src}
        loading="lazy"
        allowFullScreen
        referrerPolicy="no-referrer-when-downgrade"
        className={cn("h-[500px] w-full border-0", className)}
      />
    );
  }

  return <div ref={mapContainer} className={cn("h-[500px] w-full", className)} />;
}
