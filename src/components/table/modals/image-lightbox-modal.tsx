"use client";

import React from "react";
import { X } from "lucide-react";

interface ImageLightboxModalProps {
  imageUrl: string | null;
  onClose: () => void;
}

export function ImageLightboxModal({ imageUrl, onClose }: ImageLightboxModalProps) {
  if (!imageUrl) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in"
      onClick={onClose}
    >
      <div className="relative max-w-4xl max-h-[90vh] bg-transparent">
        <button
          onClick={onClose}
          className="absolute -top-10 right-0 p-2 text-white/80 hover:text-white cursor-pointer"
        >
          <X className="w-6 h-6" />
        </button>
        <img
          src={imageUrl}
          alt="Plný náhled obrázku"
          className="max-h-[85vh] max-w-full rounded-xl shadow-2xl object-contain mx-auto"
          onClick={(e) => e.stopPropagation()}
        />
      </div>
    </div>
  );
}
