import React, { useState, useEffect } from 'react';
import { 
  X, 
  Camera, 
  Video, 
  Maximize2, 
  ChevronLeft, 
  ChevronRight, 
  Download, 
  ZoomIn, 
  ZoomOut, 
  RotateCcw,
  CheckCircle2, 
  AlertCircle
} from 'lucide-react';
import { Lead, SurveyMediaItem, SurveyVideoItem } from '@/types';
import { getCanonicalCustomerName } from '../utils/leadUtils';

interface SurveyMediaGalleryModalProps {
  isOpen: boolean;
  onClose: () => void;
  lead: Lead | null;
}

const PHOTO_SLOT_METADATA: Record<number, { label: string; desc: string }> = {
  1: { label: 'Rooftop Structure & Panorama', desc: 'Full rooftop feasibility and tilt angle orientation' },
  2: { label: 'Shadow Analysis & Obstacles', desc: 'South direction, parapet walls, water tanks & trees' },
  3: { label: 'EB Meter Board & MSB', desc: 'TNEB service meter, consumer plate & main switchboard' },
  4: { label: 'Inverter & Earthing Pit Location', desc: 'Inverter mounting wall & ground earthing pit area' },
};

export const SurveyMediaGalleryModal: React.FC<SurveyMediaGalleryModalProps> = ({
  isOpen,
  onClose,
  lead,
}) => {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [zoomLevel, setZoomLevel] = useState<number>(1);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === 'Escape') {
        if (lightboxIndex !== null) {
          setLightboxIndex(null);
          setZoomLevel(1);
        } else {
          onClose();
        }
      }
      if (lightboxIndex !== null) {
        if (e.key === 'ArrowRight') {
          handleNextImage();
        } else if (e.key === 'ArrowLeft') {
          handlePrevImage();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, lightboxIndex]);

  if (!isOpen || !lead) return null;

  const customerName = getCanonicalCustomerName(lead);
  const mediaSubmission = lead.siteSurveyChecklist?.mediaSubmission;
  const rawPhotos = mediaSubmission?.photos || (lead.surveyDetails?.sitePhotoUrls || lead.siteSurveyChecklist?.photos || []).map((url, idx) => ({
    slot: ((idx % 4) + 1) as 1 | 2 | 3 | 4,
    label: PHOTO_SLOT_METADATA[((idx % 4) + 1)]?.label || `Photo ${idx + 1}`,
    url,
    storagePath: '',
    fileName: `site_photo_${idx + 1}.jpg`,
    fileSizeBytes: 0,
    contentType: 'image/jpeg',
    uploadedAt: lead.siteSurveyChecklist?.completedAt || lead.siteSurveyUpdatedAt || '',
  }));

  const rawVideo: SurveyVideoItem | undefined = mediaSubmission?.video || ((lead.surveyDetails as any)?.siteVideoUrls?.[0] || lead.siteSurveyChecklist?.videos?.[0] ? {
    url: (lead.surveyDetails as any)?.siteVideoUrls?.[0] || lead.siteSurveyChecklist?.videos?.[0],
    storagePath: '',
    fileName: 'rooftop_walkaround_video.mp4',
    fileSizeBytes: 0,
    contentType: 'video/mp4',
    uploadedAt: lead.siteSurveyChecklist?.completedAt || lead.siteSurveyUpdatedAt || '',
  } : undefined);

  // Group photos by slot 1..4
  const slotPhotos: Record<number, SurveyMediaItem | undefined> = {
    1: rawPhotos.find((p) => p.slot === 1),
    2: rawPhotos.find((p) => p.slot === 2),
    3: rawPhotos.find((p) => p.slot === 3),
    4: rawPhotos.find((p) => p.slot === 4),
  };

  const activePhotosList = [1, 2, 3, 4]
    .map((s) => slotPhotos[s])
    .filter((p): p is SurveyMediaItem => Boolean(p && p.url));

  const handlePrevImage = () => {
    if (lightboxIndex === null || activePhotosList.length === 0) return;
    setLightboxIndex((prev) => (prev! > 0 ? prev! - 1 : activePhotosList.length - 1));
    setZoomLevel(1);
  };

  const handleNextImage = () => {
    if (lightboxIndex === null || activePhotosList.length === 0) return;
    setLightboxIndex((prev) => (prev! < activePhotosList.length - 1 ? prev! + 1 : 0));
    setZoomLevel(1);
  };

  const activeLightboxItem = lightboxIndex !== null ? activePhotosList[lightboxIndex] : null;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/80 backdrop-blur-sm animate-fade-in overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-5xl bg-card border border-border rounded-2xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden my-auto text-foreground">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-border bg-card/90 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-purple-500/20 text-purple-400 border border-purple-500/30">
              <Camera className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-foreground">
                  Site Survey Media Gallery
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold border bg-purple-500/20 text-purple-300 border-purple-500/30">
                  4 Photos + 1 Video
                </span>
                <span className="text-xs text-muted-foreground font-mono">
                  ({lead.leadNumber})
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground flex items-center gap-2 mt-0.5">
                <span>Customer: <strong className="text-foreground">{customerName}</strong></span>
                <span>•</span>
                <span>Surveyor: <strong className="text-purple-400">{lead.technicalEngineerName || lead.siteSurveyChecklist?.surveyorName || 'Technical Team'}</strong></span>
                {lead.siteSurveyChecklist?.completedAt && (
                  <>
                    <span>•</span>
                    <span>Submitted: {new Date(lead.siteSurveyChecklist.completedAt).toLocaleString('en-IN')}</span>
                  </>
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 bg-slate-100 hover:bg-rose-100 hover:text-rose-600 border border-slate-200 transition-all cursor-pointer shadow-sm active:scale-95"
            title="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">

          {/* Section 1: Four Photographs Grid */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                <Camera className="h-4 w-4 text-purple-400" />
                <span>Rooftop Photographs (4 Required Slots)</span>
              </h3>
              <span className="text-xs font-semibold text-purple-400">
                {activePhotosList.length} of 4 Uploaded
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((slotNumber) => {
                const item = slotPhotos[slotNumber];
                const meta = PHOTO_SLOT_METADATA[slotNumber];

                return (
                  <div
                    key={slotNumber}
                    className={`rounded-xl border p-3 flex flex-col justify-between transition-all ${
                      item ? 'bg-secondary/40 border-border hover:border-purple-500/50 shadow-sm' : 'bg-secondary/10 border-dashed border-border/80'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[11px] font-bold text-foreground">
                          Slot {slotNumber}
                        </span>
                        {item ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                            <CheckCircle2 className="h-3 w-3" />
                            <span>Verified</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
                            <AlertCircle className="h-3 w-3" />
                            <span>Pending</span>
                          </span>
                        )}
                      </div>

                      <p className="text-xs font-semibold text-foreground line-clamp-1 mb-0.5">
                        {meta.label}
                      </p>
                      <p className="text-[10px] text-muted-foreground line-clamp-1 mb-2.5">
                        {meta.desc}
                      </p>
                    </div>

                    {item ? (
                      <div className="relative group rounded-lg overflow-hidden border border-border bg-black aspect-video flex items-center justify-center">
                        <img
                          src={item.url}
                          alt={meta.label}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          loading="lazy"
                        />
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const foundIdx = activePhotosList.findIndex((p) => p.slot === item.slot);
                              setLightboxIndex(foundIdx >= 0 ? foundIdx : 0);
                            }}
                            className="p-2 rounded-full bg-purple-600 text-white hover:bg-purple-500 transition-colors shadow-lg"
                            title="View Fullscreen"
                          >
                            <Maximize2 className="h-4 w-4" />
                          </button>
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            download
                            className="p-2 rounded-full bg-secondary text-foreground hover:bg-secondary/80 transition-colors shadow-lg"
                            title="Open / Download"
                          >
                            <Download className="h-4 w-4" />
                          </a>
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-lg border border-dashed border-border bg-secondary/20 aspect-video flex flex-col items-center justify-center text-muted-foreground text-[11px] gap-1 p-2">
                        <Camera className="h-6 w-6 opacity-40" />
                        <span>No image uploaded</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 2: One Walk-Around Video */}
          <div className="pt-2 border-t border-border">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                <Video className="h-4 w-4 text-purple-400" />
                <span>Rooftop Walk-Around & Cable Path Video (1 Required)</span>
              </h3>
              {rawVideo?.url ? (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Video Verified</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-400">
                  <AlertCircle className="h-3.5 w-3.5" />
                  <span>Video Pending</span>
                </span>
              )}
            </div>

            {rawVideo?.url ? (
              <div className="bg-secondary/30 border border-border rounded-xl p-4 flex flex-col md:flex-row gap-5 items-start">
                <div className="w-full md:w-2/3 rounded-xl overflow-hidden border border-border bg-black shadow-md">
                  <video
                    controls
                    preload="metadata"
                    className="w-full max-h-[360px] aspect-video object-contain bg-black"
                  >
                    <source src={rawVideo.url} type={rawVideo.contentType || 'video/mp4'} />
                    Your browser does not support HTML5 video playback.
                  </video>
                </div>

                <div className="w-full md:w-1/3 space-y-3">
                  <div>
                    <h4 className="text-sm font-bold text-foreground">
                      Continuous Walk-Around Video
                    </h4>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Rooftop layout, shadow sweep, inverter mounting area, and cable trench route down to the main TNEB meter board.
                    </p>
                  </div>

                  <div className="space-y-1.5 text-xs text-muted-foreground p-3 rounded-lg bg-secondary/50 border border-border/80">
                    <div className="flex justify-between">
                      <span>Status:</span>
                      <strong className="text-emerald-400">Cloud Storage Verified</strong>
                    </div>
                    {rawVideo.fileSizeBytes > 0 && (
                      <div className="flex justify-between">
                        <span>File Size:</span>
                        <strong className="text-foreground">
                          {(rawVideo.fileSizeBytes / (1024 * 1024)).toFixed(1)} MB
                        </strong>
                      </div>
                    )}
                    {rawVideo.uploadedAt && (
                      <div className="flex justify-between">
                        <span>Uploaded:</span>
                        <strong className="text-foreground">
                          {new Date(rawVideo.uploadedAt).toLocaleTimeString('en-IN')}
                        </strong>
                      </div>
                    )}
                  </div>

                  <a
                    href={rawVideo.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 w-full px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold shadow-md transition-all cursor-pointer"
                  >
                    <Download className="h-4 w-4" />
                    <span>Download Raw Video</span>
                  </a>

                  <p className="text-[10px] text-muted-foreground/70 italic text-center">
                    Note: Video is streamed on-demand with <code>preload="metadata"</code> to save bandwidth.
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-border bg-secondary/10 p-8 text-center flex flex-col items-center justify-center gap-2 text-muted-foreground">
                <Video className="h-10 w-10 opacity-40 text-purple-400" />
                <p className="text-sm font-semibold text-foreground">No Video Uploaded Yet</p>
                <p className="text-xs text-muted-foreground max-w-md">
                  The technical engineer must record and upload a 360° walk-around video from the mobile application during site survey inspection.
                </p>
              </div>
            )}
          </div>

        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 border-t border-border bg-card/90 flex items-center justify-between shrink-0">
          <span className="text-xs text-muted-foreground">
            Survey ID: <strong className="font-mono text-foreground">{lead.siteSurveyId || `srv_${lead.id}`}</strong>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-secondary hover:bg-secondary/80 text-foreground text-xs font-semibold transition-colors"
          >
            Close Gallery
          </button>
        </div>

      </div>

      {/* FULLSCREEN LIGHTBOX MODAL */}
      {activeLightboxItem && (
        <div 
          className="fixed inset-0 z-60 bg-black/95 flex flex-col items-center justify-between p-4 animate-fade-in"
          role="dialog"
          aria-modal="true"
        >
          {/* Lightbox Header */}
          <div className="w-full flex items-center justify-between text-white py-2 px-4 shrink-0">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <span>Slot {activeLightboxItem.slot}: {PHOTO_SLOT_METADATA[activeLightboxItem.slot]?.label}</span>
                <span className="text-xs text-slate-400 font-mono">
                  ({lightboxIndex! + 1} of {activePhotosList.length})
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                Customer: {customerName} • Lead #{lead.leadNumber}
              </p>
            </div>

            {/* Controls */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.min(z + 0.25, 3))}
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
                title="Zoom In"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.max(z - 0.25, 0.5))}
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
                title="Zoom Out"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setZoomLevel(1)}
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
                title="Reset Zoom"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <a
                href={activeLightboxItem.url}
                target="_blank"
                rel="noopener noreferrer"
                download
                className="p-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white transition-colors"
                title="Download Photo"
              >
                <Download className="h-4 w-4" />
              </a>
              <button
                type="button"
                onClick={() => {
                  setLightboxIndex(null);
                  setZoomLevel(1);
                }}
                className="p-2 rounded-lg bg-white/10 hover:bg-rose-600 text-white transition-colors ml-2"
                title="Close Lightbox (Esc)"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Main Photo Center Container */}
          <div className="relative flex-1 w-full flex items-center justify-center overflow-hidden my-2">
            <button
              type="button"
              onClick={handlePrevImage}
              className="absolute left-4 z-10 p-3 rounded-full bg-black/60 hover:bg-black/90 text-white border border-white/20 transition-all hover:scale-110"
              title="Previous Photo (←)"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>

            <div className="w-full h-full flex items-center justify-center p-2">
              <img
                src={activeLightboxItem.url}
                alt={activeLightboxItem.label}
                style={{ transform: `scale(${zoomLevel})` }}
                className="max-h-[82vh] max-w-[90vw] object-contain rounded-lg transition-transform duration-200 select-none shadow-2xl"
              />
            </div>

            <button
              type="button"
              onClick={handleNextImage}
              className="absolute right-4 z-10 p-3 rounded-full bg-black/60 hover:bg-black/90 text-white border border-white/20 transition-all hover:scale-110"
              title="Next Photo (→)"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          </div>

          {/* Lightbox Footer Thumbnails Strip */}
          <div className="w-full flex items-center justify-center gap-3 py-2 shrink-0 overflow-x-auto">
            {activePhotosList.map((p, idx) => (
              <button
                key={p.slot}
                type="button"
                onClick={() => {
                  setLightboxIndex(idx);
                  setZoomLevel(1);
                }}
                className={`relative rounded-lg overflow-hidden border-2 transition-all w-16 h-12 shrink-0 ${
                  idx === lightboxIndex ? 'border-purple-500 scale-105 shadow-md shadow-purple-500/40' : 'border-transparent opacity-60 hover:opacity-100'
                }`}
              >
                <img src={p.url} alt={p.label} className="w-full h-full object-cover" />
                <span className="absolute bottom-0 right-0 bg-black/80 text-[9px] text-white font-bold px-1 rounded-tl">
                  S{p.slot}
                </span>
              </button>
            ))}
          </div>

        </div>
      )}

    </div>
  );
};
