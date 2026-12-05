
"use client";

import React, { useState, useRef } from "react";
import ReactCrop, {
  centerCrop,
  makeAspectCrop,
  type Crop,
  type PixelCrop,
} from "react-image-crop";
import "react-image-crop/dist/ReactCrop.css";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

/**
 * @fileOverview Precision Image Adjustment Hub v5.0
 * Provides precise cropping and visual normalization for all registry uploads.
 */

interface ImageCropDialogProps {
  imgSrc: string;
  onSave: (croppedImg: string) => void;
  onCancel: () => void;
  aspect?: number;
  circular?: boolean;
}

export function ImageCropDialog({ imgSrc, onSave, onCancel, aspect = 3 / 4, circular = false }: ImageCropDialogProps) {
  const [crop, setCrop] = useState<Crop>();
  const [completedCrop, setCompletedCrop] = useState<PixelCrop>();
  const imgRef = useRef<HTMLImageElement>(null);

  function onImageLoad(e: React.SyntheticEvent<HTMLImageElement>) {
    const { width, height } = e.currentTarget;
    const initialCrop = centerCrop(
      makeAspectCrop({ unit: "%", width: 90 }, aspect, width, height),
      width,
      height
    );
    setCrop(initialCrop);
  }

  const handleSave = () => {
    const image = imgRef.current;
    if (!image || !completedCrop) return;

    const canvas = document.createElement("canvas");
    const scaleX = image.naturalWidth / image.width;
    const scaleY = image.naturalHeight / image.height;
    
    canvas.width = completedCrop.width * scaleX;
    canvas.height = completedCrop.height * scaleY;
    
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(
      image,
      completedCrop.x * scaleX,
      completedCrop.y * scaleY,
      completedCrop.width * scaleX,
      compressedCropHeight(completedCrop.height * scaleY),
      0,
      0,
      canvas.width,
      canvas.height
    );

    // Simple manual helper to ensure consistent height if needed
    function compressedCropHeight(h: number) { return h; }

    onSave(canvas.toDataURL("image/jpeg", 0.85));
  };

  return (
    <Dialog open={!!imgSrc} onOpenChange={(open) => !open && onCancel()}>
      <DialogContent className="max-w-xl rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden bg-white">
        <DialogHeader className="bg-slate-800 text-white p-6">
          <DialogTitle className="font-black uppercase tracking-tighter leading-none">Adjust & Normalize Media</DialogTitle>
        </DialogHeader>
        <div className="p-6 flex justify-center bg-slate-50 shadow-inner">
          <div className="border-4 border-white shadow-2xl rounded-2xl overflow-hidden bg-white">
            <ReactCrop
              crop={crop}
              onChange={(c) => setCrop(c)}
              onComplete={(c) => setCompletedCrop(c)}
              aspect={aspect}
              circularCrop={circular}
            >
              <img
                ref={imgRef}
                alt="Crop Area"
                src={imgSrc}
                style={{ maxHeight: "60vh" }}
                onLoad={onImageLoad}
              />
            </ReactCrop>
          </div>
        </div>
        <DialogFooter className="bg-slate-50 p-6 border-t flex flex-row gap-3">
          <Button variant="ghost" onClick={onCancel} className="flex-1 font-black uppercase text-xs text-slate-500">Discard</Button>
          <Button onClick={handleSave} className="flex-1 font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-12 rounded-2xl leading-none">COMMIT ADJUSTMENT</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
